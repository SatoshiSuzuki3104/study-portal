import datetime as dt
import hashlib
import unittest

import collect
import nexus_core as core


class CoreTests(unittest.TestCase):
    def test_compatibility_exports(self):
        for name in ("UTC", "JST", "iso", "span", "sha", "number"):
            self.assertIs(getattr(collect, name), getattr(core, name))

    def test_day_interval(self):
        start, end = core.span(dt.date(2026, 12, 8))
        self.assertEqual(core.iso(start), "2026-12-07T15:00:00Z")
        self.assertEqual(core.iso(end), "2026-12-08T15:00:00Z")

    def test_inclusive_date_window_boundaries(self):
        cases = (
            (dt.datetime(2026, 12, 31, 14, 59, tzinfo=core.UTC), 1, "2026-12-31", "2026-12-31"),
            (dt.datetime(2026, 12, 31, 15, 0, tzinfo=core.UTC), 2, "2026-12-31", "2027-01-01"),
            (dt.datetime(2024, 2, 29, 15, 0, tzinfo=core.UTC), 2, "2024-02-29", "2024-03-01"),
        )
        for now, days, start, end in cases:
            with self.subTest(now=now, days=days):
                self.assertEqual(
                    core.inclusive_date_window(now, days, core.JST),
                    (dt.date.fromisoformat(start), dt.date.fromisoformat(end)),
                )

    def test_date_window_preserves_legacy_arithmetic(self):
        now = dt.datetime(2026, 12, 31, 15, 0, tzinfo=core.UTC)
        for zone in (core.UTC, core.JST, dt.timezone(dt.timedelta(hours=-5))):
            for days in (0, 1, 2, 30, 365):
                end = now.astimezone(zone).date()
                self.assertEqual(
                    core.inclusive_date_window(now, days, zone),
                    (end - dt.timedelta(days=days - 1), end),
                )

    def test_stable_hash(self):
        expected = hashlib.sha256('{"a":"温度","b":2}'.encode()).hexdigest()
        self.assertEqual(core.sha({"b": 2, "a": "温度"}), expected)

    def test_numeric_bounds(self):
        for value in (-90, 65, 1.5):
            self.assertTrue(core.number(value, -90, 65))
        for value in (None, True, float("nan"), float("inf"), "1", 66):
            self.assertFalse(core.number(value, -90, 65))


if __name__ == "__main__":
    unittest.main()
