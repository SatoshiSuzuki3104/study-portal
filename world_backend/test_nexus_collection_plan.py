"""Regression tests of source-selection policy, with no live data collection."""

import unittest

from nexus_collection_plan import parse_source_ids, select_sources


class PlanTests(unittest.TestCase):
    sources = [
        "om_forecast",
        "om_archive",
        "usgs",
        "noaa_swpc",
        "om_hourly",
        "om_hourly_archive",
        "om_cities_archive",
    ]
    enabled = {"om_forecast", "om_archive", "usgs", "om_hourly_archive"}

    def plan(self, mode, requested="", *, scheduled=False, hour=12):
        return select_sources(
            self.sources, mode, self.enabled, requested, scheduled=scheduled, local_hour=hour
        )

    def test_probe_preserves_registry_order_without_enabling(self):
        self.assertEqual(self.plan("probe", scheduled=True), self.sources)

    def test_collect_only_enabled(self):
        self.assertEqual(
            self.plan("collect"), ["om_forecast", "om_archive", "usgs", "om_hourly_archive"]
        )

    def test_requested_intersects_enabled_sources_in_registry_order(self):
        self.assertEqual(
            self.plan("collect", "usgs, noaa_swpc, om_forecast"), ["om_forecast", "usgs"]
        )

    def test_backfill_excludes_forecasts(self):
        self.assertEqual(self.plan("backfill"), ["om_archive", "usgs", "om_hourly_archive"])

    def test_scheduled_forecast_hours_and_manual_override(self):
        for hour in range(24):
            with self.subTest(hour=hour):
                expected = hour in (6, 7, 8, 18, 19, 20)
                self.assertEqual(
                    "om_forecast" in self.plan("collect", scheduled=True, hour=hour), expected
                )
                self.assertIn("om_forecast", self.plan("collect", hour=hour))

    def test_unknown_source_is_rejected(self):
        with self.assertRaisesRegex(ValueError, "unknown source"):
            self.plan("probe", "not_registered")

    def test_csv_normalization(self):
        self.assertEqual(parse_source_ids(" usgs,, om_archive, usgs "), {"usgs", "om_archive"})


if __name__ == "__main__":
    unittest.main()
