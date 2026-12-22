import unittest, datetime as dt, json, pathlib
import extra507 as e, collect as c
from unittest.mock import patch


class Test507(unittest.TestCase):
    def setUp(self):
        e.install()
        self.now = dt.datetime(2026, 12, 7, 8, tzinfo=c.UTC)

    def test_mof_month_rollover(self):
        def fixture(body):
            return (("基準日,10年\n" + body).encode("cp932"), "hash", "url")

        recent = fixture("R8.12.4,2.5\n")
        with patch.object(e, "fetch", return_value=recent) as fetch:
            self.assertEqual(len(e.run("mof_jgb10", self.now, 7)), 1)
            fetch.assert_called_once_with("mof_jgb10", current_month=True)
        archive = fixture("R8.11.30,2.4\nR8.12.4,2.5\n")
        with patch.object(e, "fetch", side_effect=[recent, archive]):
            rows = e.run("mof_jgb10", self.now, 14)
            self.assertEqual([r["local_date"] for r in rows], ["2026-11-30", "2026-12-04"])
        with patch.object(e, "fetch", side_effect=[recent, fixture("R8.12.4,2.6\n")]):
            with self.assertRaisesRegex(ValueError, "conflicting"):
                e.run("mof_jgb10", self.now, 14)

    def test_fred(self):
        rows = e.parse_fred(
            "fred_us10y",
            b"observation_date,DGS10\n2026-12-04,4.1\n2026-12-05,.\n2026-12-08,5\n",
            "hash",
            "url",
            self.now,
            14,
        )
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["value_numeric"], 4.1)
        self.assertEqual(rows[0]["local_date"], "2026-12-04")

    def test_fred_bad_header(self):
        self.assertRaises(
            ValueError,
            e.parse_fred,
            "fred_wti",
            b"DATE,OTHER\n2026-12-04,7\n",
            "h",
            "u",
            self.now,
            14,
        )

    def test_fred_negative_oil(self):
        self.assertEqual(
            e.parse_fred("fred_wti", b"DATE,DCOILWTICO\n2026-12-04,-37\n", "h", "u", self.now, 14)[
                0
            ]["value_numeric"],
            -37,
        )

    def test_mof(self):
        raw = "国債金利情報\n基準日,1年,10年\nR8/12/4,0.1,2.1\n2026/12/07,0.1,2.3\n".encode("cp932")
        r = e.parse_jgb(raw, "h", "u", self.now, 14)
        self.assertEqual([x["value_numeric"] for x in r], [2.1, 2.3])

    def test_mof_historical_dotted_dates(self):
        raw = "国債金利情報\n基準日,1年,10年\nS61.7.5,1,5\nH1.1.9,1,5\nH31.4.26,1,0.1\nR1.5.7,1,0.1\nR8.12.4,0.1,2.1\nＲ８．１２．７,0.1,2.3\n".encode(
            "cp932"
        )
        rows = e.parse_jgb(raw, "h", "u", self.now, 14)
        self.assertEqual(
            [(r["local_date"], r["value_numeric"]) for r in rows],
            [("2026-12-04", 2.1), ("2026-12-07", 2.3)],
        )

    def test_mof_date_formats(self):
        for raw, expected in [
            ("S61.7.5", "1986-07-05"),
            ("H1.1.9", "1989-01-09"),
            ("R元.5.7", "2019-05-07"),
            ("R8/12/4", "2026-12-04"),
            ("2026.12.4", "2026-12-04"),
            ("2026-12-4", "2026-12-04"),
        ]:
            with self.subTest(raw=raw):
                self.assertEqual(e.parse_mof_date(raw).isoformat(), expected)

    def test_mof_bad_date(self):
        for raw in ("S61.13.5", "R0.1.1", "R8.2.30"):
            with self.subTest(raw=raw):
                self.assertRaises(ValueError, e.parse_mof_date, raw)

    def goes(self, s, channel, v):
        raw = json.dumps(
            [
                {"time_tag": "2026-12-07T00:00:00Z", "energy": channel, "flux": v, "satellite": 19},
                {"time_tag": "2026-12-07T09:00:00Z", "energy": channel, "flux": v * 10},
            ]
        ).encode()
        return e.parse_goes(s, raw, "h", "u", self.now, 14)

    def test_xray(self):
        r = self.goes("goes_xray", "0.1-0.8nm", 5e-5)
        self.assertEqual(r[0]["value_numeric"], 5e-5)
        self.assertEqual(r[1]["value_text"], "R2")
        self.assertFalse(r[0]["coverage"]["complete_time_window"])

    def test_proton(self):
        self.assertEqual(self.goes("goes_proton", ">=10 MeV", 100)[1]["value_text"], "S2")

    def test_goes_json_retry_preserves_successful_response(self):
        raw = json.dumps(
            [{"time_tag": "2026-12-07T00:00:00Z", "energy": ">=10 MeV", "flux": 100}]
        ).encode()
        responses = [(b"[", "bad", "url"), (raw, "good", "url")]
        with patch.object(e, "fetch", side_effect=responses) as fetch:
            with patch.object(e.time, "sleep") as sleep:
                rows = e.run("goes_proton", self.now, 14)
        self.assertEqual(fetch.call_count, 2)
        sleep.assert_called_once_with(1)
        self.assertEqual(rows[0]["value_numeric"], 100)
        self.assertEqual(rows[1]["value_text"], "S2")
        expected = e.parse_goes("goes_proton", raw, "good", "url", self.now, 14)
        self.assertEqual(rows, expected)

    def test_goes_json_retry_is_bounded(self):
        with patch.object(e, "fetch", return_value=(b"[", "bad", "url")) as fetch:
            with patch.object(e.time, "sleep") as sleep:
                with self.assertRaises(json.JSONDecodeError):
                    e.run("goes_proton", self.now, 14)
        self.assertEqual(fetch.call_count, 3)
        self.assertEqual([call.args for call in sleep.call_args_list], [(1,), (2,)])

    def test_goes_schema_error_does_not_retry(self):
        with patch.object(e, "fetch", return_value=(b"[]", "hash", "url")) as fetch:
            with patch.object(e.time, "sleep") as sleep:
                with self.assertRaises(ValueError):
                    e.run("goes_proton", self.now, 14)
        fetch.assert_called_once()
        sleep.assert_not_called()

    def test_goes_success_does_not_retry(self):
        raw = b'[{"time_tag":"2026-12-07T00:00:00Z","energy":">=10 MeV","flux":100}]'
        with patch.object(e, "fetch", return_value=(raw, "hash", "url")) as fetch:
            with patch.object(e.time, "sleep") as sleep:
                rows = e.run("goes_proton", self.now, 14)
        self.assertEqual(len(rows), 2)
        fetch.assert_called_once()
        sleep.assert_not_called()

    def test_electron(self):
        self.assertEqual(self.goes("goes_electron", ">=2 MeV", 200)[0]["value_numeric"], 200)

    def test_wrong_channel(self):
        self.assertRaises(ValueError, self.goes, "goes_proton", ">=100 MeV", 5)

    def test_flare(self):
        raw = json.dumps(
            [
                {"max_time": "2026-12-07T00:00:00Z", "max_class": "M1.2"},
                {"max_time": "2026-12-07T01:00:00Z", "max_class": "C9.9"},
            ]
        ).encode()
        r = e.parse_goes("goes_flare", raw, "h", "u", self.now, 14)
        self.assertEqual(r[0]["value_text"], "M1.2")

    def test_no_zero_on_null(self):
        raw = b'[{"time_tag":"2026-12-07T00:00:00Z","energy":"0.1-0.8nm","flux":null}]'
        self.assertEqual(e.parse_goes("goes_xray", raw, "h", "u", self.now, 14), [])

    def test_catalog(self):
        p = pathlib.Path(__file__).resolve().parents[1]
        a = json.loads((p / "world500_catalog.json").read_text())["metrics"]
        self.assertGreaterEqual(len(a), 263)
        self.assertGreaterEqual(sum(m["supported"] for m in a), 183)
        self.assertTrue(
            set.union(*(set(v) for v in e.ROUTES.values()))
            <= {m["id"] for m in a if m["supported"]}
        )


if __name__ == "__main__":
    unittest.main()
