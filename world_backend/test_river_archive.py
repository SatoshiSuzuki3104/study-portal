"""Archive discovery and year rollover tests."""

import datetime as dt
import unittest

from nexus_core import JST
from river_basin_rain_probe import archive_years, parse


class RiverArchiveTests(unittest.TestCase):
    def test_latest_published_year(self):
        page = '<a href="2026.pdf">2026</a><a href="2027.pdf">2027</a>'
        self.assertEqual(list(archive_years(page, dt.date(2026, 12, 31))), [2026])
        self.assertEqual(max(archive_years(page, dt.date(2027, 1, 1))), 2027)

    def test_reject_untrusted_link(self):
        with self.assertRaises(ValueError):
            archive_years('<a href="https://example.org/2026.pdf">x</a>', dt.date(2026, 12, 8))

    def test_year_from_document(self):
        now = dt.datetime(2027, 1, 2, tzinfo=JST)
        url = archive_years('<a href="2027.pdf">x</a>', now.date())[2027]
        page = "2027年(令和9年) 1月 日吉ダム諸量\n流域平均雨量 [mm]\n1 180 1000 50 1 2 3.5"
        rows = parse(page, now, "a" * 64, 2027, url)
        self.assertEqual(rows[0]["local_date"], "2027-01-01")
        self.assertEqual(rows[0]["value_numeric"], 3.5)
        with self.assertRaises(ValueError):
            parse(page, now, "a" * 64, 2026, url)


if __name__ == "__main__":
    unittest.main()
