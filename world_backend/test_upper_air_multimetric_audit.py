"""Offline regression tests for multi-metric source comparison."""

import datetime as dt
import json
import unittest

from jma_upper_air_records import records
from test_jma_upper_air_records import NOW, sounding
from upper_air_multimetric_audit import METRICS, audit_station, compare, expected_values

DAY = dt.date(2026, 1, 1)


def official(station, year, month, hour, level, now):
    return [sounding(hour)] if level == 850 else []


class MultiMetricAuditTests(unittest.TestCase):
    def test_scope_and_theta(self):
        self.assertEqual(len(METRICS), 21)
        values = expected_values("47778", DAY, 9, 850, NOW, official)
        self.assertEqual(values["UP.02"], ("OBS", "℃", -0.6))
        self.assertAlmostEqual(values["UP.07"][2], 285.48, places=1)

    def test_missing_and_mismatch(self):
        rows = {row["metric_id"]: row for row in records(sounding(), NOW)}
        expected = expected_values("47778", DAY, 9, 850, NOW, official)["UP.02"]
        row = rows["UP.02"]
        self.assertEqual(compare([row], expected, "47778", DAY, 9, 850), "matched")
        self.assertEqual(compare([], expected, "47778", DAY, 9, 850), "missing_saved")
        row["value_numeric"] = 99
        self.assertEqual(compare([row], expected, "47778", DAY, 9, 850), "mismatch")
        row["data_type"] = "FCST"
        self.assertEqual(compare([row], expected, "47778", DAY, 9, 850), "invalid_saved")

    def test_source_only_scope_and_missing(self):
        report = audit_station("47778", DAY, NOW, [], fetch=official, source_only=True)
        self.assertEqual(report["expected_slots"], 42)
        self.assertEqual(len(report["entries"]), 42)
        self.assertEqual(report["counts"]["source_numeric"], 12)
        self.assertEqual(report["counts"]["source_no_usable_numeric"], 30)

    def test_invalid_numeric_does_not_abort_or_break_json_report(self):
        for value in (10**400, float("inf"), float("nan")):
            with self.subTest(value=value):
                payload = next(
                    row for row in records(sounding(), NOW) if row["metric_id"] == "UP.02"
                )
                payload["value_numeric"] = value
                row = {**payload, "payload": payload}
                report = audit_station("47778", DAY, NOW, [row], fetch=official)
                self.assertEqual(report["counts"]["invalid_saved"], 1)
                json.dumps(report, allow_nan=False)

    def test_source_failure_does_not_count_as_missing(self):
        def fail(*args):
            raise OSError("unavailable")

        report = audit_station("47778", DAY, NOW, [], fetch=fail)
        self.assertEqual(report["counts"], {"source_error": 42})


if __name__ == "__main__":
    unittest.main()
