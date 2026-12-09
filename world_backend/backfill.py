"""Bounded, resumable historical jobs. No past forecast fabrication. Disabled until explicit approval."""

import argparse, datetime as dt, json, os, sys, uuid, urllib.error
from collections import Counter
import collect as c, expanded as x

HIST = ("om_archive", "om_hourly_archive", "om_cities_archive", "usgs")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--days", type=int, default=30)
    ap.add_argument("--start", type=dt.date.fromisoformat)
    ap.add_argument("--end", type=dt.date.fromisoformat)
    args = ap.parse_args()
    if not 1 <= args.days <= 365:
        ap.error("days 1-365")
    if bool(args.start) != bool(args.end):
        ap.error("both start and end required")
    if args.start and (args.end < args.start or (args.end - args.start).days >= 365):
        ap.error("range 1-365 days")
    x.install()
    enabled = set(os.environ.get("WORLD_ENABLED_SOURCES", "").split(","))
    now = dt.datetime.now(c.UTC)
    today = now.astimezone(c.JST).date()
    failed = False
    for source in HIST:
        if source not in enabled:
            continue
        try:
            cutoff = today - dt.timedelta(days=1 if source == "usgs" else 5)
            end = min(args.end or cutoff, cutoff)
            start = args.start or end - dt.timedelta(days=args.days - 1)
            if start > end:
                continue
            run = uuid.uuid4().hex
            common = {"p_source": source, "p_version": c.VERSION}
            c.db_request(
                "rpc/world502_enqueue",
                {**common, "p_start": start.isoformat(), "p_end": end.isoformat()},
            )
            jobs = json.loads(
                c.db_request("rpc/world502_claim", {**common, "p_run": run, "p_limit": 7})
            )
            if not jobs:
                continue
            days = sorted(dt.date.fromisoformat(j["local_date"]) for j in jobs)
            blocks = []
            for d in days:
                if blocks and d == blocks[-1][-1] + dt.timedelta(days=1):
                    blocks[-1].append(d)
                else:
                    blocks.append([d])
            for block in blocks:
                state = "success"
                error = None
                counts = Counter()
                try:
                    a, b = block[0], block[-1]
                    if source == "usgs":
                        rows = c.usgs(now, len(block), a, b)
                    elif source == "om_archive":
                        rows = c.weather(source, now, len(block), a, b)
                    else:
                        rows = x.run(source, now, len(block), a, b)
                    if any(r["local_date"] not in {d.isoformat() for d in block} for r in rows):
                        raise ValueError("range mismatch")
                    for i in range(0, len(rows), 100):
                        c.db_request("rpc/world500_ingest", {"p_rows": rows[i : i + 100]})
                    counts.update(r["local_date"] for r in rows)
                except Exception as e:
                    failed = True
                    state = "retry"
                    error = type(e).__name__
                    print(source, "backfill failed", error, file=sys.stderr)
                    if isinstance(e, urllib.error.HTTPError) and e.code in (400, 401, 403, 404):
                        state = "blocked"
                for d in block:
                    # Missing records are not invented; partial per-metric coverage is not a full acceptance test.
                    ds = d.isoformat()
                    st = state if state != "success" or counts[ds] else "retry"
                    err = (
                        error
                        if state != "success"
                        else None
                        if counts[ds]
                        else "NO_SAVED_VALUE_REASON_UNCONFIRMED"
                    )
                    c.db_request(
                        "rpc/world502_finish",
                        {
                            **common,
                            "p_run": run,
                            "p_date": ds,
                            "p_state": st,
                            "p_accepted": counts[ds],
                            "p_error": err,
                        },
                    )
                    print(source, ds, st, counts[ds])
        except Exception as e:
            failed = True
            print(source, "queue unavailable", type(e).__name__, file=sys.stderr)
    if failed:
        sys.exit(1)


if __name__ == "__main__":
    main()
