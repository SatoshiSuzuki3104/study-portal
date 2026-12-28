"""Official JMA CSV daily extrema: Osaka station 47772; provisional observations."""

import argparse, csv, datetime as dt, hashlib, io, os, sys, urllib.request, unicodedata, re
from html.parser import HTMLParser

import collect as c

SOURCE = "jma_osaka_temp_live"
VERSION = "jma-osaka-temp-live-3"
ROOT = "https://www.data.jma.go.jp/stats/data/mdrr/tem_rct/alltable/"
DOC = "https://www.data.jma.go.jp/stats/data/mdrr/docs/csv_dl_readme_new.html"
LOC = {
    "id": "jma-osaka-47772",
    "name": "気象庁 大阪観測所（47772）",
    "kind": "station",
    "timezone": "Asia/Tokyo",
}
METRICS = {"WX.01": ("mxtemsadext", "最高気温"), "WX.02": ("mntemsadext", "最低気温")}
c.DOC[SOURCE] = DOC
c.ATTR[SOURCE] = "気象庁 最新の気象データ（速報値、後日訂正あり）"


def norm(value):
    return unicodedata.normalize("NFKC", value).strip()


class DailyTable(HTMLParser):
    def __init__(self, *, clear_unclosed_cell=True):
        super().__init__(convert_charrefs=True)
        self.rows = []
        self.row = None
        self.cell = None
        self.text = []
        self.clear_unclosed_cell = clear_unclosed_cell

    def handle_starttag(self, tag, attrs):
        if tag == "tr":
            self.row = []
        elif tag in ("td", "th") and self.row is not None:
            self.cell = []

    def handle_data(self, data):
        self.text.append(data)
        if self.cell is not None:
            self.cell.append(data)

    def handle_endtag(self, tag):
        if tag in ("td", "th") and self.cell is not None:
            self.row.append(norm("".join(self.cell)))
            self.cell = None
        elif tag == "tr" and self.row is not None:
            self.rows.append(self.row)
            self.row = None
            if self.clear_unclosed_cell:
                self.cell = None


def select_station(rows):
    # 62078: AMeDAS; 62900: official telegram station alias.
    # Do not accept another station simply because its name contains Osaka.
    candidates = []
    for r in rows:
        if len(r) < 14:
            continue
        station, pref, name, wmo = map(norm, r[:4])
        if station not in ("62078", "62900") and wmo != "47772":
            continue
        if pref not in ("大阪", "大阪府") or not re.fullmatch(
            r"大阪(?:\s*\(オオサカ\))?\s*\*?", name
        ):
            continue
        if wmo not in ("", "47772") or (station not in ("62078", "62900") and wmo == "47772"):
            continue
        candidates.append(r)
    if not candidates:
        raise ValueError(
            "Osaka temperature station absent; nearby rows="
            + repr(
                [
                    r[:14]
                    for r in rows
                    if len(r) >= 4 and (norm(r[0]) in ("62078", "62900") or norm(r[3]) == "47772")
                ][:8]
            )
        )
    return candidates


def make_record(raw, metric, day, now, url, value, quality, covered, extra):
    a, b = c.span(day)
    flag = (
        "気象庁実測速報・"
        + ("当日途中" if covered < b else "日集計（後日訂正あり）")
        + "・品質"
        + str(quality)
    )
    if quality == 4:
        flag += "（資料不足・極値の参考値）"
    extra = dict(
        extra,
        jma_quality=quality,
        observation_through=c.iso(covered),
        day_complete=covered == b,
        station_number="47772",
        amedas_station_number="62078",
    )
    out = c.record(
        SOURCE,
        metric,
        day,
        "OBS",
        value,
        "℃",
        now,
        hashlib.sha256(raw).hexdigest(),
        url,
        LOC,
        flag,
        extra=extra,
    )
    out["adapter_version"] = VERSION
    out["valid_to"] = c.iso(covered)
    return out


