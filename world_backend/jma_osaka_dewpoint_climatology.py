"""Read-only multi-day hourly dew point error audit; no 10-minute accuracy claim."""

import argparse
import datetime as dt
import hashlib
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
QUALITY_POLICY_VERSION = "dewpoint-agreement-screen-v1"
MIN_DISTINCT_DAYS = 10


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


def quality_screen(summary):
    """Provisional engineering screening, not a certified measurement tolerance."""
    overall = summary["overall"]
    complete = summary["valid_hourly_samples"] == summary["expected_hourly_samples"]
    if summary["failed_days"] or not complete:
        status = "INCOMPLETE"
    elif overall["n"] == 0:
        status = "INSUFFICIENT"
    elif overall["mae_c"] > 0.1 or overall["max_abs_c"] > 0.5:
        status = "REVIEW"
    elif summary["expected_days"] < 365 or any(
        item["distinct_days"] < MIN_DISTINCT_DAYS
        for bins in summary["strata"].values()
        for item in bins.values()
    ):
        status = "INSUFFICIENT"
    else:
        status = "SCREEN_PASS"
    return {
        "status": status,
        "policy_version": QUALITY_POLICY_VERSION,
        "provisional_mae_limit_c": 0.1,
        "provisional_max_abs_limit_c": 0.5,
        "min_distinct_days_per_stratum": MIN_DISTINCT_DAYS,
        "scope": "agreement_with_published_hourly_dewpoint_only",
    }


def summarize(rows, expected_days, failures):
    all_errors = []
    groups = {
        "season": {label: [] for label in SEASONS},
        "temperature": {label: [] for label in TEMPERATURE_BINS},
        "humidity": {label: [] for label in HUMIDITY_BINS},
    }
    distinct = {name: {label: set() for label in bins} for name, bins in groups.items()}
    for day, temp, rh, error in rows:
        all_errors.append(error)
        groups["season"][season(day)].append(error)
        temp_band = band(temp, (0, 10, 20, 30), TEMPERATURE_BINS)
        rh_band = band(rh, (40, 70, 90), HUMIDITY_BINS)
        groups["temperature"][temp_band].append(error)
        groups["humidity"][rh_band].append(error)
        distinct["season"][season(day)].add(day)
        distinct["temperature"][temp_band].add(day)
        distinct["humidity"][rh_band].add(day)
    summary = {
        "write": False,
        "comparison": "hourly_estimated_vs_published_dew_point",
        "expected_days": expected_days,
        "valid_days": len(rows) // 24,
        "expected_hourly_samples": expected_days * 24,
        "valid_hourly_samples": len(rows),
        "failed_days": failures,
        "overall": stats(all_errors),
        "strata": {
            name: {
                label: dict(stats(errors), distinct_days=len(distinct[name][label]))
                for label, errors in bins.items()
            }
            for name, bins in groups.items()
        },
        "not_independent_sensor_accuracy": True,
        "not_ten_minute_validation": True,
    }
    summary["quality_screen"] = quality_screen(summary)
    return summary


def audit(days, download=daily.download, delay=1):
    if not days or len(set(days)) != len(days):
        raise ValueError("empty or duplicate dates")
    today = dt.datetime.now(c.UTC).astimezone(c.JST).date()
    if any(day >= today for day in days):
        raise ValueError("only completed past JST days")
    rows = []
    failures = []
    provenance = []
    for index, day in enumerate(days):
        if index:
            time.sleep(delay)
        try:
            url = hourly.source_url(day)
            raw = download(url)
            rows.extend(observations(raw, day))
            digest = hashlib.sha256(raw).hexdigest()
            provenance.append({"date": str(day), "url": url, "sha256": digest})
        except (ValueError, OSError) as exc:
            failures.append({"date": str(day), "error": str(exc)[:300]})
    result = summarize(rows, len(days), failures)
    result["source_manifest"] = provenance
    result["formula_coefficients"] = {"a": probe.A, "b_c": probe.B}
    result["formula_reference"] = probe.REFERENCE
    return result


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
