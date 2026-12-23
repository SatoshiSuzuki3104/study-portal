"""Full projected-law coverage and identity regression."""

import hashlib
import json
import unittest
from pathlib import Path

from fetch_original import digest

ROOT = Path(__file__).parent


class CompleteOriginalTests(unittest.TestCase):
    def test_full_projection_counts_and_identity(self):
        audit = json.loads((ROOT / "source-audit.json").read_text(encoding="utf-8"))
        evidence = json.loads((ROOT / "source-evidence.json").read_text(encoding="utf-8"))
        sources = {row["lawId"]: row for row in evidence["results"]}
        total_main = total_entries = 0
        self.assertEqual(len(audit["lawCounts"]), 5)
        for counts in audit["lawCounts"]:
            law_id = counts["lawId"]
            folder = ROOT / "original" / law_id
            manifest = json.loads((folder / "manifest.json").read_text(encoding="utf-8"))
            self.assertEqual(manifest["publicationStatus"], "complete-projection")
            self.assertEqual(manifest["rawSha256"], sources[law_id]["rawSha256"])
            self.assertEqual(manifest["revisionId"], sources[law_id]["revisionId"])
            self.assertEqual(manifest["articleCount"], counts["articleElements"])
            self.assertEqual(manifest["mainArticleCount"], counts["mainArticles"])
            if "source" in sources[law_id]:
                self.assertEqual(manifest["source"], sources[law_id]["source"])
                self.assertEqual(manifest["enforcementDate"], "2026-12-02")
            self.assertEqual(len(manifest["entries"]), counts["projectionEntries"])
            expected_main = {}
            expected_files = {"manifest.json"}
            for entry in manifest["entries"]:
                filename = hashlib.sha256(entry["path"].encode()).hexdigest() + ".json"
                self.assertNotIn(filename, expected_files)
                expected_files.add(filename)
                shard = json.loads((folder / filename).read_text(encoding="utf-8"))
                self.assertEqual(shard["entry"], entry)
                self.assertEqual(shard["lawId"], law_id)
                self.assertEqual(shard["revisionId"], manifest["revisionId"])
                self.assertEqual(digest(shard["tree"]), entry["sha256"])
                if entry["tag"] == "Article" and "/MainProvision[" in entry["path"]:
                    self.assertNotIn(entry["number"], expected_main)
                    expected_main[entry["number"]] = filename
            self.assertEqual(expected_main, manifest["mainArticles"])
            self.assertEqual(len(expected_main), counts["mainArticles"])
            self.assertEqual({p.name for p in folder.iterdir()}, expected_files)
            total_main += len(expected_main)
            total_entries += len(manifest["entries"])
        self.assertEqual(total_main, 921)
        self.assertEqual(total_entries, 1641)
        self.assertEqual(audit["publishedArticleCount"], total_main)
        self.assertEqual(audit["publishedProjectionEntries"], total_entries)
