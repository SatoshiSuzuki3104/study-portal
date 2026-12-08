"""JMA Osaka historical daily observations; no forecast fallback."""

import argparse
import datetime as dt
import hashlib
import json
import os
import re
import urllib.parse
import urllib.request
from html.parser import HTMLParser

import collect as c
from jma_temperature_live import download, norm

SOURCE = "jma_osaka_daily"
VERSION = "jma-osaka-daily-1"
ROOT = "https://www.data.jma.go.jp/stats/etrn/view/daily_s1.php"
DOC = "https://www.data.jma.go.jp/stats/etrn/index.php"
LOC = {
    "id": "jma-osaka-47772",
    "name": "気象庁 大阪観測所（47772）",
    "kind": "station",
    "timezone": "Asia/Tokyo",
    "region": "大阪府",
}
c.DOC[SOURCE] = DOC
c.ATTR[SOURCE] = "気象庁 過去の気象データ検索（日別値、後日訂正あり）"

# Exact documented column indices for the two distinct official layouts.
# A bare -- is an explicit no-phenomenon marker only for precipitation/snow.
FIELDS = {
    "main": {
        "WX.03": (6, "℃", -90, 65, 1),
        "WX.08": (9, "%", 0, 100, 1),
        "WX.12": (1, "hPa", 300, 1100, 1),
        "WX.13": (2, "hPa", 800, 1150, 1),
        "WX.15": (11, "m/s", 0, 150, 1),
        "WX.16": (12, "m/s", 0, 150, 1),
        "WX.17": (14, "m/s", 0, 150, 1),
        "WX.19": (3, "mm", 0, 2000, 1),
        "WX.20": (4, "mm", 0, 500, 1),
        "WX.22": (17, "cm", 0, 1000, 1),
        "WX.23": (18, "m", 0, 3000, 0.01),
        "WX.24": (16, "s", 0, 24, 3600),
        "WX.55": (10, "%", 0, 100, 1),
    },
    "detail": {
        "WX.11": (15, "hPa", 0, 100, 1),
        "WX.58": (3, "hPa", 800, 1150, 1),
    },
}
NO_PHENOMENON = {"WX.19", "WX.20", "WX.22", "WX.23"}


