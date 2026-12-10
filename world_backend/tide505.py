"""JMA Osaka annual astronomical tide predictions; not measured water levels."""

import argparse, calendar, datetime as dt, hashlib, os, sys, urllib.request
import collect as c
from sea_readback import audit_marine_rows

SOURCE = "jma_tide"
VERSION = "5.0.5-tide2"
DOC = "https://www.data.jma.go.jp/kaiyou/db/tide/suisan/readme.html"
PAGE = "https://www.data.jma.go.jp/kaiyou/db/tide/suisan/suisan.php?stn=OS"
LOC = {
    "id": "jma-tide:OS",
    "name": "大阪港・気象庁潮位表（OS）",
    "kind": "station",
    "latitude": 34 + 39 / 60,
    "longitude": 135 + 26 / 60,
    "timezone": "Asia/Tokyo",
    "datum": "潮位表基準面（標高とは異なる）",
}
UNITS = {1: "JST", 2: "cm", 3: "JST", 4: "cm", 5: "cm", 7: "cm"}


def url(year):
    return f"https://www.data.jma.go.jp/kaiyou/data/db/tide/suisan/txt/{year}/OS.txt"


def parse(text, year):
    out = {}
    for line in text.splitlines():
        if not line.strip():
            continue
        if len(line) != 136 or line[78:80] != "OS" or int(line[72:74]) != year % 100:
            raise ValueError("JMA fixed width/station/year mismatch")
        day = dt.date(year, int(line[74:76]), int(line[76:78]))
        h = [int(line[i : i + 3]) for i in range(0, 72, 3)]
        if day in out or not all(-500 <= v <= 500 for v in h):
            raise ValueError("duplicate day or invalid hourly tide")

        def events(start):
            result = []
            for i in range(start, start + 28, 7):
                hh, mm, v = int(line[i : i + 2]), int(line[i + 2 : i + 4]), int(line[i + 4 : i + 7])
                if (hh, mm, v) == (99, 99, 999):
                    continue
                if not (0 <= hh < 24 and 0 <= mm < 60 and -500 <= v <= 500):
                    raise ValueError("invalid tide event")
                result.append((f"{hh:02}:{mm:02}", v))
            if result != sorted(result) or len({t for t, v in result}) != len(result):
                raise ValueError("event order/duplicate")
            return result

        out[day] = (h, events(80), events(108))
    if len(out) != 365 + calendar.isleap(year):
        raise ValueError("annual date coverage incomplete")
    return out


def fetch_year(year):
    u = url(year)
    with c.OPENER.open(
        urllib.request.Request(
            u,
            headers={
                "User-Agent": "StudyPortal-WorldLog/5.0.5 noncommercial",
                "Accept": "text/plain",
            },
        ),
        timeout=30,
    ) as r:
        raw = r.read(100001)
        if r.status != 200 or len(raw) > 100000:
            raise ValueError("invalid HTTP response")
    return parse(raw.decode("ascii"), year), hashlib.sha256(raw).hexdigest(), u


def records(day, item, now, digest, u):
    c.DOC[SOURCE] = DOC
    c.ATTR[SOURCE] = "気象庁 潮位表（大阪・天文潮位）"
    h, hi, lo = item
    out = []

    def add(i, v, formula, **extra):
        r = c.record(
            SOURCE,
            f"SEA.{i:02}",
            day,
            "CALC",
            v,
            UNITS[i],
            now,
            digest,
            u,
            LOC,
            "天文潮位予測・実測値ではない・潮位表基準面",
            extra={"formula": formula, **extra},
        )
        r["adapter_version"] = VERSION
        out.append(r)
        return r

    for times, levels, ev in [(1, 2, hi), (3, 4, lo)]:
        for i, idx in [(times, 0), (levels, 1)]:
            r = add(
                i,
                " / ".join(str(x[idx]) for x in ev) if ev else "当日該当なし",
                "JMA daily tide events",
                events=ev,
            )
            if not ev:
                r["status"] = "NOT_APPLICABLE"
    values = h + [v for _, v in hi + lo]
    add(
        5,
        max(values) - min(values),
        "max - min of 24 hourly predictions and daily tide events; approximate within-day range",
        minimum_cm=min(values),
        maximum_cm=max(values),
    )
    add(
        7,
        "24時間の推算値（詳細を開く）",
        "JMA hourly tide predictions 00:00–23:00 JST",
        hourly_values=h,
    )
    return out


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--mode", choices=["probe", "collect"], default="probe")
    p.add_argument("--days", type=int, default=7)
    o = p.parse_args()
    if not 1 <= o.days <= 30:
        p.error("days 1..30")
    if o.mode == "collect" and os.getenv("WORLD_TIDE_ENABLED") != "true":
        p.error("WORLD_TIDE_ENABLED must be true for writes")
    now = dt.datetime.now(c.UTC)
    today = now.astimezone(c.JST).date()
    days = [today + dt.timedelta(days=i) for i in range(1 - o.days, 8)]
    rid = c.sha([SOURCE, c.iso(now), o.mode])
    rows = []
    err = None
    accepted = 0
    try:
        for year in sorted({d.year for d in days}):
            data, digest, u = fetch_year(year)
            for d in days:
                if d.year == year:
                    rows.extend(records(d, data[d], now, digest, u))
        if len(rows) != len(days) * len(UNITS):
            raise ValueError("incomplete records")
        print(
            SOURCE,
            "validated records",
            len(rows),
            "metrics",
            len(UNITS),
            "date range",
            days[0],
            days[-1],
        )
        for r in rows:
            if r["local_date"] == today.isoformat():
                print(
                    r["metric_id"],
                    r["value_numeric"] if r["value_numeric"] is not None else r["value_text"],
                    r["canonical_unit"],
                )
        if o.mode == "collect":
            for i in range(0, len(rows), 100):
                batch = rows[i : i + 100]
                accepted += int(c.db_request("rpc/world500_ingest", {"p_rows": batch}))
            audit_marine_rows(rows)
    except Exception as e:
        err = type(e).__name__ + ": " + str(e)[:180]
        print(err, file=sys.stderr)
    if o.mode == "collect":
        c.db_request(
            "rpc/world500_log",
            {
                "p_run": {
                    "run_id": rid,
                    "source_id": SOURCE,
                    "start_at": c.iso(now),
                    "end_at": c.iso(dt.datetime.now(c.UTC)),
                    "status": "failed" if err else "success",
                    "accepted": accepted,
                    "error": err,
                    "adapter_version": VERSION,
                }
            },
        )
    if err:
        sys.exit(1)


if __name__ == "__main__":
    main()
