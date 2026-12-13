"""Verify published partial law shards against their original artifact hashes."""

import hashlib
import json
import unittest
from pathlib import Path

from fetch_original import digest

ROOT = Path(__file__).parent
LAW = "339AC0000000170"


class PublishedOriginalTests(unittest.TestCase):
    def test_published_partial_count(self):
        manifest = json.loads((ROOT / "original" / LAW / "manifest.json").read_text())
        self.assertIn(manifest["publicationStatus"], ("partial", "complete-projection"))
        self.assertEqual(len(manifest["mainArticles"]), manifest["publishedArticleCount"])
        self.assertGreaterEqual(manifest["publishedArticleCount"], 5)
        self.assertEqual(manifest["mainArticleCount"], 390)

    def test_published_shards_match_evidence(self):
        folder = ROOT / "original" / LAW
        manifest = json.loads((folder / "manifest.json").read_text())
        expected = {
            "1": "49ee3966a82a03ac39933d6450fb613ea02a46a5",
            "39": "244536aaee7d28453300496845c65fd63e31e17b",
            "40": "f3322ce20df2d379151359b3b460eae0ed371054",
            "42": "91c07e7dfb3ebfdb64a37e1e199944b949f19d80",
            "43": "a7f7bd8b80ffca6ec5e1d6fe2941ea5859760ff7",
        }
        self.assertTrue(set(expected).issubset(manifest["mainArticles"]))
        for number, filename in manifest["mainArticles"].items():
            raw = (folder / filename).read_bytes()
            blob = hashlib.sha1(f"blob {len(raw)}\0".encode() + raw).hexdigest()
            if number in expected:
                self.assertEqual(blob, expected[number])
            article = json.loads(raw)
            self.assertEqual(article["revisionId"], manifest["revisionId"])
            self.assertEqual(article["entry"]["number"], number)
            self.assertEqual(digest(article["tree"]), article["entry"]["sha256"])
            self.assertIn(article["entry"], manifest["entries"])

    def test_audit_counts(self):
        audit = json.loads((ROOT / "source-audit.json").read_text())
        self.assertEqual(sum(row["mainArticles"] for row in audit["lawCounts"]), 901)
        self.assertEqual(sum(row["articleElements"] for row in audit["lawCounts"]), 1337)
        self.assertEqual(sum(row["projectionEntries"] for row in audit["lawCounts"]), 1591)
