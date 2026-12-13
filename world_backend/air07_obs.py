"""AIR.07 only: Osaka provisional station observations. Fail closed on identity/date/unit drift."""

import argparse, datetime as dt, hashlib, json, os, re, statistics, urllib.parse, urllib.request, unicodedata
from bs4 import BeautifulSoup
import collect as c

SOURCE = "osaka_so2_obs"
VERSION = "air07-pilot1"
STATION = "出来島小学校"
URL = "https://taiki.kankyo.pref.osaka.jp/report/dayreport_item/"
LOC = {
    "id": "osaka-air:252",
    "name": STATION + "（自排局）",
    "kind": "station",
    "station_code": "252",
    "address": "大阪市西淀川区出来島2-2-24",
    "timezone": "Asia/Tokyo",
}
# Conventional conversion at 25 C / 101325 Pa, NOT actual ambient conditions.
FACTOR = 64.066 / 24.4654
c.DOC[SOURCE] = "https://taiki.kankyo.pref.osaka.jp/download/secchi/"
c.ATTR[SOURCE] = "大阪府の大気情報 / 大阪市設置測定局・速報値"


def norm(s):
    return re.sub(r"\s+", "", unicodedata.normalize("NFKC", s))


def parse(raw, day):
    soup = BeautifulSoup(raw, "html.parser")
    dayforms = {
        day.isoformat(),
        day.strftime("%Y年%m月%d日"),
        f"{day.year}年{day.month}月{day.day}日",
        day.strftime("%Y/%m/%d"),
    }
    dates = [norm(x.get("value", "")) for x in soup.select('input[name="day"], input#day')]
    if not set(dates) & dayforms:
        raise ValueError("response date not proven: " + str(dates))
    sel = soup.select_one('select[name="itemSelect"],select#itemSelect')
    opt = (sel.select_one("option[selected]") or sel.select_one("option")) if sel else None
    if (
        not opt
        or opt.get("value") != "0"
        or not re.search(r"SO2|二酸化硫黄", norm(opt.get_text()).upper())
    ):
        raise ValueError("SO2 selector not proven")
    if "PPB" not in norm(opt.get_text()).upper():
        # Unit is part of the provider's published SO2 schema; require visible page evidence.
        if not re.search(r"(?:SO2|二酸化硫黄)[(（]?PPB", norm(soup.get_text()).upper()):
            raise ValueError("SO2 ppb unit not proven")
    matches = []
    for table in soup.find_all("table"):
        header_ok = any(
            [norm(x.get_text()) for x in tr.find_all(["th", "td"], recursive=False)][-25:-1]
            == [f"{i}時" for i in range(1, 25)]
            for tr in table.find_all("tr")
        )
        if not header_ok:
            continue
        for tr in table.find_all("tr"):
            cells = [norm(x.get_text()) for x in tr.find_all(["td", "th"], recursive=False)]
            if STATION not in cells:
                continue
            i = cells.index(STATION)
            if len(cells) != i + 27 or cells[i + 1] not in ("自", "自排"):
                raise ValueError("station/column mismatch")
            out = []
            for v in cells[i + 2 : i + 26]:
                if v in ("", "****", "-", "—", "－"):
                    out.append(None)
                elif re.fullmatch(r"[+-]?\d+", v) and -100 <= int(v) <= 10000:
                    out.append(int(v))
                else:
                    raise ValueError("unknown SO2 cell " + v)
            matches.append(out)
    if len(matches) != 1:
        raise ValueError("station row not unique")
    return matches[0]


def fetch(day):
    url = (
        URL + "?" + urllib.parse.urlencode({"day": day.strftime("%Y年%m月%d日"), "itemSelect": "0"})
    )
    with c.OPENER.open(
        urllib.request.Request(
            url, headers={"User-Agent": "StudyPortal AIR07 noncommercial", "Accept": "text/html"}
        ),
        timeout=20,
    ) as r:
        raw = r.read(2_000_001)
        if r.status != 200 or len(raw) > 2_000_000:
            raise ValueError("HTTP/size")
    return raw, url