def parse(raw, metric, day, now, url):
    rows = list(csv.reader(io.StringIO(raw.decode("cp932"))))
    label = METRICS[metric][1]
    temperature_header = norm(rows[0][9]) if rows and len(rows[0]) >= 14 else ""
    if (
        len(rows) < 2
        or len(rows[0]) < 14
        or label not in temperature_header
        or "品質" not in norm(rows[0][10])
    ):
        raise ValueError("JMA CSV header mismatch: " + repr(rows[0][:14] if rows else []))
    header_date = re.search(
        rf"(?:(?:(\d{{4}})年\s*)?(\d{{1,2}})月\s*)?(\d{{1,2}})日\s*の\s*{label}",
        temperature_header,
    )
    if header_date and any(
        field is not None and int(field) != expected
        for field, expected in zip(header_date.groups(), (day.year, day.month, day.day))
    ):
        raise ValueError("JMA CSV extrema header date does not match requested date")
    a, b = c.span(day)
    past = day < now.astimezone(c.JST).date()
    valid = []
    rejected = []
    for r in select_station(rows[1:]):
        try:
            fields = [norm(x) for x in r[:14]]
            # Never turn missing temperatures or date fields into zero.
            if not all(fields[4:7]):
                raise ValueError("observation date missing")
            date = dt.date(*map(int, fields[4:7]))
            if date != day:
                raise ValueError("observation date mismatch")
            if (
                past
                and fields[7:9] == ["", ""]
                and url == ROOT + METRICS[metric][0] + day.strftime("%m%d") + ".csv"
            ):
                # Official dated endpoint is explicitly a 24:00 daily aggregate.
                hour, minute = 24, 0
                time_basis = "official dated 24h endpoint; time fields blank"
            else:
                if not all(fields[7:9]):
                    raise ValueError("observation clock missing")
                hour, minute = map(int, fields[7:9])
                time_basis = "CSV observation clock"
            if not 0 <= hour <= 24 or not 0 <= minute < 60 or (hour == 24 and minute != 0):
                raise ValueError("invalid observation clock")
            covered = a + dt.timedelta(hours=hour, minutes=minute)
            if covered > now.astimezone(c.JST) or (past and covered != b) or covered <= a:
                raise ValueError("incomplete past day or future time")
            if not fields[10] or not fields[9]:
                raise ValueError("temperature or quality missing")
            quality = int(fields[10])
            value = float(fields[9])
            if quality not in (4, 5, 8) or not c.number(value, -90, 65):
                raise ValueError("unusable quality/value")
            extreme_time = None
            if fields[13] in ("5", "8") and all(fields[11:13]):
                eh, em = map(int, fields[11:13])
                if 0 <= eh <= 24 and 0 <= em < 60 and (eh != 24 or em == 0):
                    extreme_time = f"{eh:02}:{em:02}"
            out = make_record(
                raw,
                metric,
                day,
                now,
                url,
                value,
                quality,
                covered,
                {
                    "csv_station_fields": r[:4],
                    "extreme_time": extreme_time,
                    "time_basis": time_basis,
                },
            )
            valid.append(out)
        except (ValueError, OverflowError) as e:
            rejected.append((str(e), r[:14]))
    if not valid:
        raise ValueError(
            "no usable Osaka temperature row; header="
            + repr(rows[0][:14])
            + "; rejected="
            + repr(rejected)
        )
    # Prefer better quality; reject contradictory equally good observations.
    best = max(x["extra"]["jma_quality"] for x in valid)
    valid = [x for x in valid if x["extra"]["jma_quality"] == best]
    if len({(x["value_numeric"], x["valid_to"]) for x in valid}) != 1:
        raise ValueError("conflicting Osaka temperature rows: " + repr([x["extra"] for x in valid]))
    return valid[0]


