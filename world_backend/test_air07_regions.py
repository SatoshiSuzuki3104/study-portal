import unittest, datetime as dt
import air07_regions as a
import collect as c

D = dt.date(2026, 12, 8)
N = dt.datetime(2026, 12, 8, 12, tzinfo=c.JST)
S = a.CAT["stations"][1]


def fixture(name=None, owner="大阪市", typ="般", unit="SO2(ppb)", date="2026年12月08日", vals=None):
    vals = vals if vals is not None else ["0", "2", "-1"] + [""] * 21
    return (
        '<input name="day" value="'
        + date
        + '"><select name="itemSelect"><option value="0" selected>'
        + unit
        + "</option></select><table><tr><th>地域</th><th>測定局名</th><th>種別</th>"
        + "".join(f"<th>{i}時</th>" for i in range(1, 25))
        + "<th>日平均</th></tr><tr><td>"
        + owner
        + "</td><td>"
        + (S["name"] if name is None else name)
        + "</td><td>"
        + typ
        + "</td>"
        + "".join(f"<td>{v}</td>" for v in vals)
        + "<td>1</td></tr></table>"
    ).encode()


class Test(unittest.TestCase):
    def test_catalog(self):
        st = a.CAT["stations"]
        pts = a.CAT["forecast_points"]
        regions = a.CAT["municipalities"]
        self.assertEqual(len(st), 34)
        self.assertEqual(len({x["code"] for x in st}), 34)
        self.assertEqual(sum(x["type"] == "一般" for x in st), 27)
        self.assertEqual(len(regions), 43)
        self.assertEqual(len(pts), 44)
        self.assertEqual(set(regions), {x["region"] for x in pts})
        self.assertEqual(len({x["region"] for x in st}), 16)

    def test_every_station(self):
        for st in a.CAT["stations"]:
            raw = fixture(
                name=st["name"], owner=st["owner"], typ="般" if st["type"] == "一般" else "自"
            )
            v = a.parse_station(raw, D, st)
            r = a.observation(D, v, N, "hash", "url", st)
            self.assertEqual(r["location_id"], "osaka-air:" + st["code"])

    def test_station(self):
        v = a.parse_station(fixture(), D, S)
        r = a.observation(D, v, N, "hash", "url", S)
        self.assertEqual(r["location_id"], "osaka-air:202")
        self.assertEqual(r["extra"]["latest_ppb"], 2)
        self.assertEqual(r["coverage"]["valid_hours"], 2)
        self.assertIsNone(r["value_numeric"])
        self.assertEqual(r["extra"]["hourly_raw_ppb"][2], -1)

    def test_reject(self):
        for raw in [
            fixture(typ="自"),
            fixture(owner="堺市"),
            fixture(unit="SO2(ppm)"),
            fixture(date="2026年12月07日"),
            fixture(name="別局"),
            fixture(vals=["x"] * 24),
        ]:
            with self.assertRaises(ValueError):
                a.parse_station(raw, D, S)
        with self.assertRaises(ValueError):
            a.observation(D, [2] * 24, N, "h", "u", S)

    def test_missing_station_row_is_distinct_from_all_hours_missing(self):
        with self.assertRaises(a.StationRowAbsentError):
            a.parse_station(fixture(name="別局"), D, S)
        values = a.parse_station(fixture(vals=["-1"] + ["****"] * 23), D, S)
        self.assertIsNone(a.observation(D, values, N, "h", "u", S))

    def test_unverified_and_ambiguous_rows_remain_invalid(self):
        raw = fixture()
        row = raw[raw.index(b"<tr><td>") : -len(b"</table>")]
        for invalid in (
            raw.replace("<th>1時</th>".encode(), b"<th>---</th>"),
            raw.replace(row, b""),
            raw.replace(b"</table>", row + b"</table>"),
            fixture(vals=["x"] * 24),
            fixture(name="別局", vals=["x"] * 24),
            fixture(name="", owner="", vals=["x"] * 24),
            fixture(name="", owner=""),
            fixture(name="別局", vals=["****"] * 24),
        ):
            with self.assertRaises(ValueError) as error:
                a.parse_station(invalid, D, S)
            self.assertNotIsInstance(error.exception, a.StationRowAbsentError)

    def test_forecast(self):
        point = a.CAT["forecast_points"][1]
        h = {
            "time": [f"{D + dt.timedelta(days=d)}T{i:02}:00" for d in range(3) for i in range(24)],
            "sulphur_dioxide": [2.0] * 72,
        }
        o = {
            "latitude": 34.8,
            "longitude": 135.6,
            "utc_offset_seconds": 32400,
            "hourly_units": {"time": "iso8601", "sulphur_dioxide": "μg/m³"},
            "hourly": h,
        }
        rs = a.parse_forecast(o, point, D, N, "hash", "url")
        self.assertEqual(len(rs), 3)
        self.assertEqual(rs[2]["value_numeric"], 2)
        self.assertIsNone(rs[0]["model_run_at"])
        self.assertEqual(rs[0]["source_id"], "om_air07_region")
        self.assertEqual(rs[0]["extra"]["point_id"], point["id"])
        self.assertNotEqual(
            rs[0]["record_id"],
            a.parse_forecast(o, point, D, N + dt.timedelta(hours=1), "hash", "url")[0]["record_id"],
        )
        h["time"][1] = "wrong"
        self.assertRaises(ValueError, a.parse_forecast, o, point, D, N, "h", "u")


if __name__ == "__main__":
    unittest.main()
