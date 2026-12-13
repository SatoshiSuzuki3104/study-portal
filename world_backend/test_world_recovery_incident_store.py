"""Persistent incident store fixtures; no external connections."""

from pathlib import Path
import tempfile
import unittest

from world_recovery_history_metrics import summarize
from world_recovery_incident_store import open_store, read_incidents, record_detection
from world_recovery_incident_store import record_verification

DETECTED = "2026-12-08T00:00:00+00:00"
VERIFIED = "2026-12-08T02:00:00+00:00"


class TestRecoveryIncidentStore(unittest.TestCase):
    def test_persistence_and_idempotence(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "incidents.sqlite"
            db = open_store(path)
            try:
                for _ in range(2):
                    record_detection(db, "i1", "source", "transport_error", DETECTED)
                    record_verification(db, "i1", VERIFIED, "e1")
            finally:
                db.close()
            db = open_store(path)
            try:
                result = summarize(read_incidents(db), VERIFIED)
                self.assertEqual(result["incident_count"], 1)
                self.assertEqual(result["verified_recovery_count"], 1)
                self.assertEqual(result["mean_detection_to_verification_hours"], 2)
            finally:
                db.close()

    def test_conflicts_do_not_overwrite(self):
        db = open_store(":memory:")
        try:
            record_detection(db, "i1", "source", "unknown", DETECTED)
            with self.assertRaises(ValueError):
                record_detection(db, "i1", "other", "unknown", DETECTED)
            with self.assertRaises(ValueError):
                record_verification(db, "i1", "2026-12-07T00:00:00+00:00", "e1")
            record_verification(db, "i1", VERIFIED, "e1")
            with self.assertRaises(ValueError):
                record_verification(db, "i1", VERIFIED, "different")
            self.assertEqual(read_incidents(db)[0]["evidence_id"], "e1")
        finally:
            db.close()


if __name__ == "__main__":
    unittest.main()
