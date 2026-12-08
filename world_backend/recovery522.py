"""Manual recovery; subprocess uses original per-source write gates. DB audit reads only metadata."""

import datetime as dt, json, os, re, subprocess, sys, urllib.parse, urllib.request
from pathlib import Path
import collect as c

ROOT = Path(__file__).parent
FLAGS = {
    "extra506.py": "WORLD_EXTRA_ENABLED",
    "extra507.py": "WORLD_507_ENABLED",
    "extra508.py": "WORLD_508_ENABLED",
    "extra509.py": "WORLD_509_ENABLED",
    "extra510.py": "WORLD_510_ENABLED",
    "extra511.py": "WORLD_511_ENABLED",
    "extra513.py": "WORLD_513_ENABLED",
    "extra520.py": "WORLD_520_ENABLED",
    "tide_obs522.py": "WORLD_522_ENABLED",
}


def audit(ids):
    root = os.environ.get("WORLD_SUPABASE_URL", "").rstrip("/")
    key = os.environ.get("WORLD_SUPABASE_SECRET", "")
    if not re.fullmatch(r"https://[a-z0-9-]+\.supabase\.co", root) or not key:
        raise ValueError("DB read credentials not configured")
    h = {"apikey": key, "Accept": "application/json"}
    if not key.startswith("sb_secret_"):
        h["Authorization"] = "Bearer " + key
    today = dt.datetime.now(c.JST).date()
    start = today - dt.timedelta(days=30)
    dates = {m: set() for m in ids}
    for offset in range(0, 20000, 500):
        params = {
            "select": "metric_id,local_date",
            "metric_id": "in.(" + ",".join(ids) + ")",
            "local_date": "gte." + str(start),
            "and": "(local_date.lte." + str(today) + ")",
            "order": "record_id.asc",
            "limit": 500,
            "offset": offset,
        }
        req = urllib.request.Request(
            root + "/rest/v1/world500_records?" + urllib.parse.urlencode(params), headers=h
        )
        with c.OPENER.open(req, timeout=30) as response:
            rows = json.load(response)
        if not isinstance(rows, list):
            raise ValueError("invalid DB response")
        for r in rows:
            if r["metric_id"] in dates:
                dates[r["metric_id"]].add(r["local_date"])
        if len(rows) < 500:
            break
    else:
        raise ValueError("DB audit page cap reached; results not complete")
    for m, ds in dates.items():
        print(
            "DB",
            m,
            "today",
            str(today) in ds,
            "days in 31d",
            len(ds),
            "latest",
            max(ds, default="-"),
            flush=True,
        )


def main():
    s = os.environ["SOURCE"]
    a = os.environ["ADAPTER"]
    mode = os.environ["MODE"]
    days = int(os.environ["DAYS"])
    targets = json.loads((ROOT / "recovery522_targets.json").read_text())
    ids = [r["metric_id"] for r in targets if r["source_id"] == s and r["adapter"] == a]
    if not ids or a not in FLAGS or mode not in ("probe", "collect") or not 1 <= days <= 30:
        raise ValueError("invalid recovery request")
    if (
        mode == "collect"
        and s in ("gmo_btc510", "gmo_eth510")
        and os.getenv("WORLD_510_MARKET_ALLOWED") != "true"
    ):
        print("::warning::Market data save blocked; probe only")
        mode = "probe"
    if mode == "collect" and os.getenv(FLAGS[a]) != "true":
        print("::error::Enable " + FLAGS[a] + " before collection")
        return 1
    result = subprocess.run(
        [sys.executable, str(ROOT / a), "--mode", mode, "--days", str(days), "--source", s]
    )
    try:
        audit(ids)
    except Exception as e:
        print("::error::DB audit failed: " + str(e)[:250])
        return 1
    return result.returncode


if __name__ == "__main__":
    sys.exit(main())
