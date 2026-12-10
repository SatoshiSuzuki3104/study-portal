"""Deterministic bundle composition; generated runtime files stay identical."""

import importlib.util
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location(
    "bundle_common", ROOT / "scripts" / "bundle_common.py"
)
bundle = importlib.util.module_from_spec(spec)
spec.loader.exec_module(bundle)


class BundleTests(unittest.TestCase):
    def test_exact_substitution_and_trailing_whitespace(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            (root / "template.js").write_text("before\nTOKEN\nafter\n", encoding="utf-8")
            (root / "part.js").write_text("let x = '日本語';\n\n", encoding="utf-8")
            result = bundle.compose(root, "template.js", "HEADER\n", [("TOKEN", "part.js")])
            self.assertEqual(result, "HEADER\nbefore\nlet x = '日本語';\nafter\n")

    def test_missing_or_duplicate_placeholder_fails(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            for text in ("", "TOKEN TOKEN"):
                (root / "template.js").write_text(text, encoding="utf-8")
                with self.assertRaisesRegex(SystemExit, "Expected one placeholder"):
                    bundle.compose(root, "template.js", "", [("TOKEN", "missing.js")])


class BundleWriteTests(unittest.TestCase):
    def test_matches_legacy_output(self):
        with tempfile.TemporaryDirectory() as directory:
            target = Path(directory) / "bundle.js"
            legacy = Path(directory) / "legacy.js"
            for result in ("", "日本語\n", "a\r\nb\n", "😀"):
                with self.subTest(result=result):
                    legacy.write_text(result, encoding="utf-8")
                    bundle.write_if_changed(target, result)
                    self.assertEqual(target.read_bytes(), legacy.read_bytes())

    def test_identical_bytes_do_not_write(self):
        with tempfile.TemporaryDirectory() as directory:
            target = Path(directory) / "bundle.js"
            self.assertTrue(bundle.write_if_changed(target, "a\n"))
            os.utime(target, (1000000000, 1000000000))
            original_mtime = target.stat().st_mtime_ns
            with patch.object(Path, "write_bytes", side_effect=AssertionError("unexpected write")):
                self.assertFalse(bundle.write_if_changed(target, "a\n"))
            self.assertEqual(target.stat().st_mtime_ns, original_mtime)

    def test_changed_and_invalid_bytes_are_replaced(self):
        with tempfile.TemporaryDirectory() as directory:
            target = Path(directory) / "bundle.js"
            target.write_bytes(b"\xff")
            self.assertTrue(bundle.write_if_changed(target, "a"))
            self.assertTrue(bundle.write_if_changed(target, "b"))
            self.assertEqual(target.read_bytes(), b"b")

    def test_read_errors_are_not_silenced(self):
        with tempfile.TemporaryDirectory() as directory:
            target = Path(directory) / "bundle.js"
            with patch.object(Path, "read_bytes", side_effect=PermissionError):
                with self.assertRaises(PermissionError):
                    bundle.write_if_changed(target, "a")


if __name__ == "__main__":
    unittest.main()
