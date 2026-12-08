import datetime as dt, unittest
import tide505 as t


def fixture():
    lines = []
    for i in range(365):
        d = dt.date(2026, 1, 1) + dt.timedelta(days=i)
        h = [
            23,
            28,
            40,
            61,
            89,
            115,
            127,
            128,
            127,
            123,
            115,
            108,
            108,
            114,
            118,
            121,
            127,
            130,
            122,
            105,
            85,
            67,
            45,
            25,
        ]
        ev = lambda items: "".join(
            f"{x // 100:2d}{x % 100:2d}{v:3d}" for x, v in items + [(9999, 999)] * (4 - len(items))
        )
        lines.append(
            "".join(f"{v:3d}" for v in h)
            + f"{26:2d}{d.month:2d}{d.day:2d}OS"
            + ev([(645, 129), (1654, 130)])
            + ev([(1124, 107)])
        )
    return "\n".join(lines)


class TideTests(unittest.TestCase):
    def test_reference(self):
        day = dt.date(2026, 12, 7)
        r = t.records(
            day, t.parse(fixture(), 2026)[day], dt.datetime.now(t.c.UTC), "hash", t.url(2026)
        )
        m = {x["metric_id"]: x for x in r}
        self.assertEqual(len(r), 6)
        self.assertEqual(m["SEA.01"]["value_text"], "06:45 / 16:54")
        self.assertEqual(m["SEA.02"]["value_text"], "129 / 130")
        self.assertEqual(m["SEA.03"]["value_text"], "11:24")
        self.assertEqual(m["SEA.05"]["value_numeric"], 107)
        self.assertEqual(len(m["SEA.07"]["extra"]["hourly_values"]), 24)
        self.assertTrue(all(x["data_type"] == "CALC" for x in r))

    def test_real_jma_space_padded_minutes(self):
        # Actual Osaka 2026-01-03 row, including 18:07 and a negative low tide.
        line = "-25-27-14  9 44 89129148148141131115101100109118124133140133108 77 49 1726 1 3OS 72814918 714199999999999999 036-291235 9999999999999999"
        lines = fixture().splitlines()
        lines[2] = line
        _, hi, lo = t.parse("\n".join(lines), 2026)[dt.date(2026, 1, 3)]
        self.assertEqual(hi, [("07:28", 149), ("18:07", 141)])
        self.assertEqual(lo, [("00:36", -29), ("12:35", 99)])

    def test_bad_input(self):
        for s in [
            fixture().replace("OS", "XX", 1),
            fixture().split("\n", 1)[1],
            fixture().replace(" 645", " 960", 1),
        ]:
            with self.assertRaises(ValueError):
                t.parse(s, 2026)

    def test_missing_event(self):
        d = dt.date(2026, 12, 7)
        r = t.records(d, ([0] * 24, [], []), dt.datetime.now(t.c.UTC), "hash", t.url(2026))
        self.assertEqual(r[0]["status"], "NOT_APPLICABLE")
        self.assertEqual(r[4]["value_numeric"], 0)
