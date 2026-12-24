"""Regression tests for the midnight-pair and DB readback gate."""

import datetime as dt
import unittest
from unittest.mock import patch

from nexus_core import JST, iso
from nexus_records import build_record
import river_collect as river
from river_monthly_index import latest_report


def gauge(day, value):
    stamp = dt.datetime.combine(day, dt.time(), JST)
    return build_record(
        river.GAUGE,
        "RIV.01",
        day,
        "OBS",
        value,
        "m",
        stamp,
        "a" * 64,
        "https://www.kkr.mlit.go.jp/yodogawa/bousai/suii_pop/21.html",
        {"id": river.STATION, "name": "枚方", "kind": "station"},
        "PROVISIONAL_HOURLY",
        docs_url="https://www1.river.go.jp/",
        attribution="MLIT",
        adapter_version="test",
        extra={
            "observed_at": iso(stamp),
            "datum": "枚方",
            "hourly_samples": [{"at": iso(stamp), "value": value, "raw_hash": "a" * 64}],
        },
    )


class RiverTests(unittest.TestCase):
    def test_gauge_samples_use_jst_hour_and_require_timezone(self):
        day = dt.date(2026, 12, 8)
        cases = (
            ("2026-12-07T15:00:00Z", True),
            ("2026-12-08T00:00:00+09:00", True),
            ("2026-12-07T20:30:00+05:30", True),
            ("2026-12-07T21:00:00+05:30", False),
            ("2026-12-08T00:00:00", False),
        )
        for stamp, valid in cases:
            with self.subTest(stamp=stamp):
                row = gauge(day, -3.61)
                row["extra"]["hourly_samples"][0]["at"] = stamp
                if valid:
                    self.assertEqual(set(river.gauge_samples(row)), {"2026-12-07T15:00:00Z"})
                else:
                    with self.assertRaises(ValueError):
                        river.gauge_samples(row)

    def test_rolling_hash(self):
        day = dt.date(2026, 12, 8)
        now = dt.datetime.combine(day, dt.time(12), JST)
        previous = gauge(day - dt.timedelta(days=1), -3.63)
        for value, digest in [(-3.61, "a"), (-3.60, "b")]:
            current = gauge(day, value)
            current["extra"]["hourly_samples"][0]["raw_hash"] = "b" * 64
            rows = river.prepare_gauge([current], [previous, gauge(day, -3.61)], now)
            delta = next(r for r in rows if r["metric_id"] == "RIV.02")
            self.assertEqual(delta["raw_hash"], digest * 64)
            self.assertEqual(delta["extra"]["current_raw_hash"], digest * 64)

    def test_pair(self):
        day = dt.date(2026, 12, 8)
        now = dt.datetime.combine(day, dt.time(12), JST)
        current = gauge(day, -3.61)
        previous = gauge(day - dt.timedelta(days=1), -3.63)
        rows = river.prepare_gauge([current], [previous], now)
        delta = next(r for r in rows if r["metric_id"] == "RIV.02")
        self.assertEqual(delta["value_numeric"], 0.02)
        self.assertEqual(delta["data_type"], "DERIVED")
        self.assertEqual(delta["extra"]["previous_raw_hash"], "a" * 64)
        self.assertEqual(len(river.prepare_gauge([current], [], now)), 1)

    def test_different_hour_never_pairs(self):
        day = dt.date(2026, 12, 8)
        now = dt.datetime.combine(day, dt.time(12), JST)
        previous = gauge(day - dt.timedelta(days=1), -3.63)
        stamp = dt.datetime.combine(day - dt.timedelta(days=1), dt.time(1), JST)
        previous["extra"]["hourly_samples"][0]["at"] = iso(stamp)
        self.assertEqual(len(river.prepare_gauge([gauge(day, -3.61)], [previous], now)), 1)

    def test_collect_does_not_ingest_pairs_without_a_shared_datum(self):
        day = dt.datetime.now(JST).date() - dt.timedelta(days=1)
        for datum in ("別の基準面", None, " ", 123):
            with self.subTest(datum=datum):
                current = gauge(day, -3.61)
                previous = gauge(day - dt.timedelta(days=1), -3.63)
                if datum is None:
                    del previous["extra"]["datum"]
                else:
                    previous["extra"]["datum"] = datum

                def read_rows(params):
                    if "record_id" not in params:
                        return [{"payload": previous}]
                    saved = request.call_args.args[1]["p_rows"]
                    return [{"record_id": row["record_id"], "payload": row} for row in saved]

                with (
                    patch(
                        "sys.argv", ["river_collect.py", "--mode", "collect", "--group", "gauge"]
                    ),
                    patch.dict(river.os.environ, {"WORLD_RIVER_ENABLED": "true"}),
                    patch.object(river, "fetch", return_value=[current]),
                    patch.object(river, "get_rows", side_effect=read_rows),
                    patch.object(river.c, "db_request") as request,
                    patch("builtins.print"),
                ):
                    river.main()
                ingest, log = request.call_args_list
                self.assertEqual(ingest.args, ("rpc/world500_ingest", {"p_rows": [current]}))
                self.assertEqual(log.args[1]["p_run"]["accepted"], 1)

    def test_rejects_combining_same_day_observations_on_different_datums(self):
        day = dt.date(2026, 12, 8)
        now = dt.datetime.combine(day, dt.time(12), JST)
        stored = gauge(day, -3.63)
        current = gauge(day, -3.61)
        current["extra"]["datum"] = "別の基準面"
        with self.assertRaisesRegex(ValueError, "cannot combine hourly observations"):
            river.prepare_gauge([current], [stored], now)
        self.assertEqual(stored, gauge(day, -3.63))

    def test_recover_pair_from_retained_days(self):
        day = dt.date(2026, 12, 8)
        now = dt.datetime.combine(day, dt.time(12), JST)
        first = gauge(day - dt.timedelta(days=2), -3.63)
        second = gauge(day - dt.timedelta(days=1), -3.61)
        current = gauge(day, -3.60)
        current["extra"]["hourly_samples"][0]["at"] = iso(now)
        current["extra"]["observed_at"] = iso(now)
        rows = river.prepare_gauge([current], [first, second], now)
        delta = [r for r in rows if r["metric_id"] == "RIV.02"]
        self.assertEqual(len(delta), 1)
        self.assertEqual(delta[0]["local_date"], str(day - dt.timedelta(days=1)))
        self.assertEqual(delta[0]["value_numeric"], 0.02)
        self.assertEqual(len([r for r in rows if r["metric_id"] == "RIV.01"]), 1)

    def test_readback_rejects_wrong_value(self):
        row = gauge(dt.date(2026, 12, 8), -3.61)
        with (
            patch.object(river.c, "db_request"),
            patch.object(
                river, "get_rows", return_value=[{"record_id": row["record_id"], "payload": row}]
            ),
        ):
            self.assertEqual(river.save_and_verify([row]), 1)
        wrong = dict(row, value_numeric=0)
        with (
            patch.object(river.c, "db_request"),
            patch.object(
                river, "get_rows", return_value=[{"record_id": row["record_id"], "payload": wrong}]
            ),
        ):
            with self.assertRaises(ValueError):
                river.save_and_verify([row])


