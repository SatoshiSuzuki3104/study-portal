import unittest, datetime as dt
import astronomy as a
import astro504 as m


class AstroTest(unittest.TestCase):
    def test_known_date(self):
        day = dt.date(2024, 4, 9)
        now = dt.datetime(2024, 4, 9, 12, tzinfo=m.c.JST)
        rs = m.calculate(day, now, a)
        self.assertEqual(len(rs), 27)
        d = {x["metric_id"]: x for x in rs}
        self.assertTrue(0.25 < d["AST.15"]["value_numeric"] < 0.5)  # 2024-04-08 18:21 UTC new moon
        self.assertTrue(45000 < d["AST.07"]["value_numeric"] < 49000)
        self.assertTrue(0 <= d["AST.16"]["value_numeric"] < 2)
        self.assertEqual(d["AST.27"]["value_text"], "清明")
        self.assertTrue(
            all(
                x["data_type"] == "CALC"
                and x["local_date"] == str(day)
                and x["source_id"] == m.SOURCE
                for x in rs
            )
        )
        self.assertEqual(len({x["record_id"] for x in rs}), 27)
        self.assertEqual(
            [x["record_id"] for x in rs],
            [x["record_id"] for x in m.calculate(day, now + dt.timedelta(hours=1), a)],
        )

    def test_winter(self):
        rs = m.calculate(dt.date(2026, 12, 7), dt.datetime(2026, 12, 7, tzinfo=m.c.UTC), a)
        d = {x["metric_id"]: x for x in rs}
        self.assertTrue(35000 < d["AST.07"]["value_numeric"] < 36500)
        self.assertTrue(0 <= d["AST.15"]["value_numeric"] <= 31)


if __name__ == "__main__":
    unittest.main()
