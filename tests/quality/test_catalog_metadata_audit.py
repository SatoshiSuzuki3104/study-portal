"""Synthetic checks of the read-only metadata report."""

import copy
import unittest

from scripts.catalog_metadata_audit import audit, compare_catalogs


def metric(mid, name, unit="未設定", supported=False):
    return {
        "id": mid,
        "category": "WX",
        "name": name,
        "unit": unit,
        "supported": supported,
        "stage": "adapter_unverified" if supported else "not_implemented",
        "blocker": "synthetic",
        "candidate_source": "synthetic",
        "candidate_url": "https://example.invalid/",
    }


def catalog(*metrics):
    return {"groups": {"WX": "weather"}, "metrics": list(metrics)}


class CatalogMetadataTests(unittest.TestCase):
    def test_blank_unset_and_duplicate_candidates(self):
        data = catalog(metric("WX.01", "Ａ"), metric("WX.02", "A", ""))
        before = copy.deepcopy(data)
        result = audit(data)
        self.assertEqual(result["unit_unset_ids"], ["WX.01"])
        self.assertEqual(result["blank_unit_ids"], ["WX.02"])
        self.assertEqual(result["same_category_name_candidates"], [["WX.01", "WX.02"]])
        self.assertEqual(data, before)

    def test_unit_change_and_new_removed_ids(self):
        old = catalog(metric("WX.01", "temperature"), metric("WX.02", "old"))
        new = catalog(metric("WX.01", "temperature", "℃", True), metric("WX.03", "new"))
        result = compare_catalogs(old, new)
        self.assertEqual(result["added_ids"], ["WX.03"])
        self.assertEqual(result["removed_ids"], ["WX.02"])
        self.assertEqual(result["changed_fields"], {"stage": 1, "supported": 1, "unit": 1})
        self.assertEqual(result["unit_changes"][0]["after"], "℃")

    def test_invalid_catalog_is_not_silently_accepted(self):
        with self.assertRaisesRegex(ValueError, "Duplicate metric"):
            audit(catalog(metric("WX.01", "x"), metric("WX.01", "y")))


if __name__ == "__main__":
    unittest.main()
