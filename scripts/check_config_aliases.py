"""Audit repository variable aliases without reading configuration values."""

import argparse
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
REGISTRY = ROOT / "world_backend" / "collector_registry.json"
WORKFLOWS = ROOT / ".github" / "workflows"
REF = re.compile(r"\bvars\.([A-Z][A-Z0-9_]+)\b")
NUMBERED = re.compile(r"WORLD_?\d{3}_[A-Z0-9_]+")
CANONICAL = re.compile(r"NEXUS_[A-Z][A-Z0-9_]+")
PREFIXES = ("NEXUS_COLLECT_", "NEXUS_BACKFILL_", "NEXUS_MARKET_")


def load_aliases():
    aliases = json.loads(REGISTRY.read_text(encoding="utf-8"))["setting_aliases"]
    names = set()
    for old, rule in aliases.items():
        name = rule["canonical"]
        if not CANONICAL.fullmatch(name) or name in names or name == old:
            raise ValueError(f"Invalid or duplicate canonical name: {name}")
        if rule["kind"] != "boolean" or not rule["purpose"]:
            raise ValueError(f"Invalid alias policy: {old}")
        if rule["default"] != "disabled" or rule["stage"] != "compatibility":
            raise ValueError(f"Unexpected migration stage: {old}")
        names.add(name)
    return aliases


def resolve_value(old_value, new_value):
    """Model string semantics of the Actions expressions."""
    if old_value and new_value and old_value.lower() != new_value.lower():
        raise ValueError("Conflicting configuration aliases")
    return new_value or old_value


def expressions(old, new):
    alias = f"(vars.{new} || vars.{old})"
    conflict = f"(vars.{new} != '' && vars.{old} != '' && vars.{new} != vars.{old})"
    return alias, conflict


def audit_workflow(text, aliases):
    refs = set(REF.findall(text))
    known = set(aliases) | {rule["canonical"] for rule in aliases.values()}
    for name in refs:
        if (NUMBERED.fullmatch(name) or name.startswith(PREFIXES)) and name not in known:
            raise ValueError(f"Unregistered repository variable: {name}")
    used = [
        (old, rule["canonical"])
        for old, rule in aliases.items()
        if old in refs or rule["canonical"] in refs
    ]
    if not used:
        return []
    residual = text
    terms = []
    for old, new in used:
        alias, conflict = expressions(old, new)
        if alias not in text:
            raise ValueError(f"Missing compatibility expression: {old}")
        terms.append(conflict)
        residual = residual.replace(alias, "").replace(conflict, "")
    if set(REF.findall(residual)) & known:
        raise ValueError("Bare migrated variable reference bypasses compatibility")
    combined = " || ".join(terms)
    jobs = text.split("\njobs:\n", 1)
    if len(jobs) != 2:
        raise ValueError("Missing jobs")
    blocks = re.split(r"(?=^  [\w-]+:\n)", jobs[1], flags=re.M)
    guard_seen = False
    for block in filter(None, blocks):
        name = block.splitlines()[0].strip().rstrip(":")
        if name == "configuration-conflict":
            guard_seen = True
            expected = "    if: ${{ " + combined + " }}"
            if expected not in block or "exit 1" not in block:
                raise ValueError("Missing conflict rejection")
        else:
            expected = "    if: ${{ !(" + combined + ")"
            if expected not in block:
                raise ValueError(f"Missing conflict protection: {name}")
    if not guard_seen:
        raise ValueError("Missing configuration-conflict job")
    return [old for old, _ in used]


def inventory():
    aliases = load_aliases()
    usages = {old: [] for old in aliases}
    for path in sorted(WORKFLOWS.glob("*.y*ml")):
        try:
            used = audit_workflow(path.read_text(encoding="utf-8"), aliases)
        except ValueError as exc:
            raise ValueError(f"{path.name}: {exc}") from exc
        for old in used:
            usages[old].append(path.name)
    for old, paths in usages.items():
        if not paths:
            raise ValueError(f"Unused alias: {old}")
    return [{"legacy": old, **rule, "workflows": usages[old]} for old, rule in aliases.items()]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args()
    result = inventory()
    if args.json:
        print(json.dumps(result, ensure_ascii=False, indent=2))
    else:
        count = len({path for row in result for path in row["workflows"]})
        print(f"Configuration aliases: {len(result)}; protected workflows: {count}")


if __name__ == "__main__":
    main()
