"""Bounded read-only triage using the existing recovery530 allowlist."""

import argparse
from collections import Counter
import datetime as dt
import json
import os
from pathlib import Path
import subprocess
import sys

from nexus_core import JST

ROOT = Path(__file__).resolve().parent
MAX_PROBES = 2
PROBE_TIMEOUT = 90
REVIEW = {"partial", "failed", "no_log", "unknown", "query_error"}


def plan(report, targets):
    now = dt.datetime.fromisoformat(report["checked_at"])
    if now.tzinfo is None:
        raise ValueError("audit timestamp has no timezone")
    families = {source: family for family, sources in targets.items() for source in sources}
    rows = report["sources"]
    if len({row["source_id"] for row in rows}) != len(rows):
        raise ValueError("duplicate source IDs")
    blocked = bool(report["catalog_consistency"]["issues"]) or any(
        row["status"] == "query_error" for row in rows
    )
    items = []
    for row in sorted(rows, key=lambda item: item["source_id"]):
        source = row["source_id"]
        status = row["status"]
        diagnostics = row.get("diagnostics") or {}
        zero_success = status == "success" and diagnostics.get("state") == "success_zero"
        if status not in REVIEW and not zero_success:
            continue
        family = families.get(source)
        if blocked:
            action = "audit_unconfirmed"
        elif status in {"no_log", "unknown", "query_error"}:
            action = "investigate_configuration_or_evidence"
        elif zero_success:
            action = "investigate_zero_acceptance"
        elif set(diagnostics.get("signals", [])) & {
            "http_rate_limit",
            "http_access",
            "license_hold",
            "provider_dates_unavailable",
        }:
            action = "defer_pending_provider_review"
        elif family is None:
            action = "no_reviewed_probe_route"
        else:
            action = "probe_candidate"
        items.append(
            {
                "source_id": source,
                "status": status,
                "family": family,
                "action": action,
                "hours_since_accepted": row.get("hours_since_accepted"),
            }
        )
    candidates = [item for item in items if item["action"] == "probe_candidate"]
    if candidates:
        offset = (now.astimezone(JST).date().toordinal() * MAX_PROBES) % len(candidates)
        rotated = candidates[offset:] + candidates[:offset]
        for item in rotated[:MAX_PROBES]:
            item["action"] = "selected_for_readonly_probe"
    return {
        "checked_at": now.isoformat(),
        "scope": "recovery triage only; no publication deadline or saved-value proof",
        "blocked": blocked,
        "items": items,
    }


def probe(item, targets, runner=subprocess.run):
    family, source = item["family"], item["source_id"]
    if item["action"] != "selected_for_readonly_probe" or source not in targets.get(family, ()):
        raise ValueError("not an allowlisted probe")
    if family not in {"516", "518", "519", "520", "521"}:
        raise ValueError("unreviewed adapter family")
    window = "--periods" if family in {"516", "518", "519"} else "--days"
    # No DB credentials, collection gates or GitHub tokens are inherited.
    env = {
        key: os.environ[key]
        for key in ("PATH", "HOME", "LANG", "LC_ALL", "SSL_CERT_FILE", "SSL_CERT_DIR")
        if key in os.environ
    }
    env["PYTHONIOENCODING"] = "utf-8"
    args = [
        sys.executable,
        str(ROOT / ("extra" + family + ".py")),
        "--mode",
        "probe",
        "--source",
        source,
        window,
        "1" if window == "--periods" else "3",
    ]
    try:
        result = runner(
            args, env=env, capture_output=True, text=True, timeout=PROBE_TIMEOUT, check=False
        )
    except subprocess.TimeoutExpired:
        return {"outcome": "probe_timeout"}
    except OSError:
        return {"outcome": "probe_start_error"}
    warnings = sum(line.startswith("::warning::") for line in result.stdout.splitlines())
    if result.returncode:
        outcome = "probe_nonzero"
    elif warnings:
        outcome = "probe_returned_with_warnings"
    else:
        outcome = "probe_returned_without_reported_warning"
    return {"outcome": outcome, "exit_code": result.returncode, "warning_count": warnings}


def main():
    from recovery530 import TARGETS

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--audit", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--probe", action="store_true")
    args = parser.parse_args()
    report = json.loads(args.audit.read_text(encoding="utf-8"))
    result = plan(report, TARGETS)
    for item in result["items"]:
        if item["action"] == "selected_for_readonly_probe":
            item["probe"] = probe(item, TARGETS) if args.probe else {"outcome": "plan_only"}
    args.output.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    print("triage actions:", dict(Counter(item["action"] for item in result["items"])))
    for item in result["items"]:
        print(item["source_id"], item["action"], item.get("probe", {}).get("outcome", "-"))
    if result["blocked"]:
        print("::warning::Recovery triage blocked by unconfirmed audit.")


if __name__ == "__main__":
    main()
