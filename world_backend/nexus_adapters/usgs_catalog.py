"""USGS catalog validation, count verification and bounded retrieval."""

import datetime as dt
import sys
from collections import defaultdict


class USGSIncomplete(ValueError):  # noqa: N818 - legacy exception name in run logs
    pass


def parse_usgs(ctx, data, digest, url, now, start, end, *, external_count=None):
    number = ctx.number
    utc = ctx.UTC
    jst = ctx.JST
    span = ctx.span
    iso = ctx.iso
    record = ctx.record
    if not isinstance(data, dict):
        raise USGSIncomplete("USGS response is not an object")
    f = data.get("features")
    meta = data.get("metadata", {})
    if data.get("type") != "FeatureCollection":
        raise USGSIncomplete("USGS unexpected response type " + repr(data.get("type"))[:60])
    if not isinstance(f, list):
        raise USGSIncomplete("USGS features is not a list")
    if not isinstance(meta, dict):
        raise USGSIncomplete("USGS metadata is not an object")
    count = meta.get("count")
    if count is None and external_count is not None:
        count = external_count
    if type(count) is not int or count != len(f):
        raise USGSIncomplete(
            "USGS count mismatch: metadata.count=" + repr(count)[:40] + ", features=" + str(len(f))
        )
    if len(f) >= 20000:
        raise USGSIncomplete("USGS result reached 20000-event limit")
    buckets = defaultdict(list)
    seen = set()
    for x in f:
        p = x.get("properties", {})
        g = x.get("geometry", {})
        coords = g.get("coordinates")
        eid = x.get("id")
        if (
            not eid
            or eid in seen
            or not number(p.get("mag"), 4.5, 10.5)
            or not number(p.get("time"), 0, 1e14)
            or g.get("type") != "Point"
            or not isinstance(coords, list)
            or len(coords) != 3
            or not number(coords[2], -20, 800)
        ):
            raise ValueError("invalid USGS event")
        seen.add(eid)
        t = dt.datetime.fromtimestamp(p["time"] / 1000, utc).astimezone(jst)
        day = t.date()
        if start <= day <= end and t <= now:
            buckets[day].append((p, coords, eid))
    out = []
    loc = {"id": "world", "name": "全球・USGS M4.5以上", "kind": "global", "timezone": "Asia/Tokyo"}
    for i in range((end - start).days + 1):
        day = start + dt.timedelta(days=i)
        es = buckets[day]
        a, b = span(day)
        covered = min(now, b) - a
        if covered.total_seconds() < 0:
            continue
        cov = {"through": iso(min(now, b)), "events": len(es), "complete_time_window": now >= b}
        quality = "USGSカタログ速報・後日訂正あり（当日途中を含む）"
        out.append(
            record(
                "usgs",
                "EQ.01",
                day,
                "OBS",
                len(es),
                "件",
                now,
                digest,
                url,
                loc,
                quality,
                coverage=cov,
                extra={"threshold": "M >= 4.5", "event_ids": [x[2] for x in es]},
            )
        )
        if es:
            p, c, e = max(es, key=lambda x: (x[0]["mag"], x[2]))
            extra = {
                "event_id": e,
                "event_url": p.get("url"),
                "magnitude": p["mag"],
                "depth_km": c[2],
                "longitude": c[0],
                "latitude": c[1],
                "time_utc": iso(dt.datetime.fromtimestamp(p["time"] / 1000, utc)),
            }
            for m, v, u in [
                ("EQ.05", p["mag"], "M"),
                ("EQ.08", c[2], "km"),
                ("EQ.09", p.get("place") or "地名未提供", "地名"),
            ]:
                out.append(
                    record(
                        "usgs",
                        m,
                        day,
                        "OBS",
                        v,
                        u,
                        now,
                        digest,
                        url,
                        loc,
                        quality,
                        coverage=cov,
                        extra=extra,
                    )
                )
        else:
            for m, u in [("EQ.05", "M"), ("EQ.08", "km"), ("EQ.09", "地名")]:
                r = record(
                    "usgs",
                    m,
                    day,
                    "OBS",
                    "該当なし",
                    u,
                    now,
                    digest,
                    url,
                    loc,
                    quality,
                    coverage=cov,
                )
                r["status"] = "NOT_APPLICABLE"
                out.append(r)
    return out


