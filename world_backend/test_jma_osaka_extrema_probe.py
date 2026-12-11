"""Synthetic fixtures for the read-only 10-minute extrema audit."""

import datetime as dt
import hashlib
import unittest

import collect as c
import jma_osaka_daily as daily
import jma_osaka_hourly as hourly

import jma_osaka_extrema_probe as probe
from test_jma_osaka_hourly import PUBLISHED, fixture, row_html


def ten_fixture(samples, omit=None, qualified=False, mismatch=False):
    title = "<h3>大阪（大阪府）2025年11月2日（10分ごとの値）</h3>"
    main = row_html(["時分 気圧 降水量 気温 相対湿度 風向・風速 日照"], "th")
    sub = row_html(["現地", "海面", "平均", "風向", "最大瞬間", "風向"], "th")
    rows = []
    for slot in range(10, 1441, 10):
        if slot == omit:
            continue
        pressure, rain, temp, _, rh, wind = samples[(slot - 1) // 60]
        if slot == 10:
            pressure, rh = "1030.1", "99"
            if qualified:
                rh = "99)"
        if slot == 60 and mismatch:
            pressure = "1020.0"
        values = [
            f"{slot // 60:02}:{slot % 60:02}",
            "1000",
            pressure,
            rain,
            temp,
            rh,
            wind,
            "西",
            "5.0",
            "西",
            "",
        ]
        rows.append(row_html(values))
    return (title + "<table>" + main + sub + "".join(rows) + "</table>").encode()


class ExtremaProbeTests(unittest.TestCase):
    def setUp(self):
        self.day = dt.date(2025, 11, 2)
        self.samples = [line.split() for line in PUBLISHED.splitlines()]
        self.hourly = fixture(self.samples)

    def test_in_between_peaks(self):
        result = probe.compare(ten_fixture(self.samples), self.hourly, self.day)
        self.assertEqual(result["WX.56"]["ten_minute_max"], 99)
        self.assertEqual(result["WX.59"]["ten_minute_max"], 1030.1)
        self.assertEqual(result["WX.56"]["peak_times_jst"], ["00:10"])
        self.assertEqual(result["WX.59"]["valid_samples"], 144)
        self.assertEqual(result["WX.48"]["status"], "hourly_only")

    def test_verified_records_keep_identity_and_provenance(self):
        raw = ten_fixture(self.samples)
        now = dt.datetime(2025, 11, 3, 12, tzinfo=c.UTC)
        rows = probe.verified_records(raw, self.hourly, self.day, now)
        coarse = {row["metric_id"]: row for row in hourly.parse(self.hourly, self.day, now)}
        daily.verify_completeness("ten_minute", rows)
        for row in rows:
            metric = row["metric_id"]
            self.assertEqual(row["record_id"], coarse[metric]["record_id"])
            self.assertEqual(row["data_type"], "DERIVED")
            self.assertEqual(row["raw_hash"], hashlib.sha256(raw).hexdigest())
            expected_hash = hashlib.sha256(self.hourly).hexdigest()
            self.assertEqual(row["extra"]["hourly_raw_hash"], expected_hash)
            self.assertEqual(row["coverage"], {"expected_samples": 144, "valid_samples": 144})
            self.assertEqual(row["value_numeric"], max(row["extra"]["source_values"]))
            self.assertEqual(row["extra"]["sample_interval_minutes"], 10)
            self.assertTrue(row["extra"]["not_continuous_extreme_or_duration"])
            self.assertNotIn(metric, daily.expected_metrics("hourly"))

    def test_no_rows_for_unverified_or_current_day(self):
        now = dt.datetime(2025, 11, 3, 12, tzinfo=c.UTC)
        with self.assertRaises(ValueError):
            raw = ten_fixture(self.samples, mismatch=True)
            probe.verified_records(raw, self.hourly, self.day, now)
        with self.assertRaises(ValueError):
            raw = ten_fixture(self.samples)
            probe.verified_records(raw, self.hourly, self.day, now - dt.timedelta(days=1))

    def test_incomplete_qualified_or_conflicting_observation_rejected(self):
        for kwargs in ({"omit": 10}, {"qualified": True}, {"mismatch": True}):
            with self.subTest(kwargs=kwargs), self.assertRaises(ValueError):
                probe.compare(ten_fixture(self.samples, **kwargs), self.hourly, self.day)


if __name__ == "__main__":
    unittest.main()
