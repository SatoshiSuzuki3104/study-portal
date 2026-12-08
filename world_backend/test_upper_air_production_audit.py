"""Synthetic tests for station/time production audit."""

import datetime as dt
import io
import unittest

from jma_upper_air_probe import JST, STATIONS
from upper_air_production_audit import audit, audit_complete, inspect_missing_slot, read_day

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
            "station_id": station,
            "pressure_hpa": pressure,
            "source_id": "jma_upper_air",
            "data_type": "OBS",
            "values": {"temperature": {"value": 10, "unit": "℃"}},
        }
    ]


class AuditTests(unittest.TestCase):
    def test_all_slots_match(self):
        rows = [sample(s, h) for s in STATIONS for h in (9, 21)]
        report = audit(DAY, rows, NOW, fetch=official)
        self.assertEqual(report["matched_slots"], 32)
        self.assertEqual(report["rejected_rows"], 0)

    def test_official_missing_markers_are_resolved_without_numeric_rows(self):
        missing = {("47778", 21), ("47807", 9), ("47909", 21), ("47945", 9)}
        rows = [
            sample(station, hour)
            for station in STATIONS
            for hour in (9, 21)
            if (station, hour) not in missing
        ]

        def inspect(station, day, hour, now):
            self.assertIn((station, hour), missing)
            return {
                "status": "official_missing_marker",
                "raw_temperature": "///",
                "raw_hash": "a" * 64,
                "source_url": "https://www.data.jma.go.jp/stats/etrn/upper/",
                "official": None,
            }

        report = audit(DAY, rows, NOW, fetch=official, inspect=inspect)
        self.assertEqual(report["expected_slots"], 32)
        self.assertEqual(report["expected_numeric_slots"], 28)
        self.assertEqual(report["saved_slots"], 28)
        self.assertEqual(report["matched_slots"], 28)
        self.assertEqual(report["official_missing_marker_slots"], 4)
        self.assertEqual(report["officially_classified_slots"], 32)
        self.assertEqual(report["unresolved_slots"], 0)
        self.assertTrue(audit_complete(report, live=True))

        report["entries"][0]["status"] = "official_error"
        self.assertFalse(audit_complete(report, live=True))

    def test_missing_numeric_observation_is_not_treated_as_officially_absent(self):
        report = audit(
            DAY,
            [sample("47778", 9)],
            NOW,
            fetch=official,
            inspect=lambda *args: {
                "status": "missing_saved",
                "official": 10,
                "raw_temperature": "10.0",
                "raw_hash": "a" * 64,
                "source_url": "https://www.data.jma.go.jp/stats/etrn/upper/",
            },
        )
        self.assertEqual(report["official_missing_marker_slots"], 0)
        self.assertGreater(report["unresolved_slots"], 0)
        self.assertFalse(audit_complete(report, live=True))

    def test_saved_only_requires_all_numeric_slots(self):
        rows = [sample(station, hour) for station in STATIONS for hour in (9, 21)]
        complete = audit(DAY, rows, NOW, live=False)
        self.assertTrue(audit_complete(complete, live=False))
        partial = audit(DAY, rows[:-1], NOW, live=False)
        self.assertFalse(audit_complete(partial, live=False))

    def test_wrong_original_observation_is_not_matched(self):
        for field, wrong in (
            ("nominal_time", dt.datetime.combine(DAY, dt.time(21), JST).isoformat()),
            ("station_id", "47646"),
            ("pressure_hpa", 700),
            ("source_id", "other"),
            ("data_type", "FCST"),
            ("values", {"temperature": {"value": 10, "unit": "K"}}),
        ):
            with self.subTest(field=field):

                def wrong_source(*args):
                    row = official(*args)[0]
                    row[field] = wrong
                    return [row]

                report = audit(
                    DAY,
                    [sample("47778", 9)],
                    NOW,
                    fetch=wrong_source,
                    inspect=lambda *args: {"status": "missing_saved"},
                )
                self.assertEqual(report["matched_slots"], 0)
                self.assertEqual(
                    next(x for x in report["entries"] if x["saved"])["status"],
                    "official_unavailable",
                )

    def test_missing_duplicate_and_mismatch(self):
        rows = [sample("47778", 9, 11), sample("47646", 21), sample("47646", 21)]
        report = audit(
            DAY,
            rows,
            NOW,
            fetch=official,
            inspect=lambda *args: {"status": "missing_saved", "official": 10},
        )
        statuses = [item["status"] for item in report["entries"]]
        self.assertIn("duplicate", statuses)
        self.assertIn("mismatch", statuses)
        self.assertEqual(statuses.count("missing_saved"), 30)

    def test_invalid_type_and_saved_only(self):
        bad = sample("47778", 9)
        bad["payload"]["data_type"] = "FCST"
        report = audit(DAY, [bad, sample("47778", 21)], NOW, live=False)
        self.assertEqual(report["rejected_rows"], 1)
        self.assertEqual(report["saved_slots"], 1)
        self.assertEqual(report["matched_slots"], 0)

    def test_missing_cell_diagnosis(self):
        for cell, status in (
            ("12.5", "missing_saved"),
            ("///", "official_missing_marker"),
            ("12.5)", "official_unusable_cell"),
        ):
            html = (
                "<h1>潮岬2026年9月21時850hPa</h1><table>"
                "<tr><th>日</th><th>ジオポテンシャル高度(m)</th>"
                "<th>気温(°C)</th><th>相対湿度(%)</th><th>風速(m/s)</th>"
                "<th>風向(°)</th></tr>"
                f"<tr><td>26</td><td>1500</td><td>{cell}</td>"
                "<td>50</td><td>10</td><td>180</td></tr></table>"
            )
            result = inspect_missing_slot(
                "47778",
                DAY,
                21,
                NOW,
                opener=lambda *args, **kwargs: io.BytesIO(html.encode()),
            )
            self.assertEqual(result["status"], status)
            self.assertEqual(result["raw_temperature"], cell)
            self.assertEqual(len(result["raw_hash"]), 64)

    def test_missing_probe_error_is_not_official_missing(self):
        def fail(*args):
            raise OSError("network unavailable")

        report = audit(DAY, [], NOW, inspect=fail)
        self.assertEqual(report["matched_slots"], 0)
        self.assertTrue(all(x["status"] == "official_error" for x in report["entries"]))

    def test_read_filter(self):
        def read(params):
            self.assertEqual(params["source_id"], "eq.jma_upper_air")
            self.assertEqual(params["local_date"], "eq." + DAY.isoformat())
            return []

        self.assertEqual(read_day(DAY, read=read), [])


if __name__ == "__main__":
    unittest.main()
