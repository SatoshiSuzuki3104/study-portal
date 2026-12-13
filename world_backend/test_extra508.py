import unittest, datetime as dt, io
from contextlib import redirect_stdout
from unittest.mock import patch
import collect as c, extra508 as e

e.install()


class Test508(unittest.TestCase):
    def setUp(self):
        self.now = dt.datetime(2026, 12, 7, 12, tzinfo=c.UTC)
        self.d = dt.date(2026, 12, 7)

    def demand(self, day="2026/12/6", hours=24):
        return (
            "予想最大電力(万kW),時間帯\n2200,18:00\nDATE,TIME,当日実績(万kW),予想値(万kW),使用率(%),供給力想定値(万kW)\n"
            + "\n".join(f"{day},{i}:00,{1000 + i},0,50,2000" for i in range(hours))
        ).encode("cp932")

    def test_demand_complete(self):
        rows = e.parse_demand(self.demand(), "x", e.DEMAND, self.now, 7)
        r = {x["metric_id"]: x for x in rows}
        self.assertEqual(r["PWR.03"]["value_numeric"], sum((1000 + i) * 10 for i in range(24)))
        self.assertEqual(r["PWR.01"]["value_numeric"], 10230)
        self.assertNotIn("PWR.04", r)

    def test_demand_partial(self):
        rows = e.parse_demand(self.demand("2026/12/7"), "x", e.DEMAND, self.now, 7)
        r = {x["metric_id"]: x for x in rows}
        self.assertNotIn("PWR.03", r)
        self.assertEqual(r["PWR.01"]["value_numeric"], 10200)
        self.assertEqual(r["PWR.04"]["data_type"], "FCST")

    def test_demand_no_zero(self):
        raw = "DATE,TIME,当日実績(万kW),供給力想定値(万kW)\n2026/12/7,0:00,0,2000".encode()
        self.assertEqual(e.parse_demand(raw, "x", e.DEMAND, self.now, 7), [])

    def test_mix(self):
        raw = (
            "単位:万kW\nDATE,TIME,原子力,火力(LNG),火力(石炭),火力(石油),火力(その他),水力,バイオマス,太陽光発電実績,風力発電実績,揚水,蓄電池,連系線\n2026/12/7,12:00,300,100,200,3,4,50,20,100,10,-30,-2,10"
        ).encode("cp932")
        r = {x["metric_id"]: x for x in e.parse_mix(raw, "x", e.POWER, self.now, 7)}
        self.assertEqual(len(r), 10)
        self.assertEqual(r["PWR.11"]["value_numeric"], 3070)
        self.assertEqual(r["PWR.14"]["value_numeric"], 0)
        self.assertEqual(r["PWR.15"]["value_numeric"], 300)
        self.assertEqual(r["PWR.16"]["value_numeric"], -20)

    def test_mix_unknown_unit(self):
        with self.assertRaises(ValueError):
            e.parse_mix(
                "DATE,TIME,原子力,太陽光発電実績\n2026/12/7,12:00,300,100".encode(),
                "x",
                e.POWER,
                self.now,
                7,
            )

    def test_dst(self):
        r = e.parse_dst(
            b"2026-12-07T00:00:00Z,-30\n2026-12-07T01:00:00Z,99999\n2026-12-07T02:00:00Z,-55\n",
            "x",
            e.HAPI,
            self.now,
            7,
        )
        self.assertEqual(r[0]["value_numeric"], -55)
        self.assertEqual(r[0]["coverage"]["samples"], 2)

    def test_demand_blank_rows_and_seconds(self):
        raw = "DATE,TIME,当日実績(万kW),供給力想定値(万kW)\n\n2026/12/7,0:00:00,1000,2000\n\n2026/12/7,1:00:00,1100,2000\n2026/12/7,2:00,*,2000\n".encode()
        r = {x["metric_id"]: x for x in e.parse_demand(raw, "x", e.DEMAND, self.now, 7)}
        self.assertEqual(r["PWR.01"]["value_numeric"], 11000)

    def test_mix_unit_crosscheck(self):
        h = "DATE,TIME,エリア需要,原子力,火力(LNG),火力(石炭),火力(石油),火力(その他),水力,バイオマス,太陽光発電実績,風力発電実績,揚水,蓄電池,連系線"
        raw = (
            h
            + "\n"
            + "\n".join(
                f"2026/12/7,{i}:0{0 if m == 0 else 0},1000,300,100,200,3,4,50,20,100,10,-30,-2,10".replace(
                    f"{i}:00,", f"{i}:{m:02d},"
                )
                for i in range(3)
                for m in (0, 30)
            )
        ).encode()
        ref = {self.d: {i: (10000, 20000) for i in range(3)}}
        r = {x["metric_id"]: x for x in e.parse_mix(raw, "x", e.POWER, self.now, 7, ref)}
        self.assertEqual(r["PWR.01"]["value_numeric"], 10000)
        self.assertEqual(r["PWR.12"]["value_numeric"], 3000)
        with self.assertRaises(ValueError):
            e.parse_mix(raw, "x", e.POWER, self.now, 7, {self.d: {0: (10000, 20000)}})
        with self.assertRaises(ValueError):
            e.parse_mix(
                raw, "x", e.POWER, self.now, 7, {self.d: {i: (50000, 20000) for i in range(3)}}
            )

    def test_non_date_rows(self):
        raw = (
            "DATE,TIME,当日実績(万kW),供給力想定値(万kW)\n2026/12/7,0:00,1000,2000\n2026,0:00,10,20\n1,2,3,4\n2026/12,1:00,10,20\n2026/12/7,1:00,1100,2000"
        ).encode()
        r = {x["metric_id"]: x for x in e.parse_demand(raw, "x", e.DEMAND, self.now, 7)}
        self.assertEqual(r["PWR.01"]["value_numeric"], 11000)
        for val in ("2026", "2026/12", "1", "2026/13/1", "2026/12/1/2", "2026/12-1"):
            with self.assertRaises(ValueError):
                e.localdate(val)

    def test_real_mix_preamble_and_row(self):
        raw = (
            "単位[MW平均]\nDATE,TIME,エリア需要,原子力,火力 (LNG),火力 (石炭),火力 (石油),火力 (その他),水力,地熱,バイオマス,太陽光発電実績,太陽光出力制御量,風力発電実績,風力出力制御量,揚水,蓄電池,連系線,その他,合計\n2026/12/1,0:00,13877,4521,3232,2308,4,435,977,0,365,0,0,30,0,-238,-1,2114,130,13877"
        ).encode("cp932")
        r = {x["metric_id"]: x for x in e.parse_mix(raw, "x", e.POWER, self.now, 7)}
        for m, v in {
            "PWR.01": 13877,
            "PWR.12": 4521,
            "PWR.11": 5979,
            "PWR.15": 238,
            "PWR.16": -1,
            "PWR.17": 2114,
            "PWR.09": 30,
        }.items():
            self.assertEqual(r[m]["value_numeric"], v)
        self.assertNotIn("PWR.03", r)
        self.assertEqual(r["PWR.01"]["extra"]["unit_evidence"], "explicit CSV unit")

    def test_dated_url(self):
        self.assertEqual(
            e.demand_url(self.d), "https://www.kansai-td.co.jp/yamasou/juyo_06_20261207.csv"
        )

    def test_stale_file_rejected(self):
        with self.assertRaisesRegex(ValueError, "date mismatch"):
            e.daily_demand(
                self.demand("2025/12/25"), "x", e.demand_url(self.d), self.now, 7, self.d
            )

    def test_dated_fetch_and_partial_history(self):
        def fake(url):
            if url.endswith("20261205.csv"):
                raise OSError("missing")
            day = url[-12:-4]
            return self.demand(f"{day[:4]}/{day[4:6]}/{day[6:]}"), "x"

        with patch.object(e, "fetch", side_effect=fake) as f:
            rows = e.run("kansai_demand", self.now, 3)
        self.assertEqual(f.call_count, 3)
        self.assertEqual({str(r["local_date"]) for r in rows}, {"2026-12-06", "2026-12-07"})
        self.assertEqual({r["metric_id"] for r in rows}, {f"PWR.{i:02d}" for i in range(1, 8)})

    def test_current_missing_not_success(self):
        with patch.object(e, "fetch", return_value=(self.demand("2025/12/25"), "x")):
            with self.assertRaisesRegex(ValueError, "current-day demand unavailable"):
                e.run("kansai_demand", self.now, 1)

    def test_unknown_header_diagnostic_no_save(self):
        raw = "DATE,TIME,需要(MW)\n2026/12/7,0:00,13000\n".encode()
        log = io.StringIO()
        with redirect_stdout(log):
            with self.assertRaisesRegex(ValueError, "header mismatch"):
                e.daily_demand(raw, "digest", e.demand_url(self.d), self.now, 1, self.d)
        self.assertIn("5.0.8e", log.getvalue())
        self.assertIn("需要(MW)", log.getvalue())
        self.assertIn("candidate headers", log.getvalue())

    def test_html_response_diagnostic_no_save(self):
        log = io.StringIO()
        with redirect_stdout(log):
            with self.assertRaisesRegex(ValueError, "header mismatch"):
                e.daily_demand(
                    b"<html>maintenance</html>", "digest", e.demand_url(self.d), self.now, 1, self.d
                )
        self.assertIn("maintenance", log.getvalue())
        self.assertIn("response prefix", log.getvalue())

    def test_current_provider_two_tables(self):
        # Header transcribed from production diagnostics; sample numerical rows synthetic.
        raw = (
            "2026/12/7 18:40 UPDATE\nピーク時供給力(万kW),時間帯,供給力情報更新日,供給力情報更新時刻,ピーク時予備率(%),ピーク時使用率(%)\n1982,9:00〜10:00,12/7,18:13,15,87\n\n予想最大電力(万kW),時間帯,予想最大電力情報更新日,予想最大電力情報更新時刻\n1730,9:00〜10:00,12/7,18:13\n\nDATE,TIME,当日実績(万kW),予想値(万kW),使用率(%),供給力(万kW)\n2026/12/7,0:00,1335,1350,90,1473\n2026/12/7,1:00,1281,1300,88,1452\n\nDATE,TIME,当日実績(5分間隔)(万kW),太陽光発電実績(5分間隔)(万kW)\n2026/12/7,0:00,999,0\n2026/12/7,0:05,998,0\n"
        ).encode("cp932")
        r = {
            x["metric_id"]: x
            for x in e.daily_demand(raw, "x", e.demand_url(self.d), self.now, 1, self.d)
        }
        self.assertEqual(r["PWR.01"]["value_numeric"], 12810)
        self.assertEqual(r["PWR.02"]["value_numeric"], 13350)
        self.assertEqual(r["PWR.04"]["value_numeric"], 17300)
        self.assertEqual(r["PWR.05"]["value_numeric"], 14520)
        self.assertAlmostEqual(r["PWR.06"]["value_numeric"], 12810 / 14520 * 100)
        self.assertAlmostEqual(r["PWR.07"]["value_numeric"], (14520 - 12810) / 12810 * 100)
        self.assertNotIn("PWR.03", r)

    def test_five_minute_only_rejected(self):
        raw = "DATE,TIME,当日実績(5分間隔)(万kW),太陽光発電実績(5分間隔)(万kW)\n2026/12/7,0:00,1335,0\n".encode()
        with self.assertRaisesRegex(ValueError, "header mismatch"):
            e.demand_points(raw, self.now, 1)

    def test_new_capacity_complete_day(self):
        raw = self.demand().decode("cp932").replace("供給力想定値", "供給力").encode("cp932")
        rows = e.daily_demand(
            raw,
            "x",
            e.demand_url(self.d - dt.timedelta(days=1)),
            self.now,
            7,
            self.d - dt.timedelta(days=1),
        )
        r = {x["metric_id"]: x for x in rows}
        self.assertEqual(r["PWR.03"]["value_numeric"], 242760)

    def test_ambiguous_capacity_rejected(self):
        raw = "DATE,TIME,当日実績(万kW),供給力(万kW),供給力想定値(万kW)\n2026/12/7,0:00,1335,1473,1473\n".encode()
        with self.assertRaisesRegex(ValueError, "ambiguous"):
            e.demand_points(raw, self.now, 1)


if __name__ == "__main__":
    unittest.main()
