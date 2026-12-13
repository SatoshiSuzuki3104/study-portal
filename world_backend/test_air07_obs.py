import unittest, datetime as dt
import air07_obs as a
import collect as c

D = dt.date(2026, 12, 8)


def fixture(date="2026年12月08日", unit="SO2(ppb)", station="出来島小学校", values=None):
    values = values if values is not None else ["2"] * 9 + [""] * 15
    return (
        '<input name="day" value="'
        + date
        + '"><select name="itemSelect"><option value="0" selected>'
        + unit
        + "</option></select><table><tr><th>地域</th><th>測定局名</th><th>種別</th>"
        + "".join(f"<th>{i}時</th>" for i in range(1, 25))
        + "<th>日平均</th></tr><tr><td>大阪市</td><td>"
        + station
        + "</td><td>自</td>"
        + "".join(f"<td>{x}</td>" for x in values)
        + "<td>2</td></tr></table>"
    ).encode()


class Test(unittest.TestCase):
    def test_parse(self):
        v = a.parse(fixture(), D)
        self.assertEqual(v[:9], [2] * 9)
        self.assertEqual(v[9:], [None] * 15)
        for x in [
            fixture(date="2026年12月07日"),
            fixture(unit="CO(ppb)"),
            fixture(unit="SO2(ppm)"),
            fixture(station="別局"),
            fixture(values=["x"] * 24),
        ]:
            with self.assertRaises(ValueError):
                a.parse(x, D)

    def test_record(self):
        now = dt.datetime(2026, 12, 8, 10, tzinfo=c.JST)
        v = a.parse(fixture(), D)
        r = a.record(D, v, now, "hash", "url")
        self.assertEqual(r["data_type"], "OBS")
        self.assertIsNone(r["value_numeric"])
        self.assertEqual(r["extra"]["latest_ppb"], 2)
        self.assertEqual(r["extra"]["latest_end"], "2026-12-08T00:00:00Z")
        self.assertFalse(r["coverage"]["complete_time_window"])
        with self.assertRaises(ValueError):
            a.record(D, [2] * 24, now, "h", "u")
        r = a.record(D, [2] * 24, now + dt.timedelta(days=1), "h", "u")
        self.assertAlmostEqual(r["value_numeric"], 2 * a.FACTOR, places=4)

    def test_negative_zero(self):
        now = dt.datetime(2026, 12, 9, tzinfo=c.JST)
        r = a.record(D, [-1, 0] + [None] * 22, now, "h", "u")
        self.assertEqual(r["extra"]["latest_ppb"], 0)
        self.assertEqual(r["extra"]["hourly_raw_ppb"][0], -1)
        self.assertIsNone(r["extra"]["hourly_values"][0])


if __name__ == "__main__":
    unittest.main()
