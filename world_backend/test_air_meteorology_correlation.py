import copy
import datetime as dt
import json
import unittest
import io
from unittest.mock import patch
from urllib.parse import parse_qs, urlsplit
import air_meteorology_correlation as correlation

from air_meteorology_correlation import average_ranks, correlation_diagnostics, describe, summarize
from nexus_core import JST


def row(metric, day, value, station="a", hours=24):
    start = dt.datetime.combine(day, dt.time(), JST)
    end = start + dt.timedelta(days=1)
    base = {
        "record_id": f"{station}:{metric}:{day}",
        "metric_id": metric,
        "source_id": "osaka_air_all_obs",
        "location_id": station,
        "local_date": day.isoformat(),
        "data_type": "OBS",
    }
    return {
        **base,
        "payload": {
            **base,
            "value_numeric": value,
            "canonical_unit": "μg/m³" if metric == "AIR.01" else "m/s",
            "raw_hash": "a" * 64,
            "source_url": "https://taiki.kankyo.pref.osaka.jp/report/dayreport_item/",
            "valid_from": start.isoformat(),
            "valid_to": end.isoformat(),
            "fetched_at": end.isoformat(),
            "coverage": {
                "valid_hours": hours,
                "expected": 24,
                "complete_time_window": hours == 24,
            },
            "extra": {"value_available": True, "aggregation": "mean"},
        },
    }


