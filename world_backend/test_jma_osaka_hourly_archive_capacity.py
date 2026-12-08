"""Verify bounded restoration, corruption rejection and capacity assumptions."""

import datetime as dt
import gzip
import unittest
from unittest.mock import patch

import collect as c
import jma_osaka_hourly_archive_capacity as archive
import jma_osaka_hourly_evidence as evidence
from test_jma_osaka_hourly import PUBLISHED, fixture


class ArchiveCapacityTests(unittest.TestCase):
    def test_compressed_round_trip_and_corruption(self):
        day = dt.date(2025, 11, 2)
        now = dt.datetime(2025, 11, 3, 12, tzinfo=c.UTC)
        raw = fixture([line.split() for line in PUBLISHED.splitlines()])
        bundle = evidence.build(raw, day, now)
        compressed = archive.pack(bundle)
        self.assertEqual(archive.restore(compressed), bundle)
        self.assertEqual(archive.pack(bundle), compressed)
        self.assertTrue(archive.measure(bundle)["restored_identically"])
        corrupted = bytearray(compressed)
        corrupted[-8] ^= 1
        with self.assertRaises((ValueError, OSError)):
            archive.restore(bytes(corrupted))

    def test_decompression_limit(self):
        with patch.object(evidence, "MAX_BUNDLE_BYTES", 100):
            with self.assertRaisesRegex(ValueError, "decompressed bundle exceeds limit"):
                archive.restore(gzip.compress(b"x" * 101))

    def test_projection_and_invalid_assumptions(self):
        rows = [{"gzip_bytes": 100}, {"gzip_bytes": 200}]
        result = archive.project(rows, copies=2, revision_factor=1.25)
        self.assertEqual(result["projections"][0]["mean_case_bytes"], 137250)
        self.assertEqual(result["projections"][2]["sample_max_case_bytes"], 1830000)
        self.assertTrue(result["not_capacity_guarantee"])
        for copies, factor in ((0, 1), (1, 0.5), (1, float("inf"))):
            with self.subTest(copies=copies, factor=factor), self.assertRaises(ValueError):
                archive.project(rows, copies, factor)


if __name__ == "__main__":
    unittest.main()
