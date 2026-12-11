"""Read-only daily audit of stored SW.01–41 records; never ingest or repair data."""

import argparse
import csv
import datetime as dt
import hashlib
import io
import json
import math
import os
from pathlib import Path
import re
import urllib.parse
import urllib.request

from nexus_core import JST, UTC, sha

ROOT = Path(__file__).resolve().parents[1]
IDS = tuple(f"SW.{i:02d}" for i in range(1, 42))
# These classifications require a separate migration of historic record identities.
KIND_REVIEW = {
    "SW.11": "DERIVED: proton pressure calculated from speed and density",
    "SW.12": "ANALYSIS: NOAA estimated Kp, not definitive Kp",
    "SW.13": "DERIVED/ANALYSIS: maximum of estimated Kp intervals",
    "SW.15": "DERIVED: G class calculated from estimated Kp",
    "SW.26": "DERIVED: mean calculated proton pressure",
    "SW.32": "DERIVED: fraction of valid southward Bz samples",
}
# Scientific classification is separate from the persisted identity during migration.
# Only the verified source/metric pair can receive the proposed classification.
SCIENTIFIC_KIND = {
    "SW.11": ("noaa_plasma", "DERIVED"),
    "SW.12": ("noaa_kp_series", "ANALYSIS"),
    "SW.13": ("noaa_swpc", "DERIVED"),
    "SW.15": ("noaa_kp_series", "DERIVED"),
    "SW.26": ("solar_plasma521", "DERIVED"),
    "SW.32": ("solar_mag521", "DERIVED"),
}
UTC_DAILY = {"SW.01", "SW.02", "SW.05", *IDS[32:]}
GOES_NOTE = "取得範囲内の最大値・速報/部分日・衛星変更や欠測あり・公式警報ではない"
DST_NOTE = "速報・取得範囲の集計・欠測/改訂あり。日内途中の値は確定日値ではない。"
GOES_SOURCES = {
    "SW.03": "goes_xray",
    "SW.04": "goes_flare",
    "SW.16": "goes_proton",
    "SW.17": "goes_xray",
    "SW.18": "goes_proton",
    "SW.19": "goes_electron",
}


def manifest():
    ledger = json.loads((ROOT / "world502_ledger.json").read_text(encoding="utf-8"))
    routes = {item["metric_id"]: item["routes"] for item in ledger if item["category"] == "SW"}
    if set(routes) != set(IDS) or any(not route for route in routes.values()):
        raise ValueError("SW manifest is incomplete")
    return routes


def date_of(value):
    return dt.date.fromisoformat(value)


def timestamp(value):
    parsed = dt.datetime.fromisoformat(value.replace("Z", "+00:00"))
    if parsed.tzinfo is None:
        raise ValueError("Timezone missing")
    return parsed.astimezone(UTC)


def quality_assessment(metric, row):
    """Recognize known collector caveats, never a bare missing/invalid flag."""
    p = row["payload"]
    note = str(p.get("quality_flag") or "").strip()
    coverage = p.get("coverage")
    coverage = coverage if isinstance(coverage, dict) else {}
    if re.search(r"欠測|INVALID|MISSING|REJECTED", note, re.I):
        known_goes = GOES_SOURCES.get(metric) == row["source_id"] and note == GOES_NOTE
        known_dst = metric == "SW.14" and row["source_id"] == "kyoto_dst" and note == DST_NOTE
        if not (known_goes or known_dst):
            return "rejected", note
        samples = coverage.get("samples")
        if type(samples) is not int or samples <= 0:
            return "rejected", note
        if known_dst and (samples > 24 or coverage.get("expected_samples") != 24):
            return "rejected", note
        if known_goes or coverage.get("complete_time_window") is not True or samples != 24:
            return "partial", note
        return "provisional", note
    if not note:
        return "unknown", note
    if coverage.get("complete_time_window") is False:
        return "partial", note
    if "速報" in note or "暫定" in note or "推定" in note:
        return "provisional", note
    return "not_flagged", note


def inspect_record(row, metric, routes, now):
    p = row.get("payload")
    if not isinstance(p, dict):
        return "missing payload"
    for key in ("record_id", "metric_id", "source_id", "location_id", "data_type", "local_date"):
        if not row.get(key) or row[key] != p.get(key):
            return "identity mismatch: " + key
    if row["metric_id"] != metric:
        return "wrong metric"
    if not any(
        r["source_id"] == row["source_id"]
        and r["data_kind"] == row["data_type"]
        and r["unit"] == p.get("canonical_unit")
        for r in routes
    ):
        return "route, type or unit mismatch"
    try:
        day = date_of(row["local_date"])
        start, end = timestamp(p["valid_from"]), timestamp(p["valid_to"])
        fetched = timestamp(p["fetched_at"])
        if day > now.astimezone(JST).date() or start > now or end < start or fetched > now:
            return "invalid or future timestamps"
        if timestamp(row["fetched_at"]) != fetched:
            return "fetch timestamp mismatch"
    except (KeyError, TypeError, ValueError, AttributeError):
        return "invalid timestamps"
    value = p.get("value_numeric")
    if value is None:
        value = p.get("value_text")
        if not isinstance(value, str) or not value.strip():
            return "missing value"
    elif isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
        return "invalid numeric value"
    url = p.get("source_url")
    if not isinstance(url, str) or not url.startswith(("https://", "http://")):
        return "missing source URL"
    if not re.fullmatch(r"[0-9a-f]{64}", str(p.get("raw_hash", ""))):
        return "missing raw SHA256"
    if quality_assessment(metric, row)[0] == "rejected":
        return "rejected quality"
    return None


