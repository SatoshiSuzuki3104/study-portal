import unittest, datetime as dt
import extra511 as e, collect as c

NOW = dt.datetime(2026, 12, 7, 10, tzinfo=c.UTC)


def fixture(items):
    return (
        '<rss version="2.0"><channel>'
        + "".join(
            f"<item><link>https://www.city.osaka.lg.jp/{link}</link><pubDate>{date}</pubDate></item>"
            for link, date in items
        )
        + "</channel></rss>"
    ).encode()


class Tests(unittest.TestCase):
    def setUp(self):
        e.install()

    def test_meteor_dec(self):
        r = next(r for r in e.meteor(NOW, 7) if r["local_date"] == "2026-12-07")
        self.assertIn("ふたご座", r["value_text"])
        self.assertIn("おうし座北", r["value_text"])
        self.assertFalse(r["extra"]["annual_forecast"])

    def test_crossyear(self):
        r = e.meteor(dt.datetime(2027, 1, 1, tzinfo=c.UTC), 1)[0]
        self.assertIn("しぶんぎ座", r["value_text"])

    def test_no_major(self):
        self.assertIn(
            "活動期間外", e.meteor(dt.datetime(2026, 3, 1, tzinfo=c.UTC), 1)[0]["value_text"]
        )

    def test_rss_duplicate_oldest(self):
        raw = fixture(
            [
                ("a", "2026-12-05T10:00:00+09:00"),
                ("b", "2026-12-07T09:00:00+09:00"),
                ("b", "2026-12-07T09:00:00+09:00"),
                ("c", "Mon, 07 Dec 2026 02:00:00 GMT"),
            ]
        )
        r = e.feed_rows(raw, "osaka_press511", NOW, 7, "fixture")
        self.assertEqual(len(r), 1)
        self.assertEqual(r[0]["value_numeric"], 2)
        self.assertTrue(r[0]["extra"]["not_complete_daily_total"])

    def test_single_day(self):
        self.assertEqual(
            e.feed_rows(fixture([("a", "2026-12-07")]), "osaka_press511", NOW, 7, "fixture"), []
        )

    def test_atom(self):
        raw = b'<feed xmlns="http://www.w3.org/2005/Atom"><entry><link href="https://www.city.suita.osaka.jp/a"/><updated>2026-12-05T10:00:00+09:00</updated></entry><entry><link href="https://www.city.suita.osaka.jp/b"/><updated>2026-12-07T10:00:00+09:00</updated></entry></feed>'
        r = e.feed_rows(raw, "suita_news511", NOW, 7, "fixture")
        self.assertEqual(r[0]["extra"]["date_basis"], ["updated"])
        self.assertEqual(r[0]["value_numeric"], 1)

    def test_bad(self):
        for raw in [
            b"<html/>",
            b"<rss><channel/></rss>",
            fixture([("a", "2026-12-07T10:00:00")]),
            b"<!DOCTYPE rss><rss/>",
        ]:
            with self.assertRaises(ValueError):
                e.feed_rows(raw, "osaka_press511", NOW, 7, "fixture")

    def test_future_ignored(self):
        self.assertEqual(
            e.feed_rows(
                fixture([("a", "2026-12-05"), ("b", "2026-12-08")]),
                "osaka_press511",
                NOW,
                7,
                "fixture",
            ),
            [],
        )

    def test_catalog(self):
        import pathlib, json

        p = pathlib.Path(__file__).resolve().parents[1]
        a = json.loads((p / "world500_catalog.json").read_text())["metrics"]
        self.assertGreaterEqual(len(a), 263)
        self.assertEqual(len({m["id"] for m in a}), len(a))
        self.assertGreaterEqual(sum(m["supported"] for m in a), 186)
        self.assertTrue({v[0] for v in e.ROUTES.values()} <= {m["id"] for m in a if m["supported"]})

    def test_reviewed_annual_forecast(self):
        now = dt.datetime(2026, 12, 8, tzinfo=c.UTC)
        row = e.meteor(now, 1)[0]
        self.assertIn("2026-12-14 23:00", row["value_text"])
        self.assertEqual(row["data_type"], "CALC")
        ref = row["extra"]["annual_references"][0]
        self.assertFalse(ref["observed"])
        self.assertIn("/2026/12-topics02.html", ref["source_url"])
        crossyear = e.annual_reference("しぶんぎ座", dt.date(2026, 12, 29), now.date())
        self.assertEqual(crossyear["peak_approx_jst"], "2027-01-04 12:00")
        self.assertIsNone(e.annual_reference("ふたご座", dt.date(2028, 12, 14), now.date()))


if __name__ == "__main__":
    unittest.main()
