"""Test the actual unified dispatcher with isolated command and Git fixtures."""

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


class PreflightTests(unittest.TestCase):
    def setUp(self):
        self.directory = tempfile.TemporaryDirectory(prefix="nexus preflight ")
        self.addCleanup(self.directory.cleanup)
        self.root = Path(self.directory.name)
        frontend = self.root / "tests/frontend"
        frontend.mkdir(parents=True)
        (frontend / "example.test.cjs").touch()
        root_patch = patch.object(preflight, "ROOT", self.root)
        root_patch.start()
        self.addCleanup(root_patch.stop)

    def invoke(self, failures=(), args=("--fail-fast",), snapshots=(True, True)):
        calls = []
        # Independent contract: never derive expected commands from the implementation.
        expected = [
            [sys.executable, "scripts/code_quality.py", "--check"],
            [sys.executable, "scripts/build_world.py"],
            [sys.executable, "scripts/build_encyclopedia.py"],
            [sys.executable, "scripts/build_study.py"],
            [sys.executable, "scripts/sync_catalog.py"],
            [sys.executable, "scripts/check_config_aliases.py"],
            ["node", "--test", "tests/frontend/example.test.cjs"],
            [sys.executable, "scripts/collector_inventory.py"],
            [
                sys.executable,
                "-m",
                "unittest",
                "discover",
                "-s",
                "world_backend",
                "-p",
                "test_collector_runner.py",
                "-v",
            ],
        ]

        def run(command, *, cwd, check):
            self.assertEqual(cwd, self.root)
            self.assertFalse(check)
            index = len(calls)
            calls.append(command)
            return subprocess.CompletedProcess(command, 23 if index in failures else 0)

        output = io.StringIO()
        errors = io.StringIO()
        with (
            patch.object(preflight, "snapshot_is_clean", side_effect=snapshots),
            patch.object(preflight.subprocess, "run", side_effect=run),
            redirect_stdout(output),
            redirect_stderr(errors),
        ):
            result = preflight.main(list(args))
        return result, calls, expected, output.getvalue(), errors.getvalue()

    def test_nine_checks_run_once_in_order(self):
        result, calls, expected, output, _ = self.invoke()
        self.assertEqual(result, 0)
        self.assertEqual(calls, expected)
        self.assertEqual(len(calls), 9)
        self.assertEqual(len({tuple(command) for command in calls}), 9)
        self.assertEqual(output.count("PASS:"), 9)
        self.assertIn("Full remote CI", output)

    def test_every_failure_stops_and_preserves_status(self):
        for index in range(9):
            with self.subTest(index=index):
                result, calls, expected, output, errors = self.invoke(failures=(index,))
                self.assertEqual(result, 23)
                self.assertEqual(calls, expected[: index + 1])
                self.assertEqual(output.count("PASS:"), index)
                self.assertIn("(exit 23)", errors)
                self.assertNotIn("Preflight passed", output)

    def test_default_collects_multiple_failures(self):
        result, calls, expected, output, errors = self.invoke(failures=(0, 8), args=())
        self.assertEqual(result, 1)
        self.assertEqual(calls, expected)
        self.assertEqual(errors.count("FAIL:"), 2)
        self.assertNotIn("Preflight passed", output)

    def test_dirty_snapshot_blocks_before_commands(self):
        result, calls, _, output, _ = self.invoke(snapshots=(False,))
        self.assertEqual(result, 1)
        self.assertEqual(calls, [])
        self.assertNotIn("Preflight passed", output)

    def test_changed_snapshot_blocks_success(self):
        result, calls, expected, output, errors = self.invoke(snapshots=(True, False))
        self.assertEqual(result, 1)
        self.assertEqual(calls, expected)
        self.assertIn("Working tree changed", errors)
        self.assertNotIn("Preflight passed", output)

    def test_frontend_selection_is_sorted_and_excludes_non_tests(self):
        frontend = self.root / "tests/frontend"
        (frontend / "aaa.test.cjs").touch()
        (frontend / "zzz.test.cjs").touch()
        (frontend / "helper.cjs").touch()
        commands = dict(preflight.checks())
        self.assertEqual(
            commands["Frontend unit tests"],
            [
                "node",
                "--test",
                "tests/frontend/aaa.test.cjs",
                "tests/frontend/example.test.cjs",
                "tests/frontend/zzz.test.cjs",
            ],
        )

    def test_missing_frontend_tests_rejected(self):
        (self.root / "tests/frontend/example.test.cjs").unlink()
        with self.assertRaisesRegex(ValueError, "No frontend tests"):
            preflight.checks()

    def test_real_git_snapshot_distinguishes_staged_changes(self):
        subprocess.run(["git", "init", "-q", str(self.root)], check=True)
        self.assertFalse(preflight.snapshot_is_clean())
        subprocess.run(["git", "add", "."], cwd=self.root, check=True)
        self.assertTrue(preflight.snapshot_is_clean())
        (self.root / "tests/frontend/example.test.cjs").write_text("changed", encoding="utf-8")
        self.assertFalse(preflight.snapshot_is_clean())

    def test_existing_hook_suite(self):
        result = subprocess.run(
            [sys.executable, str(ROOT / "tests/test_preflight_hook.py"), "-v"],
            capture_output=True,
            text=True,
            check=False,
        )
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)


if __name__ == "__main__":
    unittest.main()
