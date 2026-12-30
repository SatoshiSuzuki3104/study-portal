"""Synthetic feed and observation contracts. Live provider probes run separately."""

from datetime import date, datetime
import json
import os
from pathlib import Path
import re
import subprocess
import sys
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import Mock, patch
from urllib.error import HTTPError

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import collect_world_intelligence as intelligence
import summarize_home_digest as digest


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

    def test_preprint_feed_only_reuses_licensed_abstracts_and_new_entries(self):
        feed = b"""<rss xmlns:arxiv="urn:arxiv" xmlns:dc="urn:dc"><channel>
          <item><title>New preprint</title><link>https://arxiv.org/abs/2612.10001</link>
          <pubDate>Fri, 11 Dec 2026 18:00:00 GMT</pubDate><arxiv:announce_type>new</arxiv:announce_type>
          <description>arXiv:2612.10001 Abstract: Telescope exposures were counted.</description>
          <dc:rights>http://creativecommons.org/licenses/by/4.0/</dc:rights>
          <dc:creator>Fixture author</dc:creator></item>
          <item><title>Restricted</title><link>https://arxiv.org/abs/2612.10002</link>
          <pubDate>Fri, 11 Dec 2026 18:00:00 GMT</pubDate><arxiv:announce_type>new</arxiv:announce_type>
          <description>Abstract: Restricted abstract.</description></item>
          <item><title>Revision</title><arxiv:announce_type>replace</arxiv:announce_type></item>
        </channel></rss>"""
        source = {**self.source, "preprint": True, "hosts": ["arxiv.org"]}
        allowed, restricted = intelligence.parse_feed(feed, source, self.terms)
        self.assertEqual(allowed["summary"], "Telescope exposures were counted.")
        self.assertEqual(allowed["author"], "Fixture author")
        self.assertEqual(restricted["summary"], "")

    def test_paper_selection_prioritizes_result_evidence_and_excludes_medicine(self):
        today = date(2026, 12, 14)
        sources = {
            "arxiv": {**self.source, "preprint": True},
            "journal": {**self.source, "paperJournal": True},
        }
        evidence = "Using observations and measurements, we find a 20% reduction compared to the baseline. We report uncertainty."
        base = {
            "id": "a",
            "source": "arxiv",
            "day": today.isoformat(),
            "title": "Solar wind turbulence",
            "summary": evidence,
            "url": "https://arxiv.org/abs/2612.10001",
            "license": "https://creativecommons.org/licenses/by/4.0/",
        }
        rows = [
            {
                **base,
                "id": "b",
                "title": "Clinical diagnosis of a disease",
                "url": "https://arxiv.org/abs/2612.10002",
            },
            {
                **base,
                "id": "c",
                "title": "No abstract",
                "summary": "",
                "url": "https://arxiv.org/abs/2612.10003",
            },
            {
                **base,
                "id": "d",
                "title": "Speculative proposal",
                "summary": "We propose using simulations to reduce uncertainty in future observations.",
                "url": "https://arxiv.org/abs/2612.10004",
            },
            {
                **base,
                "id": "e",
                "title": "Future",
                "day": "2026-12-15",
                "url": "https://arxiv.org/abs/2612.10005",
            },
            {
                **base,
                "id": "f",
                "title": "Unlicensed",
                "license": None,
                "url": "https://arxiv.org/abs/2612.10006",
            },
            {
                **base,
                "id": "g",
                "title": "Control theory",
                "summary": "Using an analytical proof, we establish a theorem for nonlinear control systems.",
                "url": "https://arxiv.org/abs/2612.10007",
            },
            base,
            {
                **base,
                "id": "h",
                "source": "journal",
                "url": "https://doi.org/10.5194/acp-26-1-2026",
                "journal": "Fixture journal",
            },
        ]
        picks = intelligence.paper_selection(rows, sources, today)
        self.assertEqual(len(picks), 2)
        self.assertEqual(picks[0]["title"], base["title"])
        self.assertIn("comparison", picks[0]["selectionSignals"])
        self.assertEqual(picks[1]["id"], "g")
        self.assertEqual(intelligence.paper_selection(rows, sources, today), picks)

    def test_crossref_whitelist_date_license_and_doi(self):
        today = date(2026, 12, 14)
        source = {
            "id": "crossref",
            "url": "https://api.crossref.org/works",
            "hosts": ["api.crossref.org", "doi.org"],
            "name": "Crossref",
            "paperJournal": True,
            "paperTopic": "地球科学",
            "issns": ["1680-7324"],
        }
        row = {
            "DOI": "10.5194/acp-26-1-2026",
            "ISSN": ["1680-7324"],
            "type": "journal-article",
            "published-online": {"date-parts": [[2026, 12, 13]]},
            "title": ["Boundary layer flux"],
            "author": [{"given": "Fixture", "family": "Author"}],
            "container-title": ["Atmospheric Chemistry and Physics"],
            "license": [
                {
                    "URL": "http://creativecommons.org/licenses/by/4.0/",
                    "content-version": "vor",
                    "delay-in-days": 0,
                }
            ],
            "abstract": "<jats:p>Using observations, we find a 20% reduction of the flux.</jats:p>",
        }
        bad = [
            {**row, "ISSN": ["0000-0000"]},
            {**row, "DOI": "10.9999/not-allowed"},
            {**row, "license": []},
            {**row, "title": ["Clinical disease study"]},
            {**row, "published-online": {"date-parts": [[2026, 12]]}},
            {**row, "update-to": [{"type": "retraction"}]},
        ]
        with patch.object(
            intelligence,
            "get_json",
            return_value={"message": {"items": [row, *bad], "total-results": 8}},
        ) as request:
            items, partial = intelligence.crossref_papers(source, today, self.terms)
        self.assertTrue(partial)
        self.assertEqual(len(items), 1)
        self.assertEqual(items[0]["url"], "https://doi.org/10.5194/acp-26-1-2026")
        self.assertEqual(items[0]["author"], "Fixture Author")
        self.assertEqual(items[0]["published"], None)
        self.assertEqual(items[0]["day"], "2026-12-13")
        self.assertIn("20%", items[0]["summary"])
        self.assertIn("issn%3A1680-7324", request.call_args.args[0])

    def test_html_doctype_in_feed_content(self):
        rss = b"""<rss><channel><item><title>Science news</title>
            <description><![CDATA[<p><!DOCTYPE html><b>Orbit</b></p>]]></description>
            <link>https://news.example/orbit</link>
            <pubDate>Fri, 11 Dec 2026 18:00:00 GMT</pubDate></item></channel></rss>"""
        [item] = intelligence.parse_feed(rss, self.source, self.terms)
        self.assertEqual(item["summary"], "Orbit")
        with self.assertRaisesRegex(ValueError, "unsupported XML"):
            intelligence.parse_feed(
                b'<!DOCTYPE rss SYSTEM "https://news.example/dtd">' + rss, self.source, self.terms
            )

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

    def test_retry_after_preserves_validators_and_provider_deadline(self):
        now = "2026-12-13T17:30:00+09:00"
        day = date.fromisoformat(now[:10])
        error = HTTPError(
            self.source["url"],
            429,
            "fixture",
            {"Retry-After": "Wed, 16 Dec 2026 09:00:00 GMT"},
            None,
        )
        previous = {"feed": {"validators": {"etag": "fixture"}}}
        with patch.object(intelligence, "download", side_effect=error):
            _, state, _ = intelligence.collect_source(
                self.source, previous, day, day, now, self.terms
            )
        self.assertEqual(state["retryAfter"], "2026-12-16T18:00:00+09:00")
        self.assertEqual(state["validators"], previous["feed"]["validators"])

    def test_forbidden_host_cooldown(self):
        now = "2026-12-13T17:30:00+09:00"
        day = date.fromisoformat(now[:10])
        sources = {"feed": self.source, "other": {**self.source, "id": "other"}}
        legacy = {"feed": {"checkedAt": now, "reason": "http_403"}}
        tomorrow = "2026-12-14T17:30:00+09:00"
        self.assertFalse(intelligence.due_sources(sources, legacy, "2026-12-14T17:29:59+09:00"))
        self.assertEqual(intelligence.due_sources(sources, legacy, tomorrow), [sources["other"]])
        for seconds, expected in [("30", tomorrow), ("172800", "2026-12-15T17:30:00+09:00")]:
            error = HTTPError(self.source["url"], 403, "fixture", {"Retry-After": seconds}, None)
            with patch.object(intelligence, "download", side_effect=error):
                _, state, _ = intelligence.collect_source(
                    self.source, {}, day, day, now, self.terms
                )
            self.assertEqual(state["retryAfter"], expected)
            self.assertEqual(state["reason"], "http_403")

    def test_rotation_and_host_cooldown(self):
        sources = {
            key: {**self.source, "id": key, "url": f"https://{key[0]}.example/rss"}
            for key in ("a1", "a2", "b", "c")
        }
        previous = {"a1": {"checkedAt": "2026-12-12"}, "b": {"retryAfter": "2026-12-15"}}
        batch = intelligence.due_sources(sources, previous, "2026-12-13")
        self.assertEqual([r["id"] for r in batch], ["a2", "c"])
        previous["a1"]["retryAfter"] = "2026-12-14"
        self.assertEqual(intelligence.due_sources(sources, previous, "2026-12-13"), [sources["c"]])

    def test_diverse_order_and_byte_budget(self):
        sources = {key: {"name": key, "field": key, "section": "daily"} for key in ("a", "b")}
        rows = [
            {
                "source": "a" if i < 510 else "b",
                "day": "2026-12-13",
                "title": f"記事{i}",
                "id": str(i),
                "published": "2026-12-13T00:00:00Z",
            }
            for i in range(511)
        ]
        retained = intelligence.retain_news(rows, "2026-12-12", "2026-12-13", sources)
        ranked = intelligence.ranked_news(
            retained, sources, {k: {"state": "ok"} for k in sources}, "2026-12-13T10:00:00+09:00"
        )
        self.assertEqual([r["source"] for r in ranked[:2]], ["a", "b"])
        self.assertEqual(len(intelligence.daily_snapshot({}, ranked, [])["items"]), 511)
        with patch.object(intelligence, "DAILY_BYTES", 400):
            snapshot = intelligence.daily_snapshot({}, ranked, [])
            self.assertEqual(snapshot["omitted"] + len(snapshot["items"]), 511)
            self.assertLessEqual(
                len(json.dumps(snapshot, ensure_ascii=False, separators=(",", ":")).encode()) + 1,
                400,
            )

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

    def test_home_rotation_and_host_budget(self):
        now = "2026-12-14T12:00:00+09:00"
        sources = {"a": self.source, "b": {**self.source, "name": "Other"}}
        self.assertEqual(intelligence.due_sources(sources, {"a": {"checkedAt": now}}, now), [])
        rows = [
            {
                "id": str(i),
                "source": source,
                "title": title,
                "url": "https://news.example/" + path,
                "published": f"2026-12-14T{hour}:00:00+09:00",
            }
            for i, (source, title, path, hour) in enumerate(
                [
                    ("a", "Old", "0", "01"),
                    ("a", "One", "1", "11"),
                    ("a", "Two", "2", "11"),
                    ("b", "ＯＮＥ", "3", "11"),
                    ("b", "One。", "5", "11"),
                    ("b", "Copy", "2#part", "11"),
                    ("b", "Three", "4", "11"),
                ]
            )
        ]
        result = intelligence.home_digest_items(rows, rows, sources, now)
        self.assertEqual([r["title"] for r in result], ["One", "Three", "Two", "Old"])

    def test_science_headlines_require_evidence_from_mixed_feeds(self):
        source = {"field": "科学", "section": "government"}
        for title in (
            "高校卒業予定者の就職内定状況調査",
            "非常勤職員の採用",
            "研究成果発表会の参加募集",
            "気候変動予測プログラム研究成果報告会開催のお知らせ",
            "審議会の日程",
        ):
            self.assertFalse(intelligence.science_news({"title": title}, source))
        self.assertTrue(intelligence.science_news({"title": "地球観測結果の公開"}, source))
        professional = {**source, "section": "professional"}
        self.assertFalse(intelligence.science_news({"title": "Job openings"}, professional))
        self.assertTrue(
            intelligence.science_news({"title": "Solar wind observations"}, professional)
        )

    def test_science_digest_uses_article_evidence_without_changing_the_general_archive(self):
        now = "2026-12-22T12:00:00+09:00"
        sources = {
            "nhk-science": {
                **self.source,
                "id": "nhk-science",
                "field": "文化",
                "section": "daily",
            },
            "mext": {**self.source, "id": "mext", "field": "科学", "section": "government"},
            "nasa": {**self.source, "id": "nasa", "field": "科学", "section": "professional"},
        }
        headlines = [
            ("slim", "nhk-science", "月探査機SLIMの観測成果 マントル由来の岩石を発見", "22T11:00"),
            ("mmx", "nhk-science", "火星探査機MMXが撮影した火星の画像公開", "22T10:00"),
            ("solar", "nhk-science", "観測衛星が太陽風の変化を検出", "22T09:00"),
            ("extra", "nhk-science", "月面の新しい地形を観測データから発見", "22T08:00"),
            ("letter", "nhk-science", "福沢諭吉が家族に宛てた手紙を発見", "22T07:00"),
            ("event", "mext", "気候変動予測プログラム研究成果報告会開催のお知らせ", "22T06:00"),
            ("old", "nhk-science", "探査機の観測成果 地下の岩石を発見", "21T11:59"),
        ]
        rows = [
            {
                "id": key,
                "source": source,
                "title": title,
                "url": f"https://news.example/{key}",
                "published": f"2026-12-{stamp}:00+09:00",
                "day": f"2026-12-{stamp[:2]}",
            }
            for key, source, title, stamp in headlines
        ]
        rows.append(
            {
                "id": "accords",
                "source": "nasa",
                "title": "NASA, Artemis Accords Partners Build Momentum for Lunar Exploration",
                "url": (
                    "https://www.nasa.gov/organizations/oiir/artemis-accords/"
                    "nasa-artemis-accords-partners-build-momentum-for-lunar-exploration/"
                ),
                "published": "2026-12-22T11:30:00+09:00",
                "day": "2026-12-22",
            }
        )
        with TemporaryDirectory() as folder:
            output = Path(folder)
            intelligence.write_json(output / "archive.json", {"items": rows})
            with (
                patch.object(intelligence, "due_sources", return_value=[]),
                patch.object(intelligence, "collect_law_history"),
                patch("builtins.print"),
            ):
                intelligence.collect(output, observations=False, clock=datetime.fromisoformat(now))

            home = intelligence.read_json(output / "home.json")
            self.assertEqual(
                [row["id"] for row in home["science"]["news"]], ["slim", "mmx", "solar"]
            )
            self.assertEqual(
                {row["id"] for row in home["items"]},
                {"slim", "mmx", "solar", "extra", "letter", "event", "accords"},
            )
            archive = intelligence.read_json(output / "archive.json")
            self.assertEqual(
                {row["id"]: row for row in archive["items"]},
                {row["id"]: row for row in rows},
            )
        self.assertFalse(
            intelligence.science_news(
                {"title": "火星探査機を題材にした展示の紹介", "summary": "模型の画像を公開"},
                sources["nhk-science"],
            )
        )
        self.assertTrue(
            intelligence.science_news(
                {
                    "title": "Webb Telescope Brings Hidden Stars to Light",
                    "url": "https://www.nasa.gov/image-article/webb-telescope-brings-hidden-stars-to-light/",
                },
                sources["nasa"],
            )
        )

    def test_mixed_feed_distinguishes_historical_artifacts_from_research_findings(self):
        source = {**self.source, "id": "nhk-science", "field": "文化", "section": "daily"}
        for title, expected in (
            ("宇宙望遠鏡の資料館で歴史的な手紙を発見", False),
            ("宇宙望遠鏡の資料館で発見された歴史的な手紙を公開", False),
            ("月面探査資料の整理中に研究者の書簡が見つかる", False),
            ("新発見の化石を分析し進化の過程を解明", True),
            ("化石展の開催案内 新発見の化石を紹介", False),
        ):
            with self.subTest(title=title):
                self.assertIs(intelligence.science_news({"title": title}, source), expected)

    def test_mixed_feed_requires_research_results_for_new_technology(self):
        source = {**self.source, "id": "nhk-science", "field": "文化", "section": "daily"}
        title = "二酸化炭素からプラスチックをつくる新手法"
        for summary, expected in (
            ("研究グループが原料から樹脂を合成する手法を開発したと発表しました。", True),
            ("研究チームは新素材の開発に成功したが、量産には成功しなかった。", True),
            ("研究チームが次の年度に試験を始める予定です。", False),
            ("新製品の一般向けキャンペーンを開始しました。", False),
            ("研究チームが開発に成功したとの報道は誤りだと発表しました。", False),
            ("研究チームは新素材の開発に成功せず、試験を中止しました。", False),
            ("研究チームは新素材の開発に成功しなかったと発表しました。", False),
            ("研究チームは新素材の開発に成功していません。", False),
            ("研究チームは新技術を実証したわけではないと説明しました。", False),
            ("研究チームは新技術を実証したわけではありません。", False),
            (
                "研究チームは旧素材の開発に成功しなかったものの、新素材の開発に成功したと発表しました。",
                True,
            ),
            (
                "研究チームは旧素材の開発に成功しなかったものの、新素材の開発に成功したとの報道も否定した。",
                False,
            ),
            ("共同研究で材料を開発した。従来の仮説を否定した。", True),
        ):
            with self.subTest(summary=summary):
                self.assertIs(
                    intelligence.science_news({"title": title, "summary": summary}, source),
                    expected,
                )
        self.assertFalse(
            intelligence.science_news(
                {
                    "title": "新素材の開発に成功したとの報道を否定",
                    "summary": "研究チームが新素材の開発に成功したとの記事が出ました。",
                },
                source,
            )
        )

    def test_science_digest_excludes_feed_indexes_and_training_awards(self):
        source = {**self.source, "field": "科学", "section": "professional"}
        for title, expected in (
            ("プレスリリース一覧へ", False),
            ("プレスリリース 一覧へ", False),
            ("プレスリリース一覧へ ＞", False),
            ("JSTが新触媒の研究成果を発表", True),
            ("Johnson Recognizes Fall Interns and Mentors", False),
            ("Interns measure solar wind with a satellite instrument", True),
        ):
            with self.subTest(title=title):
                self.assertIs(intelligence.science_news({"title": title}, source), expected)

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

    def test_data_downloads_are_excluded_from_digest_and_recap(self):
        article = {
            "id": "article",
            "source": "feed",
            "title": "PV field report",
            "url": "https://news.example/report.html",
            "day": "2026-12-14",
            "published": "2026-12-14T11:00:00+09:00",
            "summary": "Results from the publisher.",
        }
        download = {
            **article,
            "id": "download",
            "title": "Data download",
            "url": "https://news.example/data.XML?release=1#download",
        }
        rows = [download, article]
        result = intelligence.home_digest_items(
            rows, rows, {"feed": self.source}, "2026-12-14T12:00:00+09:00"
        )
        self.assertEqual([item["id"] for item in result], ["article"])
        recap = intelligence.recap(rows, "2026-12-14", "2026-12-14", ["2026-12-14"])
        self.assertEqual(recap["count"], 1)
        self.assertEqual(recap["headlines"][0]["url"], article["url"])
        self.assertEqual(recap["headlines"][0]["summary"], article["summary"])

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


