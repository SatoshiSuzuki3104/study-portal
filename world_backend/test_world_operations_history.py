"""Offline fixtures for operational history and regression candidates."""

import unittest

from world_operations_history import history


def snapshot(when, states, routes=None):
    if routes is None:
        routes = ["a"]
    return {
        "checked_at": when,
        "sources": [{"source_id": key, "status": value} for key, value in states.items()],
        "metrics": [{"metric_id": "WX.01", "routes": routes}],
    }


class TestOperationsHistory(unittest.TestCase):
    def test_regression_and_recovery(self):
        old = snapshot("2026-12-07T21:00:00Z", {"a": "success", "b": "partial"})
        new = snapshot("2026-12-08T21:00:00Z", {"a": "failed", "b": "success"})
        result = history(new, old)
        changes = result["comparison"]
        self.assertEqual(changes["degraded"][0]["source_id"], "a")
        self.assertEqual(changes["recovered"][0]["source_id"], "b")
        self.assertEqual(changes["new_all_routes_need_review"], ["WX.01"])
        self.assertEqual(len(result["days"]), 2)

    def test_query_failure_is_not_source_failure(self):
        old = snapshot("2026-12-08T01:00:00Z", {"a": "success"})
        new = snapshot("2026-12-08T02:00:00Z", {"a": "query_error"})
        result = history(new, old)
        changes = result["comparison"]
        self.assertEqual(changes["degraded"], [])
        self.assertEqual(changes["unconfirmed_metric_ids"], ["WX.01"])
        self.assertEqual(len(result["days"]), 1)

    def test_route_changes_are_not_regressions(self):
        old = snapshot("2026-12-07T01:00:00Z", {"a": "success"})
        new = snapshot("2026-12-08T01:00:00Z", {"b": "failed"}, ["b"])
        changes = history(new, old)["comparison"]
        self.assertEqual(changes["changed_route_metric_ids"], ["WX.01"])
        self.assertEqual(changes["new_all_routes_need_review"], [])
        self.assertEqual(changes["new_source_ids"], ["b"])

    def test_baseline_and_rolling_retention(self):
        old = snapshot("2026-01-01T01:00:00Z", {"a": "success"})
        new = snapshot("2026-12-08T01:00:00Z", {"a": "success"})
        first = history(old)
        self.assertIsNone(first["comparison"])
        result = history(new, old, first["days"])
        self.assertEqual(len(result["days"]), 1)
        with self.assertRaises(ValueError):
            history(old, new)


if __name__ == "__main__":
    unittest.main()
