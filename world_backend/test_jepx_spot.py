"""Synthetic JEPX CSV fixtures; no provider or database access."""

import datetime as dt
import unittest

from jepx_spot import parse
from nexus_core import JST


class JepxSpotTests(unittest.TestCase):
    day = dt.date(2026, 12, 7)
    now = dt.datetime(2026, 12, 8, 9, tzinfo=JST)

    def fixture(self, slots=range(1, 49), encoding="utf-8", header=None):
        header = (
            header or "受渡日,時刻コード,システムプライス(円/kWh),エリアプライス関西(円/kWh)"
        )
        lines = [header] + [f"2026/12/07,{slot},{slot},{slot + 2}" for slot in slots]
        return ("\n".join(lines) + "\n").encode(encoding)

    def test_complete_day_and_cp932(self):
        for encoding in ("utf-8", "cp932"):
            rows = {
                r["metric_id"]: r
                for r in parse(self.fixture(encoding=encoding), self.day, self.now)
            }
            self.assertEqual(rows["PWR.19"]["value_numeric"], 26.5)
            self.assertEqual(rows["PWR.20"]["value_numeric"], 24.5)
            self.assertEqual(rows["PWR.19"]["data_type"], "DERIVED")
            self.assertEqual(rows["PWR.19"]["canonical_unit"], "円/kWh")
            self.assertEqual(rows["PWR.20"]["coverage"]["valid_slots"], 48)
            self.assertEqual(rows["PWR.20"]["local_date"], "2026-12-07")

    def test_missing_and_duplicate_slots(self):
        for slots in (range(1, 48), [*range(1, 49), 48], [*range(1, 48), 49]):
            with self.assertRaises(ValueError):
                parse(self.fixture(slots), self.day, self.now)

    def test_bad_header_and_bad_values(self):
        with self.assertRaises(ValueError):
            parse(self.fixture(header="受渡日,時刻コード,価格,関西"), self.day, self.now)
        for invalid in (b"NaN", b"", b"Infinity"):
            raw = self.fixture().replace(b",1,1,3\n", b",1," + invalid + b",3\n")
            with self.assertRaises(ValueError):
                parse(raw, self.day, self.now)

    def test_future_or_incomplete_day(self):
        with self.assertRaises(ValueError):
            parse(self.fixture(), self.now.date(), self.now)


if __name__ == "__main__":
    unittest.main()
