"""Regression tests for non-destructive style comparison."""

from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from PIL import Image, ImageDraw

from scripts.world_icon_style_audit import FLOORS, compare, measure, report


def png(image):
    output = BytesIO()
    image.save(output, format="PNG")
    return output.getvalue()


class WorldIconStyleAuditTests(unittest.TestCase):
    def test_hidden_rgb_ignored(self):
        first = Image.new("RGBA", (120, 120), (255, 0, 0, 0))
        second = Image.new("RGBA", (120, 120), (0, 255, 0, 0))
        for image in (first, second):
            ImageDraw.Draw(image).rectangle((20, 20, 99, 99), fill=(0, 100, 255, 255))
        self.assertEqual(measure(png(first)), measure(png(second)))

    def test_centered_blue_motif(self):
        image = Image.new("RGBA", (120, 120))
        ImageDraw.Draw(image).rectangle((20, 20, 99, 99), fill=(0, 100, 255, 255))
        result = measure(png(image))
        self.assertEqual(result["blue_fraction"], 1)
        self.assertEqual(result["center_offset"], 0)
        self.assertAlmostEqual(result["visual_coverage"], 6400 / 14400, places=6)
        self.assertEqual(result["interior_contrast"], 0)

    def test_achromatic_pixels_have_no_hue_score(self):
        image = Image.new("RGBA", (120, 120), (128, 128, 128, 255))
        self.assertIsNone(measure(png(image))["blue_fraction"])

    def test_category_outlier_and_small_group(self):
        rows = [{"category": "A", "metrics": dict.fromkeys(FLOORS, 0.5)} for _ in range(10)]
        rows[0]["metrics"]["mean_saturation"] = 0
        rows.append({"category": "B", "metrics": dict.fromkeys(FLOORS, 0)})
        compare(rows)
        self.assertEqual(rows[0]["review_reasons"], ["mean_saturation"])
        self.assertEqual(rows[-1]["review_reasons"], [])

    def test_report_preserves_source(self):
        with TemporaryDirectory() as directory:
            path = Path(directory) / "WX.01.png"
            data = png(Image.new("RGBA", (120, 120), (0, 100, 255, 255)))
            path.write_bytes(data)
            result = report(path.parent)
            self.assertEqual(result["count"], 1)
            self.assertEqual(path.read_bytes(), data)


if __name__ == "__main__":
    unittest.main()
