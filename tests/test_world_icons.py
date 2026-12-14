"""Regression cases for world icon integrity checks."""

from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from PIL import Image

from scripts.check_world_icons import audit


class WorldIconAuditTests(unittest.TestCase):
    def setUp(self):
        self.temp = TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.directory = Path(self.temp.name)
        self.catalog = {"metrics": [{"id": "WX.01"}, {"id": "WX.02"}]}
        self.write_icon("WX.01.png", (220, 0, 0, 255))
        self.write_icon("WX.02.png", (0, 0, 220, 255))

    def write_icon(self, name, color, size=(120, 120), background=(0, 0, 0, 0)):
        image = Image.new("RGBA", size, background)
        image.putpixel((1, 1), color)
        image.save(self.directory / name)

    def report(self):
        return audit(self.catalog, self.directory)

    def assert_error(self, fragment):
        self.assertTrue(any(fragment in error for error in self.report()["errors"]), self.report())

    def test_valid(self):
        result = self.report()
        self.assertEqual(result["valid_count"], 2)
        self.assertEqual(result["errors"], [])

    def test_missing_and_orphan(self):
        (self.directory / "WX.01.png").rename(self.directory / "WX.03.png")
        self.assert_error("Missing icon: WX.01.png")
        self.assert_error("Unexpected icon: WX.03.png")

    def test_corrupt(self):
        (self.directory / "WX.01.png").write_bytes(b"not an image")
        self.assert_error("Invalid icon: WX.01.png")

    def test_truncated(self):
        path = self.directory / "WX.01.png"
        path.write_bytes(path.read_bytes()[:60])
        self.assert_error("Invalid icon: WX.01.png")

    def test_wrong_size(self):
        self.write_icon("WX.01.png", (255, 0, 0, 255), size=(100, 120))
        self.assert_error("expected (120, 120)")

    def test_opaque(self):
        self.write_icon("WX.01.png", (255, 0, 0, 255), background=(255, 255, 255, 255))
        self.assert_error("no fully transparent")

    def test_blank(self):
        self.write_icon("WX.01.png", (0, 0, 0, 0))
        self.assert_error("entire image is transparent")

    def test_duplicate(self):
        (self.directory / "WX.02.png").write_bytes((self.directory / "WX.01.png").read_bytes())
        self.assert_error("duplicate bytes")

    def test_byte_budget_report(self):
        report = self.report()
        total = sum(path.stat().st_size for path in self.directory.glob("*.png"))
        self.assertEqual(report["total_bytes"], total)
        self.assertEqual(report["remaining_bytes"], report["budget_bytes"] - total)

    def test_total_budget_boundary(self):
        total = self.report()["total_bytes"]
        with patch("scripts.check_world_icons.ICON_TOTAL_MAX_BYTES", total):
            self.assertEqual(self.report()["errors"], [])
        with patch("scripts.check_world_icons.ICON_TOTAL_MAX_BYTES", total - 1):
            self.assert_error("Icon total byte limit exceeded")

    def test_single_icon_budget(self):
        size = (self.directory / "WX.01.png").stat().st_size
        with patch("scripts.check_world_icons.ICON_MAX_BYTES", size - 1):
            self.assert_error("Icon byte limit exceeded: WX.01.png")

    def test_single_icon_warning(self):
        size = (self.directory / "WX.01.png").stat().st_size
        with patch("scripts.check_world_icons.ICON_WARN_BYTES", size - 1):
            report = self.report()
            self.assertEqual(report["errors"], [])
            self.assertTrue(any("Large icon: WX.01.png" in item for item in report["warnings"]))

    def test_catalog_duplicate(self):
        self.catalog["metrics"].append({"id": "WX.01"})
        self.assert_error("Invalid or duplicate catalog ID")


if __name__ == "__main__":
    unittest.main()
