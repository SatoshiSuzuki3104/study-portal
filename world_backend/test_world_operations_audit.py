"""Synthetic fixtures for the read-only operations audit."""

import datetime as dt
import unittest

from nexus_core import UTC
from world_operations_audit import audit, catalog_consistency, inspect_source, metric_metadata

NOW = dt.datetime(2026, 12, 8, 6, tzinfo=UTC)


def row(source, hour, status, accepted):
    return {
        "source_id": source,
        "end_at": f"2026-12-08T{hour:02}:00:00Z",
        "status": status,
        "accepted": accepted,
    }


def metric():
    return {
        "metric_id": "WX.01",
        "category": "WX",
        "implementation_state": "adapter_unverified",
        "resolution": "日次",
        "publication_rule": "未実証",
        "routes": [
            {"source_id": "om_archive", "data_kind": "ANALYSIS", "unit": "℃"},
            {"source_id": "another", "data_kind": "ANALYSIS", "unit": "℃"},
            {"source_id": "om_forecast", "data_kind": "FCST", "unit": "℃"},
        ],
    }


class TestOperationsAudit(unittest.TestCase):
    def test_failure_and_older_success(self):
        def fetch(source, accepted_only):
            if accepted_only:
                return [row(source, 1, "success", 3)]
            return [row(source, 5, "failed", 0)]

        result = inspect_source("test", NOW, fetch)
        self.assertEqual(result["status"], "failed")
        self.assertEqual(result["hours_since_accepted"], 5)
        self.assertEqual(result["last_accepted"]["accepted"], 3)

    def test_empty_and_invalid_are_distinct(self):
        self.assertEqual(inspect_source("a", NOW, lambda *_: [])["status"], "no_log")
        wrong = inspect_source("a", NOW, lambda *_: [row("b", 1, "success", 1)])
        future = inspect_source("a", NOW, lambda *_: [row("a", 7, "success", 1)])
        self.assertEqual(wrong["status"], "query_error")
        self.assertEqual(future["status"], "query_error")

    def test_metadata_preserves_data_type_and_unknown_deadline(self):
        result = metric_metadata(metric())
        self.assertEqual(result["historical_job_source_candidates"], ["om_archive"])
        self.assertEqual(result["publication_deadline_status"], "not_verified")
        candidates = result["same_kind_unit_source_candidates"]
        self.assertEqual(candidates[0]["sources"], ["another", "om_archive"])
        self.assertEqual(candidates[0]["data_kind"], "ANALYSIS")

    def test_report_preserves_unrouted_metrics(self):
        missing = {**metric(), "metric_id": "WX.02", "routes": []}
        result = audit([metric(), missing], NOW, lambda *_: [])
        self.assertEqual(result["metric_count"], 2)
        self.assertEqual(result["routed_metrics"], 1)
        self.assertEqual(result["source_status_counts"], {"no_log": 3})

    def test_catalog_consistency_detects_mismatches(self):
        item = metric()
        canonical = {
            "groups": {"WX": "weather"},
            "metrics": [
                {
                    "id": "WX.01",
                    "name": "temperature",
                    "category": "WX",
                    "unit": "℃",
                    "stage": "adapter_unverified",
                    "blocker": "",
                    "supported": True,
                    "candidate_source": "om_archive",
                    "candidate_url": "https://example.org",
                }
            ],
        }
        item.update(name="temperature", unit="℃")
        self.assertEqual(catalog_consistency(canonical, [item])["issues"], [])
        missing = {**item, "routes": [], "unit": "K"}
        issues = catalog_consistency(canonical, [missing])["issues"]
        issue_types = {issue["issue"] for issue in issues}
        self.assertEqual(issue_types, {"field_mismatch", "route_support_mismatch"})
        self.assertEqual(
            catalog_consistency(canonical, [])["issues"],
            [{"metric_id": "WX.01", "issue": "missing_ledger_entry"}],
        )

    def test_operation_followup_does_not_claim_metric_availability(self):
        missing = {**metric(), "metric_id": "WX.02", "routes": []}

        def fetch(source, accepted_only):
            if source == "another" and not accepted_only:
                return [row(source, 5, "partial", 1)]
            return []

        result = audit([metric(), missing], NOW, fetch)
        followup = result["followup"]
        self.assertEqual(followup["unrouted_metric_ids"], ["WX.02"])
        self.assertEqual(followup["all_routes_need_review_metric_ids"], ["WX.01"])
        self.assertEqual(followup["categories"]["WX"]["all_routes_need_review"], 1)
        self.assertEqual(len(followup["review_source_ids"]), 3)

    def test_diagnostics_distinguish_zero_and_positive_acceptance(self):
        for status, accepted, expected in (
            ("success", 0, "success_zero"),
            ("partial", 4, "partial_positive"),
            ("failed", 0, "failed_zero"),
        ):
            with self.subTest(status=status, accepted=accepted):

                def fetch(source, accepted_only):
                    return [] if accepted_only else [row(source, 5, status, accepted)]

                result = inspect_source("a", NOW, fetch)["diagnostics"]
                self.assertEqual(result["state"], expected)
                self.assertEqual(result["hours_since_attempt"], 1)
                self.assertEqual(result["publication_deadline_status"], "not_verified")

    def test_diagnostic_signals_do_not_copy_raw_message(self):
        def fetch(source, accepted_only):
            if accepted_only:
                return []
            return [
                {
                    **row(source, 5, "partial", 0),
                    "error": "CPC CDAS dates not yet available: SECRET_FIXTURE; license hold; not saved",
                }
            ]

        result = inspect_source("a", NOW, fetch)
        self.assertEqual(
            result["diagnostics"]["signals"], ["provider_dates_unavailable", "license_hold"]
        )
        self.assertNotIn("SECRET_FIXTURE", str(result))
        self.assertEqual(result["diagnostics"]["publication_deadline_status"], "not_verified")

    def test_unknown_log_message_and_transport_are_not_publication_proof(self):
        for message, expected in (
            ("HTTPError: HTTP Error 429: Too Many Requests", "http_rate_limit"),
            ("URLError: network failure", "transport_error"),
            ("HTTPError: HTTP Error 401", "http_access"),
            ("HTTPError: HTTP Error 403", "http_access"),
            ("HTTPError: HTTP Error 404", "http_not_found"),
            ("HTTPError: HTTP Error 503", "http_server"),
            ("TimeoutError: timed out", "transport_error"),
            ("ConnectionError: disconnected", "transport_error"),
            ("HTTPError: HTTP Error 4290", "unclassified_message"),
            ("HTTP_429", "http_rate_limit"),
            ("HTTP_403", "http_access"),
            ("HTTP_404", "http_not_found"),
            ("HTTP_500", "http_server"),
            ("TIMEOUT", "transport_error"),
            ("NETWORK_ERROR", "transport_error"),
            ("batch 2: READBACK_PAYLOAD_MISMATCH", "readback_payload_mismatch"),
            ("HTTP_4290", "unclassified_message"),
            ("READBACK_PAYLOAD_MISMATCH_EXTRA", "unclassified_message"),
            ("new failure mode", "unclassified_message"),
        ):
            with self.subTest(message=message):

                def fetch(source, accepted_only):
                    if accepted_only:
                        return []
                    return [{**row(source, 5, "failed", 0), "error": message}]

                result = inspect_source("a", NOW, fetch)
                self.assertEqual(result["diagnostics"]["signals"], [expected])
                self.assertEqual(
                    result["diagnostics"]["publication_deadline_status"], "not_verified"
                )

    def test_zero_acceptance_remains_in_followup(self):
        for positive in (False, True):
            with self.subTest(positive=positive):

                def fetch(source, accepted_only):
                    if source == "another":
                        return [] if accepted_only else [row(source, 5, "success", 0)]
                    if source == "om_archive" and positive:
                        return [row(source, 5, "success", 1)]
                    return []

                result = audit([metric()], NOW, fetch)
                followup = result["followup"]
                self.assertIn("another", followup["review_source_ids"])
                self.assertEqual(
                    followup["all_routes_need_review_metric_ids"],
                    [] if positive else ["WX.01"],
                )
                self.assertEqual(result["metrics"][0]["source_log_states"]["another"], "success")
                self.assertEqual(result["diagnostic_state_counts"]["success_zero"], 1)


if __name__ == "__main__":
    unittest.main()
