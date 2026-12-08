"""Summarize explicitly verified recovery incidents, not probe outcomes."""

import datetime as dt
import statistics


def timestamp(value):
    parsed = dt.datetime.fromisoformat(value)
    if parsed.tzinfo is None:
        raise ValueError("timezone required")
    return parsed


def summarize(incidents, as_of):
    cutoff = timestamp(as_of)
    seen = set()
    durations = []
    open_ages = []
    for item in incidents:
        incident_id = item["incident_id"]
        if not isinstance(incident_id, str) or not incident_id or incident_id in seen:
            raise ValueError("invalid or duplicate incident ID")
        seen.add(incident_id)
        detected = timestamp(item["detected_at"])
        if detected > cutoff:
            raise ValueError("future detection")
        verified = item.get("verified_at")
        if verified is None:
            open_ages.append((cutoff - detected).total_seconds() / 3600)
            continue
        if item.get("verification") != "saved_value_verified":
            raise ValueError("recovery requires saved-value evidence")
        evidence = item.get("evidence_id")
        if not isinstance(evidence, str) or not evidence.strip():
            raise ValueError("verification evidence required")
        restored = timestamp(verified)
        if not detected <= restored <= cutoff:
            raise ValueError("invalid recovery timestamp")
        durations.append((restored - detected).total_seconds() / 3600)
    total = len(seen)
    return {
        "as_of": cutoff.isoformat(),
        "incident_count": total,
        "verified_recovery_count": len(durations),
        "unresolved_count": len(open_ages),
        "verified_recovery_fraction": len(durations) / total if total else None,
        "mean_detection_to_verification_hours": (
            statistics.mean(durations) if durations else None
        ),
        "median_detection_to_verification_hours": (
            statistics.median(durations) if durations else None
        ),
        "oldest_unresolved_hours": max(open_ages) if open_ages else None,
        "scope": "supplied incident evidence; not uptime or true failure onset",
    }
