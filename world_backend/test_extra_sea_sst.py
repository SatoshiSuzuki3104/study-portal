"""Regression tests for JMA SST provenance and missing data."""

import datetime as dt
import unittest

import collect as c
from sea_coverage_probe import parse_anomalies
from sea_sst import records


def normal_fixture():
    lines = ["Period of Norm. : 1991-2020", "yyyy,mm,dd,areaNo.,Norm.,Ave.,Max.,Min."]
    for i in range(366):
        day = dt.date(2000, 1, 1) + dt.timedelta(days=i)
        lines.append(f"0000,{day.month:02},{day.day:02},511,19.3,19.3,22,16")
    return ("\n".join(lines) + "\n").encode("ascii")


def raw_fixture(value="18.9", area="511"):
    return f"yyyy,mm,dd,areaNo.,flag,Temp.\n2026,12,07,{area},P,{value}\n".encode("ascii")


class TestSeaSst(unittest.TestCase):
    def test_official_difference_and_metadata(self):
        now = dt.datetime(2026, 12, 8, 6, tzinfo=c.UTC)
        rows = records(raw_fixture(), normal_fixture(), now, 1)
        self.assertEqual(len(rows), 1)
        row = rows[0]
        self.assertEqual(row["value_numeric"], -0.4)
        self.assertEqual(row["data_type"], "DERIVED")
        self.assertEqual(row["local_date"], "2026-12-07")
        self.assertEqual(row["extra"]["normal_period"], "1991-2020")
        self.assertEqual(len(row["extra"]["normal_raw_hash"]), 64)
        self.assertEqual(row["extra"]["source_quality_flag"], "P")

    def test_missing_is_not_zero(self):
        day = dt.date(2026, 12, 7)
        self.assertEqual(parse_anomalies(raw_fixture(""), normal_fixture(), day, day), {})

    def test_wrong_area_is_rejected(self):
        day = dt.date(2026, 12, 7)
        with self.assertRaises(ValueError):
            parse_anomalies(raw_fixture(area="512"), normal_fixture(), day, day)

    def test_wrong_normal_period_is_rejected(self):
        day = dt.date(2026, 12, 7)
        with self.assertRaises(ValueError):
            parse_anomalies(
                raw_fixture(), normal_fixture().replace(b"1991-2020", b"1981-2010"), day, day
            )


if __name__ == "__main__":
    unittest.main()
