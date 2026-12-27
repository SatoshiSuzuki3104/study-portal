"""Offline, non-ingestible weekly storage and chart rehearsal for validated JIHS evidence."""

import argparse
import datetime as dt
import json
from pathlib import Path
import re

from jihs_weekly_probe import DISEASES, TERMS, parse_pair, source_url
from nexus_core import JST, iso, span


def weekly_points(report):
    """Keep both published measures distinct until catalog and rights review."""
    year, week = report["requested_year"], report["requested_week"]
    start = dt.date.fromisocalendar(year, week, 1)
    end = dt.date.fromisocalendar(year, week, 7)
    created = dt.date.fromisoformat(report["document_created_date"])
    fetched = dt.datetime.fromisoformat(report["fetched_at"].replace("Z", "+00:00"))
    if (
        report["semantic_validation"] not in {"validated", "validated_with_missing_values"}
        or report["data_status"] != "provisional"
        or report["source_url"] != source_url(year, week)
        or report["source_terms"] != TERMS
        or not re.fullmatch("[0-9a-f]{64}", report["sha256"])
        or report["period_start"] != start.isoformat()
        or report["period_end"] != end.isoformat()
        or not fetched.tzinfo
        or not end <= created <= fetched.astimezone(JST).date()
        or report["report_count_unit"] != "件"
        or report["reports_per_sentinel_unit"] != "件/定点"
        or report["metrics"].keys() != DISEASES.keys()
    ):
        raise ValueError("inconsistent weekly evidence")
    points = []
    for mid, name in DISEASES.items():
        metric = report["metrics"][mid]
        if (
            metric["source_disease"] != name
            or metric["prefecture_count"] != 47
            or metric["national_report_count_check"] not in {"matches", "not_verifiable"}
        ):
            raise ValueError("inconsistent disease or geography")
        if report["semantic_validation"] == "validated" and (
            metric["complete_prefecture_pairs"] != 47
            or metric["national_report_count_check"] != "matches"
        ):
            raise ValueError("incomplete evidence labeled complete")
        for place in ("national", "osaka"):
            pair = metric[place]
            count, rate = pair["report_count"], pair["reports_per_sentinel"]
            missing = pair["missing_tokens"]
            if missing and report["semantic_validation"] == "validated":
                raise ValueError("unexpected missing measurement")
            if (count is not None and type(count) is not int) or (
                rate is not None and not isinstance(rate, str)
            ):
                raise ValueError("unexpected published units")
            if (
                parse_pair(
                    str(count) if count is not None else missing["report_count"],
                    rate if rate is not None else missing["reports_per_sentinel"],
                )
                != pair
            ):
                raise ValueError("inconsistent published values")
            for measure in ("report_count", "reports_per_sentinel"):
                points.append(
                    {
                        "series": [mid, place, measure],
                        "unit": report[measure + "_unit"],
                        "published": pair[measure],
                        "missing_token": missing.get(measure),
                        "period_start": start.isoformat(),
                        "period_end": end.isoformat(),
                        "valid_from": iso(span(start)[0]),
                        "valid_to": iso(span(end)[1]),
                        "report_date": created.isoformat(),
                        "retrieved_at": report["fetched_at"],
                        "source": report["source_url"],
                        "hash": report["sha256"],
                        "status": report["data_status"],
                        "national_check": metric["national_report_count_check"],
                    }
                )
    return points


def preview(reports):
    """Simulate weekly keys; never connect missing weeks or pick a revision silently."""
    slots = {}
    for report in reports:
        for point in weekly_points(report):
            key = (*point["series"], point["period_start"])
            old = slots.get(key)
            if old:
                if (
                    old["hash"] != point["hash"]
                    or old["published"] != point["published"]
                    or old["missing_token"] != point["missing_token"]
                ):
                    raise ValueError("weekly revision requires review")
                continue
            slots[key] = point
    previous = {}
    for key, point in sorted(slots.items()):
        day = dt.date.fromisoformat(point["period_start"])
        series = key[:-1]
        point["connect_previous"] = point["published"] is not None and previous.get(
            series
        ) == day - dt.timedelta(days=7)
        if point["published"] is not None:
            previous[series] = day
    return {
        "scope": "preview_only",
        "source_terms": TERMS,
        "attribution": "国立健康危機管理研究機構 感染症情報提供サイト（速報を週別・地域別・報告数と定点当たりに分離）",
        "points": [slots[key] for key in sorted(slots)],
    }


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("evidence", type=Path, nargs="+")
    args = parser.parse_args()
    print(
        json.dumps(
            preview(json.loads(path.read_text(encoding="utf-8")) for path in args.evidence),
            ensure_ascii=False,
            indent=2,
        )
    )