def classification_evidence(metric, row):
    """Propose a type and identity without modifying either the DB or its revisions."""
    stored = row["data_type"]
    expected = SCIENTIFIC_KIND.get(metric)
    if expected is None:
        return {"classification_status": "not_reviewed"}
    source, proposed = expected
    if row["source_id"] != source:
        return {"classification_status": "source_review_required"}
    p = row["payload"]
    snapshot = p.get("snapshot_id") or ""
    identity = [source, metric, row["location_id"], row["local_date"]]
    expected_id = sha([*identity, stored, snapshot])
    return {
        "scientific_kind": proposed,
        "classification_status": (
            "identity_review_required"
            if row["record_id"] != expected_id
            else "aligned"
            if stored == proposed
            else "migration_required"
        ),
        "candidate_record_id": sha([*identity, proposed, snapshot]),
        "stored_identity_matches": row["record_id"] == expected_id,
    }


def assess(metric, rows, routes, now, limit=100):
    result = {"metric_id": metric, "status": "missing", "examined": len(rows)}
    if metric in KIND_REVIEW:
        result["kind_review"] = KIND_REVIEW[metric]
    if not rows:
        return result
    latest = rows[0]
    problem = inspect_record(latest, metric, routes, now)
    if problem:
        result.update(status="invalid", reason=problem)
        return result
    p = latest["payload"]
    quality, note = quality_assessment(metric, latest)
    # Compare the provider's UTC day for UTC daily products; allow two days of
    # publication latency. Other records use their existing JST storage day.
    base = now.astimezone(UTC if metric in UTC_DAILY else JST).date()
    age = (base - date_of(latest["local_date"])).days
    result.update(
        status="stale" if age > 2 else "stored",
        local_date=latest["local_date"],
        age_days=age,
        source_id=latest["source_id"],
        data_type=latest["data_type"],
        unit=p["canonical_unit"],
        value=p.get("value_numeric") if p.get("value_numeric") is not None else p["value_text"],
        valid_from=p["valid_from"],
        fetched_at=p["fetched_at"],
        source_url=p["source_url"],
        raw_hash=p["raw_hash"],
        record_id=latest["record_id"],
        truncated=len(rows) >= limit,
        quality_status=quality,
        quality_note=note,
        coverage=p.get("coverage"),
    )
    result.update(classification_evidence(metric, latest))
    if metric == "SW.20":
        elapsed = now - timestamp(p["valid_from"])
        result["snapshot_age_hours"] = round(elapsed.total_seconds() / 3600, 2)
        if elapsed > dt.timedelta(hours=30):
            result["status"] = "stale"
    return result


def read_table(table, params):
    root = os.environ.get("WORLD_SUPABASE_URL", "").rstrip("/")
    key = os.environ.get("WORLD_SUPABASE_SECRET", "")
    if not re.fullmatch(r"https://[a-z0-9-]+\.supabase\.co", root) or not key:
        raise ValueError("server configuration missing")
    if table not in ("world500_records", "world500_revisions"):
        raise ValueError("unknown table")
    headers = {"apikey": key, "Accept": "application/json"}
    if not key.startswith("sb_secret_"):
        headers["Authorization"] = "Bearer " + key
    query = urllib.parse.urlencode(params)
    request = urllib.request.Request(root + "/rest/v1/" + table + "?" + query, headers=headers)
    with urllib.request.urlopen(request, timeout=20) as response:
        rows = json.load(response)
    if not isinstance(rows, list):
        raise ValueError("invalid database response")
    return rows


def fetch_records(metric, now):
    if metric not in IDS:
        raise ValueError("unknown metric")
    day = now.astimezone(JST).date()
    return read_table(
        "world500_records",
        {
            "metric_id": "eq." + metric,
            "local_date": "gte." + (day - dt.timedelta(days=30)).isoformat(),
            "and": "(local_date.lte." + day.isoformat() + ")",
            "select": "record_id,metric_id,source_id,location_id,data_type,local_date,fetched_at,payload",
            "order": "local_date.desc,fetched_at.desc,record_id.asc",
            "limit": 100,
        },
    )


HISTORY_FIELDS = (
    "record_id,metric_id,source_id,location_id,data_type,local_date,fetched_at,payload,revision"
)
HISTORY_LIMIT = 20000


def read_pages(read, table, params, order, limit=HISTORY_LIMIT):
    """Enumerate every page, fail closed at the cap; never silently truncate."""
    rows = []
    while True:
        batch = read(
            table,
            {**params, "order": order, "limit": 100, "offset": len(rows)},
        )
        if not batch:
            return rows
        rows.extend(batch)
        if len(rows) > limit:
            raise ValueError("history limit exceeded")


