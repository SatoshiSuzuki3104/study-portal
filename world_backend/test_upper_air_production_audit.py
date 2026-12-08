"""Synthetic tests for station/time production audit."""

import datetime as dt
import unittest

from jma_upper_air_probe import JST, STATIONS
from upper_air_production_audit import audit, read_day

DAY = dt.date(2026, 9, 26)
NOW = dt.datetime(2026, 9, 27, tzinfo=JST)


def sample(station, hour, value=10):
    when = dt.datetime.combine(DAY, dt.time(hour), JST)
    row = {
        "record_id": f"{station}-{hour}",
        "metric_id": "UP.02",
        "source_id": "jma_upper_air",
        "data_type": "OBS",
        "location_id": "jma-upper-" + station,
        "local_date": DAY.isoformat(),
    }
    row["payload"] = {
        **row,
        "location": {"station_id": station},
        "extra": {"nominal_time": when.isoformat(), "pressure_hpa": 850},
        "value_numeric": value,
        "canonical_unit": "℃",
        "raw_hash": "a" * 64,
        "source_url": "https://www.data.jma.go.jp/stats/etrn/upper/view/daily_usp.php",
    }
    return row


def official(station, year, month, hour, pressure, now):
    return [
        {
            "nominal_time": dt.datetime.combine(DAY, dt.time(hour), JST).isoformat(),
            "values": {"temperature": {"value": 10}},
        }
    ]


class AuditTests(unittest.TestCase):
    def test_all_slots_match(self):
        rows = [sample(s, h) for s in STATIONS for h in (9, 21)]
        report = audit(DAY, rows, NOW, fetch=official)
        self.assertEqual(report["matched_slots"], 32)
        self.assertEqual(report["rejected_rows"], 0)

    def test_missing_duplicate_and_mismatch(self):
        rows = [sample("47778", 9, 11), sample("47646", 21), sample("47646", 21)]
        report = audit(DAY, rows, NOW, fetch=official)
        statuses = [item["status"] for item in report["entries"]]
        self.assertIn("duplicate", statuses)
        self.assertIn("mismatch", statuses)
        self.assertEqual(statuses.count("missing"), 30)

    def test_invalid_type_and_saved_only(self):
        bad = sample("47778", 9)
        bad["payload"]["data_type"] = "FCST"
        report = audit(DAY, [bad, sample("47778", 21)], NOW, live=False)
        self.assertEqual(report["rejected_rows"], 1)
        self.assertEqual(report["saved_slots"], 1)
        self.assertEqual(report["matched_slots"], 0)

    def test_read_filter(self):
        def read(params):
            self.assertEqual(params["source_id"], "eq.jma_upper_air")
            self.assertEqual(params["local_date"], "eq." + DAY.isoformat())
            return []

        self.assertEqual(read_day(DAY, read=read), [])


if __name__ == "__main__":
    unittest.main()
