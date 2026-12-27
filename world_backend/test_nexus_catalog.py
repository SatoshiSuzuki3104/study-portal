"""Verify canonical metadata and the original collector's field declarations."""

import copy
import re
from pathlib import Path
import unittest

import collect
from display_coverage_replay import change, compare, display_catalog
from nexus_catalog import load_catalog, validate_catalog, validate_field_units


class CatalogTests(unittest.TestCase):
    def test_display_replay(self):
        master, extra = display_catalog()
        template = Path(__file__).resolve().parents[1] / "frontend/world/world.template.js"
        before_push = template.read_text(encoding="utf-8").split("WORLD500_CATALOG.push(m)", 1)[0]
        projected = dict(re.findall(r"id: '([^']+)',[^{}]*?unit: '([^']+)'", before_push))
        self.assertEqual(projected, {mid: item["unit"] for mid, item in extra.items()})
        self.assertEqual((len(master), len(extra)), (700, 3))

        def synthetic(ids):
            return {
                "metrics": [
                    {"metric_id": mid, "status": "query_error", "latest_record": None}
                    for mid in ids
                ],
                "metric_count": len(ids),
                "status_counts": {"query_error": len(ids)},
            }

        old = dict(synthetic(master), as_of_date="2026-12-22")
        new = dict(synthetic(master), as_of_date="2026-12-25")
        self.assertEqual(
            compare(old, new)["display_status_counts"], {"query_error": 700, "not_audited": 3}
        )
        new.update(
            runtime_supplement=synthetic(extra),
            display_metric_count=703,
            display_status_counts={"query_error": 703},
        )
        self.assertEqual(compare(old, new)["display_status_counts"], {"query_error": 703})
        new["metrics"][1] = new["metrics"][0]
        with self.assertRaises(ValueError):
            compare(old, new)

    def test_latest_metadata_does_not_prove_continuity(self):
        def saved(day, kind="OBS"):
            return {
                "status": "record_present",
                "latest_record": {"local_date": day, "source_id": "synthetic", "data_type": kind},
            }

        old = saved("2026-12-22")
        self.assertEqual(change(old, saved("2026-12-21")), "latest_date_regressed")
        self.assertEqual(change(old, {"status": "no_record_as_of"}), "presence_review")
        self.assertEqual(change(old, {"status": "query_error"}), "unknown")
        for kind in ("FCST", "ANALYSIS", "DERIVED", "CALC"):
            self.assertEqual(change(old, saved("2026-12-23", kind)), "different_source_or_kind")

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
