"""Regression coverage for non-destructive icon design measurements."""

from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import unittest

from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from world_icon_design_audit import (
    assign_detail_candidates,
    design_report,
    detail_metrics,
    enclosed_alpha_regions,
    measure,
)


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

    def test_blur_reduces_strong_interior_edges(self):
        image = Image.new("RGBA", (120, 120), (255, 255, 255, 255))
        draw = ImageDraw.Draw(image)
        for x in range(0, 120, 8):
            draw.rectangle((x, 0, x + 3, 119), fill=(0, 0, 0, 255))
        sharp = detail_metrics(image)
        blurred = detail_metrics(image.filter(ImageFilter.GaussianBlur(3)))
        self.assertGreater(sharp["strong_edge_fraction"], blurred["strong_edge_fraction"])

    def test_transparency_edges_and_hidden_rgb_excluded(self):
        image = Image.new("RGBA", (120, 120), (255, 0, 0, 0))
        ImageDraw.Draw(image).rectangle((20, 20, 99, 99), fill=(0, 0, 0, 255))
        result = detail_metrics(image)
        self.assertEqual(result["mean_edge_delta"], 0)
        self.assertEqual(result["strong_edge_fraction"], 0)

    def test_insufficient_visible_pairs(self):
        image = Image.new("RGBA", (120, 120))
        image.putpixel((1, 1), (255, 255, 255, 255))
        self.assertIsNone(detail_metrics(image)["strong_edge_fraction"])

    def test_detail_candidates_relative_to_category(self):
        rows = [{"category": "WX", "detail": {"strong_edge_fraction": i / 100}} for i in range(20)]
        rows.extend({"category": "UP", "detail": {"strong_edge_fraction": 0.0}} for _ in range(10))
        rows.append({"category": "CLM", "detail": {"strong_edge_fraction": 0.0}})
        assign_detail_candidates(rows)
        self.assertEqual(sum(row["detail_review_candidate"] for row in rows), 2)
        self.assertTrue(rows[0]["detail_review_candidate"])
        self.assertFalse(rows[-1]["detail_review_candidate"])

    def test_enclosed_alpha_region_detected(self):
        image = Image.new("RGBA", (120, 120))
        draw = ImageDraw.Draw(image)
        draw.rectangle((10, 10, 109, 109), fill=(30, 120, 210, 255))
        draw.rectangle((40, 40, 59, 59), fill=(255, 255, 255, 100))
        self.assertEqual(
            enclosed_alpha_regions(image),
            [{"area": 400, "bounds_ltrb": [40, 40, 60, 60]}],
        )

    def test_exterior_connected_region_not_flagged(self):
        image = Image.new("RGBA", (120, 120))
        draw = ImageDraw.Draw(image)
        draw.rectangle((10, 10, 109, 109), fill=(30, 120, 210, 255))
        draw.rectangle((40, 0, 59, 59), fill=(0, 0, 0, 0))
        self.assertEqual(enclosed_alpha_regions(image), [])

    def test_small_enclosed_region_not_flagged(self):
        image = Image.new("RGBA", (120, 120), (30, 120, 210, 255))
        ImageDraw.Draw(image).rectangle((40, 40, 46, 46), fill=(0, 0, 0, 0))
        self.assertEqual(enclosed_alpha_regions(image), [])

    def test_alpha_threshold_and_area_boundary(self):
        image = Image.new("RGBA", (120, 120), (30, 120, 210, 255))
        draw = ImageDraw.Draw(image)
        draw.rectangle((10, 10, 17, 17), fill=(0, 0, 0, 127))
        draw.rectangle((30, 30, 39, 39), fill=(0, 0, 0, 128))
        self.assertEqual(enclosed_alpha_regions(image)[0]["area"], 64)
        self.assertEqual(len(enclosed_alpha_regions(image)), 1)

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
