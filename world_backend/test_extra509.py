import unittest, datetime as dt
from unittest.mock import patch
import extra509 as e, collect as c

e.install()
NOW = dt.datetime(2026, 12, 7, 12, tzinfo=c.UTC)


def event(
    eid="a",
    issue="2026-12-07T05:00:00+09:00",
    mode="発表",
    mag="5.2",
    maxi="5-",
    pref="大阪府",
    status="通常",
):
    return f'<Report xmlns="urn:test"><Control><Status>{status}</Status></Control><Head><EventID>{eid}</EventID><ReportDateTime>{issue}</ReportDateTime><InfoType>{mode}</InfoType></Head><Body><Earthquake><OriginTime>2026-12-07T04:00:00+09:00</OriginTime><Magnitude>{mag}</Magnitude></Earthquake><Intensity><Observation><MaxInt>{maxi}</MaxInt><Pref><Name>{pref}</Name><MaxInt>1</MaxInt></Pref></Observation></Intensity></Body></Report>'.encode()


HTML = """<table><tr><th>観測種目</th><th>現象</th><th>2025年</th><th>2026年</th><th>平年値</th></tr><tr><td rowspan="2">さくら</td><td>開花</td><td>3月27日</td><td>3月26日</td><td>3月27日</td></tr><tr><td>満開</td><td>4月4日</td><td>4月3日</td><td>4月4日</td></tr><tr><td rowspan="2">いちょう</td><td>黄葉</td><td>11月25日</td><td>11月27日</td><td>11月22日</td></tr><tr><td>落葉</td><td>12月4日</td><td>12月7日</td><td>12月4日</td></tr><tr><td rowspan="2">かえで</td><td>紅葉</td><td>12月4日</td><td></td><td>12月1日</td></tr><tr><td>落葉</td><td>＞1月4日</td><td></td><td>12月13日</td></tr></table>"""