class MonthlyIndexTests(unittest.TestCase):
    def test_latest_published_region(self):
        page = """
        <table>
          <tr><td>2026年10月測定値</td><td></td><td></td><td></td><td></td></tr>
          <tr><td>2026年9月測定値</td>
            <td><a href="report-att/osaka.pdf">PDF</a></td>
            <td><a href="report-att/pref.pdf">PDF</a></td>
            <td><a href="report-att/city.pdf">PDF</a></td>
            <td><a href="report-att/all.zip">ZIP</a></td>
          </tr>
        </table>
        """
        today = dt.date(2026, 12, 8)
        osaka, month = latest_report(page, "osaka", today)
        city, city_month = latest_report(page, "kyoto_city", today)
        self.assertTrue(osaka.endswith("/osaka.pdf"))
        self.assertTrue(city.endswith("/city.pdf"))
        self.assertEqual(month, (2026, 9))
        self.assertEqual(city_month, month)

    def test_untrusted_pdf_rejected(self):
        page = """
        <tr><td>2026年9月測定値</td>
          <td><a href="https://example.org/report.pdf">PDF</a></td>
          <td></td><td></td><td></td>
        </tr>
        """
        with self.assertRaises(ValueError):
            latest_report(page, "osaka", dt.date(2026, 12, 8))


if __name__ == "__main__":
    unittest.main()
