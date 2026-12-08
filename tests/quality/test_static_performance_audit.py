"""Synthetic cases for the static performance inventory."""

import unittest

from scripts.static_performance_audit import blob_sizes, inventory, precache_paths, snapshot

SOURCE = """const ENTRY = './%E6%97%A5.html';
const ASSETS = [
  ENTRY,
  './app.js?v=1',
];
"""


class StaticPerformanceAuditTest(unittest.TestCase):
    def test_decode_and_query(self):
        self.assertEqual(
            precache_paths(SOURCE),
            [("./%E6%97%A5.html", "日.html"), ("./app.js?v=1", "app.js")],
        )

    def test_inventory_totals(self):
        report = inventory(
            {"日.html": 20, "app.js": 30, "assets/world-icons/a.png": 40}, SOURCE
        )
        self.assertEqual(report["tracked_bytes"], 90)
        self.assertEqual(report["precache_bytes"], 50)
        self.assertEqual(report["precache_entry_count"], 2)
        self.assertEqual(report["group_bytes"]["world_icons"], 40)

    def test_reject_missing_target(self):
        with self.assertRaises(ValueError):
            inventory({"日.html": 20}, SOURCE)

    def test_reject_unsupported_or_duplicate_entries(self):
        for value in (
            "dynamicAsset",
            "'./../app.js'",
            "'https://example.com/app.js'",
            "'./%2E%2E/app.js'",
            "'./app.js?v=1', './app.js?v=1'",
        ):
            with self.subTest(value=value), self.assertRaises(ValueError):
                precache_paths(SOURCE.replace("'./app.js?v=1'", value))

    def test_git_tree_parse(self):
        raw = b"100644 blob abc  20\tfile.js\0" b"120000 blob def  7\tlink\0"
        self.assertEqual(blob_sizes(raw), {"file.js": 20})

    def test_real_checkout(self):
        report = snapshot("HEAD")
        self.assertGreater(report["precache_entry_count"], 0)
        self.assertGreater(report["tracked_bytes"], report["precache_bytes"])
        self.assertEqual(len(report["commit"]), 40)


if __name__ == "__main__":
    unittest.main()
