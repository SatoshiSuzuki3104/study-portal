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


class PublicationTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.source = self.root / "input.json"
        self.source.write_text("[]")
        self.out = self.root / "out"
        analysis_patch = patch(
            "sounding_analysis_replay.sounding_analysis.analyze", side_effect=analyze
        )
        analysis_patch.start()
        self.addCleanup(analysis_patch.stop)

    def test_failure_each_publication_step_and_fresh_retry(self):
        original = Path.hardlink_to
        for fail_at in range(1, 6):
            with self.subTest(fail_at=fail_at):
                target = self.root / f"out-{fail_at}"
                calls = 0

                def link(dest, src):
                    nonlocal calls
                    calls += 1
                    if calls == fail_at:
                        raise OSError("injected link failure")
                    return original(dest, src)

                with patch.object(Path, "hardlink_to", link):
                    with self.assertRaises(OSError):
                        create(self.source, target)
                self.assertEqual(len(list(target.iterdir())), fail_at - 1)
                self.assertFalse((target / "manifest.json").exists())
                with self.assertRaisesRegex(ValueError, "incomplete replay"):
                    replay(target)
                with self.assertRaises(FileExistsError):
                    create(self.source, target)
                fresh = self.root / f"retry-{fail_at}"
                create(self.source, fresh)
                self.assertEqual(replay(fresh)["replay"], "exact_numerical_match")

    def test_reader_before_commit_marker(self):
        original = Path.hardlink_to

        def link(dest, src):
            with self.assertRaisesRegex(ValueError, "incomplete replay"):
                replay(self.out)
            return original(dest, src)

        with patch.object(Path, "hardlink_to", link):
            create(self.source, self.out)
        self.assertEqual(replay(self.out)["replay"], "exact_numerical_match")

    def test_competing_directory_creation_preserved(self):
        original = Path.mkdir

        def mkdir(path, *args, **kwargs):
            if path == self.out:
                original(path)
                (path / "sentinel").write_text("competitor")
            return original(path, *args, **kwargs)

        with patch.object(Path, "mkdir", mkdir):
            with self.assertRaises(FileExistsError):
                create(self.source, self.out)
        self.assertEqual([p.name for p in self.out.iterdir()], ["sentinel"])
        self.assertEqual((self.out / "sentinel").read_text(), "competitor")

    def test_no_overwrite_on_second_create(self):
        create(self.source, self.out)
        before = {p.name: p.read_bytes() for p in self.out.iterdir()}
        with self.assertRaises(FileExistsError):
            create(self.source, self.out)
        self.assertEqual(before, {p.name: p.read_bytes() for p in self.out.iterdir()})


if __name__ == "__main__":
    unittest.main()
