import json
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch

import validate


class EditorialLedgerTest(unittest.TestCase):
    def write_fixture(self, repo):
        base = repo / validate.BASE
        base.mkdir(parents=True)
        (repo / "world500_catalog.json").write_text(
            json.dumps({"metrics": [{"id": metric_id, "unit": "m"} for metric_id in self.ids]})
        )
        (base / "manifest.json").write_text(
            json.dumps({"items": {"WX.01": {"file": "WX.json"}, "WX.02": {"file": "WX.json"}}})
        )
        (base / "WX.json").write_text(
            json.dumps(
                {
                    "items": {
                        "WX.02": {
                            "metric_id": "WX.02",
                            "unit": "m",
                            "revision": 1,
                            "content_status": "作成中",
                        }
                    }
                }
            )
        )

    def git(self, repo, *args):
        return subprocess.check_output(["git", "-C", str(repo), *args], text=True).strip()

    def test_individual_revision_separates_legacy_and_missing(self):
        self.ids = ("WX.01", "WX.02", "WX.03")
        with tempfile.TemporaryDirectory() as directory:
            repo = Path(directory)
            self.git(repo, "init", "-q")
            self.write_fixture(repo)
            self.git(repo, "add", ".")
            self.git(
                repo,
                "-c",
                "user.name=Ledger fixture",
                "-c",
                "user.email=fixture@example.invalid",
                "commit",
                "-qm",
                "Add synthetic editorial ledger",
            )
            current = [{"id": "WX.01", "revision": 3, "status": "作成済み"}]
            with patch.object(validate, "check", return_value=current):
                report = validate.audit_ledger(repo)
                self.assertEqual(report["commit"], self.git(repo, "rev-parse", "HEAD"))
                self.assertEqual(report["catalog_count"], 3)
                self.assertEqual(report["individual"]["items"], current)
                self.assertEqual(report["legacy_only"]["items"][0]["id"], "WX.02")
                self.assertEqual(report["without_content_count"], 1)
                self.assertEqual(report["source_review"], "not_assessed")
                (repo / validate.BASE / "WX.json").write_text("{}")
                with self.assertRaisesRegex(validate.ContractValidationError, "commit the"):
                    validate.audit_ledger(repo)


if __name__ == "__main__":
    unittest.main()
