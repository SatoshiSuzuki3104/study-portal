"""Test replay integrity and refusal to compare incompatible analysis environments."""

import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from sounding_analysis_replay import create, replay

REPORT = {
    "station_id": "47778",
    "nominal_time": "2026-09-26T21:00:00+09:00",
    "cape_j_kg": 328.4,
    "cin_j_kg": -41.1,
}


def analyze(profiles, image):
    image.write_bytes(b"synthetic PNG")
    return REPORT.copy()


class ReplayTests(unittest.TestCase):
    def test_exact_replay_and_no_overwrite(self):
        with (
            tempfile.TemporaryDirectory() as tmp,
            patch("sounding_analysis_replay.sounding_analysis.analyze", side_effect=analyze),
        ):
            root = Path(tmp)
            input_path = root / "input.json"
            input_path.write_text("[]")
            directory = root / "replay"
            create(input_path, directory)
            self.assertEqual(replay(directory)["replay"], "exact_numerical_match")
            with self.assertRaises(FileExistsError):
                create(input_path, directory)

    def test_tampered_input_and_environment(self):
        with (
            tempfile.TemporaryDirectory() as tmp,
            patch("sounding_analysis_replay.sounding_analysis.analyze", side_effect=analyze),
        ):
            root = Path(tmp)
            input_path = root / "input.json"
            input_path.write_text("[]")
            directory = root / "replay"
            create(input_path, directory)
            with patch("sounding_analysis_replay.environment", return_value={}):
                with self.assertRaisesRegex(ValueError, "environment differs"):
                    replay(directory)
            (directory / "observation.json").write_text("[1]")
            with self.assertRaisesRegex(ValueError, "checksum"):
                replay(directory)

    def test_recalculation_difference(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            input_path = root / "input.json"
            input_path.write_text(json.dumps([]))
            directory = root / "replay"
            with patch("sounding_analysis_replay.sounding_analysis.analyze", side_effect=analyze):
                create(input_path, directory)
            with patch(
                "sounding_analysis_replay.sounding_analysis.analyze",
                return_value={**REPORT, "cape_j_kg": 999},
            ):
                with self.assertRaisesRegex(ValueError, "numerical report differs"):
                    replay(directory)


if __name__ == "__main__":
    unittest.main()
