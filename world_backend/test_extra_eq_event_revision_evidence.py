"""USGS event revision evidence fixtures; no database access."""

import datetime as dt
import unittest

from eq_event_revision_evidence import Snapshot, compare, digest, parse, stratify, summarize

DAY = dt.date(2026, 12, 7)
UTC = dt.timezone.utc
HEADER = "id,time,latitude,longitude,depth,mag,place,type,updated\n"


def row(eid="a", mag="5.0", depth="70", updated="2026-12-07T16:00:00Z", lon="180", lat="50"):
    return f"{eid},2026-12-06T15:00:00Z,{lat},{lon},{depth},{mag},Alaska,earthquake,{updated}\n"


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

    def test_summary_repeated_revisions_and_denominators(self):
        snapshots = [
            snapshot([row(), row("b")], 1),
            snapshot([row(mag="5.2", updated="2026-12-08T01:30:00Z"), row("b")], 2),
            snapshot([row(mag="5.1", depth="69", updated="2026-12-08T02:45:00Z")], 3),
            snapshot([row(mag="5.1", depth="69", updated="2026-12-08T02:45:00Z"), row("b")], 4),
        ]
        result = summarize(snapshots)
        self.assertEqual(result["adjacent_comparable_event_pairs"], 4)
        self.assertEqual(result["changed_event_pairs"], 2)
        self.assertEqual(result["unique_changed_events"], 1)
        self.assertEqual(result["observed_changed_pair_fraction"], 0.5)
        self.assertEqual(result["field_change_counts"], {"mag": 2, "depth": 1})
        self.assertAlmostEqual(result["magnitude_delta"]["mean"], 0.05)
        self.assertAlmostEqual(result["magnitude_delta"]["mean_abs"], 0.15)
        self.assertEqual(result["depth_delta_km"]["mean"], -1)
        self.assertEqual(result["first_seen_to_detection_seconds"]["median"], 5400)
        self.assertEqual(result["provider_update_to_detection_seconds"]["median"], 1350)
        self.assertEqual(result["reappearance_transitions"], 1)

    def test_summary_no_comparison_not_zero_rate(self):
        result = summarize([snapshot([], 1), snapshot([row()], 2)])
        self.assertIsNone(result["observed_changed_pair_fraction"])
        self.assertIsNone(result["magnitude_delta"]["mean"])
        self.assertEqual(result["appearance_transitions"], 1)
        with self.assertRaises(ValueError):
            summarize([])
        with self.assertRaises(ValueError):
            summarize([snapshot([], 2), snapshot([], 1)])

    def test_summary_update_time_not_proof_of_correction(self):
        result = summarize([snapshot([row()], 1), snapshot([row(mag="5.1")], 2)])
        self.assertEqual(result["provider_update_time_unresolved"], 1)
        self.assertEqual(result["provider_update_to_detection_seconds"]["n"], 0)
        self.assertEqual(result["detection_window_seconds"]["mean"], 3600)

    def test_reappearing_event_cannot_regress_update_time(self):
        snapshots = [
            snapshot([row(updated="2026-12-08T00:50:00Z")], 1),
            snapshot([], 2),
            snapshot([row()], 3),
        ]
        for analyze in (summarize, stratify):
            with self.subTest(analyze=analyze.__name__):
                with self.assertRaisesRegex(ValueError, "event update timestamp regressed"):
                    analyze(snapshots)

    def test_reappearance_preserves_adjacent_denominators(self):
        first_update = "2026-12-08T00:50:00Z"
        for update in (first_update, "2026-12-08T02:50:00Z"):
            with self.subTest(update=update):
                snapshots = [
                    snapshot([row(updated=first_update)], 1),
                    snapshot([], 2),
                    snapshot([row(mag="5.2", updated=update)], 3),
                ]
                summary = summarize(snapshots)
                stratum = stratify(snapshots)["strata"]["magnitude"]["5_to_6"]
                self.assertEqual(summary["reappearance_transitions"], 1)
                self.assertEqual(summary["adjacent_comparable_event_pairs"], 0)
                self.assertIsNone(summary["observed_changed_pair_fraction"])
                self.assertEqual(stratum["comparable_pairs"], 0)
                self.assertIsNone(stratum["observed_fraction"])

    def test_stratify_uses_earlier_values_at_boundaries(self):
        earlier = snapshot([row(mag="4.9", depth="69"), row("b", mag="7", depth="300")], 1)
        later = snapshot([row(mag="5.1", depth="70"), row("b", mag="7", depth="300")], 2)
        result = stratify([earlier, later])["strata"]
        self.assertEqual(result["magnitude"]["4.5_to_5"]["changed_pairs"], 1)
        self.assertEqual(result["magnitude"]["5_to_6"]["comparable_pairs"], 0)
        self.assertEqual(result["depth"]["under_70"]["changed_pairs"], 1)
        self.assertEqual(result["depth"]["300_plus"]["comparable_pairs"], 1)
        self.assertEqual(result["region"]["alaska"]["comparable_pairs"], 2)
        self.assertEqual(result["region"]["alaska"]["sample_status"], "SMALL_SAMPLE")
        self.assertIsNone(result["region"]["tonga"]["observed_fraction"])

    def test_stratify_repeated_pairs_do_not_create_independent_events(self):
        result = stratify(
            [snapshot([row()], 1), snapshot([row()], 2), snapshot([row()], 3)],
            minimum_pairs=2,
        )["strata"]["magnitude"]["5_to_6"]
        self.assertEqual(result["comparable_pairs"], 2)
        self.assertEqual(result["unique_events"], 1)
        self.assertEqual(result["sample_status"], "SMALL_SAMPLE")
        self.assertEqual(result["observed_fraction"], 0)

    def test_stratify_outside_regions_and_no_events(self):
        earlier = snapshot([row(lat="0", lon="0")], 1)
        later = snapshot([row(lat="0", lon="0")], 2)
        result = stratify([earlier, later])
        self.assertEqual(result["strata"]["region"]["outside"]["comparable_pairs"], 1)
        empty = stratify([snapshot([], 1)])["strata"]["depth"]["under_70"]
        self.assertEqual(empty["sample_status"], "NO_SAMPLE")
        self.assertIsNone(empty["observed_fraction"])


if __name__ == "__main__":
    unittest.main()