class CorrelationTest(unittest.TestCase):
    @patch.dict(
        "os.environ",
        {"WORLD_SUPABASE_URL": "https://fixture.supabase.co", "WORLD_SUPABASE_SECRET": "synthetic"},
    )
    @patch.object(correlation.c.OPENER, "open")
    def test_daily_pages(self, opener):
        class Response(io.BytesIO):
            status = 200

        start = dt.date(2026, 12, 1)
        end = start + dt.timedelta(days=2)
        first = [dict(local_date=str(start), record_id=f"{i:064x}") for i in range(1, 251)]
        last = [dict(local_date=str(end), record_id="0" * 64)]
        opener.side_effect = [Response(json.dumps(rows).encode()) for rows in (first, [], [], last)]
        self.assertEqual(list(correlation.fetch_rows(start, end)), first + last)
        queries = [
            parse_qs(urlsplit(call.args[0].full_url).query) for call in opener.call_args_list
        ]
        self.assertEqual(
            [q["local_date"][0] for q in queries],
            ["eq.2026-12-01", "eq.2026-12-01", "eq.2026-12-02", "eq.2026-12-03"],
        )
        self.assertEqual(queries[1]["record_id"], [f"gt.{250:064x}"])
        self.assertNotIn("record_id", queries[2])
        opener.side_effect = [Response(json.dumps(last).encode())]
        with self.assertRaisesRegex(ValueError, "date"):
            list(correlation.fetch_rows(start, end))

    def test_exact_station_day_matching(self):
        rows = []
        for i in range(10):
            day = dt.date(2026, 11, 1) + dt.timedelta(days=i)
            rows.extend([row("AIR.01", day, 20 - i), row("WX.15", day, i)])
            rows.append(row("WX.15", day, 100, station="other"))
        result = summarize(rows)
        pair = next(x for x in result["results"] if x["weather"] == "WX.15")
        self.assertEqual(pair["paired_days"], 10)
        self.assertAlmostEqual(pair["pearson_r"], -1)
        self.assertAlmostEqual(pair["diagnostics"]["spearman_rho"], -1)
        self.assertFalse(pair["diagnostics"]["sensitivity_warning"])
        self.assertEqual(pair["assessment_status"], "descriptive_only")
        self.assertIn("因果関係は未評価", pair["interpretation_ja"])

    def test_incomplete_and_conflicting_day_excluded(self):
        day = dt.date(2026, 11, 1)
        rows = [
            row("AIR.01", day, 0),
            row("AIR.01", day, 5),
            row("WX.15", day, 4, hours=23),
        ]
        result = summarize(rows)
        self.assertEqual(result["excluded_rows"], 1)
        self.assertEqual(result["conflicting_station_metric_days"], 1)
        self.assertEqual(result["evaluated_pairs"], 0)

    def test_oversized_json_integer_does_not_interrupt_report(self):
        start = dt.date(2026, 11, 1)
        rows = [row("AIR.01", start, 10**309)]
        for i in range(10):
            day = start + dt.timedelta(days=i)
            rows.extend([row("AIR.01", day, 20 - i), row("WX.15", day, i)])

        result = summarize(json.loads(json.dumps(rows)), start, start + dt.timedelta(days=9))

        self.assertEqual(result["excluded_rows"], 1)
        self.assertEqual(result["conflicting_station_metric_days"], 0)
        pair = next(pair for pair in result["results"] if pair["weather"] == "WX.15")
        self.assertEqual(pair["paired_days"], 10)
        self.assertEqual(pair["pearson_r"], -1)

    def test_sparse_pair_coverage_suppresses_correlation(self):
        start = dt.date(2026, 11, 1)
        rows = []
        for i in range(10):
            day = start + dt.timedelta(days=i)
            rows.extend([row("AIR.01", day, 20 - i), row("WX.15", day, i)])
        end = start + dt.timedelta(days=29)
        result = summarize(rows, start, end)
        pair = next(x for x in result["results"] if x["weather"] == "WX.15")
        self.assertEqual(pair["paired_days"], 10)
        self.assertEqual(pair["expected_days"], 30)
        self.assertAlmostEqual(pair["paired_coverage"], 1 / 3)
        self.assertIsNone(pair["pearson_r"])
        self.assertIsNone(pair["diagnostics"])
        self.assertIsNone(pair["temporal_diagnostics"]["levels"]["r"])
        self.assertEqual(pair["inference_status"], "assumptions_unreviewed")
        self.assertEqual(pair["assessment_status"], "insufficient_coverage")
        self.assertIn("欠測が多い", pair["interpretation_ja"])

    def test_coverage_boundary_and_period_exclusion(self):
        start = dt.date(2026, 11, 1)
        end = start + dt.timedelta(days=14)
        rows = []
        for i in range(13):
            day = start + dt.timedelta(days=i - 1)
            rows.extend([row("AIR.01", day, 20 - i), row("WX.15", day, i)])
        result = summarize(rows, start, end)
        pair = next(x for x in result["results"] if x["weather"] == "WX.15")
        self.assertEqual(result["excluded_rows"], 2)
        self.assertEqual(pair["expected_days"], 15)
        self.assertAlmostEqual(pair["paired_coverage"], 0.8)
        self.assertAlmostEqual(pair["pearson_r"], -1)
        self.assertEqual(pair["coverage_basis"], "requested_period")
        self.assertEqual(pair["coverage_basis_definition"], "inclusive_requested_calendar_days")

    def test_tied_ranks(self):
        self.assertEqual(average_ranks([3, 1, 1, 2]), [4, 1.5, 1.5, 3])

    def test_single_influential_day_warns_without_deleting_data(self):
        start = dt.date(2026, 11, 1)
        rows = []
        for i in range(12):
            day = start + dt.timedelta(days=i)
            x = i if i < 11 else 1000
            y = 20 - i if i < 11 else 1000
            rows.extend([row("AIR.01", day, x), row("WX.15", day, y)])
        result = summarize(rows, start, start + dt.timedelta(days=11))
        pair = next(x for x in result["results"] if x["weather"] == "WX.15")
        diag = pair["diagnostics"]
        self.assertEqual(pair["paired_days"], 12)
        self.assertGreater(pair["pearson_r"], 0.9)
        self.assertAlmostEqual(diag["leave_one_out_min"], -1)
        self.assertEqual(diag["most_influential_day"], "2026-11-12")
        self.assertTrue(diag["sensitivity_warning"])
        self.assertEqual(pair["assessment_status"], "sensitivity_warning")
        self.assertEqual(sum(result["assessment_counts"].values()), len(result["results"]))
        self.assertIn("解釈は慎重に", pair["interpretation_ja"])

    def test_undefined_leave_one_out_is_flagged(self):
        values = [0] * 9 + [1]
        days = [str(i) for i in range(10)]
        diag = correlation_diagnostics(values, values, days, 1.0)
        self.assertEqual(diag["leave_one_out_undefined"], 1)
        self.assertTrue(diag["sensitivity_warning"])

    def test_constant_series_status_is_not_zero_correlation(self):
        start = dt.date(2026, 11, 1)
        rows = []
        for i in range(10):
            day = start + dt.timedelta(days=i)
            rows.extend([row("AIR.01", day, 5), row("WX.15", day, i)])
        result = summarize(rows, start, start + dt.timedelta(days=9))
        pair = next(x for x in result["results"] if x["weather"] == "WX.15")
        self.assertEqual(pair["assessment_status"], "constant_series")
        self.assertIsNone(pair["pearson_r"])
        self.assertEqual(result["evaluated_pairs"], 0)

    def test_temporal_diagnostics_are_connected_to_observation_summary(self):
        start = dt.date(2026, 11, 1)
        rows = []
        for i in range(20):
            day = start + dt.timedelta(days=i)
            a = 10 * i + (-1) ** i + 2
            b = 10 * i - (-1) ** i + 2
            rows.extend([row("AIR.01", day, a), row("WX.15", day, b)])
        result = summarize(rows, start, start + dt.timedelta(days=19))
        pair = next(x for x in result["results"] if x["weather"] == "WX.15")
        temporal = pair["temporal_diagnostics"]
        self.assertGreater(pair["pearson_r"], 0.99)
        self.assertAlmostEqual(temporal["first_differences"]["r"], -1)
        self.assertIn("level_difference_disagreement", temporal["warnings"])
        self.assertIn("時系列診断に注意事項", pair["interpretation_ja"])
        self.assertEqual(pair["assessment_status"], "descriptive_only")
        self.assertEqual(temporal["status"], "caution")
        self.assertEqual(pair["inference_status"], "assumptions_unreviewed")
        self.assertEqual(result["temporal_caution_pairs"], 1)

    def test_temporal_sampling_retains_unpaired_valid_days(self):
        start = dt.date(2026, 11, 1)
        rows = []
        for i in range(20):
            day = start + dt.timedelta(days=i)
            rows.append(row("AIR.01", day, i + 1))
            if i != 10:
                rows.append(row("WX.15", day, i * i))
        result = summarize(rows, start, start + dt.timedelta(days=19))
        pair = next(x for x in result["results"] if x["weather"] == "WX.15")
        temporal = pair["temporal_diagnostics"]
        self.assertEqual(temporal["sampling"]["valid_days_a"], 20)
        self.assertEqual(temporal["sampling"]["valid_days_b"], 19)
        self.assertEqual(temporal["sampling"]["common_valid_days"], 19)
        self.assertEqual(temporal["sampling"]["common_adjacent_pairs"], 17)
        self.assertEqual(temporal["sampling"]["expected_adjacent_pairs"], 19)
        self.assertEqual(temporal["lag1_a"]["n"], 17)
        self.assertEqual(temporal["lag1_b"]["n"], 17)

    def test_implicit_coverage_uses_union_of_valid_series_days(self):
        start = dt.date(2026, 11, 1)
        rows = []
        for i in range(12):
            day = start + dt.timedelta(days=i)
            if i != 11:
                rows.append(row("AIR.01", day, i + 1))
            if i != 0:
                rows.append(row("WX.15", day, i * i))
        result = summarize(rows)
        pair = next(x for x in result["results"] if x["weather"] == "WX.15")
        self.assertEqual(pair["expected_days"], 12)
        self.assertEqual(pair["paired_days"], 10)
        self.assertAlmostEqual(pair["paired_coverage"], 10 / 12)
        self.assertEqual(pair["coverage_basis"], "observed_pair_span")
        self.assertEqual(
            pair["coverage_basis_definition"], "inclusive_span_of_union_of_valid_series_days"
        )

    def test_fingerprint_distinguishes_values_evidence_and_period(self):
        start = dt.date(2026, 11, 1)
        end = start + dt.timedelta(days=11)
        rows = []
        for i in range(12):
            day = start + dt.timedelta(days=i)
            rows.extend([row("AIR.01", day, i + 1), row("WX.15", day, i * i)])

        def fingerprint(items, last=end):
            result = summarize(items, start, last)
            pair = next(x for x in result["results"] if x["weather"] == "WX.15")
            return pair["input_fingerprint"]

        original = fingerprint(rows)
        self.assertEqual(original, fingerprint(list(reversed(rows))))
        self.assertEqual(original, fingerprint(rows + [rows[0]]))
        equal_numeric = copy.deepcopy(rows)
        equal_numeric[0]["payload"]["value_numeric"] = 1.0
        self.assertEqual(original, fingerprint(equal_numeric))
        changed = copy.deepcopy(rows)
        changed[0]["payload"]["value_numeric"] = 2
        self.assertNotEqual(
            original["paired_values_sha256"], fingerprint(changed)["paired_values_sha256"]
        )
        evidence = copy.deepcopy(rows)
        evidence[0]["payload"]["raw_hash"] = "b" * 64
        updated = fingerprint(evidence)
        self.assertEqual(original["paired_values_sha256"], updated["paired_values_sha256"])
        self.assertNotEqual(original["paired_evidence_sha256"], updated["paired_evidence_sha256"])
        self.assertNotEqual(
            original["paired_values_sha256"],
            fingerprint(rows, end + dt.timedelta(days=1))["paired_values_sha256"],
        )

    def test_fingerprint_excludes_conflicted_and_invalid_rows(self):
        start = dt.date(2026, 11, 1)
        end = start + dt.timedelta(days=11)
        rows = []
        for i in range(12):
            day = start + dt.timedelta(days=i)
            rows.extend([row("AIR.01", day, i), row("WX.15", day, i)])
        baseline = summarize(rows[1:], start, end)
        conflict = rows + [row("AIR.01", start, 100)]
        conflict.append(row("WX.15", start, 100, hours=23))
        actual = summarize(conflict, start, end)
        expected_pair = next(x for x in baseline["results"] if x["weather"] == "WX.15")
        actual_pair = next(x for x in actual["results"] if x["weather"] == "WX.15")
        self.assertEqual(expected_pair["input_fingerprint"], actual_pair["input_fingerprint"])
        self.assertEqual(actual_pair["paired_days"], 11)

    def test_no_claim_when_data_insufficient_or_constant(self):
        self.assertIn("標本数不足", describe(None, 9))
        self.assertIn("変動がなく", describe(None, 10))


if __name__ == "__main__":
    unittest.main()
