"""Read-only inventory of the repository's current collector workflows.

This is a deliberately scoped scanner for the existing workflow conventions,
not a general YAML parser. GitHub Actions YAML remains authoritative for
scheduling and conditions; no workflow or database is executed.
"""

import argparse
from collections import defaultdict
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
WORKFLOWS = ROOT / ".github" / "workflows"
BACKEND = ROOT / "world_backend"


def values(text, pattern):
    return re.findall(pattern, text, re.M)


def inventory():
    data = json.loads((BACKEND / "collector_registry.json").read_text(encoding="utf-8"))
    registry = data["families"]
    direct = data["direct"]
    entries = []
    for path in sorted(WORKFLOWS.glob("world*.yml")):
        text = path.read_text(encoding="utf-8")
        names = values(text, r"^name:\s*(.+)$")
        groups = values(text, r"^\s+group:\s*([^\n]+)$")
        if len(names) != 1 or len(groups) != 1:
            raise ValueError(f"Unexpected workflow structure: {path.name}")
        crons = values(text, r"^\s*-\s*cron:\s*['\"]([^'\"]+)['\"]")
        if re.search(r"^\s+schedule:", text, re.M) and not crons:
            raise ValueError(f"Unrecognised cron format: {path.name}")
        gates = values(text, r"^\s{4}if:\s*(.+)$")
        sources = values(text, r"^\s{8}source:\s*\[([^\]]+)\]")
        matrix_sources = [s.strip() for group in sources for s in group.split(",")]
        recovery_sources = values(text, r"\{adapter:\s*[^,]+,\s*source:\s*([^,]+),")
        runners = values(text, r"collector_runner\.py\s+(\d+)\s+collect")
        scripts = set(values(text, r"python3\s+world_backend/([\w]+\.py)"))
        for family in runners:
            config = registry[family]
            if config["workflow"] != path.name:
                raise ValueError(f"Registry workflow mismatch: {family}")
            scripts.add(config["adapter"])
        direct_adapters = values(text, r"collector_runner\.py\s+direct\s+([\w]+\.py)")
        if path.name in direct and direct_adapters != [direct[path.name]]:
            raise ValueError(f"Direct runner mismatch: {path.name}")
        scripts.update(direct_adapters)
        scripts.discard("collector_runner.py")
        for script in scripts:
            if not (BACKEND / script).is_file():
                raise ValueError(f"Missing adapter: {path.name}: {script}")
        entries.append(
            {
                "workflow": path.name,
                "name": names[0],
                "cron_utc": crons,
                "manual_dispatch": bool(re.search(r"^\s+workflow_dispatch:", text, re.M)),
                "concurrency_group": groups[0].strip(),
                "job_conditions": gates,
                "variable_names": sorted(set(values(text, r"\bvars\.(WORLD_[A-Z0-9_]+)\b"))),
                "matrix_sources": matrix_sources + recovery_sources,
                "adapters": sorted(scripts),
                "runner_families": runners,
                "direct_adapters": direct_adapters,
                "timeout_minutes": [int(x) for x in values(text, r"^\s+timeout-minutes:\s*(\d+)")],
            }
        )
    if set(direct) != {e["workflow"] for e in entries if e["direct_adapters"]}:
        raise ValueError("Direct workflow registry mismatch")
    for family, config in registry.items():
        path = WORKFLOWS / config["workflow"]
        for key in ("adapter", "test"):
            if not (BACKEND / config[key]).is_file():
                raise ValueError(f"Missing registry {key}: {family}")
        if not any(family in e["runner_families"] for e in entries):
            raise ValueError(f"Unused runner registry family: {family}")
        text = path.read_text(encoding="utf-8")
        if f"collector_runner.py {family} test" not in text:
            raise ValueError(f"Missing runner regression step: {family}")
        if config["window"].upper() + ":" not in text:
            raise ValueError(f"Missing runner window: {family}")
    return entries


def risks(entries):
    groups, crons = defaultdict(list), defaultdict(list)
    for entry in entries:
        groups[entry["concurrency_group"]].append(entry["workflow"])
        for cron in entry["cron_utc"]:
            crons[cron].append(entry["workflow"])
    return {
        "shared_concurrency_groups": {k: v for k, v in groups.items() if len(v) > 1},
        "identical_crons": {k: v for k, v in crons.items() if len(v) > 1},
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--json", action="store_true", help="Print the full inventory")
    args = parser.parse_args()
    entries = inventory()
    report = {
        "workflow_count": len(entries),
        "scheduled_count": sum(bool(e["cron_utc"]) for e in entries),
        "shared_runner_count": sum(
            bool(e["runner_families"] or e["direct_adapters"]) for e in entries
        ),
        "risks": risks(entries),
        "workflows": entries,
    }
    if args.json:
        print(json.dumps(report, ensure_ascii=False, indent=2))
    else:
        print(
            f"Collector workflows: {report['workflow_count']}; scheduled: {report['scheduled_count']}; shared runner: {report['shared_runner_count']}"
        )
        print(json.dumps(report["risks"], ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