def history_audit(now, read=read_table):
    """Read-only migration inventory. Not a transaction-consistent DB snapshot."""
    report = {
        "checked_at": now.isoformat(),
        "scope": "all accessible dates for six classification candidates; no writes",
        "snapshot_consistent": False,
        "metrics": [],
        "issues": [],
    }
    issues = report["issues"]
    candidates = {}
    routes = manifest()
    try:
        for metric in SCIENTIFIC_KIND:
            rows = read_pages(
                read,
                "world500_records",
                {"metric_id": "eq." + metric, "select": HISTORY_FIELDS},
                "record_id.asc",
            )
            result = {"metric_id": metric, "records": len(rows), "revisions": 0}
            report["metrics"].append(result)
            if not rows:
                issues.append({"metric_id": metric, "reason": "no history"})
            seen = set()
            for row in rows:
                rid = row["record_id"]
                if rid in seen:
                    issues.append({"record_id": rid, "reason": "duplicate page record"})
                    continue
                seen.add(rid)
                problem = inspect_record(row, metric, routes[metric], now)
                if problem:
                    issues.append({"record_id": rid, "reason": problem})
                    continue
                evidence = classification_evidence(metric, row)
                status = evidence["classification_status"]
                if status not in ("aligned", "migration_required"):
                    issues.append({"record_id": rid, "reason": status})
                    continue
                candidate = evidence["candidate_record_id"]
                if candidate in candidates and candidates[candidate] != rid:
                    issues.append({"record_id": rid, "reason": "candidate ID collision"})
                candidates[candidate] = rid
                revision = row.get("revision")
                if type(revision) is not int or revision < 1:
                    issues.append({"record_id": rid, "reason": "invalid revision counter"})
                    continue
                revisions = read_pages(
                    read,
                    "world500_revisions",
                    {"record_id": "eq." + rid, "select": "record_id,revision,payload"},
                    "revision.asc",
                )
                result["revisions"] += len(revisions)
                numbers = [item["revision"] for item in revisions]
                if len(numbers) != revision - 1 or any(
                    number != index for index, number in enumerate(numbers, 1)
                ):
                    issues.append({"record_id": rid, "reason": "revision sequence mismatch"})
                for item in revisions:
                    payload = item.get("payload")
                    if not isinstance(payload, dict) or any(
                        payload.get(key) != row[key]
                        for key in (
                            "record_id",
                            "metric_id",
                            "source_id",
                            "location_id",
                            "local_date",
                            "data_type",
                        )
                    ):
                        issues.append({"record_id": rid, "reason": "revision identity mismatch"})
                if candidate != rid:
                    for table in ("world500_records", "world500_revisions"):
                        existing = read(
                            table,
                            {"record_id": "eq." + candidate, "select": "record_id", "limit": 1},
                        )
                        if existing:
                            issues.append({"record_id": rid, "reason": "target occupied: " + table})
    except Exception as exc:
        issues.append({"reason": "query or schema error: " + type(exc).__name__})
    report["candidate_count"] = len(candidates)
    report["status"] = "review_required" if issues else "preflight_clear"
    return report


