import gzip
import hashlib
import json
from pathlib import Path
import tempfile
import unittest

from space_weather_raw_evidence import (
    audit_references,
    capacity_projection,
    digest_of,
    evidence_path,
    read_evidence,
    reference_from_payload,
    replay_evidence,
    restore_referenced_evidence,
    store_evidence,
)


class SpaceWeatherRawEvidenceTest(unittest.TestCase):
    def test_exact_bytes_and_deduplication(self):
        raw = b'{"value": 0, "units": "nT"}\n'
        digest = hashlib.sha256(raw).hexdigest()
        with tempfile.TemporaryDirectory() as root:
            self.assertEqual(store_evidence(root, raw, digest), digest)
            self.assertEqual(store_evidence(root, raw, digest), digest)
            self.assertEqual(read_evidence(root, digest), raw)
            self.assertEqual(replay_evidence(root, digest, json.loads)["value"], 0)
            self.assertEqual(len(list(Path(root).rglob("*.gz"))), 1)

    def test_wrong_hash_and_missing_original_fail_closed(self):
        with tempfile.TemporaryDirectory() as root:
            with self.assertRaises(ValueError):
                store_evidence(root, b"example", "0" * 64)
            with self.assertRaises(FileNotFoundError):
                read_evidence(root, "0" * 64)
            with self.assertRaises(ValueError):
                evidence_path(root, "../outside")
            self.assertEqual(list(Path(root).rglob("*.gz")), [])

    def test_corrupt_object_is_not_overwritten(self):
        raw = b"original"
        digest = digest_of(raw)
        with tempfile.TemporaryDirectory() as root:
            store_evidence(root, raw, digest)
            path = evidence_path(root, digest)
            bad = gzip.compress(b"changed")
            path.write_bytes(bad)
            with self.assertRaises(ValueError):
                read_evidence(root, digest)
            with self.assertRaises(ValueError):
                store_evidence(root, raw, digest)
            self.assertEqual(path.read_bytes(), bad)

    def test_raw_size_limit(self):
        for raw in (b"", b"x" * 15_000_001, "not bytes"):
            with self.assertRaises(ValueError):
                digest_of(raw)

    def test_reference_inventory_deduplicates_bytes_not_revisions(self):
        raw = b"original"
        digest = digest_of(raw)
        payload = {
            "metric_id": "SW.14",
            "source_id": "kyoto_dst",
            "adapter_version": "test",
            "fetched_at": "2026-12-08T19:00:00+09:00",
            "record_id": "a" * 64,
            "raw_hash": digest,
        }
        first = reference_from_payload(payload, 1)
        second = reference_from_payload(payload, 2)
        self.assertEqual(first["fetched_at"], "2026-12-08T10:00:00+00:00")
        with tempfile.TemporaryDirectory() as root:
            store_evidence(root, raw, digest)
            report = audit_references(root, [first, second])
            self.assertEqual(report["verified_references"], 2)
            self.assertEqual(report["verified_objects"], 1)
            self.assertEqual(report["raw_bytes"], len(raw))
            self.assertEqual(report["compressed_bytes"], evidence_path(root, digest).stat().st_size)
            conflict = {**first, "raw_hash": "b" * 64}
            missing = {**second, "revision": 3, "raw_hash": "b" * 64}
            report = audit_references(root, [first, first, conflict, missing, {}])
            self.assertEqual(
                [item["status"] for item in report["references"]],
                [
                    "verified",
                    "duplicate_reference",
                    "conflicting_reference",
                    "missing",
                    "invalid_reference",
                ],
            )
            evidence_path(root, digest).write_bytes(b"not gzip")
            report = audit_references(root, [first])
            self.assertEqual(report["verified_references"], 0)
            self.assertEqual(report["references"][0]["status"], "corrupt_or_unreadable")

    def test_capacity_scenarios_are_explicit(self):
        self.assertEqual(capacity_projection(1000, 3650, 2), 7_300_000)
        for args in ((-1, 3650, 2), (1000, 0, 2), (1000, 3650, 0), (True, 3650, 2)):
            with self.assertRaises(ValueError):
                capacity_projection(*args)

    def test_restore_distinct_archive_and_idempotence(self):
        raw = b"original response"
        digest = digest_of(raw)
        payload = {
            "record_id": "a" * 64,
            "metric_id": "SW.14",
            "source_id": "kyoto_dst",
            "adapter_version": "test",
            "fetched_at": "2026-12-08T10:00:00Z",
            "raw_hash": digest,
        }
        references = [reference_from_payload(payload, 1), reference_from_payload(payload, 2)]
        with tempfile.TemporaryDirectory() as root:
            source = Path(root) / "source"
            destination = Path(root) / "backup"
            store_evidence(source, raw, digest)
            for _ in range(2):
                report = restore_referenced_evidence(source, destination, references)
                self.assertEqual(report["status"], "restored")
                self.assertEqual(report["copied_or_verified_objects"], 1)
                self.assertEqual(report["destination_audit"]["verified_references"], 2)
                self.assertEqual(read_evidence(destination, digest), raw)
            with self.assertRaises(ValueError):
                restore_referenced_evidence(source, source / "nested", references)
            with self.assertRaises(ValueError):
                restore_referenced_evidence(source, source, references)
            bad = {**references[0], "revision": 3, "raw_hash": "b" * 64}
            empty = Path(root) / "empty"
            report = restore_referenced_evidence(source, empty, [*references, bad])
            self.assertEqual(report["status"], "preflight_failed")
            self.assertFalse(empty.exists())
            path = evidence_path(destination, digest)
            path.write_bytes(b"corrupt")
            report = restore_referenced_evidence(source, destination, references)
            self.assertEqual(report["status"], "destination_conflict")
            self.assertEqual(path.read_bytes(), b"corrupt")
            self.assertEqual(read_evidence(source, digest), raw)


if __name__ == "__main__":
    unittest.main()