class DailyTable(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.rows = []
        self.row = None
        self.cell = None
        self.text = []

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


def source_url(day, layout):
    view = "p1" if layout == "main" else "a2s"
    query = f"prec_no=62&block_no=47772&year={day.year}&month={day.month}&day=&view={view}"
    return f"{ROOT}?{query}"


def normal_value(raw, metric, spec):
    _, _, lo, hi, factor = spec
    if raw == "--" and metric in NO_PHENOMENON:
        return 0.0
    # Reject all qualified values, blanks and missing symbols, not just NaN.
    if not re.fullmatch(r"-?\d+(?:\.\d+)?", raw):
        return None
    value = float(raw)
    return value * factor if c.number(value, lo, hi) else None


def parse(raw, day, now, layout):
    if day >= now.astimezone(c.JST).date():
        raise ValueError("only completed past days")
    parser = DailyTable()
    parser.feed(raw.decode("utf-8-sig"))
    title = norm("".join(parser.text))
    if not re.search(
        rf"大阪\s*\(大阪府\)\s*{day.year}年\s*0?{day.month}月\s*\(日ごとの値\)",
        title,
    ):
        raise ValueError("station/month mismatch")
    if layout == "main":
        expected = 21
        required = ("気圧", "降水量", "気温", "湿度", "風向", "日照", "雪")
        sub = ("最大風速", "最大瞬間風速", "最深積雪")
    elif layout == "detail":
        expected = 19
        required = ("気圧", "降水量", "気温", "蒸気圧", "湿度")
        sub = ("1時間最大", "10分間最大", "最高", "最低")
    else:
        raise ValueError("unknown layout")
    headers = ["".join(row) for row in parser.rows]
    if not any(all(key in row for key in required) for row in headers):
        raise ValueError("daily table header mismatch")
    if not all(any(key in row for row in headers) for key in sub):
        raise ValueError("daily table subheader mismatch")
    matches = [row for row in parser.rows if len(row) == expected and row[0] == str(day.day)]
    if len(matches) != 1:
        raise ValueError("missing or ambiguous daily row")
    fields = matches[0]
    result = []
    for metric, spec in FIELDS[layout].items():
        index, unit, _, _, factor = spec
        original = fields[index]
        value = normal_value(original, metric, spec)
        if value is None:
            continue
        raw_unit = unit
        if metric == "WX.24":
            raw_unit = "h"
        elif metric == "WX.23":
            raw_unit = "cm"
        extra = {
            "station_number": "47772",
            "day_complete": True,
            "jma_quality": 8,
            "source_layout": layout,
            "source_column": index,
            "no_phenomenon": original == "--",
            "raw_unit": raw_unit,
            "conversion_factor": factor,
        }
        row = c.record(
            SOURCE,
            metric,
            day,
            "OBS",
            value,
            unit,
            now,
            hashlib.sha256(raw).hexdigest(),
            source_url(day, layout),
            LOC,
            "気象庁日別観測・正常値（後日訂正あり）",
            extra=extra,
            raw=original,
        )
        row["adapter_version"] = VERSION
        result.append(row)
    if layout == "main":
        result.extend(derived_records(fields, raw, day, now))
    if not result:
        raise ValueError("no normal daily observations")
    return result


def derived_records(fields, raw, day, now):
    """Separate calculations from completed, unqualified JMA observations."""
    spec = FIELDS["main"]["WX.03"]
    mean = normal_value(fields[6], "WX.03", spec)
    maximum = normal_value(fields[7], "WX.01", spec)
    minimum = normal_value(fields[8], "WX.02", spec)
    values = []
    if maximum is not None and minimum is not None and maximum >= minimum:
        values.append(("WX.07", maximum - minimum, "℃", "Tmax-Tmin", [7, 8]))
    if mean is not None:
        values.extend(
            [
                ("WX.44", max(0, 18 - mean), "℃・日", "max(0,18-Tmean)", [6]),
                ("WX.45", max(0, mean - 24), "℃・日", "max(0,Tmean-24)", [6]),
            ]
        )
    result = []
    for metric, value, unit, formula, indices in values:
        row = c.record(
            SOURCE,
            metric,
            day,
            "DERIVED",
            round(value, 4),
            unit,
            now,
            hashlib.sha256(raw).hexdigest(),
            source_url(day, "main"),
            LOC,
            "気象庁正常値から算出・直接観測ではない",
            extra={
                "station_number": "47772",
                "day_complete": True,
                "jma_quality": 8,
                "formula": formula,
                "source_columns": indices,
                "source_values": [fields[index] for index in indices],
            },
            raw=[fields[index] for index in indices],
        )
        row["adapter_version"] = VERSION
        result.append(row)
    return result


def get_saved_rows(record_ids):
    root = os.environ.get("WORLD_SUPABASE_URL", "").rstrip("/")
    key = os.environ.get("WORLD_SUPABASE_SECRET", "")
    if not re.fullmatch(r"https://[a-z0-9-]+\.supabase\.co", root) or not key:
        raise ValueError("server configuration missing")
    headers = {"apikey": key, "Accept": "application/json"}
    if not key.startswith("sb_secret_"):
        headers["Authorization"] = "Bearer " + key
    params = {
        "select": "record_id,payload",
        "record_id": "in.(" + ",".join(record_ids) + ")",
        "limit": len(record_ids),
    }
    url = root + "/rest/v1/world500_records?" + urllib.parse.urlencode(params)
    request = urllib.request.Request(url, headers=headers)
    with c.OPENER.open(request, timeout=30) as response:
        raw = response.read(2_000_001)
    if len(raw) > 2_000_000:
        raise ValueError("readback response too large")
    result = json.loads(raw)
    if not isinstance(result, list):
        raise ValueError("invalid DB readback")
    return result


def save_and_verify(rows):
    # The existing ingest RPC deliberately retains an unchanged record's
    # original fetch time and raw page hash. Compare the substantive payload.
    excluded = {"fetched_at", "raw_hash", "source_url"}
    ids = [row["record_id"] for row in rows]
    if not rows or len(rows) > 100 or len(ids) != len(set(ids)):
        raise ValueError("invalid or duplicate daily observation batch")
    c.db_request("rpc/world500_ingest", {"p_rows": rows})
    saved = get_saved_rows(ids)
    actual = {row["record_id"]: row["payload"] for row in saved}
    if len(saved) != len(ids) or set(actual) != set(ids):
        raise ValueError("saved record set does not match daily observations")
    for row in rows:
        payload = actual[row["record_id"]]
        expected = {k: v for k, v in row.items() if k not in excluded}
        found = {k: v for k, v in payload.items() if k not in excluded}
        if found != expected:
            raise ValueError("saved observation differs: " + row["metric_id"])
        if not re.fullmatch(r"[0-9a-f]{64}", payload.get("raw_hash", "")):
            raise ValueError("saved source hash missing: " + row["metric_id"])
        if payload.get("source_url") != row["source_url"]:
            raise ValueError("saved source URL differs: " + row["metric_id"])
    return len(rows)


def expected_metrics(layout):
    """Expected IDs for a completed Osaka observation batch."""
    if layout == "main":
        return set(FIELDS[layout]) | {"WX.07", "WX.44", "WX.45"}
    if layout == "detail":
        return set(FIELDS[layout])
    if layout == "normal":
        return {"WX.05", "WX.06"}
    if layout == "hourly":
        import jma_osaka_hourly as hourly

        return set(hourly.ROUTES)
    raise ValueError("unknown daily observation layout")


def verify_completeness(layout, rows):
    expected = expected_metrics(layout)
    actual = {row["metric_id"] for row in rows}
    missing = sorted(expected - actual)
    unexpected = sorted(actual - expected)
    if missing or unexpected or len(rows) != len(actual):
        raise ValueError(
            f"incomplete {layout} observations: missing={missing}, "
            f"unexpected={unexpected}, duplicate_count={len(rows) - len(actual)}"
        )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--mode", choices=("probe", "collect"), default="probe")
    parser.add_argument("--days", type=int, default=7)
    parser.add_argument("--date", type=dt.date.fromisoformat, help="One completed day; probe only")
    args = parser.parse_args()
    if args.date and args.mode != "probe":
        parser.error("--date is read-only")
    if not 1 <= args.days <= 31:
        parser.error("days must be 1–31")
    if args.mode == "collect" and SOURCE not in {
        item.strip() for item in os.getenv("WORLD_ENABLED_SOURCES", "").split(",")
    }:
        parser.error("source not enabled; probe first")
    now = dt.datetime.now(c.UTC)
    today = now.astimezone(c.JST).date()
    cache = {}
    failures = []
    if args.date and args.date >= today:
        parser.error("--date must precede today in JST")
    days = (
        [args.date]
        if args.date
        else [today - dt.timedelta(days=offset) for offset in range(1, args.days + 1)]
    )
    import jma_osaka_hourly as hourly
    from jma_osaka_normals import departures, normals_url

    for day in days:
        for layout in (*FIELDS, "normal", "hourly"):
            if layout == "normal":
                url = normals_url(day)
            elif layout == "hourly":
                url = hourly.source_url(day)
            else:
                url = source_url(day, layout)
            started = dt.datetime.now(c.UTC)
            accepted = 0
            error = None
            try:
                if url not in cache:
                    cache[url] = download(url)
                if layout == "normal":
                    observation_url = source_url(day, "main")
                    if observation_url not in cache:
                        cache[observation_url] = download(observation_url)
                    rows = departures(cache[observation_url], cache[url], day, now)
                elif layout == "hourly":
                    rows = hourly.parse(cache[url], day, now)
                else:
                    rows = parse(cache[url], day, now, layout)
                if args.mode == "collect":
                    accepted = save_and_verify(rows)
                print(day, layout, [(r["metric_id"], r["value_numeric"]) for r in rows])
                print("validated", len(rows), "readback", accepted, flush=True)
                # Keep verified observations, but never report incomplete coverage as success.
                verify_completeness(layout, rows)
            except Exception as exc:
                error = f"{type(exc).__name__}: {exc}"[:400]
                failures.append((str(day), layout, error))
            if args.mode == "collect":
                c.db_request(
                    "rpc/world500_log",
                    {
                        "p_run": {
                            "run_id": c.sha([SOURCE, str(day), layout, c.iso(started)]),
                            "source_id": SOURCE,
                            "start_at": c.iso(started),
                            "end_at": c.iso(dt.datetime.now(c.UTC)),
                            "status": "failed" if error else "success",
                            "accepted": accepted,
                            "error": error,
                            "adapter_version": VERSION,
                        }
                    },
                )
    if failures:
        raise SystemExit("failed daily observations: " + repr(failures))


if __name__ == "__main__":
    main()
