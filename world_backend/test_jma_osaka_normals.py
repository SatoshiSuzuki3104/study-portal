"""Synthetic observation rows plus published December daily normal values."""

import datetime as dt
import unittest

import collect as c
import jma_osaka_normals as normals


def table_row(cells, tag="td"):
    return "<tr>" + "".join(f"<{tag}>{cell}</{tag}>" for cell in cells) + "</tr>"


def normal_fixture(maximum="13.6", minimum="6.4", period="1991～2020", station="大阪"):
    header = [
        "要素",
        "降水量(mm)",
        "平均気温(℃)",
        "最高気温(℃)",
        "最低気温(℃)",
        "日照時間",
        "全天日射量",
        "平均雲量",
        "降雪の深さ合計",
        "最深積雪",
    ]
    rows = [
        table_row(header, "th"),
        table_row(["統計期間"] + [period] * 9),
        table_row(["資料年数"] + ["30"] * 9),
        table_row(["7日", "2.0", "9.8", maximum, minimum, "5.0", "7.9", "5.7", "---", "---"]),
    ]
    title = f"<h3>{station}（大阪府） 12月 平年値（日ごとの値） 主な要素</h3>"
    return (title + "<table>" + "".join(rows) + "</table>").encode()


def observation_fixture(maximum="19.4", minimum="16.1"):
    # Synthetic completed observation; do not treat it as an actual dated record.
    values = [
        "7",
        "1004.3",
        "1014.1",
        "9.5",
        "4",
        "1",
        "17.4",
        maximum,
        minimum,
        "88",
        "77",
        "2.2",
        "4.3",
        "北",
        "6.9",
        "北",
        "0",
        "--",
        "--",
        "雨",
        "雨",
    ]
    title = "<h3>大阪（大阪府） 2026年12月（日ごとの値） 主な要素</h3>"
    headers = table_row(["気圧", "降水量", "気温"], "th")
    headers += table_row(["平均", "最高", "最低"], "th")
    return (title + "<table>" + headers + table_row(values) + "</table>").encode()


class NormalTests(unittest.TestCase):
    def setUp(self):
        self.day = dt.date(2026, 12, 7)
        self.now = dt.datetime(2026, 12, 8, 12, tzinfo=c.UTC)

    def test_published_normal_values(self):
        self.assertEqual(normals.parse_normals(normal_fixture(), self.day), [13.6, 6.4])

    def test_departures_are_derived_station_series(self):
        rows = normals.departures(observation_fixture(), normal_fixture(), self.day, self.now)
        self.assertEqual([r["metric_id"] for r in rows], ["WX.05", "WX.06"])
        self.assertEqual([r["value_numeric"] for r in rows], [5.8, 9.7])
        for row in rows:
            self.assertEqual(row["data_type"], "DERIVED")
            self.assertEqual(row["source_id"], "jma_osaka_daily")
            self.assertEqual(row["location_id"], "jma-osaka-47772")
            self.assertEqual(row["extra"]["baseline"], "1991–2020")
            self.assertEqual(len(row["extra"]["normal_raw_hash"]), 64)

    def test_reject_reference_values_wrong_station_and_baseline(self):
        for fixture in (
            normal_fixture(maximum="13.6@"),
            normal_fixture(minimum="---"),
            normal_fixture(period="1981～2010"),
            normal_fixture(station="神戸"),
        ):
            with self.assertRaises(ValueError):
                normals.parse_normals(fixture, self.day)

    def test_reject_incomplete_observation(self):
        with self.assertRaises(ValueError):
            normals.departures(
                observation_fixture(maximum="19.4)"), normal_fixture(), self.day, self.now
            )


if __name__ == "__main__":
    unittest.main()