ORIGIN_KP = "https://services.swpc.noaa.gov/products/noaa-planetary-k-index.json"
ORIGIN_WIND = "https://services.swpc.noaa.gov/json/rtsw/rtsw_wind_1m.json"
ORIGIN_MAG = "https://services.swpc.noaa.gov/json/rtsw/rtsw_mag_1m.json"
ORIGIN_DAILY = "https://services.swpc.noaa.gov/text/daily-solar-indices.txt"
INSTANT_FIELDS = {
    "SW.06": ("proton_speed", 0, 3000),
    "SW.07": ("proton_density", 0, 1000),
    "SW.08": ("proton_temperature", 0, 1e8),
    "SW.09": ("bt", 0, 500),
    "SW.10": ("bz_gsm", -500, 500),
}
EARLY_FIELDS = {
    "SW.21": ("proton_speed", 0, 3000, "mean"),
    "SW.22": ("proton_speed", 0, 3000, "max"),
    "SW.23": ("proton_density", 0, 1000, "mean"),
    "SW.24": ("proton_density", 0, 1000, "max"),
    "SW.25": ("proton_temperature", 0, 1e8, "mean"),
    "SW.26": ("proton_density", 0, 1000, "pressure"),
    "SW.27": ("bt", 0, 500, "mean"),
    "SW.28": ("bt", 0, 500, "max"),
    "SW.29": ("bz_gsm", -500, 500, "mean"),
    "SW.30": ("bz_gsm", -500, 500, "min"),
    "SW.31": ("by_gsm", -500, 500, "mean"),
    "SW.32": ("bz_gsm", -500, 500, "southward"),
}
DAILY_COLUMNS = {
    "SW.01": (4,),
    "SW.02": (3,),
    "SW.05": (10, 11),
    "SW.33": (5,),
    "SW.34": (6,),
    "SW.35": (9,),
    "SW.36": (10,),
    "SW.37": (11,),
    "SW.38": (12,),
    "SW.39": (13,),
    "SW.40": (14,),
    "SW.41": (15,),
}
GOES_BASE = "https://services.swpc.noaa.gov/json/goes/primary/"
GOES_PRODUCTS = {
    "goes_xray": "xrays-7-day.json",
    "goes_flare": "xray-flares-7-day.json",
    "goes_proton": "integral-protons-7-day.json",
    "goes_electron": "integral-electrons-7-day.json",
}
DST_URL = "https://wdc.kugi.kyoto-u.ac.jp/hapi/data"
TEC_BASE = "https://services.swpc.noaa.gov/products/glotec/geojson_2d_urt/"
TEC_NAME = re.compile(r"glotec_icao_\d{8}T\d{6}Z\.geojson")
ORIGIN_ROUTES = {
    "SW.11": ("noaa_plasma", ORIGIN_WIND),
    "SW.12": ("noaa_kp_series", ORIGIN_KP),
    "SW.13": ("noaa_swpc", ORIGIN_KP),
    "SW.15": ("noaa_kp_series", ORIGIN_KP),
    "SW.14": ("kyoto_dst", DST_URL),
    "SW.20": ("noaa_glotec", TEC_BASE),
    **{
        metric: (source, GOES_BASE + GOES_PRODUCTS[source])
        for metric, source in GOES_SOURCES.items()
    },
    **{
        metric: ("noaa_plasma", ORIGIN_WIND)
        if metric in ("SW.06", "SW.07", "SW.08")
        else ("noaa_mag", ORIGIN_MAG)
        for metric in INSTANT_FIELDS
    },
    **{
        metric: ("solar_plasma521", ORIGIN_WIND)
        if int(metric[3:]) <= 26
        else ("solar_mag521", ORIGIN_MAG)
        for metric in EARLY_FIELDS
    },
    **{
        metric: ("noaa_solar_daily" if int(metric[3:]) < 33 else "solar_daily521", ORIGIN_DAILY)
        for metric in DAILY_COLUMNS
    },
}


def origin_url_allowed(url):
    if url in (ORIGIN_KP, ORIGIN_WIND, ORIGIN_MAG, ORIGIN_DAILY):
        return True
    if url in {GOES_BASE + name for name in GOES_PRODUCTS.values()}:
        return True
    if url.startswith(TEC_BASE):
        return bool(TEC_NAME.fullmatch(url[len(TEC_BASE) :]))
    parsed = urllib.parse.urlsplit(url)
    if parsed._replace(query="", fragment="").geturl() != DST_URL or parsed.fragment:
        return False
    params = urllib.parse.parse_qs(parsed.query, strict_parsing=True)
    if set(params) != {"id", "parameters", "time.min", "time.max", "format"}:
        return False
    if params["id"] != ["hour_dst"] or params["parameters"] != ["dstValue"]:
        return False
    if params["format"] != ["csv"] or any(len(value) != 1 for value in params.values()):
        return False
    start, end = (timestamp(params[key][0]) for key in ("time.min", "time.max"))
    return dt.timedelta(0) < end - start <= dt.timedelta(days=31)


def origin_fetch(url):
    if not origin_url_allowed(url):
        raise ValueError("origin URL not allowed")

    class NoRedirect(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, req, fp, code, msg, headers, newurl):
            return None

    opener = urllib.request.build_opener(NoRedirect())
    is_text = url == ORIGIN_DAILY or url.startswith(DST_URL + "?")
    accept = "text/plain" if is_text else "application/json"
    request = urllib.request.Request(url, headers={"Accept": accept})
    with opener.open(request, timeout=25) as response:
        raw = response.read(15_000_001)
    if not raw or len(raw) > 15_000_000:
        raise ValueError("invalid origin response size")
    data = raw.decode("utf-8-sig") if is_text else json.loads(raw)
    return data, hashlib.sha256(raw).hexdigest()


def origin_time(value):
    parsed = dt.datetime.fromisoformat(value.replace("Z", "+00:00"))
    return parsed.replace(tzinfo=UTC) if parsed.tzinfo is None else parsed.astimezone(UTC)


def bounded(value, lo, hi):
    numeric = not isinstance(value, bool) and isinstance(value, (int, float))
    return numeric and math.isfinite(value) and lo <= value <= hi


def kp_origin(data):
    """Independent parser; do not call the production collection adapter."""
    if not isinstance(data, list) or not data:
        raise ValueError("empty Kp product")
    if isinstance(data[0], list):
        header = data[0]
        if len(set(header)) != len(header) or not {"time_tag", "Kp"} <= set(header):
            raise ValueError("Kp header")
        if any(not isinstance(item, list) or len(item) != len(header) for item in data[1:]):
            raise ValueError("Kp row shape")
        data = [dict(zip(header, item)) for item in data[1:]]
    values = {}
    for item in data:
        t = origin_time(item["time_tag"])
        value = item.get("Kp", item.get("kp_index"))
        if isinstance(value, bool):
            raise ValueError("Kp boolean")
        value = float(value)
        if (
            not bounded(value, 0, 9)
            or t.hour % 3
            or t.minute
            or t.second
            or t.microsecond
            or t in values
        ):
            raise ValueError("invalid or duplicate Kp interval")
        values[t] = value
    return values


