"""Verify canonical metadata and the original collector's field declarations."""

import copy
import unittest

import collect
from nexus_catalog import load_catalog, validate_catalog, validate_field_units


class CatalogTests(unittest.TestCase):
    def test_current_catalog_and_adapter_fields(self):
        index = validate_catalog(load_catalog())
        self.assertGreaterEqual(len(index), 700)
        validate_field_units(collect.FIELDS, index)

    def test_duplicate_metric_rejected(self):
        data = load_catalog()
        data["metrics"].append(copy.deepcopy(data["metrics"][0]))
        with self.assertRaisesRegex(ValueError, "Duplicate metric"):
            validate_catalog(data)

    def test_invalid_canonical_unit_rejected(self):
        index = validate_catalog(load_catalog())
        with self.assertRaisesRegex(ValueError, "metric/unit mismatch"):
            validate_field_units({"temperature": ("WX.01", "K")}, index)

    def test_empty_unit_is_valid_for_text_metrics(self):
        index = validate_catalog(load_catalog())
        self.assertEqual(index["AST.28"]["unit"], "")


if __name__ == "__main__":
    unittest.main()
