"""Offline catalog and multi-law probe regression tests."""

import json
import tempfile
import unittest
from pathlib import Path

from probe_catalog import CATALOG, run_probe, validate_catalog
from test_fetch_original import fixture


class CatalogTests(unittest.TestCase):
    def setUp(self):
        self.data = json.loads(CATALOG.read_text(encoding="utf-8"))

    def test_five_api_sources(self):
        self.assertEqual(len(validate_catalog(self.data)), 5)

    def test_document_excluded_from_api(self):
        self.assertTrue(all(law["kind"] == "egov" for law in validate_catalog(self.data)))

    def test_duplicate_rejected(self):
        self.data["laws"].append(self.data["laws"][0])
        with self.assertRaises(ValueError):
            validate_catalog(self.data)

    def test_source_mismatch_rejected(self):
        self.data["laws"][0]["source"] = "https://example.org"
        with self.assertRaises(ValueError):
            validate_catalog(self.data)

    def test_partial_failure_retains_other_evidence(self):
        def downloader(law_id):
            if law_id != "339AC0000000170":
                raise OSError("synthetic unavailable")
            return json.dumps(fixture(), ensure_ascii=False).encode()

        with tempfile.TemporaryDirectory() as folder:
            target = Path(folder) / "evidence"
            report = run_probe(self.data, target, downloader)
            results = report["results"]
            self.assertEqual(results[0]["status"], "provider-response-not-editor-reviewed")
            self.assertEqual(sum(row["status"] == "failed" for row in results), 4)
            self.assertTrue((target / "339AC0000000170" / "projection" / "manifest.json").exists())
            self.assertTrue((target / "report.json").exists())


if __name__ == "__main__":
    unittest.main()
