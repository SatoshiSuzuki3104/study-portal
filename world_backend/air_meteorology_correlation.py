"""Read-only station/day descriptive correlation and evidence-based interpretation."""

import argparse
from collections import defaultdict
import datetime as dt
import hashlib
import json
import os
from pathlib import Path
import re
import sys
import urllib.parse
import urllib.request

import collect as c
from nexus_core import JST, UTC
from correlation_time_quality import (
    AUTOCORRELATION_WARNING,
    CHANGE_WARNING,
    correlation_or_none,
    temporal_diagnostics,
)

SOURCE = "osaka_air_all_obs"
POLLUTANTS = {
    "AIR.01": ("PM2.5", "μg/m³"),
    "AIR.03": ("SPM", "μg/m³"),
    "AIR.04": ("NO₂", "μg/m³"),
    "AIR.05": ("NO", "ppb"),
    "AIR.06": ("NOx", "ppb"),
    "AIR.07": ("SO₂", "μg/m³"),
    "AIR.08": ("CO", "μg/m³"),
    "AIR.10": ("光化学オキシダント", "ppb"),
    "AIR.11": ("非メタン炭化水素", "ppmC"),
    "AIR.30": ("メタン", "ppmC"),
    "AIR.31": ("全炭化水素", "ppmC"),
}
WEATHER = {
    "WX.03": ("平均気温", "℃", "mean"),
    "WX.08": ("相対湿度", "%", "mean"),
    "WX.15": ("平均風速", "m/s", "mean"),
    "WX.19": ("降水量", "mm", "sum"),
    "WX.25": ("全天日射量", "MJ/m²", "sum"),
}
MIN_PAIRS = 10
MIN_COVERAGE = 0.8
SENSITIVITY_LIMIT = 0.3
ANALYSIS_POLICY_VERSION = "air-daily-descriptive-v1"


def analysis_policy():
    return {
        "version": ANALYSIS_POLICY_VERSION,
        "minimum_pairs": MIN_PAIRS,
        "minimum_paired_coverage": MIN_COVERAGE,
        "sensitivity_warning_threshold": SENSITIVITY_LIMIT,
        "difference_warning_threshold": CHANGE_WARNING,
        "autocorrelation_warning_threshold": AUTOCORRELATION_WARNING,
        "missing_policy": "exclude; no imputation or gap bridging",
        "conflict_policy": "exclude all conflicting values for the same station/metric/day",
        "inference_policy": "descriptive only; assumptions unreviewed",
    }


def canonical_sha256(value):
    encoded = json.dumps(value, sort_keys=True, separators=(",", ":"), allow_nan=False)
    return hashlib.sha256(encoded.encode("utf-8")).hexdigest()


def pair_fingerprint(station, pollutant, weather, start, end, days, a, b, provenance):
    context = {
        "source_id": SOURCE,
        "station": station,
        "metrics": [pollutant, weather],
        "period_start": start.isoformat(),
        "period_end": end.isoformat(),
        "policy": analysis_policy(),
    }
    values = [[day, a[day].as_integer_ratio(), b[day].as_integer_ratio()] for day in days]
    evidence = [
        [
            day,
            sorted(provenance[(station, pollutant, day)]),
            sorted(provenance[(station, weather, day)]),
        ]
        for day in days
    ]
    return {
        "algorithm": "sha256-canonical-json-v1",
        "paired_values_sha256": canonical_sha256([context, values]),
        "paired_evidence_sha256": canonical_sha256([context, values, evidence]),
        "scope": "accepted paired inputs only; not independent provider verification",
    }


