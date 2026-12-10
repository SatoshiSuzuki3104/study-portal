"""Check that compression never changes pixels or silently drops PNG metadata."""

from io import BytesIO
from pathlib import Path
import struct
from tempfile import TemporaryDirectory
import unittest
import zlib

from PIL import Image, PngImagePlugin

from scripts.world_icon_lossless import lossless_candidate, plain_png, stage


def fixture(metadata=False):
    image = Image.new("RGBA", (120, 120), (10, 20, 30, 0))
    image.putpixel((60, 60), (200, 100, 50, 255))
    buffer = BytesIO()
    info = PngImagePlugin.PngInfo()
    if metadata:
        info.add_text("Description", "preserve me")
    image.save(buffer, format="PNG", compress_level=0, pnginfo=info)
    return buffer.getvalue()


class WorldIconLosslessTests(unittest.TestCase):
    def test_exact_pixels_including_hidden_rgb(self):
        source = fixture()
        candidate = lossless_candidate(source)
        self.assertIsNotNone(candidate)
        self.assertLess(len(candidate), len(source))
        with Image.open(BytesIO(source)) as before, Image.open(BytesIO(candidate)) as after:
            self.assertEqual(before.tobytes(), after.tobytes())
            self.assertEqual(before.info, after.info)

    def test_metadata_and_trailing_bytes_rejected(self):
        self.assertIsNone(lossless_candidate(fixture(metadata=True)))
        self.assertFalse(plain_png(fixture() + b"extra"))

    def test_corruption_rejected(self):
        damaged = bytearray(fixture())
        damaged[50] ^= 1
        self.assertIsNone(lossless_candidate(bytes(damaged)))

    def test_16bit_rgba_rejected_before_pillow_truncation(self):
        def chunk(kind, payload):
            return (
                struct.pack(">I", len(payload))
                + kind
                + payload
                + struct.pack(">I", zlib.crc32(kind + payload))
            )

        header = struct.pack(">IIBBBBB", 120, 120, 16, 6, 0, 0, 0)
        for sample in (0x8000, 0x80FF):
            row = b"\x00" + struct.pack(">HHHH", sample, 0x1111, 0x2222, 0xFFFF) * 120
            source = (
                b"\x89PNG\r\n\x1a\n"
                + chunk(b"IHDR", header)
                + chunk(b"IDAT", zlib.compress(row * 120, 0))
                + chunk(b"IEND", b"")
            )
            self.assertTrue(plain_png(source))
            self.assertIsNone(lossless_candidate(source))

    def test_minimum_saving(self):
        source = fixture()
        self.assertIsNone(lossless_candidate(source, minimum_saving=len(source)))

    def test_stage_preserves_source_and_exclusions(self):
        with TemporaryDirectory() as directory:
            root = Path(directory)
            source = root / "source"
            source.mkdir()
            original = fixture()
            for name in ("WX.01", "WX.02"):
                (source / f"{name}.png").write_bytes(original)
            output = root / "review"
            report = stage(source, output, exclude=["WX.02"])
            self.assertEqual(report["candidate_count"], 1)
            self.assertEqual(report["scanned"], 1)
            self.assertEqual((source / "WX.01.png").read_bytes(), original)
            self.assertFalse((output / "WX.02.png").exists())
            self.assertTrue((output / "manifest.json").is_file())
            with self.assertRaises(ValueError):
                stage(source, source / "nested")
            with self.assertRaises(FileExistsError):
                stage(source, output)


if __name__ == "__main__":
    unittest.main()
