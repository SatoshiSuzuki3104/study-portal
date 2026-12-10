"""Descriptive incident statistics without assuming complete monitoring coverage."""

from collections import defaultdict
import datetime as dt
import statistics

from world_recovery_history_metrics import summarize, timestamp


def analyze(incidents, as_of):
    incidents = list(incidents)
    overall = summarize(incidents, as_of)
    causes = defaultdict(list)
    streams = defaultdict(list)
    monthly = defaultdict(list)
    for item in incidents:
        source = item["source_id"]
        cause = item["cause"]
        if not isinstance(source, str) or not source.strip():
            raise ValueError("source required")
        if not isinstance(cause, str) or not cause.strip():
            raise ValueError("cause required")
        causes[cause].append(item)
        streams[(source, cause)].append(item)
        month = timestamp(item["detected_at"]).astimezone(dt.timezone.utc).strftime("%Y-%m")
        monthly[month].append(item)

    recurrence = []
    for (source, cause), rows in sorted(streams.items()):
        ordered = sorted(rows, key=lambda item: timestamp(item["detected_at"]))
        gaps = []
        verified_predecessors = 0
        recurrence_gaps = []
        for previous, current in zip(ordered, ordered[1:]):
            later = timestamp(current["detected_at"])
            earlier = timestamp(previous["detected_at"])
            gaps.append((later - earlier).total_seconds() / 3600)
            if previous.get("verified_at") is not None:
                restored = timestamp(previous["verified_at"])
                if restored < later:
                    verified_predecessors += 1
                    recurrence_gaps.append((later - restored).total_seconds() / 3600)
        recurrence.append(
            {
                "source_id": source,
                "cause": cause,
                "incident_count": len(rows),
                "detection_interval_count": len(gaps),
                "mean_detection_interval_hours": statistics.mean(gaps) if gaps else None,
                "observed_post_verification_repeat_count": verified_predecessors,
                "mean_post_verification_repeat_hours": (
                    statistics.mean(recurrence_gaps) if recurrence_gaps else None
                ),
            }
        )
    return {
        "overall": overall,
        "by_cause": {key: summarize(rows, as_of) for key, rows in sorted(causes.items())},
        "by_detection_month_utc": {
            key: summarize(rows, as_of) for key, rows in sorted(monthly.items())
        },
        "source_cause_intervals": recurrence,
        "coverage_verified": False,
        "recurrence_probability": None,
        "availability": None,
        "mtbf_hours": None,
        "scope": "observed incident records only; absent months are not zero incidents",
    }