def candidate(row):
    p = row.get("payload")
    if not isinstance(p, dict):
        return None
    identity = ("record_id", "metric_id", "source_id", "location_id", "local_date", "data_type")
    if any(not row.get(k) or row[k] != p.get(k) for k in identity):
        return None
    metric = row["metric_id"]
    if row["source_id"] != SOURCE or row["data_type"] != "OBS":
        return None
    if metric in POLLUTANTS:
        unit, aggregation = POLLUTANTS[metric][1], "mean"
    elif metric in WEATHER:
        _, unit, aggregation = WEATHER[metric]
    else:
        return None
    coverage, extra = p.get("coverage"), p.get("extra")
    if not isinstance(coverage, dict) or not isinstance(extra, dict):
        return None
    value = p.get("value_numeric")
    # Direct comparison avoids converting oversized JSON integers to float.
    if (
        type(value) not in (int, float)
        or not -sys.float_info.max <= value <= sys.float_info.max
        or (value < 0 and metric != "WX.03")
        or p.get("canonical_unit") != unit
        or extra.get("aggregation") != aggregation
        or coverage.get("valid_hours") != 24
        or coverage.get("expected") != 24
        or coverage.get("complete_time_window") is not True
        or extra.get("value_available") is not True
    ):
        return None
    if metric == "WX.08" and value > 100:
        return None
    raw_hash = p.get("raw_hash")
    if not isinstance(raw_hash, str) or not re.fullmatch(r"[a-f0-9]{64}", raw_hash):
        return None
    try:
        url = urllib.parse.urlsplit(p["source_url"])
        day = dt.date.fromisoformat(row["local_date"])
        start, end, fetched = (
            dt.datetime.fromisoformat(p[k].replace("Z", "+00:00"))
            for k in ("valid_from", "valid_to", "fetched_at")
        )
        if url.scheme != "https" or url.hostname != "taiki.kankyo.pref.osaka.jp":
            return None
        if not all(t.tzinfo for t in (start, end, fetched)):
            return None
        if start != dt.datetime.combine(day, dt.time(), JST):
            return None
        if end - start != dt.timedelta(days=1) or end > fetched:
            return None
    except (KeyError, TypeError, ValueError, AttributeError):
        return None
    return value


def average_ranks(values):
    order = sorted(range(len(values)), key=values.__getitem__)
    ranks = [0.0] * len(values)
    first = 0
    while first < len(order):
        end = first + 1
        while end < len(order) and values[order[end]] == values[order[first]]:
            end += 1
        rank = (first + 1 + end) / 2
        for index in order[first:end]:
            ranks[index] = rank
        first = end
    return ranks


def correlation_diagnostics(x, y, days, coefficient):
    rank_r = correlation_or_none(average_ranks(x), average_ranks(y))
    leave_one_out = [
        correlation_or_none(x[:i] + x[i + 1 :], y[:i] + y[i + 1 :]) for i in range(len(days))
    ]
    valid = [(i, value) for i, value in enumerate(leave_one_out) if value is not None]
    influential = max(valid, key=lambda item: abs(item[1] - coefficient)) if valid else None
    max_change = abs(influential[1] - coefficient) if influential else None
    undefined = len(days) - len(valid)
    rank_gap = abs(rank_r - coefficient) if rank_r is not None else None
    sensitive = (
        undefined > 0
        or (max_change is not None and max_change >= SENSITIVITY_LIMIT)
        or (rank_gap is not None and rank_gap >= SENSITIVITY_LIMIT)
    )
    return {
        "spearman_rho": rank_r,
        "pearson_spearman_gap": rank_gap,
        "leave_one_out_min": min(value for _, value in valid) if valid else None,
        "leave_one_out_max": max(value for _, value in valid) if valid else None,
        "leave_one_out_max_change": max_change,
        "most_influential_day": days[influential[0]] if influential else None,
        "leave_one_out_undefined": undefined,
        "sensitivity_warning": sensitive,
    }


def assessment_status(n, coverage, coefficient, diagnostics):
    if n < MIN_PAIRS:
        return "insufficient_pairs"
    if coverage < MIN_COVERAGE:
        return "insufficient_coverage"
    if coefficient is None:
        return "constant_series"
    if diagnostics is None:
        return "diagnostics_missing"
    if diagnostics["sensitivity_warning"]:
        return "sensitivity_warning"
    return "descriptive_only"


