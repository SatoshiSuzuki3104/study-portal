"""Conservative daily air forecast evaluation; never pair unverified locations."""

import datetime as dt
import math

METRICS = ("AIR.01", "AIR.04", "AIR.07", "AIR.08")
# A reviewed station/grid pair must explicitly approve spatial representativeness
# and daily aggregation compatibility. Empty until verified against source metadata.
APPROVED_PAIRS = ()


def timestamp(value):
    if not isinstance(value, str):
        return None
    try:
        value = dt.datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return None
    return value if value.tzinfo else None


def candidate(row):
    """Return only complete daily concentration series with a traceable snapshot."""
    p = row.get("payload") or {}
    if row.get("metric_id") not in METRICS:
        return None, "unsupported_metric"
    if row.get("data_type") not in ("OBS", "FCST"):
        return None, "unsupported_kind"
    coverage = p.get("coverage") or {}
    extra = p.get("extra") or {}
    value = p.get("value_numeric")
    if (
        type(value) not in (float, int)
        or not math.isfinite(value)
        or value < 0
        or coverage.get("valid_hours") != 24
        or coverage.get("expected") != 24
        or extra.get("aggregation") != "mean"
        or p.get("canonical_unit") != "μg/m³"
    ):
        return None, "not_complete_daily_mean"
    start, end, fetched = (timestamp(p.get(k)) for k in ("valid_from", "valid_to", "fetched_at"))
    if not start or not end or not fetched or end - start != dt.timedelta(days=1):
        return None, "invalid_time_window"
    kind = row["data_type"]
    if kind == "OBS" and (fetched < end or coverage.get("complete_time_window") is not True):
        return None, "observation_not_complete"
    if kind == "FCST" and (fetched > start or not p.get("snapshot_id")):
        return None, "no_pre_window_snapshot"
    issued = timestamp(p.get("issued_at")) or timestamp(p.get("model_run_at"))
    if kind == "FCST" and issued and issued > fetched:
        return None, "invalid_issue_time"
    return {
        "metric": row["metric_id"],
        "kind": kind,
        "source": row["source_id"],
        "location": row["location_id"],
        "record": row["record_id"],
        "start": start,
        "end": end,
        "fetched": fetched,
        "issued": issued,
        "value": value,
    }, None


class Evaluation:
    """Accumulate compact candidates; count one latest pre-window forecast per day."""

    def __init__(self, approved_pairs=APPROVED_PAIRS):
        self.pairs = approved_pairs
        self.records = {}
        self.counts = {
            m: {"eligible_observations": 0, "eligible_forecasts": 0, "excluded": {}}
            for m in METRICS
        }

    def add(self, row):
        metric = row.get("metric_id")
        if metric not in self.counts:
            return
        item = self.counts[metric]
        data, reason = candidate(row)
        if reason:
            item["excluded"][reason] = item["excluded"].get(reason, 0) + 1
            return
        key = "eligible_observations" if data["kind"] == "OBS" else "eligible_forecasts"
        item[key] += 1
        identity = (
            data["metric"],
            data["kind"],
            data["source"],
            data["location"],
            data["start"],
            data["end"],
        )
        prev = self.records.get(identity)
        if not prev or (data["fetched"], data["record"]) > (prev["fetched"], prev["record"]):
            self.records[identity] = data

    def summary(self):
        results = []
        for mapping in self.pairs:
            metric, obs_source, station, fcst_source, grid = mapping
            differences = []
            verified_issue = 0
            for key, obs in self.records.items():
                if key[:4] != (metric, "OBS", obs_source, station):
                    continue
                forecast = self.records.get((metric, "FCST", fcst_source, grid, *key[4:]))
                if forecast is None:
                    continue
                differences.append(forecast["value"] - obs["value"])
                verified_issue += forecast["issued"] is not None
            n = len(differences)
            results.append(
                {
                    "metric": metric,
                    "observation_source": obs_source,
                    "station": station,
                    "forecast_source": fcst_source,
                    "grid": grid,
                    "paired_days": n,
                    "known_issue_time_days": verified_issue,
                    "bias_forecast_minus_observation": sum(differences) / n if n else None,
                    "mae": sum(abs(d) for d in differences) / n if n else None,
                    "rmse": math.sqrt(sum(d * d for d in differences) / n) if n else None,
                    "unit": "μg/m³",
                }
            )
        return {
            "method": "latest archived pre-window daily mean; model lead time not inferred",
            "approved_location_pairs": len(self.pairs),
            "readiness": "ready" if self.pairs else "location_mapping_unverified",
            "metrics": self.counts,
            "comparisons": results,
        }
