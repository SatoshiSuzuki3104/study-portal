"""Test missing and corrupted copies, manifest comparison and offline restoration."""

import datetime as dt
import hashlib
import tempfile
import unittest
from pathlib import Path

import collect as c
import jma_osaka_hourly_archive_capacity as archive
import jma_osaka_hourly_backup_audit as audit
import jma_osaka_hourly_evidence as evidence
from test_jma_osaka_hourly import PUBLISHED, fixture


class BackupAuditTests(unittest.TestCase):
    def test_backup_remains_replayable_after_primary_loss(self):
        day = dt.date(2025, 11, 2)
        now = dt.datetime(2025, 11, 3, 12, tzinfo=c.UTC)
        raw = fixture([line.split() for line in PUBLISHED.splitlines()])
        bundle = evidence.build(raw, day, now)
        packed = archive.pack(bundle)
        name = hashlib.sha256(packed).hexdigest() + ".json.gz"
        with tempfile.TemporaryDirectory() as folder:
            primary = Path(folder) / "primary"
            backup = Path(folder) / "backup"
            primary.mkdir()
            backup.mkdir()
            (primary / name).write_bytes(packed)
            (backup / name).write_bytes(packed)
            manifest = audit.inventory(primary)
            result = audit.audit(primary, backup, manifest, budget_bytes=len(packed) * 2)
            self.assertEqual(result["status"], "VERIFIED")
            self.assertEqual(result["capacity_status"], "WITHIN_BUDGET")
            self.assertEqual(result["verified_compressed_bytes"], len(packed) * 2)
            self.assertGreaterEqual(result["copies"]["backup"]["verification_seconds"], 0)
            over = audit.audit(primary, backup, manifest, budget_bytes=len(packed))
            self.assertEqual(over["status"], "REVIEW")
            self.assertEqual(over["capacity_status"], "REVIEW")
            (primary / name).unlink()
            result = audit.audit(primary, backup, manifest, budget_bytes=len(packed) * 2)
            self.assertEqual(result["status"], "REVIEW")
            self.assertEqual(result["capacity_status"], "INCOMPLETE")
            self.assertEqual(result["verified_backup_bundles"], 1)
            self.assertEqual(archive.restore((backup / name).read_bytes()), bundle)
            (backup / name).write_bytes(b"corrupted")
            self.assertEqual(audit.audit(primary, backup, manifest)["verified_backup_bundles"], 0)
            self.assertEqual((backup / name).read_bytes(), b"corrupted")

    def test_empty_inventory_and_same_directory_rejected(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            with self.assertRaises(ValueError):
                audit.inventory(root)
            with self.assertRaises(ValueError):
                audit.audit(root, root, {"schema": "jma-hourly-backup-manifest-v1", "entries": {}})


if __name__ == "__main__":
    unittest.main()
