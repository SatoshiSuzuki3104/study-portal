import csv, datetime as dt, io, sys, unittest
from pathlib import Path

sys.path.insert(0, str(Path(sys.argv[1]).resolve() / "world_backend"))
sys.argv = sys.argv[:1]
import jma_temperature_live as j


class Tests(unittest.TestCase):
    def raw(
        self,
        metric="WX.01",
        date=(2026, 12, 8),
        hour=11,
        quality=8,
        station="47772",
        value="15.3",
        amedas="62078",
        name="大阪",
        pref="大阪府",
        header_prefix="当日の",
        minute=0,
    ):
        buf = io.StringIO()
        w = csv.writer(buf)
        w.writerow(
            [
                "観測所番号",
                "都道府県",
                "地点",
                "国際地点番号",
                "年",
                "月",
                "日",
                "時",
                "分",
                header_prefix + j.METRICS[metric][1] + "(℃)",
                "品質情報",
                "起時",
                "起分",
                "品質情報",
            ]
        )
        w.writerow([amedas, pref, name, station, *date, hour, minute, value, quality, 10, 30, 8])
        return buf.getvalue().encode("cp932")

    def test_today(self):
        day = dt.date(2026, 12, 8)
        now = dt.datetime(2026, 12, 8, 12, tzinfo=j.c.JST)
        row = j.parse(self.raw(), "WX.01", day, now, j.ROOT + "mxtemsadext00_rct.csv")
        self.assertEqual(row["value_numeric"], 15.3)
        self.assertEqual(row["data_type"], "OBS")
        self.assertFalse(row["extra"]["day_complete"])
        self.assertEqual(row["valid_to"], "2026-12-08T02:00:00Z")

    def test_previous(self):
        day = dt.date(2026, 12, 7)
        now = dt.datetime(2026, 12, 8, 12, tzinfo=j.c.JST)
        row = j.parse(
            self.raw("WX.02", (2026, 12, 7), 24), "WX.02", day, now, j.ROOT + "mntemsadext1207.csv"
        )
        self.assertTrue(row["extra"]["day_complete"])

    def test_explicit_header_date_matches_observation(self):
        day = dt.date(2026, 12, 28)
        now = dt.datetime(2026, 12, 28, 1, tzinfo=j.c.JST)
        for metric in ("WX.01", "WX.02"):
            for prefix in ("２８日の", "2026年12月28日の", "当日の"):
                with self.subTest(metric=metric, prefix=prefix):
                    raw = self.raw(metric, (2026, 12, 28), 0, header_prefix=prefix, minute=30)
                    self.assertEqual(j.parse(raw, metric, day, now, "test")["value_numeric"], 15.3)
            for prefix in ("27日の", "11月28日の", "2025年12月28日の"):
                with self.subTest(metric=metric, prefix=prefix):
                    raw = self.raw(metric, (2026, 12, 28), 0, header_prefix=prefix, minute=30)
                    with self.assertRaisesRegex(ValueError, "extrema header date"):
                        j.parse(raw, metric, day, now, "test")

    def test_bad(self):
        day = dt.date(2026, 12, 8)
        now = dt.datetime(2026, 12, 8, 12, tzinfo=j.c.JST)
        for raw in [
            self.raw(quality=1),
            self.raw(station="12345"),
            self.raw(date=(2026, 12, 7)),
            self.raw(hour=13),
            self.raw(value="nan"),
        ]:
            with self.assertRaises(ValueError):
                j.parse(raw, "WX.01", day, now, "test")

    def test_name_variants(self):
        for name in ["大阪", "大阪（オオサカ）", "大阪(ｵｵｻｶ)*", "大阪（オオサカ）＊"]:
            for station in ["", "47772"]:
                row = j.parse(
                    self.raw(name=name, station=station),
                    "WX.01",
                    dt.date(2026, 12, 8),
                    dt.datetime(2026, 12, 8, 12, tzinfo=j.c.JST),
                    "test",
                )
                self.assertEqual(row["extra"]["amedas_station_number"], "62078")

    def test_wrong_station(self):
        for raw in [self.raw(amedas="62051"), self.raw(name="豊中"), self.raw(pref="京都府")]:
            with self.assertRaises(ValueError):
                j.parse(
                    raw,
                    "WX.01",
                    dt.date(2026, 12, 8),
                    dt.datetime(2026, 12, 8, 12, tzinfo=j.c.JST),
                    "test",
                )

    def test_duplicate_identical(self):
        raw = self.raw()
        raw += raw.splitlines(keepends=True)[1]
        row = j.parse(
            raw, "WX.01", dt.date(2026, 12, 8), dt.datetime(2026, 12, 8, 12, tzinfo=j.c.JST), "test"
        )
        self.assertEqual(row["value_numeric"], 15.3)

    def test_duplicate_conflicting(self):
        raw = self.raw()
        raw += self.raw(value="16.3").splitlines(keepends=True)[1]
        with self.assertRaisesRegex(ValueError, "conflicting Osaka"):
            j.parse(
                raw,
                "WX.01",
                dt.date(2026, 12, 8),
                dt.datetime(2026, 12, 8, 12, tzinfo=j.c.JST),
                "test",
            )

    def test_dated_blank_clock(self):
        raw = self.raw(date=(2026, 12, 7), hour="").decode("cp932")
        rows = list(csv.reader(io.StringIO(raw)))
        rows[1][8] = ""
        buf = io.StringIO()
        csv.writer(buf).writerows(rows)
        row = j.parse(
            buf.getvalue().encode("cp932"),
            "WX.01",
            dt.date(2026, 12, 7),
            dt.datetime(2026, 12, 8, 12, tzinfo=j.c.JST),
            j.ROOT + "mxtemsadext1207.csv",
        )
        self.assertTrue(row["extra"]["day_complete"])


if __name__ == "__main__":
    unittest.main()
