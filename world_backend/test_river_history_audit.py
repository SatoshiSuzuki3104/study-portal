"""Synthetic coverage and missingness checks for retained hourly gauge evidence."""

import datetime as dt
import unittest

from nexus_core import JST
from river_history_audit import coverage_report
from test_river_collect import gauge


class RiverHistoryTests(unittest.TestCase):
    def setUp(self):
        self.day = dt.date(2026, 12, 7)
        self.now = dt.datetime(2026, 12, 8, 12, tzinfo=JST)

    def row(self, day, value):
        payload = gauge(day, value)
        return dict(payload, payload=payload)

    def test_missing_hours_and_previous_day_boundary(self):
        rows = [self.row(self.day - dt.timedelta(days=1), -3.63), self.row(self.day, -3.61)]
        report = coverage_report(rows, self.day, self.day, self.now)
        self.assertEqual(report["expected_hours"], 24)
        self.assertEqual(report["available_hours"], 1)
        self.assertEqual(report["missing_hours"], 23)
        self.assertEqual(report["coverage_fraction"], 1 / 24)
        self.assertEqual(report["available_midnight_pairs"], 1)

    def test_zero_observations_and_conflicting_evidence(self):
        empty = coverage_report([], self.day, self.day, self.now)
        self.assertEqual(empty["missing_fraction"], 1)
        self.assertEqual(empty["available_midnight_pairs"], 0)
        rows = [self.row(self.day, -3.61), self.row(self.day, -3.60)]
        report = coverage_report(rows, self.day, self.day, self.now)
        self.assertEqual(report["conflicting_hours"], 1)
        self.assertEqual(report["missing_hours"], 23)
        self.assertEqual(report["available_hours"], 0)
        self.assertEqual(report["daily"][0]["midnight_pair"], "conflict")

    def test_different_datum_does_not_form_pair(self):
        prior = self.row(self.day - dt.timedelta(days=1), -3.63)
        prior["payload"]["extra"]["datum"] = "other datum"
        report = coverage_report([prior, self.row(self.day, -3.61)], self.day, self.day, self.now)
        self.assertEqual(report["daily"][0]["midnight_pair"], "conflict")

    def test_excludes_unfinished_day(self):
        today = self.now.date()
        with self.assertRaises(ValueError):
            coverage_report([], self.day, today, self.now)

    def test_duplicate_hour_rejected(self):
        row = self.row(self.day, -3.61)
        points = row["payload"]["extra"]["hourly_samples"]
        points.append(dict(points[0]))
        with self.assertRaises(ValueError):
            coverage_report([row], self.day, self.day, self.now)


if __name__ == "__main__":
    unittest.main()