def daily_origin(metric, row, data):
    if not isinstance(data, str):
        raise ValueError("daily product type")
    required = ("Daily Solar Data", "Sunspot", "10.7cm")
    if metric >= "SW.33":
        required += ("Optical",)
    if not all(word in data for word in required):
        raise ValueError("daily header mismatch")
    day = date_of(row["local_date"])
    p = row["payload"]
    start = dt.datetime.combine(day, dt.time(), UTC)
    end = start + dt.timedelta(days=1)
    if timestamp(p["valid_from"]) != start or timestamp(p["valid_to"]) != end:
        raise ValueError("daily window mismatch")
    if start + dt.timedelta(days=1) > timestamp(p["fetched_at"]):
        raise ValueError("daily product not complete")
    matches = []
    for line in data.splitlines():
        if not re.match(r"^\s*\d{4}\s+\d{1,2}\s+\d{1,2}\s+", line):
            continue
        cols = line.split()
        if len(cols) != 16:
            raise ValueError("daily column mismatch")
        if dt.date(*map(int, cols[:3])) == day:
            matches.append(cols)
    if not matches:
        return None
    if len(matches) != 1:
        raise ValueError("duplicate daily date")
    values = [int(matches[0][index]) for index in DAILY_COLUMNS[metric]]
    if any(value < 0 for value in values):
        return None
    total = sum(values)
    if total > (5000 if metric < "SW.33" else 100000):
        raise ValueError("daily range")
    return total, 1


def early_origin(metric, row, data):
    p = row["payload"]
    day = date_of(row["local_date"])
    start = dt.datetime.combine(day, dt.time(), JST).astimezone(UTC)
    end = start + dt.timedelta(hours=6)
    if timestamp(p["valid_from"]) != start or timestamp(p["valid_to"]) != end:
        raise ValueError("early window mismatch")
    if end > timestamp(p["fetched_at"]):
        raise ValueError("early window not complete")
    if not isinstance(data, list) or not data:
        raise ValueError("empty wind product")
    field, lo, hi, operation = EARLY_FIELDS[metric]
    samples = {}
    spacecraft = set()
    seen = set()
    for item in data:
        if item.get("active") is not True:
            continue
        t = origin_time(item["time_tag"])
        if not start <= t < end or t.second or t.microsecond:
            continue
        if t in seen:
            raise ValueError("duplicate active minute")
        seen.add(t)
        value = item.get(field)
        if not bounded(value, lo, hi):
            continue
        if operation == "pressure":
            speed = item.get("proton_speed")
            if not bounded(speed, 0, 3000):
                continue
            value = 1.67262192369e-27 * (value * 1e6) * (speed * 1e3) ** 2 * 1e9
        samples[t] = value
        spacecraft.add(str(item.get("source", "unknown")))
    coverage = p.get("coverage") or {}
    if coverage.get("expected_samples") != 360 or coverage.get("complete_time_window") is not True:
        raise ValueError("invalid stored coverage")
    expected = coverage.get("valid_samples")
    if type(expected) is not int or not 324 <= expected <= 360:
        raise ValueError("invalid stored sample count")
    if len(samples) != expected or sorted(spacecraft) != (p.get("extra") or {}).get("spacecraft"):
        return None
    values = list(samples.values())
    if operation == "max":
        calculated = max(values)
    elif operation == "min":
        calculated = min(values)
    elif operation == "southward":
        calculated = 100 * sum(value < 0 for value in values) / len(values)
    else:
        calculated = math.fsum(values) / len(values)
    return calculated, len(samples)


def source_url_for(metric, row):
    source, url = ORIGIN_ROUTES[metric]
    actual = row["payload"].get("source_url")
    if row["source_id"] != source or not isinstance(actual, str):
        return None
    if metric in ("SW.14", "SW.20"):
        if actual.startswith(url) and origin_url_allowed(actual):
            return actual
        return None
    return url if actual == url else None


