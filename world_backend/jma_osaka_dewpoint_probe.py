"""Read-only comparison of estimated dew point against published hourly dew point."""

import argparse
import datetime as dt
import hashlib
import json
import math
import re

import collect as c
import jma_osaka_common as common
import jma_osaka_daily as daily
import jma_osaka_extrema_probe as extrema
import jma_osaka_hourly as hourly

A = 17.625
B = 243.04
REFERENCE = "https://doi.org/10.1175/1520-0450(1996)035<0601:IMFAOS>2.0.CO;2"
SLOTS = tuple(range(10, 1441, 10))


def estimate(temp, rh):
    """Magnus approximation over liquid water, not an ice frost point."""
    if not c.number(temp, -39.95, 59.95) or not c.number(rh, 1, 100):
        raise ValueError("temperature or humidity outside audit domain")
    gamma = math.log(rh / 100) + A * temp / (B + temp)
    value = B * gamma / (A - gamma)
    if not c.number(value, -40, 60):
        raise ValueError("estimated dew point outside audit domain")
    return value


def parse(raw, day):
    # Reuse the validated station, layout, 144 timestamps and humidity series.
    finer = extrema.parse(raw, day)
    table = common.DailyTable()
    table.feed(raw.decode("utf-8-sig"))
    temps = {}
    for row in table.rows:
        if not row or not re.fullmatch(r"\d{1,2}:\d{2}", row[0]):
            continue
        hour, minute = map(int, row[0].split(":"))
        slot = hour * 60 + minute
        if len(row) != 11 or slot not in SLOTS or slot in temps or minute >= 60:
            raise ValueError("invalid or duplicate 10-minute row")
        raw_value = row[4]
        if not re.fullmatch(r"-?\d+(?:\.\d+)?", raw_value):
            raise ValueError("missing or qualified 10-minute temperature")
        temps[slot] = float(raw_value)
    if set(temps) != set(SLOTS):
        raise ValueError("incomplete 10-minute temperature series")
    return [temps[slot] for slot in SLOTS], finer["WX.56"]


def rounding_range(temp, rh):
    # Sensitivity to displayed input rounding only; not a sensor uncertainty interval.
    low = estimate(max(-39.95, temp - 0.05), max(1, rh - 0.5))
    high = estimate(min(59.95, temp + 0.05), min(100, rh + 0.5))
    return low, high


def compare(ten_raw, hour_raw, day, now):
    if day >= now.astimezone(c.JST).date():
        raise ValueError("only completed past JST days")
    temps, humidity = parse(ten_raw, day)
    coarse = hourly.parse_samples(hour_raw, day)
    required = ("temperature", "humidity", "dew_point")
    if not all(field in coarse for field in required):
        raise ValueError("incomplete published hourly reference")
    if temps[5::6] != coarse["temperature"][0]:
        raise ValueError("overlapping temperature observations disagree")
    if humidity[5::6] != coarse["humidity"][0]:
        raise ValueError("overlapping humidity observations disagree")
    predicted = [estimate(t, rh) for t, rh in zip(temps, humidity)]
    reference = coarse["dew_point"][0]
    errors = [a - b for a, b in zip(predicted[5::6], reference)]
    peak = max(predicted)
    ranges = [rounding_range(t, rh) for t, rh in zip(temps, humidity)]
    return {
        "metric_id": "WX.48",
        "date": str(day),
        "write": False,
        "classification": "estimated_from_observed_temperature_and_humidity",
        "not_direct_dew_point_observation": True,
        "not_continuous_extreme": True,
        "formula_reference": REFERENCE,
        "coefficients": {"a": A, "b_c": B},
        "valid_samples": len(predicted),
        "matching_temperature_humidity_samples": 24,
        "hourly_reference_max_c": max(reference),
        "estimated_10min_max_c": round(peak, 3),
        "hourly_bias_c": round(sum(errors) / 24, 4),
        "hourly_mae_c": round(sum(abs(e) for e in errors) / 24, 4),
        "hourly_rmse_c": round(math.sqrt(sum(e * e for e in errors) / 24), 4),
        "hourly_max_abs_error_c": round(max(abs(e) for e in errors), 4),
        "rounding_only_peak_range_c": [
            round(max(pair[0] for pair in ranges), 4),
            round(max(pair[1] for pair in ranges), 4),
        ],
        "rounding_range_is_not_measurement_uncertainty": True,
        "source_urls": [extrema.source_url(day), hourly.source_url(day)],
        "raw_hashes": [hashlib.sha256(raw).hexdigest() for raw in (ten_raw, hour_raw)],
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--date", type=dt.date.fromisoformat)
    args = parser.parse_args()
    now = dt.datetime.now(c.UTC)
    today = now.astimezone(c.JST).date()
    day = args.date or today - dt.timedelta(days=1)
    if day >= today:
        parser.error("only completed past JST days")
    ten_raw = daily.download(extrema.source_url(day))
    hour_raw = daily.download(hourly.source_url(day))
    print(json.dumps(compare(ten_raw, hour_raw, day, now), ensure_ascii=False))


if __name__ == "__main__":
    main()
