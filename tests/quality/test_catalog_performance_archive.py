"""Temporary SQLite storage tests; no production storage."""

import copy
import sqlite3
import tempfile
import unittest
from pathlib import Path

from scripts.catalog_performance_archive import append_records, read_records


def record(run=1):
    return {
        "runId": run,
        "attempt": 1,
        "artifactId": run + 100,
        "baselineSha": "a" * 40,
        "candidateSha": "b" * 40,
        "protocol": "fixture-v1",
        "measuredAt": "2026-12-08T11:00:00+00:00",
        "gate": {"status": "invalid", "reason": "fixture"},
    }


class CatalogPerformanceArchiveTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.path = Path(self.tmp.name) / "archive.sqlite3"

    def test_reopen_and_idempotent_import(self):
        self.assertEqual(append_records(self.path, [record()]), 1)
        self.assertEqual(append_records(self.path, [record()]), 0)
        self.assertEqual(read_records(self.path), [record()])

    def test_conflict_rolls_back_batch(self):
        append_records(self.path, [record()])
        conflict = copy.deepcopy(record())
        conflict["artifactId"] = 99
        with self.assertRaises(ValueError):
            append_records(self.path, [record(2), conflict])
        self.assertEqual(read_records(self.path), [record()])

    def test_checksum_detects_corruption(self):
        append_records(self.path, [record()])
        with sqlite3.connect(self.path) as conn:
            conn.execute("UPDATE performance_runs SET payload='{}'")
        with self.assertRaises(ValueError):
            read_records(self.path)

    def test_missing_archive_does_not_create_file(self):
        with self.assertRaises(sqlite3.Error):
            read_records(self.path)
        self.assertFalse(self.path.exists())


if __name__ == "__main__":
    unittest.main()
