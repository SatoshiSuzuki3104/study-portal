"""Regression checks for deterministic generated-file writes."""

import os
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from bundle_common import write_if_changed


class BundleWriteTests(unittest.TestCase):
    def test_matches_legacy_output(self):
        with TemporaryDirectory() as directory:
            target = Path(directory) / "bundle.js"
            legacy = Path(directory) / "legacy.js"
            for result in ("", "日本語\n", "a\r\nb\n", "😀"):
                with self.subTest(result=result):
                    legacy.write_text(result, encoding="utf-8")
                    write_if_changed(target, result)
                    self.assertEqual(target.read_bytes(), legacy.read_bytes())

    def test_identical_bytes_do_not_write(self):
        with TemporaryDirectory() as directory:
            target = Path(directory) / "bundle.js"
            self.assertTrue(write_if_changed(target, "a\n"))
            os.utime(target, (1000000000, 1000000000))
            original_mtime = target.stat().st_mtime_ns
            with patch.object(Path, "write_bytes", side_effect=AssertionError("unexpected write")):
                self.assertFalse(write_if_changed(target, "a\n"))
            self.assertEqual(target.stat().st_mtime_ns, original_mtime)

    def test_changed_and_invalid_bytes_are_replaced(self):
        with TemporaryDirectory() as directory:
            target = Path(directory) / "bundle.js"
            target.write_bytes(b"\xff")
            self.assertTrue(write_if_changed(target, "a"))
            self.assertTrue(write_if_changed(target, "b"))
            self.assertEqual(target.read_bytes(), b"b")

    def test_read_errors_are_not_silenced(self):
        with TemporaryDirectory() as directory:
            target = Path(directory) / "bundle.js"
            with patch.object(Path, "read_bytes", side_effect=PermissionError):
                with self.assertRaises(PermissionError):
                    write_if_changed(target, "a")


if __name__ == "__main__":
    unittest.main()
