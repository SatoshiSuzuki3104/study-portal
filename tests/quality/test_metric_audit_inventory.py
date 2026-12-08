"""Synthetic tests for the read-only 700-metric inventory generator."""

import unittest

from scripts.metric_audit_inventory import build_inventory


def catalog_item(metric_id, name, category, unit, supported, stage, candidate):
    return {
        "id": metric_id,
        "name": name,
        "category": category,
        "unit": unit,
        "supported": supported,
        "stage": stage,
        "candidate_source": candidate,
    }


def ledger_item(
    metric_id,
    name,
    category,
    unit,
    stage,
    routes,
    *,
    connected=False,
    saved=False,
    display_verified=False,
    operational=False,
    validation="合成試験のみ",
):
    return {
        "metric_id": metric_id,
        "name": name,
        "category": category,
        "unit": unit,
        "implementation_state": stage,
        "routes": routes,
        "connected": connected,
        "saved": saved,
        "display_verified": display_verified,
        "operational": operational,
        "validation": validation,
        "license": "review required",
        "adapter": "fixture.py",
        "blocker": "synthetic fixture",
    }


class MetricAuditInventoryTests(unittest.TestCase):
    def test_classifies_metadata_readiness_without_claiming_display_success(self):
        catalog = {
            "metrics": [
                catalog_item(
                    "WX.01", "Daily maximum", "WX", "℃", True, "adapter_unverified", "provider_a"
                ),
                catalog_item(
                    "WX.02", "Daily minimum", "WX", "℃", True, "adapter_unverified", "provider_b"
                ),
                catalog_item(
                    "WX.03", "Humidity", "WX", "%", False, "not_implemented", "provider_c"
                ),
            ]
        }
        ledger = [
            ledger_item(
                "WX.01",
                "Daily maximum",
                "WX",
                "℃",
                "adapter_unverified",
                [
                    {
                        "source_id": "provider_a",
                        "data_kind": "OBS",
                        "source_url": "https://example.test/a",
                        "parser_version": "1",
                    }
                ],
                connected=True,
                saved=True,
                validation="本番取得・保存・再読込照合成功",
            ),
            ledger_item(
                "WX.02",
                "Daily minimum",
                "WX",
                "℃",
                "adapter_unverified",
                [
                    {
                        "source_id": "provider_b",
                        "data_kind": "FCST",
                        "source_url": "https://example.test/b",
                        "parser_version": "2",
                    }
                ],
            ),
            ledger_item(
                "WX.03",
                "Humidity",
                "WX",
                "%",
                "not_implemented",
                [],
            ),
        ]
        metric_rows, source_rows, summary = build_inventory(
            catalog,
            ledger,
            {"rules": [{"metric_id": "WX.02"}]},
        )

        self.assertEqual(summary["metric_count"], 3)
        self.assertEqual(summary["route_count"], 2)
        self.assertEqual(summary["unique_route_source_count"], 2)
        self.assertEqual(
            summary["inventory_state_counts"],
            {
                "NOT_IMPLEMENTED": 1,
                "PERSISTED_READBACK_CONFIRMED_DISPLAY_UNVERIFIED": 1,
                "ROUTE_CONFIGURED_UNVERIFIED": 1,
            },
        )
        rows = {row["metric_id"]: row for row in metric_rows}
        self.assertFalse(rows["WX.01"]["display_verified"])
        self.assertFalse(rows["WX.01"]["operational"])
        self.assertEqual(
            rows["WX.01"]["record_level_classification_scope"],
            "NOT_COVERED_BY_GENERIC_RECORD_CLASSIFIER",
        )
        self.assertTrue(rows["WX.02"]["quality_rule_review"])
        self.assertEqual(rows["WX.03"]["route_count"], 0)
        self.assertEqual(len(source_rows), 2)

    def test_rejects_duplicate_metric_ids(self):
        item = catalog_item(
            "WX.01", "Daily maximum", "WX", "℃", False, "not_implemented", "provider_a"
        )
        with self.assertRaisesRegex(ValueError, "duplicate catalog"):
            build_inventory({"metrics": [item, item]}, [], {"rules": []})

    def test_rejects_catalog_ledger_field_mismatch(self):
        catalog = {
            "metrics": [
                catalog_item(
                    "WX.01", "Daily maximum", "WX", "℃", False, "not_implemented", "provider_a"
                )
            ]
        }
        ledger = [ledger_item("WX.01", "Daily maximum", "WX", "mm", "not_implemented", [])]
        with self.assertRaisesRegex(ValueError, "mismatch for unit"):
            build_inventory(catalog, ledger, {"rules": []})

    def test_rejects_supported_flag_without_routes(self):
        catalog = {
            "metrics": [
                catalog_item(
                    "WX.01", "Daily maximum", "WX", "℃", True, "adapter_unverified", "provider_a"
                )
            ]
        }
        ledger = [ledger_item("WX.01", "Daily maximum", "WX", "℃", "adapter_unverified", [])]
        with self.assertRaisesRegex(ValueError, "supported flag"):
            build_inventory(catalog, ledger, {"rules": []})


if __name__ == "__main__":
    unittest.main()
