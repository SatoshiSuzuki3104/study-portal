"""Verify original-byte evidence replay without network access."""

import datetime as dt
import io
import json
import tempfile
import unittest
from pathlib import Path

from jma_upper_air_probe import JST
from sounding_original_evidence import capture, verify

WHEN = dt.datetime(2026, 9, 26, 21, tzinfo=JST)


def fake_open(request, timeout):
    thermo = "daily_uth.php" in request.full_url
    fields = ("気温(°C)", "相対湿度(%)") if thermo else ("風速(m/s)", "風向(°)")
    html = (
        "<h1>潮岬2026年9月26日21時</h1><table>"
        "<tr><th>気圧(hPa)</th><th>ジオポテンシャル高度(m)</th>"
        f"<th>{fields[0]}</th><th>{fields[1]}</th><th>識別符</th></tr>"
        "<tr><td>1000</td><td>50</td><td>20</td><td>40</td><td></td></tr></table>"
    )
    return io.BytesIO(html.encode())


class EvidenceTests(unittest.TestCase):
    def test_roundtrip_and_no_overwrite(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "evidence"
            result = capture("47778", WHEN, path, opener=fake_open)
            self.assertEqual(result, verify(path))
            self.assertEqual(result["levels"], {"thermo": 1, "wind": 1})
            with self.assertRaises(FileExistsError):
                capture("47778", WHEN, path, opener=fake_open)

    def test_original_byte_tamper(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "evidence"
            capture("47778", WHEN, path, opener=fake_open)
            html = path / "thermo.html"
            html.write_bytes(html.read_bytes() + b" ")
            with self.assertRaisesRegex(ValueError, "checksum"):
                verify(path)

    def test_parsed_value_tamper(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "evidence"
            capture("47778", WHEN, path, opener=fake_open)
            file = path / "profiles.json"
            profiles = json.loads(file.read_text())
            profiles[0]["levels"][0]["temperature_c"] = 99
            file.write_text(json.dumps(profiles))
            with self.assertRaisesRegex(ValueError, "offline parse"):
                verify(path)


if __name__ == "__main__":
    unittest.main()
