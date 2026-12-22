"""Offline tests for marine paired sampling statistics."""

import datetime as dt
import unittest

from sea_water_statistics import summarize

NOW = dt.datetime(2026, 12, 8, 9, tzinfo=dt.timezone.utc)


def row(mid, day, value, layer="surface", hour=9):
    date = f"2026-10-{day:02d}"
    loc = "osaka-pref-sea:A-2:" + layer
    payload = {
        "record_id": mid + date + layer + str(hour),
        "metric_id": mid,
        "source_id": "osaka_pref_sea_water",
        "location_id": loc,
        "local_date": date,
        "data_type": "OBS",
        "canonical_unit": "無次元" if mid == "SEA.17" else "mg/L",
        "raw_hash": "a" * 64,
        "source_url": "https://www.pref.osaka.lg.jp/documents/1/example.xlsx",
        "fetched_at": "2026-12-08T00:00:00Z",
        "valid_from": date + "T00:00:00+09:00",
        "valid_to": date + "T23:59:59+09:00",
        "value_numeric": value,
        "extra": {
            "sample_at": f"{date}T{hour:02d}:00:00+09:00",
            "station_code": "A-2",
            "sampling_layer": {"surface": "表", "bottom": "底"}[layer],
        },
    }
    return {**payload, "payload": payload}


class TestWaterStatistics(unittest.TestCase):
    def test_pairs_and_sample_means(self):
        rows = []
        for day in range(1, 6):
            rows.extend([row("SEA.17", day, day + 20), row("SEA.20", day, day)])
        result = summarize(rows, NOW)
        group = result["locations"]["osaka-pref-sea:A-2:surface"]
        self.assertEqual(group["paired_samples"], 5)
        self.assertEqual(group["pearson_r"], 1.0)
        self.assertEqual(group["monthly"][0]["mean"], 23)
        self.assertEqual(group["annual"][0]["n"], 5)

    def test_different_layer_and_time_not_paired(self):
        rows = [
            row("SEA.17", 1, 30),
            row("SEA.20", 1, 5, "bottom"),
            row("SEA.20", 1, 6, hour=10),
        ]
        self.assertEqual(summarize(rows, NOW)["paired_samples"], 0)

    def test_insufficient_and_conflicting_samples(self):
        a = row("SEA.17", 1, 30)
        b = row("SEA.20", 1, 7)
        result = summarize([a, b], NOW)
        group = result["locations"]["osaka-pref-sea:A-2:surface"]
        self.assertIsNone(group["pearson_r"])
        result = summarize([a, b, row("SEA.17", 1, 31)], NOW)
        self.assertEqual(result["conflicting_keys"], 1)
        self.assertEqual(result["paired_samples"], 0)


if __name__ == "__main__":
    unittest.main()