def usgs(ctx, now, days, start_override=None, end_override=None):
    jst = ctx.JST
    span = ctx.span
    iso = ctx.iso
    utc = ctx.UTC
    fetch = ctx.fetch
    base_urls = ctx.BASE
    count_endpoint = ctx.USGS_COUNT
    parse_usgs = ctx.parse_usgs
    adapter_version = ctx.USGS_VERSION
    end = now.astimezone(jst).date()
    start = end - dt.timedelta(days=days - 1)
    if start_override is not None:
        if end_override is None or end_override > end or start_override > end_override:
            raise ValueError("invalid USGS range")
        start, end = start_override, end_override

    def query(lo, hi):
        a, _ = span(lo)
        _, b = span(hi)
        # USGS timestamps are milliseconds. Exclude the next day's midnight.
        last = min(now, b - dt.timedelta(milliseconds=1))
        if last < a:
            return []
        params = {
            "format": "geojson",
            "starttime": iso(a),
            "endtime": last.astimezone(utc)
            .isoformat(timespec="milliseconds")
            .replace("+00:00", "Z"),
            "minmagnitude": 4.5,
            "limit": 20000,
            "eventtype": "earthquake",
        }
        try:
            response = fetch(base_urls["usgs"], params)
            data = response[0]
            count_proof = None
            if (
                isinstance(data, dict)
                and data.get("type") == "FeatureCollection"
                and isinstance(data.get("features"), list)
                and isinstance(data.get("metadata", {}), dict)
                and data.get("metadata", {}).get("count") is None
            ):
                # The catalog may omit metadata.count. Check the official independent count
                # endpoint with exactly the same filters, without the query's result limit.
                count_params = {k: v for k, v in params.items() if k not in ("format", "limit")}
                expected, count_hash, count_url = fetch(count_endpoint, count_params)
                if type(expected) is not int or expected < 0:
                    raise USGSIncomplete("USGS count endpoint returned an invalid count")
                actual = len(data["features"])
                print(
                    "usgs count endpoint "
                    + str(lo)
                    + ".."
                    + str(hi)
                    + ": expected="
                    + str(expected)
                    + ", features="
                    + str(actual)
                )
                if expected != actual:
                    raise USGSIncomplete(
                        "USGS independent count mismatch: expected="
                        + str(expected)
                        + ", features="
                        + str(actual)
                    )
                count_proof = {
                    "method": "independent_count",
                    "count": expected,
                    "source_url": count_url,
                    "raw_hash": count_hash,
                }
            rows = parse_usgs(
                *response, now, lo, hi, external_count=count_proof["count"] if count_proof else None
            )
        except USGSIncomplete as e:
            print("usgs validation " + str(lo) + ".." + str(hi) + ": " + str(e), file=sys.stderr)
            if lo >= hi:
                raise
            mid = lo + (hi - lo) // 2
            return query(lo, mid) + query(mid + dt.timedelta(days=1), hi)
        for r in rows:
            r["fetched_at"] = iso(dt.datetime.now(utc))
            r["adapter_version"] = adapter_version
            r["extra"]["event_type"] = "earthquake"
            r["extra"]["count_verification"] = count_proof or {
                "method": "metadata.count",
                "count": response[0]["metadata"]["count"],
            }
        return rows

    # Bound query size for backfills. No results are sent to DB until all ranges validate.
    rows = []
    lo = start
    while lo <= end:
        hi = min(end, lo + dt.timedelta(days=6))
        rows.extend(query(lo, hi))
        lo = hi + dt.timedelta(days=1)
    return rows
