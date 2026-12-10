"""Check opt-in browser preflight dispatch without starting live browsers."""

from contextlib import redirect_stderr, redirect_stdout
import importlib.util
import io
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[2]
SPEC = importlib.util.spec_from_file_location("preflight", ROOT / "scripts/preflight.py")
preflight = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(preflight)


class BrowserPreflightTests(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.root = Path(directory.name)
        for path in (
            "tests/frontend/example.test.cjs",
            "tests/browser/test_world_smoke.py",
            "tests/browser/test_discovery.py",
        ):
            file = self.root / path
            file.parent.mkdir(parents=True, exist_ok=True)
            file.touch()
        root_patch = patch.object(preflight, "ROOT", self.root)
        root_patch.start()
        self.addCleanup(root_patch.stop)

    def test_default_preserves_nine_checks(self):
        self.assertEqual(len(preflight.checks()), 9)

    def test_selected_browser_checks_run_once_in_requested_order(self):
        selected = preflight.checks(("discovery", "world", "discovery"))
        self.assertEqual(selected[:9], preflight.checks())
        self.assertEqual(
            selected[9:],
            (
                (
                    "Browser regression: discovery",
                    [sys.executable, "tests/browser/test_discovery.py"],
                ),
                (
                    "Browser regression: world",
                    [sys.executable, "tests/browser/test_world_smoke.py"],
                ),
            ),
        )

    def test_missing_browser_file_fails_closed(self):
        (self.root / "tests/browser/test_discovery.py").unlink()
        with self.assertRaisesRegex(ValueError, "Missing browser test"):
            preflight.checks(("discovery",))

    def test_browser_failure_blocks_success_and_preserves_exit_status(self):
        calls = []

        def run(command, *, cwd, check):
            self.assertEqual(cwd, self.root)
            self.assertFalse(check)
            calls.append(command)
            return subprocess.CompletedProcess(command, 7 if len(calls) == 10 else 0)

        output = io.StringIO()
        errors = io.StringIO()
        with (
            patch.object(preflight, "snapshot_is_clean", return_value=True),
            patch.object(preflight.subprocess, "run", side_effect=run),
            redirect_stdout(output),
            redirect_stderr(errors),
        ):
            result = preflight.main(["--fail-fast", "--browser", "world", "--browser", "discovery"])
        self.assertEqual(result, 7)
        self.assertEqual(len(calls), 10)
        self.assertEqual(calls[-1], [sys.executable, "tests/browser/test_world_smoke.py"])
        self.assertNotIn("Preflight passed", output.getvalue())
        self.assertIn("Browser regression: world", errors.getvalue())

    def test_invalid_browser_is_rejected(self):
        with redirect_stderr(io.StringIO()), self.assertRaises(SystemExit) as error:
            preflight.main(["--browser", "unknown"])
        self.assertEqual(error.exception.code, 2)


if __name__ == "__main__":
    unittest.main()