class Test509(unittest.TestCase):
    def test_feed(self):
        u = "https://www.data.jma.go.jp/developer/xml/data/a_VXSE53_b.xml"
        r = f'<feed xmlns="urn:atom"><entry><link href="{u}"/></entry><entry><link href="{u}"/></entry><entry><link href="https://evil.test/developer/xml/data/VXSE53.xml"/></entry></feed>'
        self.assertEqual(e.quake_links(r.encode()), [u])

    def test_event(self):
        r = {
            r["metric_id"]: r
            for r in e.earthquake(
                [event(), event("b", maxi="6+", mag="6.1", pref="東京都")], NOW, 7, "hash"
            )
        }
        self.assertEqual(r["EQ.03"]["value_numeric"], 2)
        self.assertEqual(r["EQ.04"]["value_numeric"], 1)
        self.assertEqual(r["EQ.06"]["value_numeric"], 6.1)
        self.assertEqual(r["EQ.07"]["value_text"], "6+")
        details = r["EQ.03"]["extra"]["event_details"]
        self.assertEqual([x["event_id"] for x in details], ["a", "b"])
        self.assertEqual(details[0]["origin_time"], "2026-12-07T04:00:00+09:00")
        self.assertEqual(details[0]["maximum_intensity"], "5-")
        self.assertEqual(details[0]["prefectures"], [{"name": "大阪府", "maximum_intensity": "1"}])
        self.assertFalse(r["EQ.03"]["coverage"]["complete_time_window"])

    def test_rolling_window(self):
        self.assertEqual(e.earthquake([event()], NOW, 7, "hash", earliest_issue=NOW), [])
        self.assertTrue(
            e.earthquake([event()], NOW, 7, "hash", earliest_issue=NOW - dt.timedelta(days=2))
        )

    def test_correction(self):
        r = {
            r["metric_id"]: r
            for r in e.earthquake(
                [event(), event(issue="2026-12-07T06:00:00+09:00", mode="訂正", mag="4.8")],
                NOW,
                7,
                "hash",
            )
        }
        self.assertEqual(r["EQ.03"]["value_numeric"], 1)
        self.assertEqual(r["EQ.06"]["value_numeric"], 4.8)
        detail = r["EQ.03"]["extra"]["event_details"][0]
        self.assertEqual(detail["magnitude"], 4.8)
        self.assertEqual(detail["event_id"], "a")

    def test_cancel(self):
        self.assertEqual(
            e.earthquake(
                [event(), event(issue="2026-12-07T06:00:00+09:00", mode="取消")], NOW, 7, "hash"
            ),
            [],
        )

    def test_empty_training(self):
        self.assertEqual(e.earthquake([event(status="訓練")], NOW, 7, "hash"), [])

    def test_invalid_intensity(self):
        with self.assertRaises(ValueError):
            e.parse_event(event(maxi="9"))

    def test_season(self):
        r = e.season(HTML.encode(), NOW, "hash")
        self.assertEqual(len(r), 10)
        self.assertEqual({x["metric_id"] for x in r}, set(e.ROUTES["jma_season509"]))
        self.assertTrue(
            any(x["local_date"] == "2026-01-04" and x["metric_id"] == "BIO.05" for x in r)
        )
        self.assertTrue(
            any(x["local_date"] == "2026-12-07" and x["metric_id"] == "BIO.05" for x in r)
        )
        self.assertFalse(
            any(x["metric_id"] == "BIO.04" and x["local_date"].startswith("2026") for x in r)
        )

    def test_season_bad(self):
        with self.assertRaises(ValueError):
            e.season(b"<html>maintenance</html>", NOW, "hash")

    def test_kou(self):
        self.assertEqual(len(e.KOU), 72)
        self.assertEqual(e.kou(315), "東風解凍")
        self.assertEqual(e.kou(255), "閉塞成冬")
        self.assertEqual(e.kou(270), "乃東生")
        self.assertEqual(e.kou(314.99), "鶏始乳")

    def test_volcano_counts(self):
        html = (
            "<h2>桜島の日別地震回数表</h2><p>2026年12月07日13時作成</p>"
            "<table><tr><th>月／日</th><th>12/05</th><th>12/06</th><th>12/07</th></tr>"
            "<tr><td>積算</td><td>10</td><td>10</td><td>19</td></tr>"
            "<tr><td>地震回数</td><td>4</td><td>0</td><td>9</td></tr>"
            "<tr><td>爆発</td><td>2</td><td>1</td><td>1</td></tr></table>"
        )
        rows = e.volcano_counts(html.encode(), NOW, 3, "hash")
        self.assertEqual([row["value_numeric"] for row in rows], [4, 0])
        self.assertEqual({row["metric_id"] for row in rows}, {"EQ.13"})
        self.assertEqual({row["data_type"] for row in rows}, {"OBS"})
        self.assertEqual({row["location_id"] for row in rows}, {"jma-volcano-506"})
        self.assertNotIn("2026-12-07", {row["local_date"] for row in rows})
        missing = html.replace("<td>4</td>", "<td>欠測</td>")
        rows = e.volcano_counts(missing.encode(), NOW, 3, "hash")
        self.assertEqual([row["value_numeric"] for row in rows], [0])
        for malformed in (
            html.replace("桜島", "阿蘇山"),
            html.replace("<td>4</td>", "<td>誤</td>"),
            html.replace("12/06", "12/05"),
            html.replace("地震回数</td>", "積算</td>"),
        ):
            with self.assertRaises(ValueError):
                e.volcano_counts(malformed.encode(), NOW, 3, "hash")

    def test_longperiod_archive(self):
        page = (
            "<table><tr><th>発生日時</th><th>長周期地震動階級</th></tr>"
            "<tr><td>2026年11月19日 02時22分</td><td>階級2</td></tr>"
            "<tr><td>2026年11月19日 03時22分</td><td>階級1</td></tr>"
            "<tr><td>2026年11月08日 01時04分</td><td>階級1</td></tr></table>"
        )
        rows = e.longperiod_history(page.encode(), NOW, "hash")
        self.assertEqual([r["value_numeric"] for r in rows], [1, 2])
        self.assertTrue(all(r["data_type"] == "DERIVED" for r in rows))
        self.assertFalse(any(r["coverage"]["complete_time_window"] for r in rows))
        with self.assertRaises(ValueError):
            e.longperiod_history(page.replace("階級2", "階級9").encode(), NOW, "hash")

    def test_volcano_current_level(self):
        page = (
            "<h1>火山活動の状況（桜島）</h1><h2>桜島の活動状況</h2>"
            "<p>火口周辺警報（噴火警戒レベル３、入山規制）</p>"
            "<h2>最近１週間以内に発表した情報</h2>"
            "<p>過去の噴火警戒レベル５、桜島の活動状況</p>"
        )
        row = e.volcano_level(page.encode(), NOW, "hash")[0]
        self.assertEqual(row["value_numeric"], 3)
        self.assertEqual(row["local_date"], "2026-12-07")
        self.assertEqual(row["data_type"], "DERIVED")
        with self.assertRaises(ValueError):
            e.volcano_level(page.replace("噴火警戒レベル３", "不明").encode(), NOW, "hash")
        with self.assertRaises(ValueError):
            e.volcano_level(page.replace("桜島", "阿蘇山").encode(), NOW, "hash")

    def test_disaster_reports(self):
        def bulletin(title, headline):
            return (
                f"<Report><Control><Title>{title}</Title><Status>通常</Status></Control>"
                "<Head><ReportDateTime>2026-12-07T08:00:00+09:00</ReportDateTime>"
                "<InfoType>発表</InfoType>"
                f"<Headline><Text>{headline}</Text></Headline></Head></Report>"
            ).encode()

        url = "https://www.data.jma.go.jp/developer/xml/data/"
        items = [
            (
                url + "a_VTSE41.xml",
                "VTSE41",
                bulletin("津波警報・注意報・予報a", "津波注意報解除"),
            ),
            (
                url + "b_VFVO52.xml",
                "VFVO52",
                bulletin("噴火に関する火山観測報", "火山観測報"),
            ),
        ]
        rows = {r["metric_id"]: r for r in e.disaster_reports(items, NOW, 7, "hash")}
        self.assertEqual(set(rows), {"EQ.11", "EQ.12"})
        self.assertIn("解除", rows["EQ.11"]["value_text"])
        self.assertEqual(e.disaster_reports([], NOW, 7, "hash"), [])
        self.assertFalse(rows["EQ.11"]["coverage"]["complete_time_window"])

    def test_tsunami_archive(self):
        page = (
            "<h1>令和８年７月28日16時27分頃の熊本県熊本地方の地震について</h1>"
            "<h4>（津波警報等の発表状況（７月28日16時29分発表））</h4>"
            "<p>（津波注意報）</p><p>有明・八代海</p><h4>（防災上の留意事項）</h4>"
        )
        row = e.tsunami_archive(page.encode(), NOW, "hash")[0]
        self.assertEqual(row["metric_id"], "EQ.11")
        self.assertEqual(row["local_date"], "2026-07-28")
        self.assertTrue(row["extra"]["not_current_warning_status"])
        self.assertIn("有明・八代海", row["value_text"])
        with self.assertRaises(ValueError):
            e.tsunami_archive(page.replace("有明・八代海", "不明").encode(), NOW, "hash")

    def test_catalog(self):
        import json, pathlib

        a = json.loads(
            (pathlib.Path(__file__).resolve().parents[1] / "world500_catalog.json").read_text()
        )["metrics"]
        self.assertGreaterEqual(len(a), 263)
        self.assertGreaterEqual(sum(m["supported"] for m in a), 183)
        self.assertTrue(
            set().union(*(set(x) for x in e.ROUTES.values()))
            <= {m["id"] for m in a if m["supported"]}
        )

    def test_planet_photometry(self):
        import astronomy

        rows = e.calendar(NOW, 1, astronomy, dates=[NOW.astimezone(c.JST).date()])
        row = next(r for r in rows if r["metric_id"] == "AST.29")
        self.assertEqual(row["data_type"], "CALC")
        self.assertIn("高度条件の候補", row["value_text"])
        extra = row["extra"]
        self.assertFalse(extra["weather_evaluated"])
        self.assertTrue(extra["not_actual_visibility"])
        for values in extra["photometry"].values():
            self.assertEqual(len(values), 5)
            for value in values.values():
                self.assertTrue(0 <= value["solar_elongation_deg"] <= 180)
                self.assertTrue(-10 < value["magnitude"] < 15)


if __name__ == "__main__":
    unittest.main()
