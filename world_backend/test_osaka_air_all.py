from unittest.mock import patch
import nexus_readback as readback
import unittest, datetime as dt
import json
from pathlib import Path
import osaka_air_all as a
import collect as c

D = dt.date(2026, 12, 8)
N = dt.datetime(2026, 12, 9, 0, 30, tzinfo=c.JST)
S = {
    "id": "大阪市:出来島小学校",
    "name": "出来島小学校",
    "owner": "大阪市",
    "region": "大阪市",
    "type": "自排",
}


def cells(xs, tag="td"):
    return "".join(f"<{tag}>{x}</{tag}>" for x in xs)


def status():
    return (
        "<table><tr>"
        + cells(["所管", "測定局名", "種別"] + a.CODES, "th")
        + "</tr><tr>"
        + cells(["大阪市", "出来島小学校", "自排"] + ["○"] * 18)
        + "</tr><tr>"
        + cells(["測定局数", "合計", "合計"] + ["1"] * 18)
        + "</tr></table>"
    )


def daily(spec, vs, extra=0):
    return (
        '<input name="day" value="2026年12月08日"><select name="itemSelect"><option selected value="'
        + str(spec["index"])
        + '">'
        + spec["label"]
        + "("
        + spec["raw_unit"]
        + ")</option></select><table><tr>"
        + cells(
            ["地域", "測定局名", "種別"]
            + [f"{i}時" for i in range(1, 25)]
            + ["日平均"] * (extra + 1),
            "th",
        )
        + "</tr><tr>"
        + cells(["大阪市", "出来島小学校", "自"] + vs + [""] * (extra + 1))
        + "</tr></table>"
    )


