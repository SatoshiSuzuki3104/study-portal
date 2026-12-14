"""Synthetic tests for local source retention and as-of replay."""

import datetime as dt
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from nexus_core import JST
from river_raw_archive import (
    create_archive,
    create_backup,
    load_archive,
    replay,
    restore_as_of,
    restore_backup,
    save_archive,
    verify_backup,
)


class RiverRawArchiveTests(unittest.TestCase):
    def setUp(self):
        self.stamp = dt.datetime(2026, 12, 8, 12, tzinfo=JST)

    def parse_fixture(self, page, stamp, raw_hash):
        return [{"page": page, "stamp": stamp.isoformat(), "raw_hash": raw_hash}]

    @patch("river_raw_archive.gauge.parse")
    def test_archive_round_trip_and_versions(self, parser):
        parser.side_effect = self.parse_fixture
        with tempfile.TemporaryDirectory() as directory:
            first = create_archive(b"<html>first</html>", "utf-8", self.stamp)
            later = self.stamp + dt.timedelta(hours=1)
            second = create_archive(b"<html>second</html>", "utf-8", later)
            first_path = save_archive(directory, first)
            self.assertEqual(save_archive(directory, first), first_path)
            self.assertNotEqual(save_archive(directory, second), first_path)
            self.assertEqual(load_archive(first_path), first)
            self.assertEqual(restore_as_of(directory, self.stamp), first)
            self.assertEqual(restore_as_of(directory, later), second)
            self.assertEqual(replay(first), first["parsed_rows"])
            with self.assertRaises(ValueError):
                restore_as_of(directory, self.stamp - dt.timedelta(seconds=1))

    def test_real_parser_synthetic_html_replay(self):
        raw = """
        枚方(ひらかた)水位観測所
        氾濫注意水位 1m 避難判断水位 2m 氾濫危険水位 3m
        <table><tr><th>時刻</th><th>水位(m)</th></tr>
        <tr><td>12/8 00:00</td><td>-3.63</td></tr>
        <tr><td>01:00</td><td>-3.61</td></tr></table>
        <table><tr><th>時刻</th><th>水位(m)</th></tr></table>
        """.encode("utf-8")
        archive = create_archive(raw, "utf-8", self.stamp)
        rows = replay(archive)
        observed = next(row for row in rows if row["metric_id"] == "RIV.01")
        self.assertEqual(observed["value_numeric"], -3.61)
        self.assertEqual(len(observed["extra"]["hourly_samples"]), 2)

    @patch("river_raw_archive.gauge.parse")
    def test_backup_and_restore_preserve_all_generations(self, parser):
        parser.side_effect = self.parse_fixture
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            first = create_archive(b"first", "utf-8", self.stamp)
            later = self.stamp + dt.timedelta(hours=1)
            second = create_archive(b"second", "utf-8", later)
            save_archive(root / "source", first)
            save_archive(root / "source", second)
            backup = create_backup(root / "source", root / "backup")
            self.assertEqual(len(verify_backup(backup)), 2)
            self.assertEqual(restore_backup(backup, root / "restored"), 2)
            self.assertEqual(restore_as_of(root / "restored", self.stamp), first)
            self.assertEqual(restore_as_of(root / "restored", later), second)
            with self.assertRaises(FileExistsError):
                restore_backup(backup, root / "restored")

    @patch("river_raw_archive.gauge.parse")
    def test_write_failure_leaves_no_destination_and_retry_restores_every_generation(self, parser):
        parser.side_effect = self.parse_fixture
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            first = create_archive(b"first", "utf-8", self.stamp)
            later = self.stamp + dt.timedelta(hours=1)
            second = create_archive(b"second", "utf-8", later)
            save_archive(root / "source", first)
            save_archive(root / "source", second)
            backup = create_backup(root / "source", root / "backup")
            destination = root / "restored"

            def fail_second_write(staged, archive):
                if any(staged.glob("*.json")):
                    raise OSError("simulated write failure")
                return save_archive(staged, archive)

            with patch("river_raw_archive.save_archive", side_effect=fail_second_write):
                with self.assertRaisesRegex(OSError, "simulated write failure"):
                    restore_backup(backup, destination)

            self.assertFalse(destination.exists())
            self.assertEqual(list(root.glob(".river-restore-*")), [])
            self.assertEqual(restore_backup(backup, destination), 2)
            self.assertEqual(restore_as_of(destination, self.stamp), first)
            self.assertEqual(restore_as_of(destination, later), second)

    @patch("river_raw_archive.gauge.parse")
    def test_destination_created_during_restore_is_preserved(self, parser):
        parser.side_effect = self.parse_fixture
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            archive = create_archive(b"first", "utf-8", self.stamp)
            save_archive(root / "source", archive)
            backup = create_backup(root / "source", root / "backup")
            destination = root / "restored"

            def create_competing_destination(staged, entry):
                saved = save_archive(staged, entry)
                destination.mkdir()
                return saved

            with patch("river_raw_archive.save_archive", side_effect=create_competing_destination):
                with self.assertRaises(FileExistsError):
                    restore_backup(backup, destination)

            self.assertTrue(destination.is_dir())
            self.assertEqual(list(destination.iterdir()), [])

    @patch("river_raw_archive.gauge.parse")
    def test_corrupt_backup_rejected_before_restoration(self, parser):
        parser.side_effect = self.parse_fixture
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            archive = create_archive(b"first", "utf-8", self.stamp)
            save_archive(root / "source", archive)
            backup = create_backup(root / "source", root / "backup")
            backup.write_bytes(backup.read_bytes() + b"x")
            with self.assertRaises(ValueError):
                restore_backup(backup, root / "restored")
            self.assertFalse((root / "restored").exists())

    @patch("river_raw_archive.gauge.parse")
    def test_modified_archive_is_rejected(self, parser):
        parser.side_effect = self.parse_fixture
        with tempfile.TemporaryDirectory() as directory:
            archive = create_archive(b"<html>first</html>", "utf-8", self.stamp)
            path = save_archive(directory, archive)
            path.write_bytes(path.read_bytes() + b" ")
            with self.assertRaises(ValueError):
                load_archive(path)

    @patch("river_raw_archive.gauge.parse")
    def test_parser_change_is_not_replayed(self, parser):
        parser.side_effect = self.parse_fixture
        archive = create_archive(b"<html>first</html>", "utf-8", self.stamp)
        with patch("river_raw_archive.parser_hash", return_value="b" * 64):
            with self.assertRaises(ValueError):
                replay(archive)


if __name__ == "__main__":
    unittest.main()
