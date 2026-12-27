"""Synthetic quality audit fixtures; no production records."""

import ast
import copy
from datetime import date, timedelta
from pathlib import Path
import unittest

from jihs_weekly_preview import preview
from jihs_weekly_probe import source_url
from test_jihs_weekly_probe import synthetic_table, validate
from nexus_catalog import load_catalog, validate_catalog
from nexus_data_quality import audit_row, audit_rows, load_rules


class WeeklyPreviewTests(unittest.TestCase):
    def evidence(self, week=48, missing=False):
        table = synthetic_table()
        if missing:
            next(row for row in table if row[0] == "大阪府")[4] = "-"
        report = validate(table)
        start = date.fromisocalendar(2026, week, 1)
        report.update(
            requested_year=2026,
            requested_week=week,
            source_url=source_url(2026, week),
            period_start=start.isoformat(),
            period_end=(start + timedelta(days=6)).isoformat(),
            document_created_date=(start + timedelta(days=9)).isoformat(),
            fetched_at="2026-12-26T00:00:00Z",
        )
        return report

    def test_weekly_identity_and_gaps(self):
        a = self.evidence()
        points = preview([self.evidence(51), a, self.evidence(49), a])["points"]
        self.assertEqual(len(points), 36)
        self.assertEqual(sum(p["connect_previous"] for p in points), 12)
        self.assertEqual(points[0]["valid_from"], "2026-11-22T15:00:00Z")
        self.assertEqual(points[0]["valid_to"], "2026-11-29T15:00:00Z")
        self.assertEqual({p["unit"] for p in points}, {"件", "件/定点"})

    def test_missing_rate_preserves_count_and_breaks_line(self):
        points = preview([self.evidence(), self.evidence(49, True), self.evidence(50)])["points"]
        series = [p for p in points if p["series"][:2] == ["SOC.01", "osaka"]]
        self.assertEqual([p["published"] for p in series], [1, 1, 1, "0.10", None, "0.10"])
        self.assertEqual(series[4]["missing_token"], "-")
        self.assertFalse(series[5]["connect_previous"])

    def test_inconsistent_or_revised_evidence_rejected(self):
        for change in (
            {"requested_week": 49},
            {"sha256": "0" * 64},
            {"fetched_at": "2026-12-15T12:00:00"},
            {"data_status": "final"},
            {"report_count_unit": "件/定点"},
        ):
            with self.subTest(change=change), self.assertRaises(ValueError):
                preview([self.evidence(), self.evidence() | change])


class QualityTests(unittest.TestCase):
    def setUp(self):
        self.index = validate_catalog(load_catalog())
        self.rules = load_rules(self.index)

    def row(self, metric, source, kind="OBS"):
        payload = {
            "record_id": "synthetic",
            "metric_id": metric,
            "source_id": source,
            "data_type": kind,
            "local_date": "2026-12-01",
            "location_id": "synthetic",
            "canonical_unit": self.index[metric]["unit"],
            "value_numeric": 0,
            "value_text": None,
            "source_url": "https://example.invalid/",
            "fetched_at": "2026-12-02T00:00:00Z",
            "valid_from": "2026-12-01T00:00:00Z",
            "valid_to": "2026-12-02T00:00:00Z",
            "raw_hash": "synthetic",
        }
        return {**payload, "payload": payload}

    def test_known_misclassifications(self):
        self.assertGreaterEqual(len(self.rules), 10)
        for metric, source in self.rules:
            with self.subTest(metric=metric, source=source):
                row = self.row(metric, source)
                result = audit_row(row, self.index, self.rules)
                self.assertIn("known_non_observation_labeled_obs", result["issues"])
                self.assertNotEqual(result["classification"], "unreviewed")

    def test_evidence_symbols_exist(self):
        root = Path(__file__).resolve().parents[1]
        for rule in self.rules.values():
            with self.subTest(metric=rule["metric_id"], source=rule["source_id"]):
                path = root / rule["evidence_file"]
                tree = ast.parse(path.read_text(encoding="utf-8"))
                names = {
                    node.name
                    for node in ast.walk(tree)
                    if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef))
                }
                self.assertIn(rule["evidence_symbol"], names)

    def test_source_specific(self):
        row = self.row("SW.12", "unreviewed_source")
        self.assertEqual(audit_row(row, self.index, self.rules)["classification"], "unreviewed")

    def test_zero_not_missing(self):
        row = self.row("FIN.23", "ecb_fx", "DERIVED")
        self.assertEqual(audit_row(row, self.index, self.rules)["issues"], [])
        row["payload"]["value_numeric"] = None
        self.assertIn("missing_value", audit_row(row, self.index, self.rules)["issues"])

    def test_unit_identity_and_nonfinite(self):
        row = self.row("SW.11", "noaa_plasma")
        row["payload"]["value_numeric"] = float("inf")
        row["payload"]["canonical_unit"] = "Pa"
        row["payload"]["source_id"] = "different"
        issues = audit_row(row, self.index, self.rules)["issues"]
        self.assertIn("invalid_numeric", issues)
        self.assertIn("canonical_unit_mismatch", issues)
        self.assertIn("identity_mismatch:source_id", issues)

    def test_read_only_and_empty_not_verified(self):
        row = self.row("FIN.68", "treasury_nom520")
        before = copy.deepcopy(row)
        report = audit_rows([row], self.index, self.rules)
        self.assertEqual(row, before)
        self.assertEqual(report["rows_examined"], 1)
        self.assertFalse(report["original_source_verified"])
        self.assertFalse(audit_rows([], self.index, self.rules)["original_source_verified"])


if __name__ == "__main__":
    unittest.main()
