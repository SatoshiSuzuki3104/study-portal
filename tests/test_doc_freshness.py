import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

from test_doc_contract_inventory import M, SCRIPT


class FreshnessTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.git("init", "-q")
        self.git("config", "user.name", "Fixture")
        self.git("config", "user.email", "fixture@example.invalid")
        for path in M.PATHS:
            self.write(
                path, "create table x(a int);\n" if path.endswith(".sql") else "'/v1/status'\n"
            )
        self.commit("source baseline")
        self.base = self.git("rev-parse", "HEAD")
        self.doc = "docs/API_DB_GENERATED.md"
        self.generate()
        self.commit("generated index")

    def git(self, *args):
        return (
            subprocess.check_output(["git", "-C", str(self.root), *args], stderr=subprocess.DEVNULL)
            .decode()
            .strip()
        )

    def write(self, path, text):
        f = self.root / path
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text(text, encoding="utf-8")

    def commit(self, message):
        self.git("add", "-A")
        self.git("commit", "-qm", message)

    def generate(self):
        p = subprocess.run(
            [sys.executable, str(SCRIPT), "--root", str(self.root), "--format", "markdown"],
            capture_output=True,
            text=True,
            check=True,
        )
        self.write(self.doc, p.stdout)

    def check(self, code, status):
        p = subprocess.run(
            [sys.executable, str(SCRIPT), "--root", str(self.root), "--check-doc", self.doc],
            capture_output=True,
            text=True,
        )
        self.assertEqual(p.returncode, code, p.stderr + p.stdout)
        result = json.loads(p.stdout)
        self.assertEqual(result["status"], status)
        return result

    def test_doc_only_commit_is_current(self):
        self.check(0, "current")

    def test_source_change_without_marker_change(self):
        self.write("cloud.js", "'/v1/status'\n// behavior changed\n")
        self.commit("change")
        self.assertEqual(self.check(1, "review_required")["changed_paths"], ["cloud.js"])

    def test_regenerate_after_source_change(self):
        self.write("cloud.js", "'/v1/grade'\n")
        self.commit("change")
        self.generate()
        self.commit("update generated index")
        self.check(0, "current")

    def test_document_tampering(self):
        p = self.root / self.doc
        p.write_text(p.read_text() + "extra\n")
        self.commit("tamper")
        self.assertFalse(self.check(1, "review_required")["document_matches_baseline"])

    def test_missing_document(self):
        (self.root / self.doc).unlink()
        self.commit("remove doc")
        self.check(2, "unknown")

    def test_missing_source(self):
        (self.root / "cloud.js").unlink()
        self.commit("remove source")
        self.check(2, "unknown")

    def test_dirty_worktree_ignored(self):
        self.write("cloud.js", "'/v1/grade'\n")
        self.write(self.doc, "invalid\n")
        self.check(0, "current")

    def test_unrelated_change(self):
        self.write("unrelated.txt", "changed\n")
        self.commit("unrelated change")
        self.check(0, "current")

    def test_invalid_baseline(self):
        self.write(self.doc, "Commit: `bad`\n")
        self.commit("invalid baseline")
        self.check(2, "unknown")

    def test_non_ancestor_baseline(self):
        head = self.git("rev-parse", "HEAD")
        self.git("checkout", "--detach", self.base)
        self.write("unrelated.txt", "branch\n")
        self.commit("side branch")
        self.generate()
        generated = (self.root / self.doc).read_text()
        (self.root / self.doc).unlink()
        self.git("checkout", "--detach", head)
        self.write(self.doc, generated)
        self.commit("index from unrelated branch")
        self.check(2, "unknown")


if __name__ == "__main__":
    unittest.main()
