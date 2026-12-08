import unittest, datetime as dt
import tide_obs522 as t
from unittest.mock import patch


class T(unittest.TestCase):
    def test_tide(self):
        s = "".join(f"{v:3}" for v in range(24)) + "261206OS"
        d = t.parse(s, 2026, 12, "z_hry")
        self.assertEqual(d[dt.date(2026, 12, 6)], list(range(24)))

    def test_dep(self):
        s = "".join(f"{v:4}" for v in range(-12, 12)) + "20261206OS"
        self.assertEqual(t.parse(s, 2026, 12, "dep")[dt.date(2026, 12, 6)][0], -12)

    def test_official_deviation_filename(self):
        with patch.object(t.c.OPENER, "open") as call:
            response = call.return_value.__enter__.return_value
            response.status = 200
            response.read.return_value = ("   1" * 24 + "20261206OS").encode("ascii")
            data, _, url = t.fetch(2026, 12, "dep")
            self.assertTrue(url.endswith("/202612/z_dep202612OS.txt"))
            self.assertEqual(data[dt.date(2026, 12, 6)], [1] * 24)

    def test_partial(self):
        s = "   " + " 10" * 23 + "261206OS"
        v = t.parse(s, 2026, 12, "z_hry")[dt.date(2026, 12, 6)]
        r = t.records(
            dt.date(2026, 12, 6),
            v,
            "z_hry",
            dt.datetime.now(t.c.UTC),
            "a",
            "https://www.data.jma.go.jp",
        )[0]
        self.assertIsNone(r["value_numeric"])
        self.assertEqual(r["coverage"]["valid_samples"], 23)

    def test_official_deviation_missing_is_blank_not_zero(self):
        s = "    " + "   0" + "  -1" * 22 + "20261206OS"
        values = t.parse(s, 2026, 12, "dep")[dt.date(2026, 12, 6)]
        self.assertIsNone(values[0])
        self.assertEqual(values[1], 0)
        self.assertEqual(values[2], -1)

    def test_unknown_product(self):
        with self.assertRaises(ValueError):
            t.parse(" 10" * 24 + "261206OS", 2026, 12, "wrong")

    def test_wrong(self):
        with self.assertRaises(ValueError):
            t.parse(" 10" * 24 + "261206KB", 2026, 12, "z_hry")

    def test_blank(self):
        self.assertEqual(
            t.records(
                dt.date(2026, 12, 6),
                [None] * 24,
                "dep",
                dt.datetime.now(t.c.UTC),
                "a",
                "https://www.data.jma.go.jp",
            ),
            [],
        )


if __name__ == "__main__":
    unittest.main()
