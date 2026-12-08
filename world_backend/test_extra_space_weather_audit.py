import datetime as dt
import unittest

from nexus_core import UTC
from space_weather_audit import IDS, assess, audit, manifest

NOW = dt.datetime(2026, 12, 8, 8, tzinfo=UTC)
ROUTES = manifest()


def row(metric="SW.20", day="2026-12-08", value=0):
    route = ROUTES[metric][0]
    identity = {
        "record_id": "a" * 64,
        "metric_id": metric,
        "source_id": route["source_id"],
        "location_id": "test",
        "data_type": route["data_kind"],
        "local_date": day,
        "fetched_at": "2026-12-08T07:00:00Z",
    }
    return {
        **identity,
        "payload": {
            **identity,
            "canonical_unit": route["unit"],
            "value_numeric": value,
            "valid_from": day + "T00:00:00Z",
            "valid_to": day + "T00:00:00Z",
            "source_url": "https://example.invalid/source",
            "raw_hash": "b" * 64,
            "quality_flag": "valid",
        },
    }


class SpaceWeatherAuditTest(unittest.TestCase):
    def test_all_metrics_are_covered_without_writes(self):
        report = audit(NOW, lambda metric, now: [row(metric)])
        self.assertEqual(report["counts"]["stored"], 41)
        self.assertEqual(len(report["metrics"]), len(IDS))

    def test_zero_is_not_missing(self):
        self.assertEqual(assess("SW.20", [row()], ROUTES["SW.20"], NOW)["status"], "stored")

    def test_stale_and_missing(self):
        self.assertEqual(assess("SW.20", [], ROUTES["SW.20"], NOW)["status"], "missing")
        old = row(day="2026-12-05")
        self.assertEqual(assess("SW.20", [old], ROUTES["SW.20"], NOW)["status"], "stale")

    def test_invalid_identity_unit_kind_and_hash(self):
        for key, value in [
            ("metric_id", "SW.99"),
            ("canonical_unit", "wrong"),
            ("data_type", "OBS"),
            ("raw_hash", ""),
        ]:
            record = row()
            record["payload"][key] = value
            result = assess("SW.20", [record], ROUTES["SW.20"], NOW)
            self.assertEqual(result["status"], "invalid")

    def test_unknown_query_is_not_missing(self):
        def fail(metric, now):
            raise TimeoutError("private server details")

        report = audit(NOW, fail)
        self.assertEqual(report["counts"]["query_error"], 41)
        self.assertEqual(report["counts"]["missing"], 0)
        self.assertNotIn("private server details", str(report))

    def test_kind_review_does_not_rewrite_stored_data(self):
        result = assess("SW.11", [row("SW.11")], ROUTES["SW.11"], NOW)
        self.assertEqual(result["status"], "stored")
        self.assertIn("DERIVED", result["kind_review"])
        self.assertEqual(result["data_type"], "OBS")


if __name__ == "__main__":
    unittest.main()
