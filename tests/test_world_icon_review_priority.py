"""Regression coverage for the review-only queue."""

import unittest

from scripts.world_icon_review_priority import build_queue


def fixture():
    review = []
    design = []
    style = []
    for index in range(1, 6):
        metric_id = f"WX.{index:02d}"
        review.append(
            {
                "id": metric_id,
                "category": "WX",
                "name": metric_id,
                "unit": "",
                "sha256": str(index) * 64,
                "bytes": 100,
                "semantic": "pending",
                "design": "pending",
                "notes": "",
            }
        )
        design.append(
            {
                "id": metric_id,
                "category": "WX",
                "bytes": 100,
                "alpha_review_candidate": False,
                "detail_review_candidate": False,
                "flags": [],
                "potential_saving_bytes": 20,
            }
        )
        style.append(
            {
                "id": metric_id,
                "category": "WX",
                "sha256": str(index) * 64,
                "review_reasons": [],
            }
        )
    return {"count": 5, "items": design}, {"count": 5, "items": style}, review


class WorldIconPriorityTests(unittest.TestCase):
    def test_related_flags_count_once(self):
        design, style, review = fixture()
        design["items"][0]["flags"] = ["small_motif", "low_coverage"]
        style["items"][0]["review_reasons"] = ["visual_coverage", "center_offset"]
        row = build_queue(design, style, review)["items"][0]
        self.assertEqual(row["families"], ["framing"])
        self.assertEqual(row["family_count"], 1)
        self.assertEqual(row["priority"], 3)
        self.assertEqual(len(row["reasons"]), 4)

    def test_manual_status_and_priority(self):
        design, style, review = fixture()
        design["items"][0]["flags"] = ["small_motif"]
        design["items"][0]["alpha_review_candidate"] = True
        review[1]["semantic"] = "revise"
        review[2]["semantic"] = review[2]["design"] = "pass"
        design["items"][2]["alpha_review_candidate"] = True
        result = build_queue(design, style, review)
        self.assertEqual(result["items"][0]["id"], "WX.02")
        self.assertEqual(result["items"][1]["id"], "WX.01")
        by_id = {row["id"]: row for row in result["items"]}
        self.assertEqual(by_id["WX.03"]["priority"], 4)
        self.assertEqual(result["candidate_count"], 2)

    def test_stale_hash_and_missing_rows_rejected(self):
        design, style, review = fixture()
        style["items"][0]["sha256"] = "changed"
        with self.assertRaisesRegex(ValueError, "revision mismatch"):
            build_queue(design, style, review)
        style["items"].pop()
        with self.assertRaisesRegex(ValueError, "inventories differ"):
            build_queue(design, style, review)

    def test_duplicate_ids_rejected(self):
        design, style, review = fixture()
        review.append(review[0].copy())
        with self.assertRaisesRegex(ValueError, "Duplicate"):
            build_queue(design, style, review)

    def test_missing_alpha_audit_not_treated_as_pass(self):
        design, style, review = fixture()
        del design["items"][0]["alpha_review_candidate"]
        with self.assertRaises(KeyError):
            build_queue(design, style, review)

    def test_savings_not_quality_score(self):
        design, style, review = fixture()
        design["items"][0]["potential_saving_bytes"] = 10000
        row = build_queue(design, style, review)["items"][0]
        self.assertEqual(row["priority"], 4)
        self.assertEqual(row["family_count"], 0)


if __name__ == "__main__":
    unittest.main()
