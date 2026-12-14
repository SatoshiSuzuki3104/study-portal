"""Synthetic feed and observation contracts. Live provider probes run separately."""

from datetime import date
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import collect_world_intelligence as intelligence


class IntelligenceTest(unittest.TestCase):
    def setUp(self):
        self.source = {
            "id": "feed",
            "kind": "feed",
            "url": "https://news.example/feed.xml",
            "hosts": ["news.example"],
            "name": "Fixture publisher",
        }
        self.terms = intelligence.compile_terms(
            [{"id": "solar", "ja": "太陽光発電", "en": "Solar power", "aliases": ["PV"]}]
        )

    def test_rss_atom_sanitize_and_jst(self):
        rss = b"""<rss><channel><item><title>PV field report</title>
           <description>&lt;script&gt;hidden&lt;/script&gt;&lt;p&gt;Test&lt;/p&gt;</description>
           <link>http://news.example/item?a=1&amp;utm_source=test#part</link>
           <pubDate>Fri, 11 Dec 2026 18:00:00 GMT</pubDate></item>
           <item><title>PR: Promotion</title><link>https://news.example/ad</link>
           <pubDate>Fri, 11 Dec 2026 18:00:00 GMT</pubDate></item></channel></rss>"""
        [item] = intelligence.parse_feed(rss, self.source, self.terms)
        self.assertEqual(item["day"], "2026-12-12")
        self.assertEqual(item["url"], "https://news.example/item?a=1#part")
        self.assertEqual(item["summary"], "Test")
        self.assertEqual(item["keywords"], ["solar"])
        atom = b"""<feed xmlns="http://www.w3.org/2005/Atom"><entry>
           <title>HighPV report</title><link href="/report#appendix"/>
           <updated>2026-12-13T06:00:00+09:00</updated></entry></feed>"""
        [item] = intelligence.parse_feed(atom, self.source, self.terms)
        self.assertEqual(item["url"], "https://news.example/report#appendix")
        self.assertEqual(item["dateKind"], "updated")
        self.assertEqual(item["keywords"], [])

    def test_reject_untrusted_xml_scheme_and_hosts(self):
        for url in ("javascript:alert(1)", "https://bad.example", "https://user@news.example"):
            self.assertIsNone(intelligence.checked_url(url, self.source["hosts"]))
        feed = b'<!DOCTYPE rss [<!ENTITY e "text">]><rss><channel/></rss>'
        with self.assertRaises(ValueError):
            intelligence.parse_feed(feed, self.source, self.terms)
        invalid = b"""<rss><channel><item><title>Test</title>
            <link>https://bad.example/</link><pubDate>Fri, 11 Dec 2026 18:00:00 GMT</pubDate>
            </item></channel></rss>"""
        with self.assertRaises(ValueError):
            intelligence.parse_feed(invalid, self.source, self.terms)

    def test_publisher_duplicates_and_unpublished_dates(self):
        one = {"id": "a", "source": "feed", "day": "2026-12-13", "title": "PV", "published": None}
        same_title = {**one, "id": "b", "source": "other", "title": "ＰＶ"}
        future = {**one, "id": "c", "day": "2026-12-14"}
        sources = {"feed": self.source, "other": self.source}
        retained = intelligence.retain_news(
            [one, same_title, future], "2026-12-12", "2026-12-13", sources
        )
        self.assertEqual(retained, [one])
        self.assertEqual(intelligence.timestamp("2026-12-13"), ("2026-12-13", None))

    def test_pageviews_zero_and_missing_are_distinct(self):
        rows = [
            {
                "timestamp": "2026100100",
                "project": "ja.wikipedia",
                "granularity": "monthly",
                "views": 0,
            },
            {
                "timestamp": "2026080100",
                "project": "ja.wikipedia",
                "granularity": "monthly",
                "views": 19,
            },
        ]
        with patch.object(intelligence, "get_json", return_value={"items": rows}) as request:
            result = intelligence.pageviews("ja", "太陽光発電", date(2026, 12, 14))
        self.assertEqual(result["points"], [("2026-08", 19), ("2026-10", 0)])
        self.assertIn("/monthly/", request.call_args.args[0])

    def test_collection_source_states_and_conditional_response(self):
        when = date(2026, 12, 13)
        now = "2026-12-13T17:30:00+09:00"
        previous = {"feed": {"validators": {"etag": '"fixture"'}}}
        with patch.object(
            intelligence, "download", return_value=(None, previous["feed"]["validators"])
        ):
            _, status, items = intelligence.collect_source(
                self.source, previous, when, when, now, self.terms
            )
        self.assertEqual(status["state"], "ok")
        self.assertIsNone(items)
        _, status, _ = intelligence.collect_source(
            {**self.source, "kind": "pending"}, {}, when, when, now, self.terms
        )
        self.assertEqual(status["state"], "waiting")
        with patch.object(intelligence, "download", side_effect=OSError):
            _, status, _ = intelligence.collect_source(self.source, {}, when, when, now, self.terms)
        self.assertEqual(status["state"], "failed")

    def test_home_digest_fills_to_ten_without_duplicates(self):
        daily = [
            {
                "id": f"item-{index}",
                "source": "feed",
                "title": f"記事 {index}",
                "day": "2026-12-14",
                "url": f"https://news.example/item-{index}",
            }
            for index in range(12)
        ]
        now = "2026-12-14T12:00:00+09:00"
        result = intelligence.home_digest_items(
            [daily[0], daily[1]],
            daily,
            {"feed": self.source},
            now,
        )
        self.assertEqual(len(result), 10)
        self.assertEqual(len({item["id"] for item in result}), 10)
        self.assertEqual([item["id"] for item in result[:2]], ["item-0", "item-1"])
        self.assertTrue(all(item["publisher"] == "Fixture publisher" for item in result))

    def test_home_digest_uses_latest_24_hours_without_falsifying_publish_day(self):
        recent = [
            {
                "id": "recent",
                "source": "feed",
                "title": "直近記事",
                "day": "2026-12-13",
                "published": "2026-12-13T14:30:00+09:00",
                "url": "https://news.example/recent",
            },
            {
                "id": "old",
                "source": "feed",
                "title": "24時間より古い記事",
                "day": "2026-12-13",
                "published": "2026-12-13T10:30:00+09:00",
                "url": "https://news.example/old",
            },
            {
                "id": "utc-new",
                "source": "feed",
                "title": "UTC表記の新しい記事",
                "day": "2026-12-14",
                "published": "2026-12-14T02:00:00Z",
                "url": "https://news.example/utc-new",
            },
            {
                "id": "updated-yesterday",
                "source": "feed",
                "title": "昨日は更新時刻のみ確認",
                "day": "2026-12-13",
                "published": "2026-12-13T18:00:00+09:00",
                "dateKind": "updated",
                "url": "https://news.example/updated-yesterday",
            },
            {
                "id": "future",
                "source": "feed",
                "title": "まだ公開時刻に達していない記事",
                "day": "2026-12-14",
                "published": "2026-12-14T12:01:00+09:00",
                "url": "https://news.example/future",
            },
            {
                "id": "date-only-today",
                "source": "feed",
                "title": "本日公開・時刻なし",
                "day": "2026-12-14",
                "published": None,
                "url": "https://news.example/today",
            },
        ]
        result = intelligence.home_digest_items(
            [], recent, {"feed": self.source}, "2026-12-14T12:00:00+09:00"
        )
        self.assertEqual([item["id"] for item in result], ["utc-new", "date-only-today", "recent"])
        self.assertEqual(result[2]["day"], "2026-12-13")
        self.assertEqual(result[2]["published"], "2026-12-13T14:30:00+09:00")

    def test_keyword_catalog_is_unique_and_aligns_with_qualifications(self):
        catalog = intelligence.read_json(intelligence.CATALOG / "keywords.json")
        ids = [row["id"] for row in catalog]
        self.assertEqual(len(ids), len(set(ids)))
        self.assertGreaterEqual(len(ids), 100)
        html = next(intelligence.ROOT.glob("技術資格 S*2.6.html")).read_text()
        for row in catalog:
            for qual in row["qualifications"]:
                self.assertIn(f"Q('{qual}',", html)
                self.assertNotEqual(qual, "patent")


if __name__ == "__main__":
    unittest.main()