def parse_history(raw, metric, day, now, url):
    # Independent official daily table fallback, past dates only.
    if day >= now.astimezone(c.JST).date():
        raise ValueError("history fallback cannot be used for today")
    p = DailyTable()
    p.feed(raw.decode("utf-8-sig"))
    title = norm("".join(p.text))
    if not re.search(
        r"大阪\s*\(大阪府\)\s*"
        + str(day.year)
        + r"年\s*0?"
        + str(day.month)
        + r"月\s*\(日ごとの値\)",
        title,
    ):
        raise ValueError("history station/month mismatch")
    if not any(
        "気温" in "".join(r) and "気圧" in "".join(r) and "降水量" in "".join(r) for r in p.rows
    ):
        raise ValueError("history table header mismatch")
    if not any("最高" in r and "最低" in r and "平均" in r for r in p.rows):
        raise ValueError("history temperature header missing")
    rows = [r for r in p.rows if len(r) == 21 and r[0] == str(day.day)]
    if len(rows) != 1:
        raise ValueError("history daily row missing or ambiguous")
    field = rows[0][7 if metric == "WX.01" else 8]
    m = re.fullmatch(r"(-?\d+(?:\.\d+)?)\s*([)])?", field)
    if not m:
        raise ValueError("history value missing or insufficient: " + repr(field))
    value = float(m[1])
    quality = 5 if m[2] else 8
    if not c.number(value, -90, 65):
        raise ValueError("history temperature out of range")
    return make_record(
        raw,
        metric,
        day,
        now,
        url,
        value,
        quality,
        c.span(day)[1],
        {
            "csv_station_fields": None,
            "extreme_time": None,
            "time_basis": "official daily table",
            "fallback": "jma_daily_s1",
        },
    )


def fetch_record(metric, day, now, url):
    try:
        return parse(download(url), metric, day, now, url)
    except Exception as primary:
        print("CSV diagnostic", metric, day, str(primary)[:1600], file=sys.stderr, flush=True)
        if day >= now.astimezone(c.JST).date():
            raise
        history = (
            "https://www.data.jma.go.jp/stats/etrn/view/daily_s1.php?prec_no=62&block_no=47772&year="
            + str(day.year)
            + "&month="
            + str(day.month)
            + "&day=&view="
        )
        return parse_history(download(history), metric, day, now, history)


def download(url):
    with c.OPENER.open(
        urllib.request.Request(
            url, headers={"User-Agent": "StudyPortal-NEXUS/1.0", "Accept": "text/csv,text/html"}
        ),
        timeout=25,
    ) as f:
        raw = f.read(4_000_001)
    if len(raw) > 4_000_000:
        raise ValueError("CSV too large")
    return raw


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--mode", choices=["probe", "collect"], default="probe")
    ap.add_argument("--days", type=int, default=2)
    args = ap.parse_args()
    if not 1 <= args.days <= 8:
        ap.error("days must be 1–8")
    if args.mode == "collect" and SOURCE not in {
        x.strip() for x in os.getenv("WORLD_ENABLED_SOURCES", "").split(",")
    }:
        ap.error("source not enabled; probe first")
    print("adapter=" + VERSION + " / AMeDAS=62078 / WMO=47772", flush=True)
    now = dt.datetime.now(c.UTC)
    today = now.astimezone(c.JST).date()
    fail = False
    for i in range(args.days):
        day = today - dt.timedelta(days=i)
        for metric, (prefix, _) in METRICS.items():
            url = ROOT + prefix + ("00_rct" if i == 0 else day.strftime("%m%d")) + ".csv"
            start = dt.datetime.now(c.UTC)
            err = None
            accepted = 0
            try:
                row = fetch_record(metric, day, dt.datetime.now(c.UTC), url)
                if args.mode == "collect":
                    c.db_request("rpc/world500_ingest", {"p_rows": [row]})
                accepted = 1
                print(
                    metric,
                    day,
                    row["value_numeric"],
                    row["extra"]["observation_through"],
                    row["extra"]["csv_station_fields"],
                    flush=True,
                )
            except Exception as e:
                fail = True
                err = c.public_error_code(e)
                print(metric, day, err, file=sys.stderr)
            if args.mode == "collect":
                c.db_request(
                    "rpc/world500_log",
                    {
                        "p_run": {
                            "run_id": c.sha([SOURCE, metric, str(day), c.iso(start)]),
                            "source_id": SOURCE,
                            "start_at": c.iso(start),
                            "end_at": c.iso(dt.datetime.now(c.UTC)),
                            "status": "failed" if err else "success",
                            "accepted": accepted,
                            "error": err,
                            "adapter_version": VERSION,
                        }
                    },
                )
    if fail:
        sys.exit(1)


if __name__ == "__main__":
    c.run_public_cli(main)
