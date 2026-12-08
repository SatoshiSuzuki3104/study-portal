"""Independent weather forecast context for AST.29. Not astronomical visibility observations."""

import datetime as dt
import math

import astronomy
import astro504
import astro_regions_collect as collector
import astro_regions_probe as regional
import collect as c

SOURCE = "om_forecast"
VERSION = "astro-weather-1"
DAYS = 8


def finite_number(value, lower, upper):
    return (
        type(value) in (int, float)
        and math.isfinite(value)
        and lower <= value <= upper
    )


def forecast_samples(data, location):
    if data.get("utc_offset_seconds") != 32400:
        raise ValueError("forecast timezone mismatch")
    lat, lon = data.get("latitude"), data.get("longitude")
    if not finite_number(lat, -90, 90) or not finite_number(lon, -180, 180):
        raise ValueError("forecast grid coordinates invalid")
    if abs(lat - location["latitude"]) > 0.5 or abs(lon - location["longitude"]) > 0.5:
        raise ValueError("forecast grid too far from target")
    units = data.get("hourly_units", {})
    if units.get("cloud_cover") != "%" or units.get("visibility") != "m":
        raise ValueError("forecast units mismatch")
    hourly = data["hourly"]
    times, clouds, visibility = hourly["time"], hourly["cloud_cover"], hourly["visibility"]
    if len(times) != DAYS * 24 or len(times) != len(clouds) or len(times) != len(visibility):
        raise ValueError("forecast hour count mismatch")
    result = {}
    prior = None
    for text, cloud, visible in zip(times, clouds, visibility):
        stamp = dt.datetime.fromisoformat(text)
        if stamp.tzinfo is not None or stamp.minute or stamp.second:
            raise ValueError("unexpected forecast time")
        stamp = stamp.replace(tzinfo=c.JST)
        if prior is not None and stamp - prior != dt.timedelta(hours=1):
            raise ValueError("forecast hours not contiguous")
        prior = stamp
        if cloud is None:
            continue
        if not finite_number(cloud, 0, 100):
            raise ValueError("invalid forecast cloud cover")
        if visible is not None and not finite_number(visible, 0, 1000000):
            raise ValueError("invalid forecast visibility")
        result[stamp] = (cloud, visible)
    return result, lat, lon


def near_sample(target, now, samples):
    if target < now:
        return None
    candidates = [
        t for t in samples if t >= now and abs(t - target) <= dt.timedelta(minutes=30)
    ]
    if not candidates:
        return None
    stamp = min(candidates, key=lambda t: (abs(t - target), t))
    cloud, visible = samples[stamp]
    return {
        "twilight_jst": target.isoformat(),
        "sample_jst": stamp.isoformat(),
        "cloud_cover_percent": cloud,
        "horizontal_visibility_m": visible,
    }


def build_region_rows(data, location, now, raw_hash, url, engine=astronomy):
    samples, lat, lon = forecast_samples(data, location)
    today = now.astimezone(c.JST).date()
    point = dict(location)
    point.update(kind="forecast_target", grid_latitude=lat, grid_longitude=lon)
    observer = engine.Observer(location["latitude"], location["longitude"], 0)
    rows = []
    for offset in range(DAYS):
        day = today + dt.timedelta(days=offset)
        start, end = c.span(day)
        t = astro504.as_time(engine, start)
        weather = {}
        labels = []
        for label, direction in (("朝", engine.Direction.Rise), ("夕", engine.Direction.Set)):
            event = engine.SearchAltitude(engine.Body.Sun, observer, direction, t, 1, -6)
            if not astro504.in_day(event, start, end):
                raise ValueError("twilight unavailable")
            target = astro504.moment(event).astimezone(c.JST)
            sample = near_sample(target, now, samples)
            weather[label] = sample
            if sample is None:
                labels.append(label + "：対象時刻経過または有効予報なし")
                continue
            visible = sample["horizontal_visibility_m"]
            visibility_text = "視程未提供" if visible is None else f"水平視程{visible / 1000:g}km"
            labels.append(
                f"{label}：雲量{sample['cloud_cover_percent']:g}%・{visibility_text}"
            )
        if not any(weather.values()):
            if offset:
                raise ValueError("missing future twilight forecast")
            continue
        row = c.record(
            SOURCE,
            "AST.29",
            day,
            "FCST",
            " / ".join(labels),
            "",
            now,
            raw_hash,
            url,
            point,
            "モデルの雲量・水平視程。実際の惑星視認性、光害、天体方向の雲は未評価。",
            snapshot=c.iso(now),
            extra={
                "formula": "市民薄明（太陽中心高度-6度）に最も近い未来の正時モデル予報",
                "model": "best_match",
                "weather_samples": weather,
                "not_actual_visibility": True,
                "grid_latitude": lat,
                "grid_longitude": lon,
            },
        )
        row["adapter_version"] = VERSION
        rows.append(row)
    return rows


def main():
    points = [regional.get_location(region) for region in ["tsukamoto", *regional.POINTS]]
    params = {
        "latitude": ",".join(str(p["latitude"]) for p in points),
        "longitude": ",".join(str(p["longitude"]) for p in points),
        "hourly": "cloud_cover,visibility",
        "timezone": "Asia/Tokyo",
        "forecast_days": DAYS,
        "models": "best_match",
    }
    now = dt.datetime.now(c.UTC)
    data, digest, url = c.fetch(c.BASE[SOURCE], params)
    if not isinstance(data, list) or len(data) != len(points):
        raise ValueError("forecast location count mismatch")
    rows = []
    for response, point in zip(data, points):
        rows.extend(build_region_rows(response, point, now, digest, url))
    if not 49 <= len(rows) <= 56 or len({r["record_id"] for r in rows}) != len(rows):
        raise ValueError("forecast coverage mismatch")
    changed = collector.save_rows(rows)
    verified = collector.verify_rows(rows)
    print("astro weather FCST locations", len(points), "submitted", len(rows))
    print("inserted or revised", changed, "readback verified", verified)


if __name__ == "__main__":
    main()
