"""Synthetic tests for the JIHS structural probe."""

import hashlib
import unittest

from jihs_weekly_probe import MAX_BYTES, inspect, source_url


class TestWeeklyProbe(unittest.TestCase):
    def test_utf8_bom(self):
        raw = "地域,報告数\n大阪,0\n".encode("utf-8-sig")
        result = inspect(raw)
        self.assertEqual(result["sha256"], hashlib.sha256(raw).hexdigest())
        self.assertEqual(result["first_rows"][1], ["大阪", "0"])
        self.assertEqual(result["semantic_validation"], "not_performed")

    def test_cp932(self):
        raw = "地域,報告数\n大阪,\n".encode("cp932")
        result = inspect(raw)
        self.assertEqual(result["encoding"], "cp932")
        self.assertEqual(result["first_rows"][1], ["大阪", ""])

    def test_reject_invalid_documents(self):
        for raw in (b"", b"<html>error</html>", b"a\x00,b\n1,2", b"a\nb\n"):
            with self.subTest(raw=raw), self.assertRaises(ValueError):
                inspect(raw)

    def test_reject_oversized(self):
        with self.assertRaises(ValueError):
            inspect(b"x" * (MAX_BYTES + 1))

    def test_week(self):
        self.assertTrue(source_url(2026, 48).endswith("/2026/48/2026-48-teiten.csv"))
        with self.assertRaises(ValueError):
            source_url(2026, 54)


if __name__ == "__main__":
    unittest.main()
