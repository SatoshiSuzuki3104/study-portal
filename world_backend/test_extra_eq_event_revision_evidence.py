"""USGS event revision evidence fixtures; no database access."""

import datetime as dt
import unittest

from eq_event_revision_evidence import Snapshot, compare, digest, parse

DAY = dt.date(2026, 12, 7)
UTC = dt.timezone.utc
HEADER = "id,time,latitude,longitude,depth,mag,place,type,updated\n"


def row(eid="a", mag="5.0", depth="70", updated="2026-12-07T16:00:00Z", lon="180"):
    return f"{eid},2026-12-06T15:00:00Z,50,{lon},{depth},{mag},Alaska,earthquake,{updated}\n"


def snapshot(rows, hour, day=DAY):
    raw = (HEADER + "".join(rows)).encode()
    return Snapshot(day, dt.datetime(2026, 12, 8, hour, tzinfo=UTC), raw, digest(raw), len(rows))


class TestEqEventRevisionEvidence(unittest.TestCase):
    def test_event_revision_and_count(self):
        old = snapshot([row(), row("b")], 1)
        new = snapshot([row(mag="5.2", depth="71"), row("c")], 2)
        result = compare(old, new)
        self.assertEqual(result["appeared"], ["c"])
        self.assertEqual(result["disappeared"], ["b"])
        self.assertEqual(result["field_changes"]["a"]["mag"], {"before": 5.0, "after": 5.2})
        self.assertEqual(result["field_changes"]["a"]["depth"], {"before": 70.0, "after": 71.0})
        self.assertEqual(result["before_count"], result["after_count"])

    def test_dateline_and_metadata_only(self):
        old = snapshot([row()], 1)
        new = snapshot([row(lon="-180", updated="2026-12-08T01:30:00Z")], 2)
        result = compare(old, new)
        self.assertEqual(result["field_changes"], {})
        self.assertEqual(result["metadata_only"], ["a"])

    def test_row_order_is_not_a_revision(self):
        result = compare(snapshot([row(), row("b")], 1), snapshot([row("b"), row()], 2))
        self.assertTrue(result["raw_changed"])
        self.assertEqual(result["field_changes"], {})
        self.assertEqual(result["unchanged_tracked_fields"], 2)

    def test_reject_corrupt_evidence_and_missing_count(self):
        old = snapshot([row()], 1)
        with self.assertRaises(ValueError):
            parse(Snapshot(DAY, old.fetched_at, old.raw + b"\n", old.sha256, 1))
        with self.assertRaises(ValueError):
            parse(Snapshot(DAY, old.fetched_at, old.raw, old.sha256, 2))
        with self.assertRaises(ValueError):
            parse(snapshot([row(), row()], 1))

    def test_reject_time_mismatch_and_incomplete_day(self):
        old = snapshot([row()], 1)
        with self.assertRaises(ValueError):
            compare(old, snapshot([row()], 2, DAY + dt.timedelta(days=1)))
        with self.assertRaises(ValueError):
            compare(old, old)
        early = dt.datetime(2026, 12, 7, 10, tzinfo=UTC)
        with self.assertRaises(ValueError):
            parse(Snapshot(DAY, early, old.raw, old.sha256, old.count))

    def test_zero_events_is_valid(self):
        result = compare(snapshot([], 1), snapshot([], 2))
        self.assertEqual(result["before_count"], 0)
        self.assertEqual(result["appeared"], [])
        self.assertEqual(result["field_changes"], {})


if __name__ == "__main__":
    unittest.main()
