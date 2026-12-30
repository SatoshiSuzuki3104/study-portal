import unittest

from origin_summary import describe


class OriginSummaryTests(unittest.TestCase):
    def test_changes(self):
        self.assertIn("日記", describe("Add files via upload", False, [("M", "diary418.js")], {}))
        self.assertIn("削除", describe("Delete old", False, [("D", "old.md")], {}))
        self.assertIn(
            "森林面積",
            describe(
                "Draft AGR.01", False, [("A", "encyclopedia/AGR.01.json")], {"AGR.01": "森林面積"}
            ),
        )
        self.assertIn("変わっていません", describe("Merge", True, [], {}))
        self.assertIn("保存", describe("保存の改善", False, [("M", "cloud.js")], {}))