class ScheduledHomeSummaryTest(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.output = Path(tmp.name)
        self.home = self.output / "home.json"
        self.env = {
            "WORLD_INTELLIGENCE_AI_FREE_ONLY": "1",
            "NEXUS_GEMINI_API_KEY": "fixture-only",
            "GITHUB_EVENT_NAME": "schedule",
            "GITHUB_RUN_ATTEMPT": "1",
        }
        self.provider = Mock(return_value={"text": "公開資料に基づくテスト要約。", "entries": []})
        self.reserve = Mock()
        self.snapshot = {
            "schema": 1,
            "day": "2026-12-14",
            "counts": {"ok": 2},
            "items": [
                {"id": "a", "title": "資料A", "publisher": "出典A", "summary": "抜粋"},
                {"id": "b", "title": "資料B", "publisher": "出典B", "summary": ""},
            ],
        }

    def run_slot(self, schedule="7 21 * * *", *, hour=6, day=14, env=None, reserve=None):
        now = datetime(2026, 12, day, hour, 8, tzinfo=intelligence.JST)
        self.snapshot.update(day=now.date().isoformat(), generatedAt=now.isoformat())
        intelligence.write_json(self.home, self.snapshot)
        result = digest.summarize(
            self.output,
            {**self.env, "DIGEST_SCHEDULE": schedule, **(env or {})},
            clock=lambda: now,
            reserve=reserve or self.reserve,
            generate=self.provider,
        )
        self.snapshot = intelligence.read_json(self.home)
        return result

    def test_workflow_schedule_matches_summary_slots_with_a_news_only_catch_up(self):
        workflow = (
            Path(__file__).resolve().parents[1]
            / ".github/workflows/intelligence-public-snapshots.yml"
        ).read_text(encoding="utf-8")
        crons = re.findall(r"^\s*- cron: '([^']+)'", workflow, re.MULTILINE)
        self.assertCountEqual(crons, [*digest.SLOTS, "37 4,10,22 * * *"])

    def test_only_configured_scheduled_first_attempt_at_jst_hours(self):
        for args in (
            {"env": {"GITHUB_EVENT_NAME": "workflow_dispatch"}},
            {"env": {"GITHUB_RUN_ATTEMPT": "2"}},
            {"env": {"WORLD_INTELLIGENCE_AI_FREE_ONLY": "0"}},
            {"env": {"NEXUS_GEMINI_API_KEY": ""}},
            {"hour": 7},
            {"schedule": "0 0 * * *"},
            {"schedule": "37 4,10,22 * * *"},
        ):
            with self.subTest(args=args):
                self.run_slot(**args)
        self.provider.assert_not_called()
        self.reserve.assert_not_called()
        self.assertFalse((self.output / digest.ATTEMPTS).exists())

    def test_single_batched_request_order_independence_and_three_slots(self):
        def check_claim(output):
            self.assertIn("hours", intelligence.read_json(output / digest.ATTEMPTS))

        self.reserve.side_effect = check_claim
        self.assertEqual(self.run_slot(), "summary saved")
        payload = json.loads(self.provider.call_args.args[1])
        self.assertEqual([row["title"] for row in payload], ["資料A", "資料B"])
        self.assertEqual(self.run_slot(), "slot already reserved")
        self.snapshot["items"].reverse()
        self.assertEqual(self.run_slot("7 3 * * *", hour=12), "articles unchanged")
        self.snapshot["items"][0]["title"] = "変更された資料B"
        self.assertEqual(self.run_slot("7 3 * * *", hour=12), "summary saved")
        self.snapshot["items"].pop()
        self.assertEqual(self.run_slot("7 9 * * *", hour=18), "summary saved")
        self.snapshot["items"][0]["title"] = "変更された資料A"
        self.assertEqual(self.run_slot("7 9 * * *", hour=18), "slot already reserved")
        self.assertEqual(self.provider.call_count, 3)
        self.assertEqual(
            intelligence.read_json(self.output / digest.ATTEMPTS)["hours"], [6, 12, 18]
        )
        self.assertEqual(self.run_slot(day=15), "summary saved")
        self.assertEqual(intelligence.read_json(self.output / digest.ATTEMPTS)["hours"], [6])

    def test_curated_papers_share_one_batch_and_reject_generic_or_unfounded_summaries(self):
        excerpt = "Using photonic interference, we demonstrate a 20% reduction in optical power."
        rows = [
            {
                "id": f"paper-{i}",
                "title": f"Photonic interference {i}",
                "publisher": "arXiv",
                "summary": excerpt,
            }
            for i in range(10)
        ]
        self.snapshot["science"] = {"news": [], "papers": rows[:3], "discovery": rows}
        batch, _ = digest.batch(self.snapshot)
        ids = [row["id"] for row in json.loads(batch) if row["kind"] == "papers"]
        self.assertEqual(len(ids), 10)
        self.assertEqual(len(set(ids)), 10)
        answer = "光の干渉（photonic interference）を使い、光パワーが20%減少したと報告した。"
        valid = {
            "id": "paper-0",
            "headline": "光の干渉で光パワーを20%低減",
            "term": "photonic interference",
            "text": answer,
            "evidence": excerpt,
        }
        self.provider.return_value = {
            "text": "合成テスト",
            "entries": [
                {**valid, "text": answer.replace("減少", "増加")},
                {**valid, "text": answer.replace("20%", "− 20%")},
                {**valid, "text": answer + " x/y"},
                {**valid, "text": excerpt},
                {**valid, "text": answer.replace("photonic interference", "別の語")},
                valid,
                {**valid, "id": "paper-1", "headline": "宇宙の謎を読む"},
                {**valid, "id": "paper-2", "term": "not in this paper"},
                {**valid, "id": "paper-3", "evidence": "Not present in this abstract."},
                {**valid, "id": "paper-4", "headline": ""},
                {**valid, "id": "paper-5", "headline": "光パワーを９９％低減した実験"},
                {**valid, "id": "paper-6", "text": answer.replace("20%", "120%")},
                {**valid, "id": "paper-7", "text": answer + "式は E=mc²。"},
                {**valid, "id": "paper-8", "text": answer.replace("20%", "−20%")},
                {**valid, "id": "paper-9", "text": answer + r"式は $a\times b$。"},
            ],
        }
        self.assertEqual(self.run_slot(), "summary saved")
        self.assertEqual(self.provider.call_count, 1)
        self.assertEqual(list(self.snapshot["aiSummary"]["entries"]), ["paper-0"])
        self.assertEqual(self.snapshot["aiSummary"]["entries"]["paper-0"]["term"], valid["term"])

    def test_science_summaries_require_an_exact_excerpt_from_the_cited_source(self):
        excerpt = "The telescope recorded 20 exposures."
        row = {"id": "paper", "title": "Fixture", "publisher": "arXiv", "summary": excerpt}
        self.snapshot["science"] = {"news": [], "papers": [row]}
        self.provider.return_value["entries"] = [
            {"id": "unknown", "text": "出典不明", "evidence": excerpt},
            {"id": "paper", "text": "不一致", "evidence": "The telescope recorded 10 exposures."},
            {"id": "paper", "text": "望遠鏡で20回の露光を記録した。", "evidence": excerpt},
        ]
        self.assertEqual(self.run_slot(), "summary saved")
        entries = self.snapshot["aiSummary"]["entries"]
        self.assertEqual(list(entries), ["paper"])
        self.assertEqual(entries["paper"]["evidence"], excerpt)
        self.assertEqual(entries["paper"]["generatedAt"], "2026-12-14T06:08:00+09:00")
        self.assertEqual(self.provider.call_count, 1)

    def test_quota_failure_consumes_slot_and_keeps_previous_day_summary(self):
        self.run_slot(day=13)
        saved = self.snapshot["aiSummary"]
        self.snapshot["items"][0]["summary"] = "更新"
        self.provider.side_effect = HTTPError(digest.PROVIDER_URL, 429, "fixture quota", {}, None)
        self.assertEqual(self.run_slot(), "provider HTTP 429; previous summary retained")
        self.assertEqual(self.run_slot(), "slot already reserved")
        self.assertEqual(self.provider.call_count, 2)
        self.assertEqual(self.snapshot["aiSummary"], saved)

    def test_rejected_reservation_never_calls_provider(self):
        self.reserve.side_effect = subprocess.CalledProcessError(1, "git push")
        with self.assertRaises(subprocess.CalledProcessError):
            self.run_slot()
        self.provider.assert_not_called()

    def test_stale_git_checkout_cannot_reserve_a_slot_twice(self):
        def git(directory, *args):
            subprocess.run(
                ["git", "-C", str(directory), *args], capture_output=True, check=True, timeout=15
            )

        bare = self.output / "remote.git"
        first = self.output / "first"
        second = self.output / "second"
        git(self.output, "init", "--bare", "--initial-branch=public", str(bare))
        git(self.output, "clone", str(bare), str(first))
        git(first, "config", "user.name", "Fixture")
        git(first, "config", "user.email", "fixture@example.invalid")
        git(first, "commit", "--allow-empty", "-m", "initial data branch")
        git(first, "push", "origin", "HEAD:refs/heads/public")
        git(self.output, "clone", str(bare), str(second))
        git(second, "config", "user.name", "Fixture")
        git(second, "config", "user.email", "fixture@example.invalid")
        with patch.dict(
            os.environ,
            {
                "DATA_BRANCH": "public",
                "GIT_AUTHOR_DATE": "2026-12-14T06:08:00+09:00",
                "GIT_COMMITTER_DATE": "2026-12-14T06:08:00+09:00",
            },
        ):
            for directory, expected in ((first, True), (second, False)):
                self.output, self.home = directory, directory / "home.json"
                self.snapshot.pop("aiSummary", None)
                if expected:
                    self.assertEqual(
                        self.run_slot(reserve=digest.persist_reservation), "summary saved"
                    )
                else:
                    with self.assertRaisesRegex(RuntimeError, "did not advance"):
                        self.run_slot(reserve=digest.persist_reservation)
        self.provider.assert_called_once()

    def test_news_collection_carries_forward_saved_summary(self):
        self.run_slot(day=13)
        saved = self.snapshot["aiSummary"]
        with (
            patch.object(
                intelligence,
                "collect_source",
                side_effect=lambda source, *_: (source["id"], {"state": "failed"}, None),
            ),
            patch.object(intelligence, "collect_law_history"),
            patch("builtins.print"),
        ):
            intelligence.collect(
                self.output,
                observations=False,
                clock=datetime(2026, 12, 14, 6, 10, tzinfo=intelligence.JST),
            )
        snapshot = intelligence.read_json(self.home)
        self.assertEqual(snapshot["day"], "2026-12-14")
        self.assertEqual(snapshot["aiSummary"], saved)

    def test_empty_input_and_invalid_provider_output_keep_previous_summary(self):
        self.run_slot(day=13)
        saved = self.snapshot["aiSummary"]
        items = self.snapshot["items"]
        self.snapshot["items"] = []
        self.assertEqual(self.run_slot(), "no current articles")
        self.snapshot["items"] = items
        self.snapshot["items"][0]["title"] = "新しい見出し"
        self.provider.return_value = "字" * (digest.MAX_OUTPUT_CHARS + 1)
        self.assertIn("previous summary retained", self.run_slot())
        self.assertEqual(self.snapshot["aiSummary"], saved)


if __name__ == "__main__":
    unittest.main()