def record(day, values, now, digest, url):
    a, _ = c.span(day)
    now = now.astimezone(c.JST)
    if len(values) != 24:
        raise ValueError("expected 24")
    if any(v is not None and a + dt.timedelta(hours=i + 1) > now for i, v in enumerate(values)):
        raise ValueError("future observation")
    # Negative readings retained as published, excluded from concentration metrics.
    vals = [v if v is not None and v >= 0 else None for v in values]
    good = [v for v in vals if v is not None]
    if not good:
        return None
    last = max(i for i, v in enumerate(vals) if v is not None)
    value = (
        round(statistics.mean(good) * FACTOR, 5)
        if len(good) == 24
        else f"実測速報 {len(good)}/24時間（詳細参照）"
    )
    r = c.record(
        SOURCE,
        "AIR.07",
        day,
        "OBS",
        value,
        "μg/m³",
        now,
        digest,
        url,
        LOC,
        "速報・自排局・負値は原値保持し集計除外",
        coverage={
            "valid_hours": len(good),
            "expected": 24,
            "complete_time_window": len(good) == 24,
        },
        extra={
            "raw_unit": "ppb",
            "hourly_values": [round(v * FACTOR, 6) if v is not None else None for v in vals],
            "hourly_raw_ppb": values,
            "hourly_start_jst": day.isoformat() + "T00:00",
            "hourly_time_convention": "interval_end_1_to_24_JST",
            "latest_ppb": vals[last],
            "latest_end": c.iso(a + dt.timedelta(hours=last + 1)),
            "conversion_factor": FACTOR,
            "conversion_reference": "25°C, 101325 Pa; ideal gas; conventional conversion",
            "aggregation": "mean",
            "formula": "24 valid hourly observations only; standard conversion",
            "source_station_type": "roadside",
            "published_at_unknown": True,
        },
    )
    r["adapter_version"] = VERSION
    return r


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--mode", choices=["probe", "collect"], default="probe")
    p.add_argument("--days", type=int, default=2)
    p.add_argument("--raw-dir", default="air07_raw")
    a = p.parse_args()
    if not 1 <= a.days <= 7:
        p.error("days 1..7")
    if a.mode == "collect" and os.getenv("WORLD_AIR07_OBS_ENABLED") != "true":
        p.error("WORLD_AIR07_OBS_ENABLED=true required")
    start = dt.datetime.now(c.UTC)
    today = start.astimezone(c.JST).date()
    rows = []
    errors = []
    accepted = 0
    db_error = None
    os.makedirs(a.raw_dir, exist_ok=True)
    for i in range(a.days):
        day = today - dt.timedelta(days=i)
        try:
            raw, url = fetch(day)
            now = dt.datetime.now(c.UTC)
            digest = hashlib.sha256(raw).hexdigest()
            name = f"{day}_{digest[:16]}"
            open(os.path.join(a.raw_dir, name + ".html"), "wb").write(raw)
            with open(os.path.join(a.raw_dir, name + ".json"), "w") as f:
                json.dump({"source_url": url, "fetched_at": c.iso(now), "sha256": digest}, f)
            r = record(day, parse(raw, day), now, digest, url)
            if r:
                rows.append(r)
                print(
                    day,
                    "valid hours",
                    r["coverage"]["valid_hours"],
                    "latest",
                    r["extra"]["latest_ppb"],
                    "ppb",
                )
            else:
                errors.append(str(day) + ": no valid observations")
        except Exception as e:
            errors.append(f"{day}: {c.public_error_code(e)}")
    for e in errors:
        print("::warning::" + e)
    if a.mode == "collect":
        try:
            if rows:
                accepted = json.loads(c.db_request("rpc/world500_ingest", {"p_rows": rows}))
                print("DB result", accepted)
        except Exception as e:
            db_error = c.public_error_code(e)
            raise
        finally:
            status = "failed" if db_error or not rows else "partial" if errors else "success"
            c.db_request(
                "rpc/world500_log",
                {
                    "p_run": {
                        "run_id": c.sha([SOURCE, c.iso(start)]),
                        "source_id": SOURCE,
                        "start_at": c.iso(start),
                        "end_at": c.iso(dt.datetime.now(c.UTC)),
                        "status": status,
                        "accepted": accepted if isinstance(accepted, int) else 0,
                        "error": db_error
                        or (
                            ("PARTIAL_COVERAGE" if status == "partial" else "COLLECTION_ERROR")
                            if errors
                            else None
                        ),
                        "adapter_version": VERSION,
                    }
                },
            )
    if not rows:
        raise SystemExit(1)


if __name__ == "__main__":
    c.run_public_cli(main)
