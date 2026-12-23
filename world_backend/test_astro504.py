import unittest, datetime as dt
import astronomy as a
import astro504 as m


class AstroTest(unittest.TestCase):
    def test_known_date(self):
        day = dt.date(2024, 4, 9)
        now = dt.datetime(2024, 4, 9, 12, tzinfo=m.c.JST)
        rs = m.calculate(day, now, a)
        self.assertEqual(len(rs), 27)
        d = {x["metric_id"]: x for x in rs}
        self.assertTrue(0.25 < d["AST.15"]["value_numeric"] < 0.5)  # 2024-04-08 18:21 UTC new moon
        self.assertTrue(45000 < d["AST.07"]["value_numeric"] < 49000)
        self.assertTrue(0 <= d["AST.16"]["value_numeric"] < 2)
        self.assertEqual(d["AST.27"]["value_text"], "清明")
        self.assertTrue(
            all(
                x["data_type"] == "CALC"
                and x["local_date"] == str(day)
                and x["source_id"] == m.SOURCE
                for x in rs
            )
        )
        self.assertEqual(len({x["record_id"] for x in rs}), 27)
        self.assertEqual(
            [x["record_id"] for x in rs],
            [x["record_id"] for x in m.calculate(day, now + dt.timedelta(hours=1), a)],
        )

    def test_winter(self):
        rs = m.calculate(dt.date(2026, 12, 7), dt.datetime(2026, 12, 7, tzinfo=m.c.UTC), a)
        d = {x["metric_id"]: x for x in rs}
        self.assertTrue(35000 < d["AST.07"]["value_numeric"] < 36500)
        self.assertTrue(0 <= d["AST.15"]["value_numeric"] <= 31)

    def test_seasonal_and_leap_day_invariants(self):
        import astro_regions_probe as regional

        days = (
            dt.date(2024, 2, 28),
            dt.date(2024, 2, 29),
            dt.date(2024, 3, 1),
            dt.date(2026, 3, 20),
            dt.date(2026, 6, 21),
            dt.date(2026, 9, 23),
            dt.date(2026, 12, 22),
            dt.date(2026, 12, 31),
            dt.date(2027, 1, 1),
        )
        now = dt.datetime(2026, 12, 8, tzinfo=m.c.UTC)
        for region in ("hokkaido", "tokyo", "okinawa"):
            durations = {}
            for day in days:
                with self.subTest(region=region, day=day):
                    rows = regional.calculate_region(region, day, now, a)
                    data = {r["metric_id"]: r for r in rows}
                    self.assertEqual(len(data), 29)
                    self.assertTrue(all(r["local_date"] == day.isoformat() for r in rows))
                    self.assertEqual(len({r["record_id"] for r in rows}), 29)
                    for key in ("AST.01", "AST.02", "AST.03"):
                        event = dt.datetime.fromisoformat(data[key]["extra"]["event_utc"])
                        self.assertEqual(event.astimezone(m.c.JST).date(), day)
                    rise = dt.datetime.fromisoformat(data["AST.01"]["extra"]["event_utc"])
                    setting = dt.datetime.fromisoformat(data["AST.02"]["extra"]["event_utc"])
                    duration = data["AST.07"]["value_numeric"]
                    self.assertAlmostEqual(duration, (setting - rise).total_seconds(), delta=1)
                    self.assertTrue(0 < duration < 86400)
                    self.assertTrue(0 <= data["AST.16"]["value_numeric"] <= 100)
                    durations[day] = duration
            self.assertGreater(durations[days[4]], durations[days[3]])
            self.assertGreater(durations[days[3]], durations[days[6]])
            self.assertGreater(durations[days[4]], durations[days[5]])
            self.assertGreater(durations[days[5]], durations[days[6]])
            self.assertLess(abs(durations[days[1]] - durations[days[0]]), 600)
            self.assertLess(abs(durations[days[2]] - durations[days[1]]), 600)
            self.assertLess(abs(durations[days[8]] - durations[days[7]]), 600)

    def test_kinki_regional_probe(self):
        import astro_regions_probe as regional

        day = dt.date(2026, 12, 7)
        now = dt.datetime(2026, 12, 8, tzinfo=m.c.UTC)
        ids = set()
        noon = {}
        phase = set()
        for region in ["tsukamoto", *regional.POINTS]:
            rows = regional.calculate_region(region, day, now, a)
            self.assertEqual(len(rows), 29)
            data = {row["metric_id"]: row for row in rows}
            self.assertEqual(set(data), {f"AST.{i:02}" for i in range(1, 30)})
            for row in rows:
                self.assertEqual(row["data_type"], "CALC")
                self.assertEqual(row["local_date"], str(day))
                self.assertEqual(row["location_id"], regional.get_location(region)["id"])
                self.assertEqual(row["fetched_at"], m.c.iso(now))
                self.assertNotIn(row["record_id"], ids)
                ids.add(row["record_id"])
            noon[region] = data["AST.03"]["extra"]["event_utc"]
            phase.add(data["AST.15"]["value_numeric"])
            self.assertTrue(data["AST.29"]["extra"]["not_actual_visibility"])
        self.assertEqual(len(ids), 29 * 7)
        self.assertEqual(len(phase), 1)
        self.assertLess(noon["shiga"], noon["hyogo"])
        self.assertEqual(m.calculate(day, now, a), m.calculate(day, now, a, location=m.LOC))

    def test_regional_collection_bounds_and_write_gate(self):
        from unittest.mock import patch

        import astro_regions_collect as collector

        now = dt.datetime(2026, 12, 8, tzinfo=m.c.UTC)
        rows = collector.build_rows(now, 1, a)
        self.assertEqual(len(rows), 6 * 8 * 29)
        self.assertEqual(len({r["record_id"] for r in rows}), len(rows))
        self.assertNotIn(m.LOC["id"], {r["location_id"] for r in rows})
        self.assertEqual(min(r["local_date"] for r in rows), "2026-12-08")
        self.assertEqual(max(r["local_date"] for r in rows), "2026-12-15")
        with self.assertRaises(ValueError):
            collector.build_rows(now, 31, a)
        with patch.dict("os.environ", {collector.ENABLE: "false"}):
            with patch.object(m.c, "db_request") as request:
                with self.assertRaises(PermissionError):
                    collector.save_rows(rows)
                request.assert_not_called()
        with patch.dict("os.environ", {collector.ENABLE: "true"}):
            with patch.object(m.c, "db_request", return_value=b"0") as request:
                self.assertEqual(collector.save_rows(rows), 0)
                batches = [call.args[1]["p_rows"] for call in request.call_args_list]
                self.assertEqual(sum(map(len, batches)), len(rows))
                self.assertTrue(all(0 < len(batch) <= 100 for batch in batches))

    def test_naoj_solar_reference_20261208(self):
        import astro_regions_probe as regional

        # NAOJ daily almanac, 2026-12-08, same reference points and standard horizon.
        # Each tuple: rise, set, transit, transit altitude, rise azimuth, set azimuth.
        # Source: https://eco.mtk.nao.ac.jp/koyomi/dni/2026/s{26..31}12.html
        expected = {
            "shiga": ("06:52", "16:45", "11:48", 32.3, 117.4, 242.5),
            "kyoto": ("06:52", "16:45", "11:49", 32.3, 117.4, 242.5),
            "osaka": ("06:52", "16:47", "11:50", 32.6, 117.3, 242.6),
            "hyogo": ("06:53", "16:48", "11:51", 32.6, 117.3, 242.6),
            "nara": ("06:51", "16:46", "11:48", 32.6, 117.3, 242.6),
            "wakayama": ("06:52", "16:50", "11:51", 33.1, 117.1, 242.8),
        }
        day = dt.date(2026, 12, 8)
        now = dt.datetime(2026, 12, 8, tzinfo=m.c.UTC)
        for region, values in expected.items():
            with self.subTest(region=region):
                rows = regional.calculate_region(region, day, now, a)
                data = {r["metric_id"]: r for r in rows}
                for i, value in enumerate(values, 1):
                    row = data[f"AST.{i:02}"]
                    if i <= 3:
                        actual = dt.time.fromisoformat(row["value_text"])
                        target = dt.time.fromisoformat(value)
                        actual_minute = actual.hour * 60 + actual.minute
                        target_minute = target.hour * 60 + target.minute
                        self.assertLessEqual(abs(actual_minute - target_minute), 1)
                    else:
                        self.assertAlmostEqual(row["value_numeric"], value, delta=0.2)

    def test_regional_database_readback(self):
        import astro_regions_collect as collector
        import astro_regions_probe as regional

        day = dt.date(2026, 12, 8)
        now = dt.datetime(2026, 12, 8, tzinfo=m.c.UTC)
        rows = regional.calculate_region("kyoto", day, now, a)
        expected = {r["record_id"]: r for r in rows}

        def reader(ids):
            return [
                {**expected[rid], "payload": {**expected[rid], "fetched_at": "older"}}
                for rid in ids
            ]

        self.assertEqual(collector.verify_rows(rows, reader), 29)
        with self.assertRaisesRegex(ValueError, "row count"):
            collector.verify_rows(rows, lambda ids: reader(ids)[:-1])

        def corrupt(ids):
            data = reader(ids)
            data[0]["payload"]["value_text"] = "invalid"
            return data

        with self.assertRaisesRegex(ValueError, "payload mismatch"):
            collector.verify_rows(rows, corrupt)

    def test_operational_coverage_all_30(self):
        import astro_regions_collect as collector

        now = dt.datetime(2026, 12, 8, tzinfo=m.c.UTC)
        rows = collector.build_complete_rows(now, 1, a)
        self.assertEqual(len(rows), 204 * 8)
        self.assertEqual(len({r["record_id"] for r in rows}), len(rows))
        legacy = [r for r in rows if r["location_id"] == m.LOC["id"]]
        self.assertEqual(len(legacy), 29 * 8)
        common = [r for r in rows if r["metric_id"] == "AST.30"]
        self.assertEqual(len(common), 8)
        self.assertTrue(all(r["data_type"] == "CALC" for r in common))
        self.assertEqual(
            {r["metric_id"] for r in rows},
            {f"AST.{i:02}" for i in range(1, 31)},
        )

    def test_national_astronomy_master(self):
        import astro_location_master as master
        import astro_regions_probe as regional

        self.assertEqual([row[0] for row in master.PREFECTURES], list(range(1, 48)))
        self.assertEqual(len(master.POINTS), 47)
        self.assertEqual(len(regional.POINTS), 6)
        day = dt.date(2026, 12, 8)
        now = dt.datetime(2026, 12, 8, tzinfo=m.c.UTC)
        ids = set()
        solar = {}
        for region in [*master.POINTS, *master.EXTRA_POINTS]:
            with self.subTest(region=region):
                point = regional.get_location(region)
                self.assertTrue(26 <= point["latitude"] <= 44)
                self.assertTrue(127 <= point["longitude"] <= 146)
                self.assertEqual(point["coordinate_source_url"], master.REFERENCE)
                rows = regional.calculate_region(region, day, now, a)
                self.assertEqual(len(rows), 29)
                expected = {f"AST.{i:02}" for i in range(1, 30)}
                self.assertEqual({r["metric_id"] for r in rows}, expected)
                self.assertTrue(all(r["location_id"] == point["id"] for r in rows))
                self.assertTrue(all(r["data_type"] == "CALC" for r in rows))
                self.assertTrue(all(r["record_id"] not in ids for r in rows))
                ids.update(r["record_id"] for r in rows)
                solar[region] = next(r for r in rows if r["metric_id"] == "AST.07")
        self.assertEqual(len(ids), 49 * 29)
        self.assertGreater(solar["okinawa"]["value_numeric"], solar["hokkaido"]["value_numeric"])
        tokyo = regional.get_location("tokyo")
        self.assertAlmostEqual(tokyo["latitude"], 35.6581, places=4)
        self.assertAlmostEqual(tokyo["longitude"], 139.7414, places=4)

    def test_national_naoj_solar_references(self):
        import astro_regions_probe as regional

        # Official NAOJ daily almanac, Dec 8, 2026; s0112, s1312, s4712.
        expected = {
            "nemuro": ("06:37", "15:42", "11:09", 24.0, 121.1, 238.9),
            "tokyo": ("06:38", "16:28", "11:33", 31.7, 117.6, 242.3),
            "kagoshima": ("07:05", "17:14", "12:10", 35.7, 116.3, 243.6),
        }
        day = dt.date(2026, 12, 8)
        now = dt.datetime(2026, 12, 8, tzinfo=m.c.UTC)
        for region, values in expected.items():
            with self.subTest(region=region):
                rows = regional.calculate_region(region, day, now, a)
                data = {r["metric_id"]: r for r in rows}
                for i, value in enumerate(values, 1):
                    row = data[f"AST.{i:02}"]
                    if i <= 3:
                        actual = dt.time.fromisoformat(row["value_text"])
                        target = dt.time.fromisoformat(value)
                        hour_diff = (actual.hour - target.hour) * 60
                        difference = hour_diff + actual.minute - target.minute
                        self.assertLessEqual(abs(difference), 1)
                    else:
                        self.assertAlmostEqual(row["value_numeric"], value, delta=0.2)


if __name__ == "__main__":
    unittest.main()
