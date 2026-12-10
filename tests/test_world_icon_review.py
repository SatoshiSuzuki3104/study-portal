"""Ensure manual icon review is not silently carried across asset revisions."""

import csv
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
import unittest

from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from world_icon_review import FIELDS, write_report


class WorldIconReviewTests(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.icons = self.root / "icons"
        self.icons.mkdir()
        self.output = self.root / "out"
        self.catalog = {
            "groups": {"WX": "地上気象"},
            "metrics": [{"id": "WX.01", "category": "WX", "name": "<気温>", "unit": "℃"}],
        }
        self.write_icon((255, 0, 0, 255))

    def write_icon(self, color):
        image = Image.new("RGBA", (120, 120))
        image.putpixel((1, 1), color)
        image.save(self.icons / "WX.01.png")

    def reviewed_csv(self):
        rows = write_report(self.catalog, self.icons, self.output)
        rows[0].update(semantic="pass", design="revise", notes="<確認>")
        prior = self.root / "prior.csv"
        with prior.open("w", encoding="utf-8-sig", newline="") as stream:
            writer = csv.DictWriter(stream, fieldnames=FIELDS)
            writer.writeheader()
            writer.writerows(rows)
        return prior

    def test_pending_and_offline_preview(self):
        rows = write_report(self.catalog, self.icons, self.output)
        self.assertEqual(rows[0]["semantic"], "pending")
        self.assertEqual(rows[0]["design"], "pending")
        html = (self.output / "world-icon-review.html").read_text(encoding="utf-8")
        self.assertIn("data:image/png;base64,", html)
        self.assertIn("&lt;気温&gt;", html)
        self.assertNotIn("<気温>", html)

    def test_matching_revision_preserves_review(self):
        prior = self.reviewed_csv()
        rows = write_report(self.catalog, self.icons, self.output, prior)
        self.assertEqual(rows[0]["semantic"], "pass")
        self.assertEqual(rows[0]["design"], "revise")
        self.assertEqual(rows[0]["notes"], "<確認>")

    def test_changed_image_invalidates_review(self):
        prior = self.reviewed_csv()
        self.write_icon((0, 0, 255, 255))
        rows = write_report(self.catalog, self.icons, self.output, prior)
        self.assertEqual(rows[0]["semantic"], "pending")
        self.assertEqual(rows[0]["design"], "pending")
        self.assertEqual(rows[0]["notes"], "")

    def test_changed_metadata_invalidates_review(self):
        prior = self.reviewed_csv()
        self.catalog["metrics"][0]["name"] = "最高気温"
        rows = write_report(self.catalog, self.icons, self.output, prior)
        self.assertEqual(rows[0]["semantic"], "pending")
        self.assertEqual(rows[0]["design"], "pending")

    def test_missing_image_refuses_report(self):
        (self.icons / "WX.01.png").unlink()
        with self.assertRaisesRegex(ValueError, "Missing icon"):
            write_report(self.catalog, self.icons, self.output)


if __name__ == "__main__":
    unittest.main()