class T(unittest.TestCase):
    def test_shared_report_preserves_only_verified_prior_evidence(self):
        row = {
            "record_id": "a" * 64,
            "metric_id": "AIR.07",
            "source_id": a.SOURCE,
            "location_id": S["id"],
            "local_date": D.isoformat(),
            "data_type": "OBS",
            "raw_hash": "b" * 64,
            "source_url": a.DAILY,
            "fetched_at": "2026-12-09T01:00:00Z",
            "value_numeric": 0,
        }
        old = {**row, "raw_hash": "c" * 64, "fetched_at": "2026-12-09T00:00:00Z"}
        prior = {**row, "payload": old}
        with patch.object(c, "db_request", return_value="0") as db:
            with patch.object(readback, "read_saved_rows", side_effect=[[prior], [prior]]):
                self.assertEqual(a.ingest_verified([row], shared_report=True), (0, 1))
                db.assert_called_once_with("rpc/world500_ingest", {"p_rows": [row]})
            for field, value in (
                ("raw_hash", "d" * 64),
                ("source_url", "https://example.org"),
                ("value_numeric", 1),
                ("fetched_at", row["fetched_at"]),
            ):
                altered = {**prior, "payload": {**old, field: value}}
                with (
                    patch.object(readback, "read_saved_rows", side_effect=[[prior], [altered]]),
                    self.assertRaises(ValueError),
                ):
                    a.ingest_verified([row], shared_report=True)
            revised = {**row, "value_numeric": 1}
            with (
                patch.object(readback, "read_saved_rows", side_effect=[[prior], [prior]]),
                self.assertRaises(ValueError),
            ):
                a.ingest_verified([revised], shared_report=True)

    def test_catalog(self):
        self.assertEqual(len(a.SPECS), 18)
        self.assertEqual(sum(a.CAT["published_counts"].values()), 815)

    def test_status(self):
        ss, counts = a.parse_status(status())
        self.assertEqual(len(ss), 1)
        self.assertEqual(sum(counts.values()), 18)
        with self.assertRaises(ValueError):
            a.parse_status(status().replace("<td>○</td>", "<td></td>", 1))

    def test_rowspan_and_circle_filter(self):
        flags = ["○"] * 18
        flags2 = [""] * 18
        flags2[0] = "○"
        raw = (
            "<table><tr>"
            + cells(["所管", "測定局名", "種別"] + a.CODES, "th")
            + '</tr><tr><td rowspan="2">大阪市</td>'
            + cells(["出来島小学校", "自排"] + flags)
            + "</tr><tr>"
            + cells(["此花区役所", "一般"] + flags2)
            + '</tr><tr><td colspan="2">測定局数</td>'
            + cells(["合計"] + ["2"] + ["1"] * 17)
            + "</tr></table>"
        )
        ss, counts = a.parse_status(raw)
        self.assertEqual(counts["SO2"], 2)
        self.assertEqual(counts["NO2"], 1)
        self.assertEqual(ss[1]["parameters"], ["SO2"])
        self.assertEqual(ss[1]["owner"], "大阪市")

    def test_known_footer_discrepancies(self):
        printed = a.CAT["published_counts"]
        actual = {**printed, "SPM": 84, "TEMP": 26}
        raw = "<table><tr>" + cells(["所管", "測定局名", "種別"] + a.CODES, "th") + "</tr>"
        for i in range(max(printed.values())):
            raw += (
                "<tr>"
                + cells(
                    ["大阪市", f"局{i}", "一般"] + ["○" if i < actual[x] else "" for x in a.CODES]
                )
                + "</tr>"
            )
        raw += (
            "<tr>"
            + cells(["測定局数", "合計", "合計"] + [str(printed[x]) for x in a.CODES])
            + "</tr></table>"
        )
        audit = {}
        ss, counts = a.parse_status(raw, audit)
        self.assertEqual(sum(counts.values()), 812)
        self.assertEqual(sum(audit["official_totals"].values()), 815)
        self.assertEqual(
            audit["known_discrepancies"],
            {
                "SPM": {"circles": 84, "official_total": 85},
                "TEMP": {"circles": 26, "official_total": 28},
            },
        )
        self.assertEqual(sum("SPM" in s["parameters"] for s in ss), 84)
        self.assertEqual(sum("TEMP" in s["parameters"] for s in ss), 26)
        with self.assertRaises(ValueError):
            a.parse_status(raw.replace("<td>○</td>", "<td></td>", 1))
        with self.assertRaises(ValueError):
            a.parse_status(raw.replace("<td>85</td>", "<td>86</td>", 1))

    def test_catalog_mapping_has_no_orphans_or_unit_mismatches(self):
        rejected = {}
        mapped = set()
        valid_specs = set()
        for code, spec in a.SPECS.items():
            try:
                mapped.update(a.validate_metric_mappings(spec))
                valid_specs.add(code)
            except ValueError as exc:
                rejected[code] = str(exc)
        self.assertEqual(set(rejected), {"CH4", "THC", "TRAF", "WD"})
        self.assertIn("AIR.30", rejected["CH4"])
        self.assertIn("AIR.31", rejected["THC"])
        self.assertIn("AIR.32", rejected["TRAF"])
        self.assertIn("WX.18", rejected["WD"])
        self.assertIn("unit mismatch", rejected["WD"])
        self.assertEqual(len(mapped), 15)
        self.assertEqual(len(valid_specs), 14)
        with self.assertRaisesRegex(ValueError, "AIR.30"):
            a.records(D, S, a.SPECS["CH4"], None, N, "hash", "url", "status")
        with self.assertRaisesRegex(ValueError, "AIR.31"):
            a.records(D, S, a.SPECS["THC"], None, N, "hash", "url", "status")
        with self.assertRaisesRegex(ValueError, "AIR.32"):
            a.records(D, S, a.SPECS["TRAF"], None, N, "hash", "url", "status")
        with self.assertRaisesRegex(ValueError, "unit mismatch"):
            a.records(D, S, a.SPECS["WD"], None, N, "hash", "url", "status")

        ledger_path = Path(__file__).resolve().parents[1] / "world502_ledger.json"
        ledger = json.loads(ledger_path.read_text(encoding="utf-8"))
        by_id = {item["metric_id"]: item for item in ledger}
        for metric in mapped:
            with self.subTest(metric=metric):
                matches = [
                    route for route in by_id[metric]["routes"] if route["source_id"] == a.SOURCE
                ]
                self.assertEqual(len(matches), 1)
                self.assertEqual(matches[0]["data_kind"], "OBS")
                self.assertEqual(matches[0]["unit"], by_id[metric]["unit"])
                self.assertEqual(matches[0]["parser_version"], a.VERSION)

    def test_missing_sentinels_from_official_format(self):
        spec = a.SPECS["SO2"]
        source_values = ["8888", "9999"] + ["2"] * 22
        parsed = a.parse_daily(daily(spec, source_values), D, spec, [S])[S["id"]]
        values, quality, source_cells = parsed
        self.assertIsNone(values[0])
        self.assertIsNone(values[1])
        self.assertEqual(quality[0], "データ無し")
        self.assertEqual(quality[1], "機器メンテナンス等")
        row = a.records(D, S, spec, parsed, N, "hash", "url", "status")[0]
        self.assertEqual(row["extra"]["hourly_quality"][:2], quality[:2])
        self.assertEqual(row["extra"]["hourly_raw_values"][:2], [None, None])
        self.assertEqual(row["extra"]["source_cell_tokens"][:2], ["8888", "9999"])

    def test_wind_direction_17_is_undetermined_not_a_direction(self):
        spec = a.SPECS["WD"]
        parsed = a.parse_daily(daily(spec, ["17"] + ["N"] * 23), D, spec, [S])[S["id"]]
        values, quality, source_cells = parsed
        self.assertIsNone(values[0])
        self.assertEqual(source_cells[0], "17")
        self.assertEqual(quality[0], "風弱く風向不明")

    def test_all_units(self):
        processed = set()
        for code, spec in a.SPECS.items():
            try:
                a.validate_metric_mappings(spec)
            except ValueError:
                continue
            processed.add(code)
            vals = ["2"] * 24
            rr = a.parse_daily(daily(spec, vals, 2), D, spec, [S])
            r = a.records(D, S, spec, rr[S["id"]], N, "hash", "url", "status")[0]
            self.assertEqual(r["coverage"]["valid_hours"], 24)
            hourly = round(2 * spec["scale"], 6)
            expected = a.aggregate([hourly] * 24, spec["aggregation"])
            self.assertEqual(r["value_numeric"], expected)
            self.assertEqual(r["source_id"], a.SOURCE)
        self.assertEqual(len(processed), 14)

    def test_invalid(self):
        s = a.SPECS["SO2"]
        raw = daily(s, ["2"] + [""] * 23)
        for v in [
            raw.replace("ppb", "ppm"),
            raw.replace("12月08日", "12月07日"),
            raw.replace("出来島小学校", "別局"),
        ]:
            if "別局" in v:
                self.assertEqual(a.parse_daily(v, D, s, [S]), {})
            else:
                with self.assertRaises(ValueError):
                    a.parse_daily(v, D, s, [S])
        future_now = dt.datetime(2026, 12, 8, 12, tzinfo=c.JST)
        with self.assertRaisesRegex(ValueError, "future observation"):
            a.records(D, S, s, ([2] * 24, ["速報"] * 24), future_now, "h", "u", "s")

    def test_missing(self):
        r = a.records(D, S, a.SPECS["SO2"], None, N, "h", "u", "s")[0]
        self.assertEqual(r["coverage"]["valid_hours"], 0)
        self.assertFalse(r["extra"]["value_available"])
        self.assertIsNone(r["value_numeric"])

    def test_sum_mode(self):
        self.assertEqual(a.aggregate([1, 2, None], "sum"), 3)
        self.assertEqual(a.aggregate(["N", "CALM", "N"], "mode"), "N")
        self.assertEqual(a.aggregate(["N", "S"], "mode"), "N / S")

    def test_negative(self):
        for code, expected in [("SO2", None), ("TEMP", -0.2)]:
            r = a.records(
                D, S, a.SPECS[code], ([-2] + [None] * 23, ["速報"] * 24), N, "h", "u", "s"
            )[0]
            self.assertEqual(r["extra"]["hourly_values"][0], expected)
            self.assertEqual(r["extra"]["hourly_raw_values"][0], -2)

    def test_quality_summary_distinguishes_partial_and_missing(self):
        spec = a.SPECS["SO2"]
        partial = a.records(D, S, spec, ([2] + [None] * 23, ["速報"] * 24), N, "h", "u", "s")
        missing = a.records(D, S, spec, None, N, "h", "u", "s")
        completed = a.records(
            D - dt.timedelta(days=1), S, spec, ([2] * 24, ["速報"] * 24), N, "h", "u", "s"
        )
        metric = partial[0]["metric_id"]
        summary = a.summarize_quality(partial + missing + completed)
        self.assertEqual(
            summary[metric],
            {"rows": 3, "valid_series": 2, "complete_days": 1, "missing_series": 1},
        )


if __name__ == "__main__":
    unittest.main()
