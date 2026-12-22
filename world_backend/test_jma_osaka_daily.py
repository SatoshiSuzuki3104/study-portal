"""Synthetic fixture following JMA's published daily table column layout."""

import datetime as dt
import json
from pathlib import Path
import unittest
from unittest.mock import patch

import collect as c
import jma_osaka_daily as jma
import jma_osaka_common as common


def fixture(layout, values, name="大阪", year=2026):
    if layout == "main":
        header = "気圧 降水量 気温 湿度 風向 日照 雪"
        sub = "最大風速 最大瞬間風速 最深積雪"
    else:
        header = "気圧 降水量 気温 蒸気圧 湿度"
        sub = "1時間最大 10分間最大 最高 最低"
    cells = "".join(f"<td>{v}</td>" for v in values)
    page = (
        f"<h3>{name}（大阪府） {year}年11月（日ごとの値）</h3>"
        f"<table><tr><th>{header}</th></tr><tr><th>{sub}</th></tr>"
        f"<tr>{cells}</tr></table>"
    )
    return page.encode()


class DailyTests(unittest.TestCase):
    def setUp(self):
        self.day = dt.date(2026, 11, 2)
        self.now = dt.datetime(2026, 11, 3, 12, tzinfo=c.UTC)
        self.main = [
            "2",
            "1004.9",
            "1014.7",
            "4.5",
            "2.0",
            "1.0",
            "16.7",
            "19.3",
            "14.8",
            "84",
            "68",
            "1.5",
            "3.7",
            "北",
            "6.3",
            "北",
            "0.5",
            "--",
            "--",
            "雨",
            "晴",
        ]
        self.detail = [
            "2",
            "1004.9",
            "1014.7",
            "1012.6",
            "13:54",
            "4.5",
            "2.0",
            "13:48",
            "1.0",
            "08:40",
            "16.7",
            "19.3",
            "16:16",
            "14.8",
            "04:17",
            "16.0",
            "84",
            "68",
            "00:27",
        ]

    def parse(self, layout, values):
        rows = jma.parse(fixture(layout, values), self.day, self.now, layout)
        return {r["metric_id"]: r for r in rows}

    def test_every_jma_osaka_output_has_a_declared_ledger_route(self):
        ledger_path = Path(__file__).resolve().parents[1] / "world502_ledger.json"
        ledger = json.loads(ledger_path.read_text(encoding="utf-8"))
        by_id = {item["metric_id"]: item for item in ledger}

        import jma_osaka_hourly as hourly

        direct = set(common.FIELDS["main"]) | set(common.FIELDS["detail"])
        daily_derived = {"WX.07", "WX.44", "WX.45"}
        normal_derived = {"WX.05", "WX.06"}
        import jma_osaka_extrema_probe as extrema

        hourly_derived = set(hourly.ROUTES)
        expected = direct | daily_derived | normal_derived | hourly_derived

        self.assertEqual(len(expected), 31)
        self.assertTrue(expected <= set(by_id))

        for metric in sorted(expected):
            with self.subTest(metric=metric):
                entry = by_id[metric]
                routes = [route for route in entry["routes"] if route["source_id"] == common.SOURCE]
                self.assertEqual(len(routes), 1)
                route = routes[0]
                expected_kind = "OBS" if metric in direct else "DERIVED"
                self.assertEqual(route["data_kind"], expected_kind)
                self.assertEqual(route["unit"], entry["unit"])
                self.assertEqual(route["location_id"], "jma-osaka-47772")
                self.assertEqual(route["station_id"], "47772")
                self.assertTrue(
                    route["source_url"].startswith("https://www.data.jma.go.jp/stats/etrn/view/")
                )
                self.assertIn(
                    route["parser_version"],
                    {
                        "jma-osaka-daily-1",
                        "jma-osaka-hourly-1",
                        extrema.VERSION,
                        "jma-osaka-normal-departure-1",
                    },
                )
                self.assertIn(expected_kind, entry["data_kind"])
                # JMA p1: column 11 is mean wind, 12 maximum wind, 14 maximum gust.
                # Keep the ledger's route and flattened descriptions consistent with
                # the separately tested official numeric column mapping.
                wind = {
                    "WX.15": (11, "mean wind speed"),
                    "WX.16": (12, "maximum wind speed"),
                    "WX.17": (14, "maximum gust speed"),
                }
                if metric in wind:
                    column, meaning = wind[metric]
                    variable = f"JMA daily main table column {column}: {meaning}"
                    aggregation = f"official completed-day {meaning}"
                    self.assertEqual(common.FIELDS["main"][metric][0], column)
                    self.assertEqual(route["variable"], variable)
                    self.assertEqual(route["aggregation"], aggregation)
                    self.assertIn(variable, entry["variable"])
                    self.assertIn(aggregation, entry["aggregation"])
                if metric in normal_derived:
                    self.assertIn("auxiliary_source_url", route)
                    self.assertEqual(route["normal_baseline"], "1991-2020")
                if metric in extrema.FIELDS:
                    self.assertEqual(route["parser_version"], extrema.VERSION)
                    self.assertEqual(route["expected_samples"], 144)
                    self.assertEqual(route["valid_samples_required"], 144)
                    self.assertIn("10min_s1.php", route["source_url"])
                    self.assertIn("hourly_s1.php", route["auxiliary_source_url"])
                elif metric in hourly_derived:
                    self.assertEqual(route["expected_samples"], 24)
                    self.assertEqual(route["valid_samples_required"], 24)

    def test_shared_station_contract(self):
        import jma_osaka_common as common
        import jma_osaka_hourly as hourly
        import jma_osaka_normals as normals

        for module in (hourly.daily, normals.daily):
            self.assertIs(module, common)
        for name in (
            "SOURCE",
            "DOC",
            "LOC",
            "ROOT",
            "FIELDS",
            "DailyTable",
            "normal_value",
        ):
            self.assertIs(getattr(jma, name), getattr(common, name))
        self.assertEqual(c.DOC[common.SOURCE], common.DOC)
        self.assertIn("気象庁", c.ATTR[common.SOURCE])

    def test_table_normalization_and_unclosed_cell_recovery(self):
        from jma_temperature_live import DailyTable as TemperatureDailyTable

        raw = "<p>見出し</p><table><tr><th> Ａ Ｂ </th><td>欠測</tr><tr>続き</td></tr></table>"
        for parser, expected in (
            (jma.DailyTable(), [["A B"], ["欠測続き"]]),
            (TemperatureDailyTable(), [["A B"], []]),
        ):
            parser.feed(raw)
            self.assertEqual(parser.rows, expected)
            self.assertEqual("".join(parser.text), "見出し Ａ Ｂ 欠測続き")

    def test_columns_and_units(self):
        rows = self.parse("main", self.main)
        self.assertEqual(rows["WX.03"]["value_numeric"], 16.7)
        self.assertEqual(rows["WX.24"]["value_numeric"], 1800)
        self.assertEqual(rows["WX.22"]["value_numeric"], 0)
        self.assertTrue(rows["WX.22"]["extra"]["no_phenomenon"])
        self.assertEqual(rows["WX.17"]["data_type"], "OBS")
        detail = self.parse("detail", self.detail)
        self.assertEqual(detail["WX.11"]["value_numeric"], 16.0)
        self.assertEqual(detail["WX.58"]["value_numeric"], 1012.6)

    def test_published_osaka_2025_november_2(self):
        # Reconstructed HTML from the official p1 and a2s tables, not a live fetch.
        # https://www.data.jma.go.jp/stats/etrn/view/daily_s1.php
        # prec_no=62, block_no=47772, year=2025, month=11, view=p1/a2s.
        day = dt.date(2025, 11, 2)
        main = (
            "2 1005.0 1014.7 0.5 0.5 0.5 17.1 20.8 12.9 61 46 "
            "2.3 5.6 西南西 11.0 西 5.4 -- -- 曇一時晴後一時雨 晴後一時雨"
        ).split()
        detail = (
            "2 1005.0 1014.7 1013.4 14:40 0.5 0.5 19:11 0.5 18:21 "
            "17.1 20.8 13:10 12.9 06:34 11.7 61 46 24:00"
        ).split()
        rows = {}
        for layout, values in (("main", main), ("detail", detail)):
            raw = fixture(layout, values, year=2025)
            for row in jma.parse(raw, day, self.now, layout):
                rows[row["metric_id"]] = row
        expected = {
            "WX.01": (20.8, "℃"),
            "WX.02": (12.9, "℃"),
            "WX.03": (17.1, "℃"),
            "WX.08": (61, "%"),
            "WX.11": (11.7, "hPa"),
            "WX.12": (1005.0, "hPa"),
            "WX.13": (1014.7, "hPa"),
            "WX.15": (2.3, "m/s"),
            "WX.16": (5.6, "m/s"),
            "WX.17": (11.0, "m/s"),
            "WX.19": (0.5, "mm"),
            "WX.20": (0.5, "mm"),
            "WX.22": (0, "cm"),
            "WX.23": (0, "m"),
            "WX.24": (19440, "s"),
            "WX.55": (46, "%"),
            "WX.58": (1013.4, "hPa"),
            "WX.07": (7.9, "℃"),
            "WX.44": (0.9, "℃・日"),
            "WX.45": (0, "℃・日"),
        }
        self.assertEqual(set(rows), set(expected))
        for metric, (value, unit) in expected.items():
            with self.subTest(metric=metric):
                row = rows[metric]
                self.assertAlmostEqual(row["value_numeric"], value)
                self.assertEqual(row["canonical_unit"], unit)
                self.assertEqual(row["local_date"], "2025-11-02")
                self.assertEqual(row["location_id"], "jma-osaka-47772")
                self.assertEqual(row["source_id"], jma.SOURCE)
                kind = "DERIVED" if metric in {"WX.07", "WX.44", "WX.45"} else "OBS"
                self.assertEqual(row["data_type"], kind)

    def test_derived_not_observed(self):
        rows = self.parse("main", self.main)
        self.assertEqual(rows["WX.07"]["value_numeric"], 4.5)
        self.assertEqual(rows["WX.44"]["value_numeric"], 1.3)
        self.assertEqual(rows["WX.45"]["value_numeric"], 0)
        self.assertEqual(rows["WX.07"]["data_type"], "DERIVED")
        self.main[7] = "19.3)"
        self.assertNotIn("WX.07", self.parse("main", self.main))

    def test_missing_not_zero_and_qualified_excluded(self):
        self.main[3] = "×"
        self.main[4] = "--"
        self.main[6] = "16.7)"
        self.main[18] = "4"
        rows = self.parse("main", self.main)
        self.assertNotIn("WX.19", rows)
        self.assertNotIn("WX.03", rows)
        self.assertEqual(rows["WX.20"]["value_numeric"], 0)
        self.assertEqual(rows["WX.23"]["value_numeric"], 0.04)

    def test_readback_verifies_substantive_payload(self):
        row = self.parse("main", self.main)["WX.03"]
        retained = dict(row, fetched_at="2026-11-03T00:00:00Z", raw_hash="a" * 64)
        saved = [{"record_id": row["record_id"], "payload": retained}]
        with patch.object(jma.c, "db_request") as ingest:
            with patch.object(jma, "get_saved_rows", return_value=saved):
                self.assertEqual(jma.save_and_verify([row]), 1)
            ingest.assert_called_once_with("rpc/world500_ingest", {"p_rows": [row]})
        for field, value in (
            ("value_numeric", 0),
            ("data_type", "FCST"),
            ("canonical_unit", "K"),
            ("location_id", "another-station"),
            ("raw_hash", ""),
            ("source_url", "https://example.com"),
        ):
            changed = dict(retained, **{field: value})
            saved = [{"record_id": row["record_id"], "payload": changed}]
            with self.subTest(field=field):
                with patch.object(jma.c, "db_request"):
                    with patch.object(jma, "get_saved_rows", return_value=saved):
                        with self.assertRaises(ValueError):
                            jma.save_and_verify([row])
        with patch.object(jma.c, "db_request"):
            with patch.object(jma, "get_saved_rows", return_value=[]):
                with self.assertRaises(ValueError):
                    jma.save_and_verify([row])

    def test_completeness_requires_every_expected_metric(self):
        layouts = (("main", 18), ("detail", 2), ("normal", 2), ("hourly", 7), ("ten_minute", 2))
        for layout, count in layouts:
            with self.subTest(layout=layout):
                rows = [{"metric_id": metric} for metric in sorted(jma.expected_metrics(layout))]
                self.assertEqual(len(rows), count)
                jma.verify_completeness(layout, rows)
                with self.assertRaisesRegex(ValueError, "missing="):
                    jma.verify_completeness(layout, rows[:-1])
                with self.assertRaisesRegex(ValueError, "duplicate_count=1"):
                    jma.verify_completeness(layout, rows + rows[:1])
                with self.assertRaisesRegex(ValueError, "unexpected="):
                    jma.verify_completeness(layout, rows + [{"metric_id": "WX.999"}])

    def test_qualified_field_is_missing_in_completeness_audit(self):
        self.main[3] = "×"
        rows = list(self.parse("main", self.main).values())
        self.assertNotIn("WX.19", {row["metric_id"] for row in rows})
        with self.assertRaisesRegex(ValueError, "WX.19"):
            jma.verify_completeness("main", rows)

    def test_wrong_station_and_incomplete_day_rejected(self):
        with self.assertRaises(ValueError):
            jma.parse(fixture("main", self.main, "神戸"), self.day, self.now, "main")
        with self.assertRaises(ValueError):
            jma.parse(fixture("main", self.main), self.day, self.day_as_time(), "main")

    def day_as_time(self):
        return dt.datetime(2026, 11, 2, 0, tzinfo=c.UTC)


if __name__ == "__main__":
    unittest.main()
