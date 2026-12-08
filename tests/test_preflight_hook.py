"""Exercise hook installation with temporary repositories only."""

from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

INSTALLER = Path(__file__).resolve().parents[1] / "scripts/install_preflight_hook.py"


class TestPreflightHook(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.root = Path(directory.name)
        subprocess.run(["git", "init", "-q", str(self.root)], check=True)
        scripts = self.root / "scripts"
        scripts.mkdir()
        self.installer = scripts / INSTALLER.name
        shutil.copyfile(INSTALLER, self.installer)
        self.hook = self.root / ".git/hooks/pre-commit"

    def install(self):
        return subprocess.run(
            [sys.executable, str(self.installer)], capture_output=True, check=False
        ).returncode

    def test_install_and_refuse_overwrite(self):
        self.assertEqual(self.install(), 0)
        original = self.hook.read_bytes()
        self.assertIn(b"scripts/preflight.py", original)
        self.assertEqual(self.install(), 1)
        self.assertEqual(self.hook.read_bytes(), original)

    def test_hook_rejects_failed_preflight(self):
        self.assertEqual(self.install(), 0)
        (self.root / "scripts/preflight.py").write_text(
            "raise SystemExit(1)\n", encoding="utf-8"
        )
        subprocess.run(["git", "add", "."], cwd=self.root, check=True)
        result = subprocess.run(
            [
                "git",
                "-c",
                "user.name=Test",
                "-c",
                "user.email=test@example.com",
                "commit",
                "-m",
                "blocked",
            ],
            cwd=self.root,
            capture_output=True,
            check=False,
        )
        self.assertNotEqual(result.returncode, 0)

    def test_hook_allows_successful_preflight(self):
        self.assertEqual(self.install(), 0)
        (self.root / "scripts/preflight.py").write_text(
            "raise SystemExit(0)\n", encoding="utf-8"
        )
        subprocess.run(["git", "add", "."], cwd=self.root, check=True)
        result = subprocess.run(
            [
                "git",
                "-c",
                "user.name=Test",
                "-c",
                "user.email=test@example.com",
                "commit",
                "-m",
                "allowed",
            ],
            cwd=self.root,
            capture_output=True,
            check=False,
        )
        self.assertEqual(result.returncode, 0, result.stderr.decode())

    def test_custom_hook_path_preserved(self):
        subprocess.run(
            ["git", "config", "core.hooksPath", "custom-hooks"],
            cwd=self.root,
            check=True,
        )
        self.assertEqual(self.install(), 1)
        self.assertFalse(self.hook.exists())

    def test_existing_hook_preserved(self):
        self.hook.write_text("existing hook\n", encoding="utf-8")
        self.assertEqual(self.install(), 1)
        self.assertEqual(self.hook.read_text(encoding="utf-8"), "existing hook\n")


if __name__ == "__main__":
    unittest.main()
