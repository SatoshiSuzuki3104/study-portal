"""Exercise local revision preservation and quota rollback without production access."""

import datetime as dt
import hashlib
import json
import sqlite3
import tempfile
import unittest
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from jma_detailed_sounding_probe import ROOT, SPECS, parse_profile
from jma_upper_air_probe import JST
from sounding_local_store import ingest, read_revision, verified_copy

WHEN = dt.datetime(2026, 9, 26, 21, tzinfo=JST)
NOMINAL = WHEN.isoformat()


def evidence(path, temp=20, suffix="", live=False):
    path.mkdir()
    manifest = {
        "schema": "nexus-jma-original-evidence-v1",
        "station_id": "47778",
        "nominal_time": NOMINAL,
        "sources": {},
    }
    profiles = []
    for kind, spec in SPECS.items():
        fields = spec[1]
        value = temp if kind == "thermo" else 10
        html = (
            "<h1>潮岬2026年9月26日21時</h1><table>"
            "<tr><th>気圧(hPa)</th><th>ジオポテンシャル高度(m)</th>"
            f"<th>{fields[0]}</th><th>{fields[1]}</th><th>識別符</th></tr>"
            f"<tr><td>1000</td><td>50</td><td>{value}</td><td>40</td>"
            "<td></td></tr></table>" + suffix
        ).encode()
        url = (
            ROOT
            + spec[0]
            + "?"
            + urlencode(
                {
                    "point": "47778",
                    "year": 2026,
                    "month": 9,
                    "day": 26,
                    "hour": 21,
                    "atm": "",
                    "view": "",
                }
            )
        )
        fetched = "2026-09-26T23:00:00+09:00"
        if live:
            request = Request(url, headers={"User-Agent": "StudyPortal-NEXUS/1.0"})
            with urlopen(request, timeout=25) as response:
                html = response.read(2_000_001)
            if not 0 < len(html) <= 2_000_000:
                raise ValueError("invalid response size")
            fetched = dt.datetime.now(JST).isoformat()
        manifest["sources"][kind] = {
            "source_url": url,
            "fetched_at": fetched,
            "raw_sha256": hashlib.sha256(html).hexdigest(),
            "bytes": len(html),
        }
        profile = parse_profile(html, "47778", WHEN, kind)
        profile.update(source_url=url, fetched_at=fetched)
        profiles.append(profile)
        (path / (kind + ".html")).write_bytes(html)
    (path / "manifest.json").write_text(json.dumps(manifest), encoding="utf-8")
    (path / "profiles.json").write_text(json.dumps(profiles), encoding="utf-8")


class RevisionTests(unittest.TestCase):
    def test_duplicate_and_correction(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            db = root / "archive.sqlite"
            first, second, third = (root / x for x in ("first", "second", "third"))
            evidence(first)
            evidence(second, suffix="<!-- changed page -->")
            evidence(third, temp=21)
            self.assertEqual(ingest(db, first, 100000)["status"], "initial")
            self.assertEqual(ingest(db, first, 100000)["status"], "duplicate_evidence")
            self.assertEqual(ingest(db, second, 100000)["status"], "evidence_changed")
            self.assertEqual(ingest(db, third, 100000)["status"], "observation_changed")
            self.assertEqual(
                read_revision(db, "47778", NOMINAL, 1)["profiles"][0]["levels"][0]["temperature_c"],
                20,
            )
            self.assertEqual(
                read_revision(db, "47778", NOMINAL, 3)["profiles"][0]["levels"][0]["temperature_c"],
                21,
            )

            # A later correction back to the original value is still a new revision.
            self.assertEqual(ingest(db, first, 100000)["status"], "observation_changed")
            self.assertEqual(
                read_revision(db, "47778", NOMINAL, 4)["profiles"][0]["levels"][0]["temperature_c"],
                20,
            )

    def test_quota_preserves_existing_revision(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            db = root / "archive.sqlite"
            first, second = root / "first", root / "second"
            evidence(first)
            evidence(second, temp=21)
            result = ingest(db, first, 100000)
            with self.assertRaisesRegex(ValueError, "quota"):
                ingest(db, second, result["used_bytes"])
            with sqlite3.connect(db) as conn:
                self.assertEqual(conn.execute("SELECT COUNT(*) FROM revisions").fetchone()[0], 1)

    def test_verified_backup_restore_and_overwrite_guard(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            db, backup, restored = (root / name for name in ("db", "backup", "restored"))
            first, second = root / "first", root / "second"
            evidence(first)
            evidence(second, temp=21)
            ingest(db, first, 100000)
            ingest(db, second, 100000)
            report = verified_copy(db, backup)
            restored_report = verified_copy(backup, restored)
            self.assertEqual(report["logical_sha256"], restored_report["logical_sha256"])
            self.assertEqual(report["revisions"], 2)
            self.assertEqual(
                read_revision(db, "47778", NOMINAL, 1),
                read_revision(restored, "47778", NOMINAL, 1),
            )
            self.assertEqual(
                read_revision(db, "47778", NOMINAL, 2),
                read_revision(restored, "47778", NOMINAL, 2),
            )
            with self.assertRaises(FileExistsError):
                verified_copy(db, backup)

    def test_corrupted_backup_source_is_not_published(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            db, backup, first = root / "db", root / "backup", root / "first"
            evidence(first)
            ingest(db, first, 100000)
            with sqlite3.connect(db) as conn:
                conn.execute("UPDATE revisions SET payload_hash='corrupted'")
            with self.assertRaisesRegex(ValueError, "checksum"):
                verified_copy(db, backup)
            self.assertFalse(backup.exists())

    def test_invalid_source_rejected_before_insert(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            path, db = root / "first", root / "archive.sqlite"
            evidence(path)
            (path / "thermo.html").write_bytes(b"tampered")
            with self.assertRaisesRegex(ValueError, "checksum"):
                ingest(db, path, 100000)
            self.assertFalse(db.exists())


if __name__ == "__main__":
    unittest.main()
