import unittest, datetime as dt
from unittest.mock import patch
from urllib.error import HTTPError
import osaka_air_all as a
import collect as c

D = dt.date(2026, 12, 8)
N = dt.datetime(2026, 12, 8, 12, tzinfo=c.JST)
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

    def test_all_units(self):
        for s in a.SPECS.values():
            vals = ["N" if s["code"] == "WD" else "2"] + [""] * 23
            rr = a.parse_daily(daily(s, vals, 2), D, s, [S])
            r = a.records(D, S, s, rr[S["id"]], N, "hash", "url", "status")[0]
            self.assertEqual(r["coverage"]["valid_hours"], 1)
            self.assertIsNone(r["value_numeric"])
            self.assertEqual(
                r["extra"]["latest_value"], "N" if s["code"] == "WD" else round(2 * s["scale"], 6)
            )
            self.assertEqual(r["source_id"], a.SOURCE)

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
        with self.assertRaises(ValueError):
            a.records(D, S, s, ([2] * 24, ["速報"] * 24), N, "h", "u", "s")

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

    def test_batch_diagnostics_distinguish_failed_ingest_and_readback(self):
        row = a.records(D, S, a.SPECS["SO2"], None, N, "new-hash", "url", "status")[0]
        saved = {**row, "payload": {**row, "raw_hash": "old-hash"}}
        cases = (
            ("null", [], "INGEST_COUNT_INVALID"),
            ("0", [], "READBACK_COUNT_MISMATCH"),
            ("0", [saved], "READBACK_PAYLOAD_MISMATCH"),
        )
        for response, readback, expected in cases:
            with (
                self.subTest(expected=expected),
                patch("nexus_readback.c.db_request", return_value=response),
                patch("nexus_readback.read_saved_rows", return_value=readback),
                self.assertRaises(ValueError) as failure,
            ):
                a.ingest_verified([row])
            self.assertEqual(a.public_batch_error_code(failure.exception), expected)

    def test_batch_diagnostics_keep_unknown_details_private(self):
        private_detail = "https://example.invalid/response?token=test-only"
        self.assertEqual(a.public_batch_error_code(ValueError(private_detail)), "INVALID_DATA")
        self.assertEqual(a.public_batch_error_code(TimeoutError(private_detail)), "TIMEOUT")
        self.assertEqual(
            a.public_batch_error_code(HTTPError(private_detail, 500, private_detail, None, None)),
            "HTTP_500",
        )


if __name__ == "__main__":
    unittest.main()
