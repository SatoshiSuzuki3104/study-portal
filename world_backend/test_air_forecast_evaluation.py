import unittest

from air_forecast_evaluation import Evaluation, candidate


def row(kind, value=10, fetched=None):
    obs = kind == "OBS"
    source = "osaka_air_all_obs" if obs else "om_air"
    location = "verified_station" if obs else "verified_grid"
    return {
        "metric_id": "AIR.01",
        "data_type": kind,
        "source_id": source,
        "location_id": location,
        "record_id": kind,
        "payload": {
            "value_numeric": value,
            "canonical_unit": "μg/m³",
            "coverage": {"valid_hours": 24, "expected": 24, "complete_time_window": True},
            "extra": {"aggregation": "mean"},
            "valid_from": "2026-12-06T15:00:00Z",
            "valid_to": "2026-12-07T15:00:00Z",
            "fetched_at": fetched or ("2026-12-08T00:00:00Z" if obs else "2026-12-06T12:00:00Z"),
            "snapshot_id": None if obs else "snapshot",
        },
    }


class EvaluationTest(unittest.TestCase):
    def test_no_unverified_location_pair(self):
        ev = Evaluation()
        ev.add(row("OBS"))
        ev.add(row("FCST"))
        self.assertEqual(ev.summary()["comparisons"], [])
        self.assertEqual(ev.summary()["readiness"], "location_mapping_unverified")

    def test_post_window_and_partial_rejected(self):
        self.assertEqual(
            candidate(row("FCST", fetched="2026-12-07T00:00:00Z"))[1],
            "no_pre_window_snapshot",
        )
        r = row("OBS")
        r["payload"]["coverage"]["valid_hours"] = 23
        self.assertEqual(candidate(r)[1], "not_complete_daily_mean")

    def test_reviewed_mapping_latest_forecast_and_error(self):
        ev = Evaluation(
            (("AIR.01", "osaka_air_all_obs", "verified_station", "om_air", "verified_grid"),)
        )
        ev.add(row("OBS", 10))
        ev.add(row("FCST", 40, "2026-12-06T10:00:00Z"))
        ev.add(row("FCST", 13, "2026-12-06T12:00:00Z"))
        result = ev.summary()["comparisons"][0]
        self.assertEqual(result["paired_days"], 1)
        self.assertEqual(result["mae"], 3)
        self.assertEqual(result["rmse"], 3)
        self.assertEqual(result["bias_forecast_minus_observation"], 3)
        self.assertEqual(result["known_issue_time_days"], 0)


if __name__ == "__main__":
    unittest.main()
