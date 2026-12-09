"""Synthetic fixtures, not quotations from any actual law."""

import datetime as dt
import json
import unittest

from fetch_original import build_snapshot, compare_snapshots, source_url

LAW = "339AC0000000170"
NOW = dt.datetime(2026, 12, 9, tzinfo=dt.timezone.utc)


def element(tag, *children, **attrs):
    return {"tag": tag, "attr": attrs, "children": list(children)}


def fixture(sentence="模擬文", revision="A"):
    article = element(
        "Article",
        element("ArticleTitle", "第一条"),
        element("Paragraph", element("ParagraphSentence", element("Sentence", sentence)), Num="1"),
        Num="1",
    )
    return {
        "law_info": {"law_id": LAW},
        "revision_info": {"law_revision_id": LAW + "_" + revision},
        "law_full_text": element(
            "Law",
            element(
                "LawBody",
                element("MainProvision", article),
                element("SupplProvision", article),
                element("AppdxTable", element("AppdxTableTitle", "模擬別表")),
            ),
        ),
    }


def snapshot(data):
    return build_snapshot(json.dumps(data, ensure_ascii=False).encode(), LAW, NOW)


class OriginalTests(unittest.TestCase):
    def test_scope_and_appendix(self):
        result = snapshot(fixture())
        self.assertEqual(result["articleCount"], 2)
        self.assertEqual(len(result["entries"]), 3)
        self.assertEqual(result["entries"][1]["scope"], "supplementary")
        self.assertNotEqual(result["entries"][0]["path"], result["entries"][1]["path"])

    def test_wrong_law_id(self):
        data = fixture()
        data["law_info"]["law_id"] = "wrong"
        with self.assertRaises(ValueError):
            snapshot(data)

    def test_wrong_revision(self):
        data = fixture()
        data["revision_info"]["law_revision_id"] = "wrong"
        with self.assertRaises(ValueError):
            snapshot(data)

    def test_incomplete_root(self):
        data = fixture()
        data["law_full_text"] = element("Article")
        with self.assertRaises(ValueError):
            snapshot(data)

    def test_empty_law(self):
        data = fixture()
        data["law_full_text"] = element("Law", element("LawBody"))
        with self.assertRaises(ValueError):
            snapshot(data)

    def test_changed_text_requires_review(self):
        delta = compare_snapshots(snapshot(fixture()), snapshot(fixture("変更", "B")))
        self.assertTrue(delta["requiresReview"])
        self.assertEqual(len(delta["changedPaths"]), 2)

    def test_revision_only_requires_review(self):
        delta = compare_snapshots(snapshot(fixture()), snapshot(fixture(revision="B")))
        self.assertTrue(delta["requiresReview"])
        self.assertFalse(delta["treeChanged"])

    def test_unchanged(self):
        data = snapshot(fixture())
        self.assertFalse(compare_snapshots(data, data)["requiresReview"])

    def test_invalid_path(self):
        with self.assertRaises(ValueError):
            source_url("../invalid")

    def test_unverified_status(self):
        self.assertEqual(snapshot(fixture())["status"], "provider-response-not-editor-reviewed")

    def test_original_hash(self):
        data = fixture()
        first = snapshot(data)
        second = build_snapshot(json.dumps(data, ensure_ascii=False, indent=2).encode(), LAW, NOW)
        self.assertNotEqual(first["rawSha256"], second["rawSha256"])
        self.assertEqual(first["treeSha256"], second["treeSha256"])


if __name__ == "__main__":
    unittest.main()
