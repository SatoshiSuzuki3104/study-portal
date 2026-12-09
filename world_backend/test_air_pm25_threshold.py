import unittest

from air_pm25_threshold import PM25ThresholdAudit


def record(day, value, kind="OBS", hours=24):
    return {
        "metric_id": "AIR.01",
        "source_id": "osaka_air_all_obs",
        "data_type": kind,
        "location_id": "station-a",
        "local_date": day,
        "payload": {
            "value_numeric": value,
            "canonical_unit": "μg/m³",
            "extra": {"aggregation": "mean"},
            "coverage": {
                "valid_hours": hours,
                "expected": 24,
                "complete_time_window": hours == 24,
            },
        },
    }


class PM25Test(unittest.TestCase):
    def test_threshold_and_denominator(self):
        audit = PM25ThresholdAudit()
        for row in (
            record("2026-12-01", 35),
            record("2026-12-02", 36),
            record("2026-12-02", 36),
            record("2026-12-03", 80, hours=23),
            record("2026-12-04", 80, kind="FCST"),
        ):
            audit.add(row)
        summary = audit.summary()
        result = summary["stations"][0]
        self.assertEqual(result["valid_days"], 2)
        self.assertEqual(result["above_daily_reference_days"], 1)
        self.assertEqual(result["above_daily_reference_percent"], 50)
        self.assertEqual(summary["excluded_incomplete_or_invalid"], 1)

    def test_conflicts_are_not_counted(self):
        audit = PM25ThresholdAudit()
        for value in (30, 40, 40):
            audit.add(record("2026-12-01", value))
        self.assertEqual(audit.summary()["conflicting_station_days"], 1)
        self.assertEqual(audit.summary()["stations"], [])


if __name__ == "__main__":
    unittest.main()
