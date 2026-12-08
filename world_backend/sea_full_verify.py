"""Run the existing approved marine collectors and check explicit readback evidence.

No new scheduled collection, no direct database writes in this verifier.
"""

import argparse
import json
import os
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
BACKEND = ROOT / "world_backend"
PREFIX = "SEA_READBACK_RESULT "
# Source, existing adapter, existing write gate, window arguments.
ROUTES = {
    "jma_tide": ("tide505.py", "WORLD_TIDE_ENABLED", ["--days", "7"]),
    "tide_phase510": ("extra510.py", "WORLD_510_ENABLED", ["--days", "14"]),
    "jma_tide_obs522": ("tide_obs522.py", "WORLD_522_ENABLED", ["--days", "31"]),
    "om_marine": ("collect.py", "WORLD_ENABLED_SOURCES", ["--days", "3"]),
    "om_extra_marine": ("extra506.py", "WORLD_EXTRA_ENABLED", ["--days", "7"]),
    "jma_kii_sst": ("sea_sst.py", "WORLD_SEA_ENABLED", ["--days", "31"]),
    "osaka_pref_sea_water": ("sea_water.py", "WORLD_SEA_ENABLED", []),
    "om_wave513": ("extra513.py", "WORLD_513_ENABLED", ["--days", "7"]),
    "pacioos_ww3_kii": ("sea_wave.py", "WORLD_SEA_ENABLED", []),
    "cpc_nino515": ("extra515.py", "WORLD_515_ENABLED", ["--periods", "12"]),
    "marine_osaka521": ("extra521.py", "WORLD_521_ENABLED", ["--days", "7"]),
    "marine_kii521": ("extra521.py", "WORLD_521_ENABLED", ["--days", "7"]),
}


def expected_metrics():
    catalog = json.loads((ROOT / "world500_catalog.json").read_text(encoding="utf-8"))
    metrics = {source: set() for source in ROUTES}
    for item in catalog["metrics"]:
        if item["category"] == "SEA":
            metrics[item["candidate_source"]].add(item["id"])
    if set().union(*metrics.values()) != {f"SEA.{n:02d}" for n in range(1, 57)}:
        raise ValueError("marine catalog coverage mismatch")
    return metrics


def resolve_flag(name, env, aliases):
    canonical = aliases.get(name, {}).get("canonical")
    old = env.get(name, "")
    new = env.get(canonical, "") if canonical else ""
    if old and new and old != new:
        raise ValueError("configuration aliases disagree: " + name)
    return new or old


def command(source, env):
    adapter, flag, args = ROUTES[source]
    aliases = json.loads((BACKEND / "collector_registry.json").read_text())["setting_aliases"]
    if env.get("GITHUB_REF") != "refs/heads/main":
        raise ValueError("live verification is restricted to main")
    if source == "tide_phase510":
        resolve_flag("WORLD_510_MARKET_ALLOWED", env, aliases)
    if source == "pacioos_ww3_kii":
        resolve_flag("WORLD_522_ENABLED", env, aliases)
    value = resolve_flag(flag, env, aliases)
    if flag == "WORLD_ENABLED_SOURCES":
        if source not in {s.strip() for s in value.split(",")}:
            raise ValueError("collection not enabled for " + source)
    elif value != "true":
        raise ValueError("collection not enabled: " + flag)
    env = {**env, flag: value, "WORLD_SCHEDULED": "false"}
    argv = [sys.executable, str(BACKEND / adapter), "--mode", "collect", *args]
    if adapter == "collect.py":
        argv.extend(["--sources", source])
    elif adapter.startswith("extra"):
        argv.extend(["--source", source])
    return argv, env


def evidence(source, output, returncode, expected):
    counts = {}
    for line in output.splitlines():
        if not line.startswith(PREFIX):
            continue
        item = json.loads(line[len(PREFIX) :])
        if item["source"] != source:
            raise ValueError("unexpected readback source")
        for metric, count in item["metrics"].items():
            if (
                metric in counts
                or not metric.startswith("SEA.")
                or type(count) is not int
                or count < 1
            ):
                raise ValueError("invalid or duplicate readback evidence")
            counts[metric] = count
    verified = sorted(expected.intersection(counts)) if returncode == 0 else []
    return {
        "source": source,
        "expected": sorted(expected),
        "verified": verified,
        "counts": {metric: counts[metric] for metric in verified},
        "missing": sorted(expected.difference(verified)),
        "status": "pass" if set(verified) == expected else "incomplete",
    }


def run(source, expected):
    argv, env = command(source, os.environ)
    result = subprocess.run(
        argv,
        env=env,
        cwd=ROOT,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT,
        text=True,
        timeout=420,
        check=False,
    )
    print(result.stdout)
    return evidence(source, result.stdout, result.returncode, expected)


def report(directory):
    routes = expected_metrics()
    verified = set()
    records = 0
    for source, expected in routes.items():
        path = Path(directory) / f"sea_verify_{source}.json"
        result = json.loads(path.read_text()) if path.exists() else {}
        good = set(result.get("verified", [])) & expected
        verified.update(good)
        records += sum(result.get("counts", {}).get(mid, 0) for mid in good)
        print(source, len(good), "/", len(expected), "missing", sorted(expected - good))
    print("LIVE MARINE READBACK:", len(verified), "/ 56; verified records:", records)
    print("UNVERIFIED:", sorted(set().union(*routes.values()) - verified))
    return len(verified) == 56


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", choices=[*ROUTES, "report"])
    parser.add_argument("--directory", default=".")
    args = parser.parse_args()
    if args.source == "report":
        return 0 if report(args.directory) else 1
    expected = expected_metrics()[args.source]
    try:
        result = run(args.source, expected)
    except (ValueError, subprocess.TimeoutExpired) as exc:
        print("Verification incomplete:", type(exc).__name__, str(exc))
        result = evidence(args.source, "", 1, expected)
    path = Path(args.directory) / f"sea_verify_{args.source}.json"
    path.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print("SOURCE COVERAGE", args.source, len(result["verified"]), "/", len(expected))
    return 0 if result["status"] == "pass" else 1


if __name__ == "__main__":
    sys.exit(main())
