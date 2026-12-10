"""Descriptive PM2.5 daily threshold comparisons, not formal compliance decisions."""

import math
from collections import defaultdict

SOURCE = "https://www.env.go.jp/kijun/taiki4.html"
DAILY_LIMIT = 35
ANNUAL_LIMIT = 15


class PM25ThresholdAudit:
    def __init__(self):
        self.days = {}
        self.excluded = 0

    def add(self, row):
        if row.get("metric_id") != "AIR.01" or row.get("data_type") != "OBS":
            return
        if row.get("source_id") != "osaka_air_all_obs":
            return
        p = row.get("payload") or {}
        coverage = p.get("coverage") or {}
        extra = p.get("extra") or {}
        value = p.get("value_numeric")
        if (
            type(value) not in (int, float)
            or not math.isfinite(value)
            or value < 0
            or p.get("canonical_unit") != "μg/m³"
            or extra.get("aggregation") != "mean"
            or coverage.get("valid_hours") != 24
            or coverage.get("expected") != 24
            or coverage.get("complete_time_window") is not True
            or not row.get("location_id")
            or not row.get("local_date")
        ):
            self.excluded += 1
            return
        key = (row["location_id"], row["local_date"])
        # No duplicated day in the denominator; contradictory duplicates are excluded.
        if key in self.days and self.days[key] != value:
            self.days[key] = None
        elif key not in self.days:
            self.days[key] = value

    def summary(self):
        stations = defaultdict(list)
        conflicts = 0
        for (station, day), value in sorted(self.days.items()):
            if value is None:
                conflicts += 1
                continue
            stations[station].append((day, value))
        results = []
        for station, days in sorted(stations.items()):
            exceedances = [day for day, value in days if value > DAILY_LIMIT]
            n = len(days)
            results.append(
                {
                    "location_id": station,
                    "valid_days": n,
                    "above_daily_reference_days": len(exceedances),
                    "above_daily_reference_percent": 100 * len(exceedances) / n,
                    "above_daily_reference_dates": exceedances,
                    "observed_period_mean": sum(v for _, v in days) / n,
                    "first_day": days[0][0],
                    "last_day": days[-1][0],
                }
            )
        return {
            "metric_id": "AIR.01",
            "source": SOURCE,
            "unit": "μg/m³",
            "daily_reference": DAILY_LIMIT,
            "annual_reference": ANNUAL_LIMIT,
            "scope": "provisional complete daily observations; not annual compliance",
            "excluded_incomplete_or_invalid": self.excluded,
            "conflicting_station_days": conflicts,
            "stations": results,
        }
