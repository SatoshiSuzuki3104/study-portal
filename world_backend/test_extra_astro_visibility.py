import datetime as dt
import unittest

import astro_regions_probe as regional
import astro_visibility_weather as weather
import collect as c


class WeatherContextTest(unittest.TestCase):
    def test_forecast_context_is_not_observation(self):
        day = dt.date(2026, 12, 8)
        now = dt.datetime.combine(day, dt.time(12), tzinfo=c.JST)
        point = regional.get_location("kyoto")
        data = {
            "latitude": point["latitude"],
            "longitude": point["longitude"],
            "utc_offset_seconds": 32400,
            "hourly_units": {"cloud_cover": "%", "visibility": "m"},
            "hourly": {
                "time": [
                    (dt.datetime.combine(day, dt.time()) + dt.timedelta(hours=i)).isoformat(
                        timespec="minutes"
                    )
                    for i in range(192)
                ],
                "cloud_cover": [40] * 192,
                "visibility": [10000] * 192,
            },
        }
        rows = weather.build_region_rows(data, point, now, "hash", c.BASE["om_forecast"])
        self.assertEqual(len(rows), 8)
        self.assertTrue(all(r["data_type"] == "FCST" for r in rows))
        self.assertTrue(all(r["location_id"] == point["id"] for r in rows))
        self.assertIsNone(rows[0]["extra"]["weather_samples"]["朝"])
        self.assertEqual(rows[0]["extra"]["weather_samples"]["夕"]["cloud_cover_percent"], 40)
        self.assertTrue(rows[0]["extra"]["not_actual_visibility"])
        self.assertIsNone(rows[0]["model_run_at"])
        data["hourly_units"]["visibility"] = "km"
        with self.assertRaisesRegex(ValueError, "units"):
            weather.build_region_rows(data, point, now, "hash", c.BASE["om_forecast"])

    def test_no_historical_or_far_hour_substitution(self):
        now = dt.datetime(2026, 12, 8, 12, tzinfo=c.JST)
        self.assertIsNone(weather.near_sample(now - dt.timedelta(minutes=1), now, {now: (0, 1)}))
        self.assertIsNone(weather.near_sample(now + dt.timedelta(hours=1), now, {now: (0, 1)}))


if __name__ == "__main__":
    unittest.main()
