"""Deterministic bundle composition; generated runtime files stay identical."""

import importlib.util
from pathlib import Path
import tempfile
import unittest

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


if __name__ == "__main__":
    unittest.main()
