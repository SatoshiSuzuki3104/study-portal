"""Marine monitoring regression tests; no database access."""

import datetime as dt
import unittest

from sea_quality_audit import catalog, inspect, metric_summary, run_summary

NOW = dt.datetime(2026, 12, 8, 9, tzinfo=dt.timezone.utc)


def sample(mid="SEA.10", date="2026-12-08"):
    m = catalog()[mid]
    source = m["candidate_source"]
    from sea_quality_audit import POLICY

    kind, host, _, _ = POLICY[source]
    payload = {
        "record_id": "a" * 64,
        "metric_id": mid,
        "source_id": source,
        "location_id": "test",
        "local_date": date,
        "data_type": kind,
        "canonical_unit": m["unit"],
        "raw_hash": "b" * 64,
        "source_url": "https://" + host + "/source",
        "fetched_at": "2026-12-08T00:00:00Z",
        "valid_from": "2026-12-07T15:00:00Z",
        "valid_to": "2026-12-08T15:00:00Z",
        "value_numeric": 1,
        "extra": {},
    }
    return {**payload, "payload": payload}


class TestSeaQualityAudit(unittest.TestCase):
    def test_catalog(self):
        self.assertEqual(len(catalog()), 56)

    def test_hash_url_unit_and_identity(self):
        m = catalog()["SEA.10"]
        for key, value in (
            ("raw_hash", "fake"),
            ("source_url", "https://example.org/source"),
            ("canonical_unit", "cm"),
            ("metric_id", "SEA.11"),
            ("fetched_at", "2026-12-08T01:00:00Z"),
        ):
            row = sample()
            row["payload"][key] = value
            self.assertEqual(inspect(row, m, NOW)[0], "invalid")
        self.assertEqual(inspect(sample(), m, NOW)[0], "valid")

    def test_forecast_freshness(self):
        m = catalog()["SEA.10"]
        self.assertEqual(metric_summary(m, [sample()], NOW)["alerts"], [])
        row = sample()
        row["fetched_at"] = row["payload"]["fetched_at"] = "2026-12-01T00:00:00Z"
        self.assertIn("no_current_forecast", metric_summary(m, [row], NOW)["alerts"])

    def test_sampling_freshness(self):
        m = catalog()["SEA.17"]
        self.assertEqual(metric_summary(m, [sample("SEA.17", "2026-10-01")], NOW)["alerts"], [])
        self.assertIn(
            "stale_target_date",
            metric_summary(m, [sample("SEA.17", "2026-08-01")], NOW)["alerts"],
        )

    def test_partial_tide(self):
        m = catalog()["SEA.08"]
        row = sample("SEA.08")
        row["payload"].update(value_numeric=None, value_text="時別値", extra={"hourly_values": [0]})
        self.assertEqual(inspect(row, m, NOW)[0], "partial")
        row["payload"]["extra"]["hourly_values"] = [None]
        self.assertEqual(inspect(row, m, NOW)[0], "invalid")

    def test_partial_records_do_not_pass_summary(self):
        m = catalog()["SEA.08"]
        row = sample("SEA.08")
        row["payload"].update(value_numeric=None, value_text="時別値", extra={"hourly_values": [0]})
        summary = metric_summary(m, [row], NOW)
        self.assertEqual(summary["counts"]["partial"], 1)
        self.assertIn("partial_records", summary["alerts"])
        self.assertIn("no_complete_record", summary["alerts"])
        self.assertNotIn("no_valid_record", summary["alerts"])

    def test_physical_definition_bounds(self):
        for mid, value in (
            ("SEA.10", -1),
            ("SEA.11", -1),
            ("SEA.17", -1),
            ("SEA.20", -1),
            ("SEA.12", 361),
            ("SEA.19", -1),
            ("SEA.15", -274),
        ):
            with self.subTest(mid=mid, value=value):
                row = sample(mid)
                row["payload"]["value_numeric"] = value
                self.assertEqual(inspect(row, catalog()[mid], NOW)[0], "invalid")

    def test_physical_bounds_keep_signed_and_zero_values(self):
        for mid, value in (
            ("SEA.10", 0),
            ("SEA.20", 0),
            ("SEA.12", 360),
            ("SEA.15", -1.5),
            ("SEA.16", -2),
            ("SEA.40", -0.2),
            ("SEA.09", -5),
        ):
            with self.subTest(mid=mid, value=value):
                row = sample(mid)
                row["payload"]["value_numeric"] = value
                self.assertEqual(inspect(row, catalog()[mid], NOW)[0], "valid")

    def test_cross_checks_match_snapshot_and_reject_inconsistency(self):
        from sea_quality_audit import cross_checks

        definitions = catalog()
        records = {}
        for mid, value in (("SEA.44", -0.2), ("SEA.45", 0.3), ("SEA.46", 0.5)):
            row = sample(mid)
            row["payload"]["value_numeric"] = value
            records[mid] = [row]
        result = cross_checks(definitions, records, NOW)
        self.assertEqual(result["sea_level_range"]["status"], "passed")
        records["SEA.46"][0]["payload"]["value_numeric"] = 0.7
        self.assertEqual(
            cross_checks(definitions, records, NOW)["sea_level_range"]["status"], "failed"
        )
        records["SEA.46"][0]["payload"]["raw_hash"] = "c" * 64
        self.assertEqual(
            cross_checks(definitions, records, NOW)["sea_level_range"]["status"], "unverified"
        )
        self.assertEqual(
            cross_checks(definitions, {}, NOW)["sst_min_max"]["status"], "unverified"
        )

    def test_hourly_mean_replay(self):
        from sea_quality_audit import replay_hourly_mean

        row = sample("SEA.10")
        payload = row["payload"]
        payload.update(
            value_numeric=1.5,
            coverage={"expected": 24, "valid_hours": 24},
            extra={
                "variable": "wave_height",
                "raw_unit": "m",
                "aggregation": "mean",
                "resolution": "day_with_hourly_samples",
                "hourly_start_jst": "2026-12-08T00:00",
                "hourly_values": [1, 2] * 12,
            },
        )
        self.assertEqual(replay_hourly_mean(row), "passed")
        payload["value_numeric"] = 1.7
        self.assertEqual(replay_hourly_mean(row), "failed")
        payload["extra"]["hourly_values"][0] = None
        payload["coverage"]["valid_hours"] = 23
        payload["value_numeric"] = round(35 / 23, 5)
        self.assertEqual(replay_hourly_mean(row), "partial")
        payload["coverage"]["valid_hours"] = 24
        self.assertEqual(replay_hourly_mean(row), "failed")
        payload["extra"]["hourly_start_jst"] = "2026-12-07T00:00"
        self.assertEqual(replay_hourly_mean(row), "unverified")

    def test_current_vector_bound(self):
        from sea_quality_audit import cross_checks

        definitions = catalog()
        records = {}
        for mid, value in (("SEA.39", 1), ("SEA.40", -0.6), ("SEA.41", 0.8)):
            row = sample(mid)
            row["payload"]["value_numeric"] = value
            row["payload"]["coverage"] = {"expected_samples": 24, "valid_samples": 24}
            records[mid] = [row]
        self.assertEqual(
            cross_checks(definitions, records, NOW)["current_vector_bound"]["status"], "passed"
        )
        records["SEA.39"][0]["payload"]["value_numeric"] = 0.9
        self.assertEqual(
            cross_checks(definitions, records, NOW)["current_vector_bound"]["status"], "failed"
        )
        records["SEA.41"][0]["payload"]["coverage"]["valid_samples"] = 23
        self.assertEqual(
            cross_checks(definitions, records, NOW)["current_vector_bound"]["status"], "unverified"
        )

    def test_run_stopped(self):
        row = {"source_id": "om_marine", "status": "success", "end_at": "2026-12-01T00:00:00Z"}
        self.assertIn("collection_stopped", run_summary("om_marine", [row], NOW)["alerts"])


if __name__ == "__main__":
    unittest.main()