def goes_origin(metric, row, data, evidence=None):
    if not isinstance(data, list) or not data:
        raise ValueError("empty GOES product")
    evidence = {} if evidence is None else evidence
    p = row["payload"]
    extra = p.get("extra") or {}
    coverage = p.get("coverage") or {}
    start, end = timestamp(coverage["from"]), timestamp(coverage["through"])
    cutoff = timestamp(p["fetched_at"])
    day = date_of(row["local_date"])
    count = coverage.get("samples")
    if type(count) is not int or count < 1:
        raise ValueError("GOES coverage count")
    if not start <= end <= cutoff or any(t.astimezone(JST).date() != day for t in (start, end)):
        raise ValueError("GOES coverage timestamps")
    source = row["source_id"]
    channels = {
        "goes_xray": {"0.1-0.8nm"},
        "goes_proton": {">=10mev", ">10mev"},
        "goes_electron": {">=2mev", ">2mev"},
    }
    if source != "goes_flare" and extra.get("channel") not in channels[source]:
        raise ValueError("GOES channel evidence")
    points = []
    for item in data:
        if source == "goes_flare":
            label = item.get("max_class")
            stamp = item.get("max_time")
            match = re.fullmatch(r"([ABCMX])(\d+(?:\.\d+)?)", str(label).strip())
            if not match or not stamp:
                continue
            exponent = {"A": -8, "B": -7, "C": -6, "M": -5, "X": -4}[match[1]]
            value = float(match[2]) * 10.0**exponent
        else:
            energy = re.sub(r"\s+", "", str(item.get("energy")).lower())
            energy = energy.replace("≥", ">=").replace("–", "-")
            stamp = item.get("time_tag")
            flux = item.get("flux")
            if energy not in channels[source] or flux is None or not stamp:
                continue
            if isinstance(flux, bool):
                raise ValueError("GOES boolean flux")
            value, label = float(flux), None
        if not bounded(value, 0, 1e12):
            continue
        t = origin_time(stamp)
        if t.astimezone(JST).date() == day and t <= cutoff:
            points.append((t, value, label, item.get("satellite")))
    # Compare the saved coverage, not samples newly published outside it.
    # An identical count and endpoints do not prove every original sample is identical.
    in_window = [point for point in points if start <= point[0] <= end]
    times = {point[0] for point in in_window}
    evidence.update(
        saved_sample_count=count,
        origin_sample_count=len(times),
        outside_saved_window=len({point[0] for point in points if not start <= point[0] <= end}),
        saved_window_from=start.isoformat(),
        saved_window_through=end.isoformat(),
        origin_window_from=min(times).isoformat() if times else None,
        origin_window_through=max(times).isoformat() if times else None,
        sample_identity_evidence="saved window, count, peak time and satellite; not raw replay",
    )
    if not times or len(times) != count or min(times) != start or max(times) != end:
        evidence["comparison_reason"] = "saved window coverage mismatch"
        return None
    maximum = max(point[1] for point in in_window)
    peak_time = timestamp(extra["peak_time"])
    peaks = [
        point
        for point in in_window
        if point[1] == maximum
        and point[0] == peak_time
        and point[3] == extra.get("satellite_at_peak")
    ]
    if not peaks:
        evidence["comparison_reason"] = "saved peak time or satellite mismatch"
        return None
    if metric == "SW.04":
        labels = {point[2] for point in peaks}
        if len(labels) != 1:
            raise ValueError("ambiguous flare label")
        value = labels.pop()
    elif metric == "SW.16":
        value = "S" + str(sum(maximum >= limit for limit in (10, 100, 1000, 10000, 100000)))
    elif metric == "SW.17":
        value = "R" + str(sum(maximum >= limit for limit in (1e-5, 5e-5, 1e-4, 1e-3, 2e-3)))
    else:
        value = maximum
    return value, len(times)


def dst_origin(row, data):
    if not isinstance(data, str):
        raise ValueError("DST CSV required")
    p = row["payload"]
    cutoff = timestamp(p["fetched_at"])
    day = date_of(row["local_date"])
    query = urllib.parse.parse_qs(urllib.parse.urlsplit(p["source_url"]).query)
    start, end = (timestamp(query[key][0]) for key in ("time.min", "time.max"))
    if end > cutoff:
        raise ValueError("DST query later than collection")
    values = {}
    for cols in csv.reader(io.StringIO(data)):
        if not cols or cols[0].startswith("#"):
            continue
        if len(cols) != 2:
            raise ValueError("DST CSV schema")
        t = timestamp(cols[0])
        if t.astimezone(JST).date() != day or t > cutoff:
            continue
        # WDC Kyoto hourly Dst is centered at HH:29:30, not HH:00:00.
        if not start <= t < end or (t.minute, t.second, t.microsecond) != (29, 30, 0):
            raise ValueError("DST sample timestamp")
        if cols[1].strip().lower() in ("", "-", "--", "na", "n/a", "*", "***", "欠測"):
            continue
        value = float(cols[1])
        if value == 99999:
            continue
        if not bounded(value, -3000, 2000) or t in values:
            raise ValueError("invalid or duplicate DST hour")
        values[t] = value
    coverage = p.get("coverage") or {}
    if coverage.get("expected_samples") != 24 or not 1 <= len(values) <= 24:
        return None
    if len(values) != coverage.get("samples"):
        return None
    if coverage.get("complete_time_window") is not (len(values) == 24):
        raise ValueError("DST coverage mismatch")
    return min(values.values()), len(values)


