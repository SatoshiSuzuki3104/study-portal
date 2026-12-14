"""Independent USGS CSV audit regression fixtures."""

import datetime as dt
import unittest

from eq_inventory import assess
from eq_usgs_origin_audit import Event, IDS, classify, parse_csv, recalculate
from test_extra_eq_inventory import TODAY, fixture

DAY = dt.date(2026, 12, 7)
HEADER = "time,latitude,longitude,depth,mag,id,place,type\n"
ROW = "2026-12-06T15:00:00Z,50,-180,70,5.0,a,Alaska,earthquake\n"


class TestEqUsgsOriginAudit(unittest.TestCase):
    def test_csv_boundary_and_count(self):
        raw = (HEADER + ROW).encode()
        self.assertEqual(parse_csv(raw, DAY, 4.5, 1)[0].event_id, "a")
        with self.assertRaises(ValueError):
            parse_csv(raw, DAY, 4.5, 2)
        with self.assertRaises(ValueError):
            parse_csv((HEADER + ROW + ROW).encode(), DAY, 4.5, 2)
        with self.assertRaises(ValueError):
            parse_csv(raw, DAY + dt.timedelta(days=1), 4.5, 1)

    def test_thresholds_depths_regions_and_tie(self):
        world = [
            Event("a", 5, 70, 50, 180, "Alaska"),
            Event("b", 5, 300, 51, -179, "Alaska"),
            Event("c", 4.5, 69, 72, -179, "Outside"),
        ]
        japan = [Event("j", 3, 10, 24, 122, "Japan")]
        vals, event_id = recalculate(world, japan)
        self.assertEqual(set(vals), IDS)
        self.assertEqual(len(vals), 39)
        self.assertEqual(event_id, "b")
        self.assertEqual(vals["EQ.08"], 300)
        self.assertEqual([vals[f"EQ.{i}"] for i in (19, 20, 21)], [1, 1, 1])
        self.assertEqual(vals["EQ.22"], 70)
        self.assertEqual(vals["EQ.26"], 2)
        self.assertEqual(vals["EQ.25"], 3)
        self.assertEqual(vals["EQ.23"], 0)

    def test_no_event_is_not_missing(self):
        vals, event_id = recalculate([], [])
        self.assertEqual(vals["EQ.01"], 0)
        self.assertIsNone(vals["EQ.05"])
        self.assertEqual(classify("EQ.05", None, None, event_id), "MISSING")
        self.assertEqual(classify("EQ.27", None, None, event_id), "NO_EVENT_MATCH")
        self.assertEqual(classify("EQ.26", 0, None, event_id), "MISSING")

    def test_no_event_rejects_contradictory_saved_values(self):
        for metric_id in ("EQ.05", "EQ.08", "EQ.09"):
            for number, text, events, accepted in (
                (None, "該当なし", 0, True),
                (None, None, 0, True),
                (None, "残存する地名", 0, False),
                (0, "該当なし", 0, False),
                (None, "該当なし", False, False),
            ):
                with self.subTest(metric_id=metric_id, number=number, text=text, events=events):
                    metric, row = fixture(metric_id, number, text)
                    row["payload"]["status"] = "NOT_APPLICABLE"
                    row["payload"]["coverage"]["events"] = events
                    self.assertEqual(
                        (assess(metric, row, TODAY), classify(metric_id, None, row, None)),
                        ("NO_EVENT", "NO_EVENT_MATCH")
                        if accepted
                        else ("INVALID", "REVIEW_DIFFERENCE"),
                    )

    def test_value_and_event_identity(self):
        row = {
            "payload": {
                "value_numeric": 5,
                "coverage": {"complete_time_window": True},
                "extra": {"event_id": "a"},
            }
        }
        self.assertEqual(classify("EQ.05", 5, row, "a"), "MATCH")
        self.assertEqual(classify("EQ.05", 5, row, "b"), "REVIEW_DIFFERENCE")
        row["payload"]["coverage"]["complete_time_window"] = False
        self.assertEqual(classify("EQ.05", 5, row, "a"), "INCOMPLETE_WINDOW")


if __name__ == "__main__":
    unittest.main()
