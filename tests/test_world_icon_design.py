"""Regression coverage for non-destructive icon design measurements."""

from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import unittest

from PIL import Image, ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from world_icon_design_audit import design_report, measure


class WorldIconDesignTests(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.directory = Path(temp.name)
        self.path = self.directory / "WX.01.png"

    def save_icon(self, bounds):
        image = Image.new("RGBA", (120, 120))
        ImageDraw.Draw(image).rectangle(bounds, fill=(30, 120, 210, 255))
        image.save(self.path)

    def test_centered_icon(self):
        self.save_icon((4, 4, 115, 115))
        result = measure(self.path)
        self.assertEqual(result["margins_ltrb"], [4, 4, 4, 4])
        self.assertEqual(result["flags"], [])
        self.assertTrue(result["pixel_identical_reencode"])

    def test_edge_and_small_motif(self):
        self.save_icon((0, 0, 20, 20))
        result = measure(self.path)
        self.assertIn("near_edge", result["flags"])
        self.assertIn("small_motif", result["flags"])
        self.assertIn("off_center", result["flags"])
        self.assertIn("low_coverage", result["flags"])

    def test_report_never_rewrites_original(self):
        self.save_icon((4, 4, 115, 115))
        original = self.path.read_bytes()
        catalog = {
            "metrics": [{"id": "WX.01", "category": "WX", "name": "最高気温"}],
        }
        result = design_report(catalog, self.directory)
        self.assertEqual(result["count"], 1)
        self.assertEqual(self.path.read_bytes(), original)
        self.assertGreaterEqual(result["potential_saving_bytes"], 0)


if __name__ == "__main__":
    unittest.main()
