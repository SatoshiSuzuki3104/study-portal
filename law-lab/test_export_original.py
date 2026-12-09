"""Tests use synthetic legal structures, not official quotations."""

import json
import tempfile
import unittest
from pathlib import Path

from export_original import project, write_projection
from test_fetch_original import fixture, snapshot


class ProjectionTests(unittest.TestCase):
    def setUp(self):
        self.data = fixture()
        self.raw = json.dumps(self.data, ensure_ascii=False).encode()
        self.index = snapshot(self.data)

    def test_all_index_entries_projected(self):
        manifest, payloads = project(self.raw, self.index)
        self.assertEqual(len(payloads), len(self.index["entries"]))
        self.assertEqual(manifest["articleCount"], 2)

    def test_main_article_and_supplement_separate(self):
        manifest, payloads = project(self.raw, self.index)
        self.assertEqual(list(manifest["mainArticles"]), ["1"])
        main = payloads[manifest["mainArticles"]["1"]]
        self.assertEqual(main["entry"]["scope"], "main-or-appendix")
        self.assertEqual(main["tree"]["tag"], "Article")

    def test_preserve_full_tree(self):
        manifest, payloads = project(self.raw, self.index)
        original = self.data["law_full_text"]["children"][0]["children"][0]["children"][0]
        self.assertEqual(payloads[manifest["mainArticles"]["1"]]["tree"], original)

    def test_tampered_evidence(self):
        with self.assertRaises(ValueError):
            project(self.raw + b" ", self.index)

    def test_tampered_index(self):
        self.index["entries"][0]["sha256"] = "invalid"
        with self.assertRaises(ValueError):
            project(self.raw, self.index)

    def test_output_cannot_be_overwritten(self):
        with tempfile.TemporaryDirectory() as folder:
            target = Path(folder) / "projection"
            write_projection(self.raw, self.index, target)
            self.assertTrue((target / "manifest.json").exists())
            with self.assertRaises(FileExistsError):
                write_projection(self.raw, self.index, target)


if __name__ == "__main__":
    unittest.main()
