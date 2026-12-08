"""Read-only multi-day hourly dew point error audit; no 10-minute accuracy claim."""

import argparse
import datetime as dt
import json
import math
import time

import collect as c
import jma_osaka_daily as daily
import jma_osaka_dewpoint_probe as probe
import jma_osaka_hourly as hourly

SEASONS = ("DJF", "MAM", "JJA", "SON")
TEMPERATURE_BINS = ("below_0", "0_to_10", "10_to_20", "20_to_30", "30_or_above")
HUMIDITY_BINS = ("below_40", "40_to_70", "70_to_90", "90_or_above")


def band(value, cuts, labels):
    return labels[sum(value >= cut for cut in cuts)]


def season(day):
    return SEASONS[(day.month % 12) // 3]


def stats(errors):
    count = len(errors)
    if not count:
        return {"n": 0, "bias_c": None, "mae_c": None, "rmse_c": None, "max_abs_c": None}
    return {
        "n": count,
        "bias_c": round(sum(errors) / count, 4),
        "mae_c": round(sum(abs(e) for e in errors) / count, 4),
        "rmse_c": round(math.sqrt(sum(e * e for e in errors) / count), 4),
        "max_abs_c": round(max(abs(e) for e in errors), 4),
    }


def observations(raw, day):
    samples = hourly.parse_samples(raw, day)
    required = ("temperature", "humidity", "dew_point")
    if not all(field in samples for field in required):
        raise ValueError("incomplete hourly comparison day")
    result = []
    for temp, rh, reference in zip(*(samples[field][0] for field in required)):
        error = probe.estimate(temp, rh) - reference
        result.append((day, temp, rh, error))
    if len(result) != 24:
        raise ValueError("expected exactly 24 hourly comparisons")
    return result


def summarize(rows, expected_days, failures):
    all_errors = []
    groups = {
        "season": {label: [] for label in SEASONS},
        "temperature": {label: [] for label in TEMPERATURE_BINS},
        "humidity": {label: [] for label in HUMIDITY_BINS},
    }
    for day, temp, rh, error in rows:
        all_errors.append(error)
        groups["season"][season(day)].append(error)
        temp_band = band(temp, (0, 10, 20, 30), TEMPERATURE_BINS)
        rh_band = band(rh, (40, 70, 90), HUMIDITY_BINS)
        groups["temperature"][temp_band].append(error)
        groups["humidity"][rh_band].append(error)
    return {
        "write": False,
        "comparison": "hourly_estimated_vs_published_dew_point",
        "expected_days": expected_days,
        "valid_days": len(rows) // 24,
        "expected_hourly_samples": expected_days * 24,
        "valid_hourly_samples": len(rows),
        "failed_days": failures,
        "overall": stats(all_errors),
        "strata": {
            name: {label: stats(errors) for label, errors in bins.items()}
            for name, bins in groups.items()
        },
        "not_independent_sensor_accuracy": True,
        "not_ten_minute_validation": True,
    }


def audit(days, download=daily.download, delay=1):
    if not days or len(set(days)) != len(days):
        raise ValueError("empty or duplicate dates")
    today = dt.datetime.now(c.UTC).astimezone(c.JST).date()
    if any(day >= today for day in days):
        raise ValueError("only completed past JST days")
    rows = []
    failures = []
    for index, day in enumerate(days):
        if index:
            time.sleep(delay)
        try:
            rows.extend(observations(download(hourly.source_url(day)), day))
        except (ValueError, OSError) as exc:
            failures.append({"date": str(day), "error": str(exc)[:300]})
    return summarize(rows, len(days), failures)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--end", type=dt.date.fromisoformat, default=dt.date(2025, 12, 31))
    parser.add_argument("--days", type=int, default=365)
    parser.add_argument("--seasonal-sample", action="store_true")
    args = parser.parse_args()
    if not 1 <= args.days <= 366:
        parser.error("days must be 1–366")
    if args.seasonal_sample:
        days = [dt.date(2025, month, 15) for month in (1, 4, 7, 10)]
    else:
        days = [args.end - dt.timedelta(days=i) for i in range(args.days - 1, -1, -1)]
    result = audit(days)
    print(json.dumps(result, ensure_ascii=False), flush=True)
    if result["failed_days"]:
        raise SystemExit("incomplete comparison period; see failed_days")


if __name__ == "__main__":
    main()
