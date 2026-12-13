"""JMA Osaka tide observation provisional fixed-width products. No inferred datum conversions."""

import argparse, datetime as dt, hashlib, os, statistics, sys, urllib.request
import collect as c
from sea_readback import readback

SOURCE = "jma_tide_obs522"
VERSION = "5.2.2-sea-fix1"
DOC = "https://www.data.jma.go.jp/kaiyou/db/tide/sokuho/format.html"
STATION = "OS"
LOC = {
    "id": "jma-tide-observed:OS",
    "name": "気象庁 大阪検潮所（OS）",
    "kind": "station",
    "latitude": 34.65,
    "longitude": 135 + 26 / 60,
    "timezone": "Asia/Tokyo",
}


def parse(text, year, month, product):
    if product not in ("z_hry", "dep"):
        raise ValueError("unknown JMA tide product")
    width = 3 if product == "z_hry" else 4
    n = 24 * width
    yw = 2 if width == 3 else 4
    size = n + yw + 6
    out = {}
    for line in text.splitlines():
        if not line.strip():
            continue
        if len(line) != size or line[-2:] != STATION:
            raise ValueError("JMA fixed-width length/station mismatch")
        if (
            int(line[n : n + yw]) != (year % 100 if yw == 2 else year)
            or int(line[n + yw : n + yw + 2]) != month
        ):
            raise ValueError("JMA year/month mismatch")
        day = dt.date(year, month, int(line[n + yw + 2 : n + yw + 4]))
        values = []
        for i in range(0, n, width):
            v = line[i : i + width].strip()
            v = int(v) if v else None
            if v is not None and not -999 <= v <= 999:
                raise ValueError("JMA tide outside permitted range")
            values.append(v)
        if day in out:
            raise ValueError("duplicate date")
        out[day] = values
    if not out:
        raise ValueError("empty tide product")
    return out


def fetch(year, month, product):
    ym = f"{year:04}{month:02}"
    filename = f"{'z_dep' if product == 'dep' else product}{ym}OS.txt"
    errors = []
    for prefix in (
        "https://www.data.jma.go.jp/kaiyou/data/db/tide/sokuho/",
        "https://www.data.jma.go.jp/gmd/kaiyou/data/db/tide/sokuho/",
    ):
        url = prefix + ym + "/" + filename
        try:
            with c.OPENER.open(
                urllib.request.Request(
                    url,
                    headers={"User-Agent": "StudyPortal-WorldLog/5.2.2", "Accept": "text/plain"},
                ),
                timeout=20,
            ) as r:
                raw = r.read(100001)
                if r.status != 200 or len(raw) > 100000:
                    raise ValueError("HTTP/size")
            return (
                parse(raw.decode("ascii"), year, month, product),
                hashlib.sha256(raw).hexdigest(),
                url,
            )
        except Exception as e:
            errors.append(c.public_error_code(e))
    raise ValueError("; ".join(errors))


def records(day, values, product, now, digest, url):
    good = [v for v in values if v is not None]
    if not good:
        return []
    c.DOC[SOURCE] = DOC
    c.ATTR[SOURCE] = "気象庁 潮汐観測資料（大阪OS速報値）"
    datum = "大阪OS観測基準面" if product == "z_hry" else "気象庁公表の天文潮位からの偏差"
    # Partial data remain text, never a numeric daily mean with incomplete coverage.
    val = (
        round(statistics.mean(good), 3) if len(good) == 24 else f"時別値 {len(good)}/24（詳細参照）"
    )
    r = c.record(
        SOURCE,
        "SEA.08" if product == "z_hry" else "SEA.09",
        day,
        "OBS",
        val,
        "cm",
        now,
        digest,
        url,
        {**LOC, "datum": datum},
        "気象庁速報値・確定値ではない",
        coverage={
            "valid_samples": len(good),
            "expected_samples": 24,
            "complete_time_window": len(good) == 24,
        },
        extra={
            "hourly_values": values,
            "formula": "原典毎時値、全24値が揃う場合のみ代表日平均",
            "datum": datum,
        },
    )
    r["adapter_version"] = VERSION
    return [r]


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--mode", choices=["probe", "collect"], default="probe")
    p.add_argument("--days", type=int, default=30)
    p.add_argument("--source", choices=[SOURCE], default=SOURCE)
    a = p.parse_args()
    if not 1 <= a.days <= 31:
        p.error("days 1..31")
    if a.mode == "collect" and os.getenv("WORLD_522_ENABLED") != "true":
        p.error("WORLD_522_ENABLED required")
    now = dt.datetime.now(c.UTC)
    end = now.astimezone(c.JST).date() - dt.timedelta(days=1)
    start = end - dt.timedelta(days=a.days - 1)
    rows = []
    errors = []
    for y, m in sorted(
        {(d.year, d.month) for d in (start + dt.timedelta(days=i) for i in range(a.days))}
    ):
        for product in ("z_hry", "dep"):
            try:
                data, digest, url = fetch(y, m, product)
                for d, values in data.items():
                    if start <= d <= end:
                        rows.extend(records(d, values, product, now, digest, url))
            except Exception as e:
                errors.append(f"{y}-{m:02} {product}: {c.public_error_code(e)}")
    for e in errors:
        print("::warning::" + e)
    for m in ("SEA.08", "SEA.09"):
        rs = [r for r in rows if r["metric_id"] == m]
        print(m, len(rs), "days", max((r["local_date"] for r in rs), default="-"))
    if a.mode == "collect":
        accepted = 0
        db_error = None
        try:
            for i in range(0, len(rows), 100):
                batch = rows[i : i + 100]
                accepted += int(c.db_request("rpc/world500_ingest", {"p_rows": batch}))
            print("DB readback verified", readback(rows))
            print("DB accepted", accepted)
        except Exception as e:
            db_error = c.public_error_code(e)
            raise
        finally:
            incomplete = any(not r["coverage"]["complete_time_window"] for r in rows)
            partial = bool(errors) or len(rows) != 2 * a.days or incomplete
            status = "failed" if db_error or not rows else "partial" if partial else "success"
            c.db_request(
                "rpc/world500_log",
                {
                    "p_run": {
                        "run_id": c.sha([SOURCE, c.iso(now), a.mode]),
                        "source_id": SOURCE,
                        "start_at": c.iso(now),
                        "end_at": c.iso(dt.datetime.now(c.UTC)),
                        "status": status,
                        "accepted": accepted,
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
        sys.exit(1)


if __name__ == "__main__":
    c.run_public_cli(main)
