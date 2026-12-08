import gzip
import hashlib
import json
from pathlib import Path
import tempfile
import unittest

from space_weather_raw_evidence import (
    digest_of,
    evidence_path,
    read_evidence,
    replay_evidence,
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


if __name__ == "__main__":
    unittest.main()
