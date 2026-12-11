"""Synthetic daily-table fixture tests for the independent public snapshot."""

import datetime as dt
import hashlib
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

import jma_osaka_daily as daily
import public_osaka_snapshot as export
import test_jma_osaka_daily as fixtures


class PublicSnapshotTests(unittest.TestCase):
    def setUp(self):
        fixture = fixtures.DailyTests()
        fixture.setUp()
        self.day = fixture.day
        self.now = fixture.now
        self.pages = {
            daily.source_url(self.day, "main"): fixtures.fixture("main", fixture.main),
            daily.source_url(self.day, "detail"): fixtures.fixture("detail", fixture.detail),
        }

    def get(self, url):
        return self.pages[url]

    def test_exact_records_and_no_database(self):
        with patch.object(daily.c, "db_request", side_effect=AssertionError("database call")):
            with patch.object(daily, "get_saved_rows", side_effect=AssertionError("DB read")):
                data = export.snapshot(self.day, self.now, self.get)
        expected = []
        for layout in export.LAYOUTS:
            url = daily.source_url(self.day, layout)
            expected.extend(daily.parse(self.pages[url], self.day, self.now, layout))
        self.assertEqual(len(expected), 20)
        self.assertEqual(
            {row["metric_id"] for row in expected} - export.PILOT_V1, {"WX.01", "WX.02"}
        )
        expected = [row for row in expected if row["metric_id"] in export.PILOT_V1]
        self.assertEqual(data["records"], sorted(expected, key=lambda row: row["metric_id"]))
        self.assertEqual(len(data["records"]), 18)
        self.assertEqual(data["schema_version"], 1)
        self.assertEqual(sum(row["data_type"] == "DERIVED" for row in data["records"]), 3)

    def test_missing_is_not_zero(self):
        url = daily.source_url(self.day, "main")
        self.pages[url] = self.pages[url].replace(b">16.7<", b">16.7)<")
        with self.assertRaisesRegex(ValueError, "WX.03"):
            export.snapshot(self.day, self.now, self.get)

    def test_incomplete_day_rejected_before_fetch(self):
        with self.assertRaisesRegex(ValueError, "completed local day"):
            export.snapshot(self.now.astimezone(daily.c.JST).date(), self.now, self.get)

    def test_atomic_roundtrip_and_oversize_preserves_file(self):
        data = export.snapshot(self.day, self.now, self.get)
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "day.json"
            result = export.write_snapshot(path, data)
            original = path.read_bytes()
            self.assertEqual(json.loads(original), data)
            self.assertEqual(result["records"], 18)
            self.assertEqual(result["bytes"], len(original))
            with self.assertRaisesRegex(ValueError, "100 KB"):
                export.write_snapshot(path, dict(data, extra="x" * 100_000))
            self.assertEqual(path.read_bytes(), original)


class CommittedSnapshotTests(unittest.TestCase):
    def test_manifest_matches_committed_public_files(self):
        root = Path(__file__).resolve().parents[1] / "public-observations" / "jma-osaka"
        manifest = json.loads((root / "manifest.json").read_bytes())
        self.assertEqual(manifest["schema_version"], 1)
        self.assertEqual(manifest["source_id"], "jma_osaka_daily")
        self.assertEqual(manifest["scope"], "pilot; not live production feed")
        expected = set(
            "WX.03 WX.07 WX.08 WX.11 WX.12 WX.13 WX.15 WX.16 WX.17 "
            "WX.19 WX.20 WX.22 WX.23 WX.24 WX.44 WX.45 WX.55 WX.58".split()
        )
        derived = {"WX.07", "WX.44", "WX.45"}
        names = set()
        self.assertTrue(manifest["snapshots"])
        for entry in manifest["snapshots"]:
            day = dt.date.fromisoformat(entry["local_date"]).isoformat()
            self.assertEqual(entry["local_date"], day)
            name = day + ".json"
            self.assertEqual(entry["path"], name)
            self.assertNotIn(name, names)
            names.add(name)
            path = root / name
            self.assertFalse(path.is_symlink())
            raw = path.read_bytes()
            self.assertLessEqual(len(raw), 100_000)
            self.assertEqual(len(raw), entry["bytes"])
            self.assertEqual(hashlib.sha256(raw).hexdigest(), entry["sha256"])
            data = json.loads(raw)
            self.assertEqual(data["schema_version"], 1)
            self.assertEqual(data["source_id"], manifest["source_id"])
            self.assertEqual(data["local_date"], day)
            self.assertEqual(data["fetched_at"], entry["fetched_at"])
            rows = data["records"]
            self.assertEqual(len(rows), entry["records"])
            self.assertEqual(len(rows), len(expected))
            self.assertEqual({row["metric_id"] for row in rows}, expected)
            self.assertEqual(len({row["record_id"] for row in rows}), len(rows))
            for row in rows:
                self.assertEqual(row["source_id"], manifest["source_id"])
                self.assertEqual(row["location_id"], "jma-osaka-47772")
                self.assertEqual(row["local_date"], day)
                self.assertEqual(row["fetched_at"], data["fetched_at"])
                kind = "DERIVED" if row["metric_id"] in derived else "OBS"
                self.assertEqual(row["data_type"], kind)
        self.assertEqual({p.name for p in root.glob("*.json")}, names | {"manifest.json"})


if __name__ == "__main__":
    unittest.main()
