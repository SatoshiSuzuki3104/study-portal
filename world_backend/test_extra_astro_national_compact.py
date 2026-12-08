import datetime as dt
import unittest

import astro_national_compact as compact
import astro_regions_probe as regional
import collect as c


class CompactNationalTest(unittest.TestCase):
    def test_four_seasons_national_coverage_and_stable_identity(self):
        now = dt.datetime(2026, 12, 8, tzinfo=c.UTC)
        all_ids = set()
        for month, day in [(3, 20), (6, 21), (9, 23), (12, 22)]:
            date = dt.date(2026, month, day)
            with self.subTest(date=date):
                rows = compact.build_day(date, now)
                self.assertEqual(len(rows), 1059)
                self.assertEqual(len({r["record_id"] for r in rows}), 1059)
                common = [r for r in rows if r["location_id"] == compact.COMMON_LOCATION["id"]]
                self.assertEqual({r["metric_id"] for r in common}, compact.COMMON_METRICS)
                self.assertEqual(len(common), 8)
                for region in compact.REGIONS:
                    location = regional.get_location(region)
                    local = [r for r in rows if r["location_id"] == location["id"]]
                    self.assertEqual({r["metric_id"] for r in local}, compact.LOCAL_METRICS)
                    self.assertEqual(len(local), 21)
                self.assertTrue(all(r["data_type"] == "CALC" for r in rows))
                self.assertTrue(all(r["local_date"] == date.isoformat() for r in rows))
                self.assertTrue(all(r["fetched_at"] == c.iso(now) for r in rows))
                self.assertEqual(sum(r["metric_id"] == "AST.30" for r in rows), 1)
                self.assertTrue(all(r["record_id"] not in all_ids for r in rows))
                all_ids.update(r["record_id"] for r in rows)
        self.assertEqual(len(all_ids), 4236)

    def test_reject_location_dependent_common_value(self):
        now = dt.datetime(2026, 12, 8, tzinfo=c.UTC)
        day = now.astimezone(c.JST).date()

        def corrupt(region, date, fetched, engine):
            rows = regional.calculate_region(region, date, fetched, engine)
            if region == "hokkaido":
                row = next(r for r in rows if r["metric_id"] == "AST.15")
                row["value_numeric"] += 0.1
            return rows

        with self.assertRaisesRegex(ValueError, "geocentric value differs"):
            compact.build_day(day, now, calculator=corrupt)

    def test_common_id_matches_record_contract(self):
        now = dt.datetime(2026, 12, 8, tzinfo=c.UTC)
        day = now.astimezone(c.JST).date()
        row = next(
            r
            for r in regional.calculate_region("tokyo", day, now, compact.astronomy)
            if r["metric_id"] == "AST.15"
        )
        shared = compact.common_record(row, day)
        self.assertEqual(shared["value_numeric"], row["value_numeric"])
        self.assertEqual(
            shared["record_id"],
            c.sha([row["source_id"], "AST.15", "astro-common:jst", day.isoformat(), "CALC", ""]),
        )
        self.assertNotEqual(shared["record_id"], row["record_id"])
        self.assertNotEqual(shared["location_id"], row["location_id"])


if __name__ == "__main__":
    unittest.main()
