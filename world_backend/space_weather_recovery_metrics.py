"""Offline recovery-drill assessment; no production or network integration."""

import datetime as dt
import math
import re

DIGEST = re.compile(r"[0-9a-f]{64}")


def instant(value):
    if not isinstance(value, str):
        raise ValueError("timestamp must be text")
    stamp = dt.datetime.fromisoformat(value.replace("Z", "+00:00"))
    if stamp.tzinfo is None:
        raise ValueError("timestamp requires timezone")
    return stamp.astimezone(dt.timezone.utc)


def index_references(references, require_verified=False):
    indexed = {}
    for item in references:
        if not isinstance(item, dict):
            raise ValueError("reference must be an object")
        record, revision, digest = (
            item.get("record_id"),
            item.get("revision"),
            item.get("raw_hash"),
        )
        if (
            not isinstance(record, str)
            or not DIGEST.fullmatch(record)
            or type(revision) is not int
            or revision < 1
            or not isinstance(digest, str)
            or not DIGEST.fullmatch(digest)
        ):
            raise ValueError("invalid reference identity")
        key = (record, revision)
        if key in indexed:
            raise ValueError("duplicate record revision")
        indexed[key] = (
            digest,
            not require_verified or item.get("status") == "verified",
        )
    return indexed


def assess_drill(
    expected,
    restored,
    *,
    checkpoint_at,
    incident_at,
    elapsed_seconds,
    target_rpo_seconds,
    target_rto_seconds,
    checkpoint_complete=False,
    service_recovery_verified=False,
):
    """Assess a supplied checkpoint manifest and verified restore report.

    Completeness and service recovery are explicit external attestations, not
    inferred from timestamps or file-copy success. Targets are caller supplied.
    """
    checkpoint, incident = instant(checkpoint_at), instant(incident_at)
    if checkpoint > incident:
        raise ValueError("checkpoint after incident")
    for number in (elapsed_seconds, target_rpo_seconds, target_rto_seconds):
        if (
            isinstance(number, bool)
            or not isinstance(number, (int, float))
            or not math.isfinite(number)
            or number < 0
        ):
            raise ValueError("invalid duration or target")
    if type(checkpoint_complete) is not bool or type(service_recovery_verified) is not bool:
        raise ValueError("attestation must be boolean")
    required = index_references(expected)
    observed = index_references(restored, require_verified=True)
    missing = sorted(required.keys() - observed.keys())
    unexpected = sorted(observed.keys() - required.keys())
    mismatched = []
    unverified = []
    verified = 0
    for key in sorted(required.keys() & observed.keys()):
        if required[key][0] != observed[key][0]:
            mismatched.append(key)
        elif not observed[key][1]:
            unverified.append(key)
        else:
            verified += 1

    full = bool(required) and verified == len(required) and not unexpected
    checkpoint_verified = full and checkpoint_complete
    checkpoint_age = (incident - checkpoint).total_seconds()
    rpo = checkpoint_age if checkpoint_verified else None
    rto = elapsed_seconds if checkpoint_verified and service_recovery_verified else None

    def target_status(value, target):
        if value is None:
            return "not_demonstrated"
        return "met" if value <= target else "exceeded"

    return {
        "expected_references": len(required),
        "verified_references": verified,
        "reference_coverage": verified / len(required) if required else None,
        "missing": missing,
        "unexpected": unexpected,
        "digest_mismatch": mismatched,
        "unverified": unverified,
        "reference_set_verified": full,
        "checkpoint_completeness_attested": checkpoint_complete,
        "checkpoint_age_seconds": checkpoint_age,
        "verified_checkpoint_age_seconds": rpo,
        "rpo_status": target_status(rpo, target_rpo_seconds),
        "drill_elapsed_seconds": elapsed_seconds,
        "service_recovery_attested": service_recovery_verified,
        "rto_seconds": rto,
        "rto_status": target_status(rto, target_rto_seconds),
        "scope": "supplied offline evidence; not a production recovery or SLA guarantee",
    }