def describe(r, n, coverage=1.0, diagnostics=None):
    if n < MIN_PAIRS:
        return f"同一局・同日の有効ペアは{n}日。標本数不足のため相関を評価しない。"
    if coverage < MIN_COVERAGE:
        return f"有効ペアの期間充足率は{coverage:.0%}。欠測が多いため相関を評価しない。"
    if r is None:
        return "一方の系列に変動がなく、相関係数を算出できない。"
    if diagnostics and diagnostics["sensitivity_warning"]:
        return "順位相関または1日除外による結果の変化が大きい、または算出不能。解釈は慎重に。因果関係は未評価。"
    if abs(r) < 0.3:
        return "この期間の線形相関は弱い。因果関係や独立性は判断できない。"
    direction = "正" if r > 0 else "負"
    strength = "比較的大きい" if abs(r) >= 0.7 else "中程度の"
    return f"この期間に{strength}{direction}の線形相関を観察。因果関係は未評価。"


def summarize(rows, start=None, end=None):
    if (start is None) != (end is None) or (start is not None and start > end):
        raise ValueError("invalid analysis period")
    values = {}
    provenance = defaultdict(set)
    conflicts = set()
    excluded = 0
    for row in rows:
        value = candidate(row)
        if value is None:
            excluded += 1
            continue
        day = dt.date.fromisoformat(row["local_date"])
        if start is not None and not start <= day <= end:
            excluded += 1
            continue
        key = (row["location_id"], row["metric_id"], row["local_date"])
        if key in values and values[key] != value:
            conflicts.add(key)
        values[key] = value
        provenance[key].add((row["record_id"], row["payload"]["raw_hash"]))
    series = defaultdict(dict)
    for (station, metric, day), value in values.items():
        if (station, metric, day) not in conflicts:
            series[(station, metric)][day] = value
    results = []
    for station in sorted({k[0] for k in series}):
        for pollutant in POLLUTANTS:
            a = series.get((station, pollutant), {})
            if not a:
                continue
            for weather in WEATHER:
                b = series.get((station, weather), {})
                days = sorted(a.keys() & b.keys())
                n = len(days)
                observed_days = sorted(a.keys() | b.keys())
                period_start = start or dt.date.fromisoformat(observed_days[0])
                period_end = end or dt.date.fromisoformat(observed_days[-1])
                expected_days = (period_end - period_start).days + 1
                coverage = n / expected_days
                coefficient = None
                diagnostics = None
                if n >= MIN_PAIRS and coverage >= MIN_COVERAGE:
                    x, y = [a[d] for d in days], [b[d] for d in days]
                    coefficient = correlation_or_none(x, y)
                    if coefficient is not None:
                        diagnostics = correlation_diagnostics(x, y, days, coefficient)
                temporal = temporal_diagnostics(
                    {dt.date.fromisoformat(day): value for day, value in a.items()},
                    {dt.date.fromisoformat(day): value for day, value in b.items()},
                    period_start,
                    period_end,
                )
                interpretation = describe(coefficient, n, coverage, diagnostics)
                if coefficient is not None and temporal["status"] == "caution":
                    interpretation += " 時系列診断に注意事項あり。共通傾向・自己相関等を確認。"
                results.append(
                    {
                        "station": station,
                        "pollutant": pollutant,
                        "weather": weather,
                        "paired_days": n,
                        "expected_days": expected_days,
                        "paired_coverage": coverage,
                        "coverage_basis": "requested_period" if start else "observed_pair_span",
                        "coverage_basis_definition": (
                            "inclusive_requested_calendar_days"
                            if start
                            else "inclusive_span_of_union_of_valid_series_days"
                        ),
                        "pollutant_valid_days": len(a),
                        "weather_valid_days": len(b),
                        "analysis_period_start": period_start.isoformat(),
                        "analysis_period_end": period_end.isoformat(),
                        "first_pair": days[0] if days else None,
                        "last_pair": days[-1] if days else None,
                        "pearson_r": coefficient,
                        "diagnostics": diagnostics,
                        "temporal_diagnostics": temporal,
                        "input_fingerprint": pair_fingerprint(
                            station,
                            pollutant,
                            weather,
                            period_start,
                            period_end,
                            days,
                            a,
                            b,
                            provenance,
                        ),
                        "inference_status": "assumptions_unreviewed",
                        "assessment_status": assessment_status(
                            n, coverage, coefficient, diagnostics
                        ),
                        "interpretation_ja": interpretation,
                    }
                )
    return {
        "scope": "provisional descriptive daily statistics; no causal or significance inference",
        "analysis_policy": analysis_policy(),
        "source_id": SOURCE,
        "minimum_pairs": MIN_PAIRS,
        "minimum_paired_coverage": MIN_COVERAGE,
        "sensitivity_warning_threshold": SENSITIVITY_LIMIT,
        "excluded_rows": excluded,
        "conflicting_station_metric_days": len(conflicts),
        "evaluated_pairs": sum(r["pearson_r"] is not None for r in results),
        "temporal_caution_pairs": sum(
            r["pearson_r"] is not None and r["temporal_diagnostics"]["status"] == "caution"
            for r in results
        ),
        "assessment_counts": {
            status: sum(r["assessment_status"] == status for r in results)
            for status in sorted({r["assessment_status"] for r in results})
        },
        "results": results,
    }


