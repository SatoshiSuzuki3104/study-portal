"""NOAA estimated planetary Kp intervals."""

import datetime as dt
from collections import defaultdict


def parse_noaa(ctx, data, digest, url, now):
    utc = ctx.UTC
    jst = ctx.JST
    number = ctx.number
    iso = ctx.iso
    record = ctx.record
    # Reject unknown formats rather than guessing columns. Kp is an estimated index.
    if not isinstance(data, list) or not data:
        raise ValueError("Kp schema")
    if isinstance(data[0], list):
        head = data[0]
        if "time_tag" not in head or "Kp" not in head:
            raise ValueError("Kp columns changed")
        items = [
            dict(zip(head, x)) for x in data[1:] if isinstance(x, list) and len(x) == len(head)
        ]
        if len(items) != len(data) - 1:
            raise ValueError("Kp row shape")
    elif isinstance(data[0], dict):
        items = data
    else:
        raise ValueError("Kp row type")
    groups = defaultdict(dict)
    for x in items:
        t = dt.datetime.fromisoformat(x["time_tag"].replace("Z", "+00:00"))
        t = t.replace(tzinfo=utc) if t.tzinfo is None else t.astimezone(utc)
        v = float(x.get("Kp", x.get("kp_index")))
        if not number(v, 0, 9) or t.hour % 3 or t.minute or t.second:
            raise ValueError("invalid Kp or interval")
        # NOAA product tags a 3-hour UTC interval; complete intervals only. JST day aligns at UTC 15:00.
        if t + dt.timedelta(hours=3) > now:
            continue
        day = t.astimezone(jst).date()
        groups[day][iso(t)] = v
    loc = {"id": "global-kp", "name": "全球・NOAA推定Kp", "kind": "global", "timezone": "UTC"}
    out = []
    for day, vals in groups.items():
        if len(vals) > 8:
            raise ValueError("unexpected Kp intervals")
        if day < now.astimezone(jst).date() and len(vals) < 8:
            continue  # rolling window may lose old intervals; do not overwrite a complete day
        out.append(
            record(
                "noaa_swpc",
                "SW.13",
                day,
                "OBS",
                max(vals.values()),
                "Kp",
                now,
                digest,
                url,
                loc,
                "推定Kp・取得済み3時間区間の最大（確定ではない）",
                coverage={"intervals": len(vals), "expected": 8},
                extra={"interval_start_values": vals},
            )
        )
    return out


def noaa(ctx, now, days):
    fetch = ctx.fetch
    base_urls = ctx.BASE
    parse_noaa = ctx.parse_noaa
    utc = ctx.UTC
    response = fetch(base_urls["noaa_swpc"])
    return parse_noaa(*response, dt.datetime.now(utc))