def tec_origin(row, data):
    p = row["payload"]
    extra = p.get("extra") or {}
    name = p["source_url"][len(TEC_BASE) :]
    stamp = dt.datetime.strptime(name, "glotec_icao_%Y%m%dT%H%M%SZ.geojson").replace(tzinfo=UTC)
    if (
        origin_time(data["time_tag"]) != stamp
        or timestamp(p["valid_from"]) != stamp
        or timestamp(p["valid_to"]) != stamp
        or timestamp(extra["analysis_time_utc"]) != stamp
        or stamp.astimezone(JST).date().isoformat() != row["local_date"]
        or stamp > timestamp(p["fetched_at"])
        or row["location_id"] != "glotec:33.75,137.5"
        or data.get("type") != "FeatureCollection"
    ):
        raise ValueError("TEC grid or timestamp mismatch")
    features = data.get("features", [])
    if len(features) != 5184:
        raise ValueError("TEC grid size")
    matches = [
        item
        for item in features
        if item.get("geometry", {}).get("type") == "Point"
        and item["geometry"].get("coordinates") == [137.5, 33.75]
    ]
    if len(matches) != 1:
        raise ValueError("TEC representative point missing or duplicated")
    props = matches[0]["properties"]
    flag = props.get("quality_flag")
    value = props.get("tec")
    if not bounded(value, 0, 1000) or type(flag) is not int or not 0 <= flag <= 5:
        raise ValueError("invalid TEC sample")
    if flag != extra.get("quality_flag"):
        return None
    return value, 1


def compare_origin(metric, row, data, digest):
    p = row["payload"]
    extra = p.get("extra") or {}
    stored = p.get("value_numeric")
    if stored is None:
        stored = p.get("value_text")
    result = {
        "metric_id": metric,
        "record_id": row["record_id"],
        "local_date": row["local_date"],
        "stored_value": stored,
        "original_hash_matches": digest == p.get("raw_hash"),
        "current_origin_hash": digest,
    }
    if source_url_for(metric, row) is None:
        return {**result, "status": "source_mismatch"}
    if metric in GOES_SOURCES or metric in ("SW.14", "SW.20"):
        if metric in GOES_SOURCES:
            computed = goes_origin(metric, row, data, result)
        elif metric == "SW.14":
            computed = dst_origin(row, data)
        else:
            computed = tec_origin(row, data)
        if computed is None:
            return {**result, "status": "origin_unavailable_or_changed"}
        calculated, result["matched_samples"] = computed
    elif metric in DAILY_COLUMNS or metric in EARLY_FIELDS:
        computed = (
            daily_origin(metric, row, data)
            if metric in DAILY_COLUMNS
            else early_origin(metric, row, data)
        )
        if computed is None:
            return {**result, "status": "origin_unavailable_or_changed"}
        calculated, result["matched_samples"] = computed
        if metric in EARLY_FIELDS:
            result["sample_identity_evidence"] = "window, count, spacecraft; not stored minute list"
    elif metric == "SW.11" or metric in INSTANT_FIELDS:
        if not isinstance(data, list) or not data:
            raise ValueError("empty wind product")
        t = timestamp(extra["sample_time"])
        if not isinstance(extra.get("spacecraft"), str) or not extra["spacecraft"]:
            raise ValueError("missing spacecraft identity")
        matched = [
            item
            for item in data
            if item.get("active") is True
            and origin_time(item["time_tag"]) == t
            and item.get("source") == extra.get("spacecraft")
        ]
        if not matched:
            return {**result, "status": "origin_unavailable"}
        if len(matched) != 1:
            raise ValueError("duplicate wind sample")
        sample = matched[0]
        cutoff = timestamp(p["fetched_at"])
        if t.astimezone(JST).date().isoformat() != row["local_date"] or t > cutoff:
            raise ValueError("wind sample date mismatch")
        if metric == "SW.11":
            density, speed = sample.get("proton_density"), sample.get("proton_speed")
            if not bounded(density, 0, 1000) or not bounded(speed, 0, 3000):
                raise ValueError("invalid wind sample")
            calculated = 1.67262192369e-27 * (density * 1e6) * (speed * 1e3) ** 2 * 1e9
        else:
            field, lo, hi = INSTANT_FIELDS[metric]
            calculated = sample.get(field)
            if not bounded(calculated, lo, hi):
                raise ValueError("invalid wind sample")
        result["matched_samples"] = 1
    else:
        values = kp_origin(data)
        saved = extra.get("interval_start_values" if metric == "SW.13" else "samples")
        if not isinstance(saved, dict) or not 1 <= len(saved) <= 8:
            raise ValueError("missing stored Kp interval evidence")
        intervals = {timestamp(key): val for key, val in saved.items()}
        cutoff = timestamp(p["fetched_at"])
        coverage = p.get("coverage") or {}
        if (
            len(intervals) != len(saved)
            or coverage.get("intervals") != len(intervals)
            or coverage.get("expected") != 8
        ):
            raise ValueError("Kp coverage mismatch")
        for t, value in intervals.items():
            if (
                not bounded(value, 0, 9)
                or t.astimezone(JST).date().isoformat() != row["local_date"]
                or t + dt.timedelta(hours=3) > cutoff
                or t.hour % 3
                or t.minute
                or t.second
                or t.microsecond
            ):
                raise ValueError("invalid stored interval")
        if not intervals.keys() <= values.keys():
            return {**result, "status": "origin_unavailable"}
        eligible = {
            t
            for t in values
            if t.astimezone(JST).date().isoformat() == row["local_date"]
            and t + dt.timedelta(hours=3) <= cutoff
        }
        if eligible != intervals.keys():
            return {**result, "status": "origin_changed_or_mismatch"}
        if metric == "SW.12" and timestamp(extra["latest_interval"]) != max(intervals):
            raise ValueError("latest interval mismatch")
        same_values = all(
            math.isclose(v, values[t], rel_tol=0, abs_tol=1e-9) for t, v in intervals.items()
        )
        if not same_values:
            return {**result, "status": "origin_changed_or_mismatch"}
        selected = [values[t] for t in intervals]
        if metric == "SW.12":
            calculated = values[max(intervals)]
        elif metric == "SW.13":
            calculated = max(selected)
        else:
            calculated = max(0, min(5, math.floor(max(selected)) - 4))
        result["matched_samples"] = len(intervals)
    stored = result["stored_value"]
    if isinstance(calculated, str):
        result["recalculated"] = calculated
        result["status"] = "matched" if stored == calculated else "value_mismatch"
        return result
    if isinstance(stored, bool) or not isinstance(stored, (int, float)):
        raise ValueError("missing numeric stored value")
    result["recalculated"] = calculated
    # Legacy instantaneous collectors round to six decimal places; early windows to ten.
    tolerance = 5.00001e-7 if metric == "SW.11" or metric in INSTANT_FIELDS else 1e-9
    if metric in GOES_SOURCES:
        tolerance = 1e-15
    equal = math.isclose(stored, calculated, rel_tol=0, abs_tol=tolerance)
    result["status"] = "matched" if equal else "value_mismatch"
    return result