def fetch_rows(start, end):
    root = os.environ.get("WORLD_SUPABASE_URL", "").rstrip("/")
    key = os.environ.get("WORLD_SUPABASE_SECRET", "")
    if not re.fullmatch(r"https://[a-z0-9-]+\.supabase\.co", root) or not key:
        raise ValueError("server configuration missing")
    headers = {"apikey": key, "Accept": "application/json"}
    if not key.startswith("sb_secret_"):
        headers["Authorization"] = "Bearer " + key
    # Bound each scan to one indexed date. Keep the original global row ceiling.
    total = 0
    day = start
    cursor = ""
    for _ in range(300 + (end - start).days):
        params = {
            "select": "record_id,metric_id,source_id,location_id,local_date,data_type,payload",
            "source_id": "eq." + SOURCE,
            "data_type": "eq.OBS",
            "metric_id": "in.(" + ",".join((*POLLUTANTS, *WEATHER)) + ")",
            "local_date": f"eq.{day}",
            "order": "record_id.asc",
            "limit": 250,
        }
        if cursor:
            params["record_id"] = "gt." + cursor
        req = urllib.request.Request(
            root + "/rest/v1/world500_records?" + urllib.parse.urlencode(params), headers=headers
        )
        with c.OPENER.open(req, timeout=30) as response:
            raw = response.read(8_000_001)
            if response.status != 200 or len(raw) > 8_000_000:
                raise ValueError("invalid database response")
        page = json.loads(raw)
        if not isinstance(page, list) or len(page) > 250:
            raise ValueError("invalid page")
        total += len(page)
        if total >= 75000:
            raise ValueError("pagination limit reached")
        for row in page:
            if row.get("local_date") != day.isoformat():
                raise ValueError("unexpected observation date")
            ident = row.get("record_id", "")
            if not re.fullmatch(r"[a-f0-9]{64}", ident) or ident <= cursor:
                raise ValueError("invalid pagination order")
            cursor = ident
            yield row
        if len(page) < 250:
            if day == end:
                return
            day += dt.timedelta(days=1)
            cursor = ""
    raise ValueError("pagination limit reached")


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--days", type=int, default=30)
    p.add_argument("--output", type=Path, default=Path("air_correlation.json"))
    args = p.parse_args()
    if not 10 <= args.days <= 31:
        p.error("days must be 10–31")
    today = dt.datetime.now(UTC).astimezone(JST).date()
    end = today - dt.timedelta(days=1)
    start = today - dt.timedelta(days=args.days)
    summary = summarize(fetch_rows(start, end), start, end)
    summary["period_start"] = start.isoformat()
    summary["period_end"] = end.isoformat()
    serialized = json.dumps(summary, ensure_ascii=False, indent=2)
    args.output.write_text(serialized, encoding="utf-8")
    print("Evaluated station/metric pairs:", summary["evaluated_pairs"])


if __name__ == "__main__":
    main()
