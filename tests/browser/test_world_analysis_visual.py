"""Deterministic unit tests for the visual comparison policy."""

from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from PIL import Image

from world_analysis_visual import compare_image, compare_sets


class VisualComparisonTests(unittest.TestCase):
    def test_equal_small_noise_and_changed_pixels(self):
        with TemporaryDirectory() as directory:
            root = Path(directory)
            base, head, diff = (root / name for name in ("base.png", "head.png", "diff.png"))
            Image.new("RGB", (100, 100), "white").save(base)
            Image.new("RGB", (100, 100), (250, 250, 250)).save(head)
            self.assertEqual(compare_image(base, head, diff)["status"], "within_tolerance")
            with Image.open(head) as image:
                image = image.convert("RGB")
                image.paste("black", (0, 0, 10, 10))
                image.save(head)
            result = compare_image(base, head, diff)
            self.assertEqual(result["status"], "changed")
            self.assertEqual(result["changed_pixels"], 100)
            self.assertTrue(diff.is_file())

    def test_size_and_coverage_changes(self):
        with TemporaryDirectory() as directory:
            output = Path(directory)
            base, head = output / "base", output / "head"
            base.mkdir()
            head.mkdir()
            Image.new("RGB", (10, 10)).save(base / "size.png")
            Image.new("RGB", (20, 10)).save(head / "size.png")
            Image.new("RGB", (10, 10)).save(base / "removed.png")
            Image.new("RGB", (10, 10)).save(head / "added.png")
            results = compare_sets(base, head, output)
            self.assertEqual(
                {item["image"]: item["status"] for item in results},
                {"added.png": "added", "removed.png": "removed", "size.png": "size_changed"},
            )


if __name__ == "__main__":
    unittest.main()
