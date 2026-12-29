"""Offline, non-ingestible weekly storage and chart rehearsal for validated JIHS evidence."""

import argparse
import hashlib
from decimal import Decimal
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


def snapshot(a, pts):
    return {
        "sha": a["sha256"],
        "key": [a["source_url"], a["period_start"], a["period_end"]],
        "values": {
            "/".join(x["series"]): [x["published"], x["missing_token"]] for x in pts
        },
    }


def digest(b):
    return hashlib.sha256(b).hexdigest()


def unique(items):
    if len(dict(items)) != len(items):
        raise ValueError
    return dict(items)


def decide(state, b, pin, new, *, detail=False):
    if state == "未登録" and b is None and pin is None:
        return "初回候補"
    if state == "既存" and b is None:
        return "履歴紛失"
    if state != "既存" or not pin:
        return "履歴不明"
    if digest(b) != pin:
        return "ハッシュ不一致"
    try:
        x = json.loads(b.decode(), object_pairs_hook=unique)
        if x.keys() != new.keys() or not re.fullmatch("[0-9a-f]{64}", x["sha"]):
            raise ValueError
        if x["values"].keys() != new["values"].keys():
            return "系列不整合・保留" if detail else "証跡破損"
        u, a, z = x["key"]
        if (
            not isinstance(x["key"], list)
            or not u.startswith("https://")
            or dt.date.fromisoformat(a).weekday() != 0
            or dt.date.fromisoformat(z) - dt.date.fromisoformat(a)
            != dt.timedelta(days=6)
        ):
            raise ValueError
        for k, pair in x["values"].items():
            v, t = pair
            if not isinstance(pair, list):
                raise ValueError
            if v is None:
                if t not in ("", "-"):
                    raise ValueError
            elif t is not None or not (
                type(v) == int and v >= 0
                if k.endswith("/report_count")
                else re.fullmatch("[0-9]+([.][0-9]+)?", v)
            ):
                raise ValueError
    except (ValueError, TypeError, KeyError, AttributeError, RecursionError):
        return "証跡破損"
    if [a, z] != new["key"][1:]:
        return "別週"
    if u != new["key"][0]:
        return "同週URL変更"
    return compare(x, new)


def prior_diff(path, pin, current):
    try:
        raw = Path(path).read_bytes()
    except FileNotFoundError:
        raw = None
    except OSError:
        return "旧証跡不明・保留"
    r = decide("既存", raw, pin, current, detail=True)
    return {"別週": "別週・比較対象外", "ハッシュ不一致": "旧証跡不明・保留"}.get(r, r)


def compare(old, new):
    if new["key"] != old["key"]:
        return "別週・比較対象外"
    x, y = old["values"], new["values"]
    if len(x) != 12 or x.keys() != y.keys():
        return "系列不整合・保留"
    if old["sha"] == new["sha"]:
        return "同一・重複なし" if x == y else "証跡矛盾・保留"
    changes = []
    for k in sorted(x):
        if x[k] == y[k]:
            continue
        a, b = x[k][0], y[k][0]
        typ = (
            ("記号変更" if b is None else "復帰")
            if a is None
            else (
                "欠測化"
                if b is None
                else "精度変更"
                if Decimal(a) == Decimal(b)
                else "値変更"
            )
        )
        changes.append(k + "=" + typ)
    return "・".join(changes or ["原本のみ変更"]) + "・保留"


def preview(reports, *, previous_evidence=None):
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
    if previous_evidence is not None:
        if len(reports) != 1:
            raise ValueError("expected one current report")
        decision = prior_diff(
            *previous_evidence, snapshot(reports[0], list(slots.values()))
        )
        return {"scope": "preview_only", "decision": decision, "points": []}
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
