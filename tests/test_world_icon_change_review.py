"""Regression cases for before/after icon comparison."""

from io import BytesIO
import unittest

from PIL import Image, PngImagePlugin

from scripts.world_icon_change_review import compare_pair, compare_snapshots


def png(image, level=6, metadata=None):
    buffer = BytesIO()
    image.save(buffer, format="PNG", compress_level=level, pnginfo=metadata)
    return buffer.getvalue()


class WorldIconChangeReviewTests(unittest.TestCase):
    def test_lossless_reencode_has_no_pixel_change(self):
        image = Image.new("RGBA", (120, 120), (12, 34, 56, 0))
        image.putpixel((60, 60), (255, 255, 255, 255))
        result = compare_pair(png(image, 0), png(image, 9))
        self.assertLess(result["delta_bytes"], 0)
        self.assertEqual(result["rgba_changed_pixels"], 0)
        self.assertFalse(result["visual_review_required"])
        self.assertTrue(all(row["changed_pixels"] == 0 for row in result["themes"].values()))

    def test_white_background_can_hide_alpha_damage(self):
        before = Image.new("RGBA", (120, 120))
        after = before.copy()
        after.putpixel((60, 60), (255, 255, 255, 255))
        result = compare_pair(png(before), png(after))
        self.assertEqual(result["themes"]["light"]["changed_pixels"], 0)
        self.assertEqual(result["themes"]["dark"]["changed_pixels"], 1)
        self.assertEqual(result["themes"]["dark"]["difference_bounds_ltrb"], (60, 60, 61, 61))
        self.assertTrue(result["visual_review_required"])

    def test_hidden_rgb_change_is_not_pixel_identical(self):
        before = Image.new("RGBA", (120, 120))
        after = before.copy()
        after.putpixel((30, 30), (10, 20, 30, 0))
        result = compare_pair(png(before), png(after))
        self.assertEqual(result["rgba_changed_pixels"], 1)
        self.assertTrue(result["visual_review_required"])
        self.assertTrue(all(row["changed_pixels"] == 0 for row in result["themes"].values()))

    def test_metadata_change_requires_review(self):
        image = Image.new("RGBA", (120, 120))
        info = PngImagePlugin.PngInfo()
        info.add_text("Description", "original")
        result = compare_pair(png(image, metadata=info), png(image))
        self.assertTrue(result["decoded_metadata_changed"])
        self.assertTrue(result["visual_review_required"])

    def test_inventory_loss_not_hidden_by_smaller_capacity(self):
        data = png(Image.new("RGBA", (120, 120)))
        result = compare_snapshots({"WX.01.png": data, "WX.02.png": data}, {"WX.01.png": data})
        self.assertTrue(result["capacity_non_growth"])
        self.assertFalse(result["inventory_unchanged"])
        self.assertEqual(result["removed"], ["WX.02.png"])
        self.assertEqual(result["changed_count"], 0)

    def test_bad_dimensions_rejected(self):
        before = png(Image.new("RGBA", (120, 120)))
        after = png(Image.new("RGBA", (60, 60)))
        with self.assertRaises(ValueError):
            compare_pair(before, after)


if __name__ == "__main__":
    unittest.main()
