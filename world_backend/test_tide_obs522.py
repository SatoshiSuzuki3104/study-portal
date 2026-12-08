import unittest, datetime as dt
import tide_obs522 as t


class T(unittest.TestCase):
    def test_tide(self):
        s = "".join(f"{v:3}" for v in range(24)) + "261206OS"
        d = t.parse(s, 2026, 12, "z_hry")
        self.assertEqual(d[dt.date(2026, 12, 6)], list(range(24)))

    def test_dep(self):
        s = "".join(f"{v:4}" for v in range(-12, 12)) + "20261206OS"
        self.assertEqual(t.parse(s, 2026, 12, "dep")[dt.date(2026, 12, 6)][0], -12)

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