def origin_audit(now, fetch=fetch_records, origin=origin_fetch):
    """Compare current public samples; do not claim the original bytes are archived."""
    results = []
    cache = {}
    routes = manifest()
    for metric in IDS:
        try:
            rows = fetch(metric, now)
            if not rows:
                results.append({"metric_id": metric, "status": "missing_record"})
                continue
            problem = inspect_record(rows[0], metric, routes[metric], now)
            if problem:
                results.append({"metric_id": metric, "status": "invalid_record", "reason": problem})
                continue
            url = source_url_for(metric, rows[0])
            if url is None:
                results.append({"metric_id": metric, "status": "source_mismatch"})
                continue
            if url not in cache:
                cache[url] = origin(url)
            result = compare_origin(metric, rows[0], *cache[url])
        except Exception as exc:
            result = {
                "metric_id": metric,
                "status": "review_required",
                "reason": type(exc).__name__,
            }
        results.append(result)
    return {
        "checked_at": now.isoformat(),
        "scope": "current public source sample comparison, not full original-byte replay",
        "matched": sum(result["status"] == "matched" for result in results),
        "total": len(ORIGIN_ROUTES),
        "metrics": results,
    }


def audit(now, fetch=fetch_records):
    routes = manifest()
    results = []
    for metric in IDS:
        try:
            result = assess(metric, fetch(metric, now), routes[metric], now)
        except Exception as exc:
            # Do not include request URLs, headers or secrets in error output.
            result = {"metric_id": metric, "status": "query_error", "reason": type(exc).__name__}
        results.append(result)
    counts = {
        status: sum(row["status"] == status for row in results)
        for status in ("stored", "stale", "missing", "invalid", "query_error")
    }
    return {
        "checked_at": now.isoformat(),
        "scope": "latest stored record per SW metric; 30-day window; not raw-source revalidation",
        "counts": counts,
        "quality_counts": {
            status: sum(row.get("quality_status") == status for row in results)
            for status in ("partial", "provisional", "not_flagged", "unknown")
        },
        "classification_counts": {
            status: sum(row.get("classification_status") == status for row in results)
            for status in (
                "migration_required",
                "aligned",
                "identity_review_required",
                "source_review_required",
                "not_reviewed",
            )
        },
        "metrics": results,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", default="space-weather-audit.json")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--history-only", action="store_true")
    mode.add_argument("--origin-only", action="store_true")
    args = parser.parse_args()
    if args.origin_only:
        report = origin_audit(dt.datetime.now(UTC))
        Path(args.output).write_text(
            json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8"
        )
        print(json.dumps(report, ensure_ascii=False))
        if report["matched"] != report["total"]:
            raise SystemExit(1)
        return
    if args.history_only:
        report = history_audit(dt.datetime.now(UTC))
        Path(args.output).write_text(
            json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8"
        )
        print(json.dumps(report, ensure_ascii=False))
        if report["status"] != "preflight_clear":
            raise SystemExit(1)
        return
    report = audit(dt.datetime.now(UTC))
    Path(args.output).write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(report["counts"], ensure_ascii=False))
    print("quality caveats:", json.dumps(report["quality_counts"], ensure_ascii=False))
    print("classification:", json.dumps(report["classification_counts"], ensure_ascii=False))
    for row in report["metrics"]:
        print(
            row["metric_id"],
            row["status"],
            row.get("local_date", ""),
            row.get("quality_status", ""),
            row.get("scientific_kind", ""),
            row.get("classification_status", ""),
            row.get("reason", ""),
        )
    if report["counts"]["stored"] != len(IDS):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
