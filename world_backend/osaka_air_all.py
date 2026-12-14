"""Osaka official status circles -> daily report -> independently stored observation series.
No model substitution. Catalog membership is read from the official HTML at every run.
"""

import argparse, collections, datetime as dt, hashlib, json, math, os, re, statistics, time, unicodedata, urllib.parse, urllib.request
from pathlib import Path
from bs4 import BeautifulSoup
import collect as c
from nexus_catalog import load_catalog
from nexus_readback import ingest_verified

SOURCE = "osaka_air_all_obs"
VERSION = "osaka-air-all-p2"
STATUS = "https://taiki.kankyo.pref.osaka.jp/status/"
DAILY = "https://taiki.kankyo.pref.osaka.jp/report/dayreport_item/"
CAT = json.loads(Path(__file__).with_name("osaka_air_catalog.json").read_text())
SPECS = CAT["parameters"]
CODES = list(SPECS)
c.DOC[SOURCE] = STATUS
c.ATTR[SOURCE] = "大阪府の大気情報・各所管測定局（速報）"
DIRECTIONS = "N NNE NE ENE E ESE SE SSE S SSW SW WSW W WNW NW NNW CALM".split()
CANONICAL_METRICS = {item["id"]: item for item in load_catalog()["metrics"]}
MISSING_QUALITY = {
    "": "未受信",
    "****": "保守等",
    "-": "未設置・停電等",
    "—": "未設置・停電等",
    "－": "未設置・停電等",
    "8888": "データ無し",
    "9999": "機器メンテナンス等",
}
MISSING = set(MISSING_QUALITY)
WIND_UNDETERMINED = "17"


def norm(x):
    return re.sub(r"\s+", "", unicodedata.normalize("NFKC", str(x)))


def validate_metric_mappings(spec, catalog=CANONICAL_METRICS):
    """Reject orphan metric IDs and source/canonical unit mismatches."""
    missing = [metric for metric in spec["metrics"] if metric not in catalog]
    if missing:
        raise ValueError("metric IDs absent from canonical catalog: " + ",".join(missing))
    mismatched = [
        f"{metric}:{spec['unit']}!={catalog[metric]['unit']}"
        for metric in spec["metrics"]
        if spec["unit"] != catalog[metric]["unit"]
    ]
    if mismatched:
        raise ValueError("canonical unit mismatch: " + ",".join(mismatched))
    return tuple(spec["metrics"])


def key(owner, name):
    n = norm(name)
    n = {"吹田市北千里": "吹田市北千里局", "緑ヶ丘小学校": "緑ケ丘小学校"}.get(n, n)
    return norm(owner) + ":" + n


IDENT = {key(x["owner"], x["name"]): x for x in CAT["station_identities"]}


def local_station(owner, name, typ):
    k = key(owner, name)
    a = IDENT.get(k, {})
    region = a.get("region") or (owner if owner != "大阪府" else "所在地未照合")
    return dict(id=k, owner=owner, name=name, type=typ, region=region)


def table_rows(table):
    # Expand rowspans/colspans, respecting table boundaries. Reject malformed spans.
    pending = {}
    out = []
    for tr in table.find_all("tr"):
        if tr.find_parent("table") is not table:
            continue
        row = {}
        next_pending = {}
        for i, (v, n) in pending.items():
            row[i] = v
            if n > 1:
                next_pending[i] = (v, n - 1)
        i = 0
        for cell in tr.find_all(["td", "th"], recursive=False):
            while i in row:
                i += 1
            v = norm(cell.get_text(" ", strip=True))
            w = int(cell.get("colspan", 1))
            h = int(cell.get("rowspan", 1))
            if not 1 <= w <= 60 or not 1 <= h <= 150:
                raise ValueError("unexpected table span")
            for j in range(i, i + w):
                if j in row:
                    raise ValueError("overlapping table span")
                row[j] = v
                if h > 1:
                    next_pending[j] = (v, h - 1)
            i += w
        pending = next_pending
        if row:
            out.append([row.get(j, "") for j in range(max(row) + 1)])
    return out


def parse_status(raw, audit=None):
    soup = BeautifulSoup(raw, "html.parser")
    tables = []
    for t in soup.find_all("table"):
        rs = table_rows(t)
        for i, r in enumerate(rs):
            if (
                len(r) >= 21
                and r[-18:] == [norm(x) for x in CODES]
                and r[-21:-18] == ["所管", "測定局名", "種別"]
            ):
                tables.append(rs[i + 1 :])
                break
    if len(tables) != 1:
        raise ValueError("official status header not unique")
    stations = []
    seen = set()
    total = None
    owner = None
    for r in tables[0]:
        if len(r) >= 19 and "合計" in r[:-18] and all(re.fullmatch(r"\d+", x) for x in r[-18:]):
            total = [int(x) for x in r[-18:]]
            continue
        if len(r) < 20 or r[-19] not in ("一般", "自排"):
            continue
        prefix = r[:-18]
        typ = prefix[-1]
        name = prefix[-2]
        if len(prefix) == 3 and prefix[0]:
            owner = prefix[0]
        elif len(prefix) not in (2, 3):
            raise ValueError("status identity columns")
        if not owner or not name or not all(x in ("", "○", "〇", "◯") for x in r[-18:]):
            raise ValueError("status flags/owner unexpected " + str(prefix))
        st = local_station(owner, name, typ)
        st["parameters"] = [x for x, v in zip(CODES, r[-18:]) if v != ""]
        if st["id"] in seen:
            raise ValueError("duplicate status station " + st["id"])
        seen.add(st["id"])
        stations.append(st)
    if not stations or total is None:
        raise ValueError("status rows/official totals absent")
    counts = [sum(p in st["parameters"] for st in stations) for p in CODES]
    # The source HTML retrieved on 2026-12-08 12:58 JST independently contains
    # SPM 84 circles vs footer 85, TEMP 26 vs footer 28. Circles determine eligibility.
    # Never manufacture stations or waive other discrepancies.
    known = {"SPM": (84, 85), "TEMP": (26, 28)}
    differences = {
        code: (actual, printed)
        for code, actual, printed in zip(CODES, counts, total)
        if actual != printed
    }
    unexpected = {code: pair for code, pair in differences.items() if known.get(code) != pair}
    if unexpected:
        raise ValueError("unexpected status circles/footer discrepancy: " + str(unexpected))
    if audit is not None:
        audit.update(
            official_totals=dict(zip(CODES, total)),
            circle_counts=dict(zip(CODES, counts)),
            known_discrepancies={
                code: {"circles": pair[0], "official_total": pair[1]}
                for code, pair in differences.items()
            },
        )
    if any(n <= 0 for n in counts):
        raise ValueError("unexpected zero measurement category")
    return stations, dict(zip(CODES, counts))


def parse_daily(raw, day, spec, stations):
    soup = BeautifulSoup(raw, "html.parser")
    dates = {norm(x.get("value", "")) for x in soup.select('input[name="day"],input#day')}
    expected = {
        day.isoformat(),
        day.strftime("%Y年%m月%d日"),
        f"{day.year}年{day.month}月{day.day}日",
        day.strftime("%Y/%m/%d"),
    }
    if not dates & expected:
        raise ValueError("date mismatch")
    sel = soup.select_one('select[name="itemSelect"],select#itemSelect')
    opt = (sel.select_one("option[selected]") or sel.select_one("option")) if sel else None
    # label and raw units independently checked; do not infer from numeric selector alone.
    if not opt or opt.get("value") != str(spec["index"]):
        raise ValueError("item selector mismatch")
    label = norm(opt.get_text())
    unit = norm(spec["raw_unit"])
    label = label.replace("μ", "μ")
    if norm(spec["label"]) not in label or not label.endswith("(" + unit + ")"):
        raise ValueError("item/unit mismatch " + label)
    # avoid accepting e.g. 非メタン when メタン requested
    if spec["code"] == "CH4" and "非メタン" in label:
        raise ValueError("methane label mismatch")
    hours = [f"{i}時" for i in range(1, 25)]
    candidate = []
    for t in soup.find_all("table"):
        rr = table_rows(t)
        for i, r in enumerate(rr):
            if len(r) >= 27 and r[0:3] == ["地域", "測定局名", "種別"] and r[3:27] == hours:
                candidate.append(rr[i + 1 :])
                break
    if len(candidate) != 1:
        raise ValueError("hourly header not unique")
    allowed = {x["id"]: x for x in stations}
    res = {}
    errors = []
    owner = None
    for r in candidate[0]:
        if len(r) < 26:
            continue
        if len(r) >= 27 and r[2] in ("般", "自", "一般", "自排"):
            owner = r[0] or owner
            name = r[1]
            typ = r[2]
            rawvals = r[3:27]
        elif r[1] in ("般", "自", "一般", "自排"):
            name = r[0]
            typ = r[1]
            rawvals = r[2:26]
        else:
            continue
        k = key(owner or "", name)
        if k not in allowed:
            continue  # never turn a non-circle row into eligible series
        st = allowed[k]
        if ("自排" if typ in ("自", "自排") else "一般") != st["type"] or k in res:
            raise ValueError("station identity duplicate/type mismatch " + k)
        vals = []
        quality = []
        source_cells = list(rawvals)
        for s in rawvals:
            if s in MISSING:
                vals.append(None)
                quality.append(MISSING_QUALITY[s])
                continue
            if spec["code"] == "WD":
                if s == WIND_UNDETERMINED:
                    vals.append(None)
                    quality.append("風弱く風向不明")
                    continue
                if s not in DIRECTIONS:
                    raise ValueError("unknown direction " + s)
                vals.append(s)
                quality.append("速報")
                continue
            if not re.fullmatch(r"[+-]?\d+(?:\.\d+)?", s):
                raise ValueError("unexpected cell " + s)
            n = float(s)
            if not math.isfinite(n) or abs(n) > 10000000:
                raise ValueError("range")
            vals.append(n)
            quality.append("速報")
        res[k] = (vals, quality, source_cells)
    return res


def aggregate(vals, method):
    good = [v for v in vals if v is not None]
    if not good:
        return None
    if method == "sum":
        return round(sum(good), 6)
    if method == "mode":
        a = collections.Counter(good)
        return " / ".join(sorted(x for x, n in a.items() if n == max(a.values())))
    return round(statistics.mean(good), 6)


def records(day, st, spec, data, now, digest, url, status_hash):
    validate_metric_mappings(spec)
    a, _ = c.span(day)
    if data is None:
        raw, quality, source_cells = (
            [None] * 24,
            ["日報に局行なし"] * 24,
            [None] * 24,
        )
    elif len(data) == 3:
        raw, quality, source_cells = data
    else:
        raw, quality = data
        source_cells = list(raw)
    raw = list(raw)
    quality = list(quality)
    source_cells = list(source_cells)
    values = []
    for i, v in enumerate(raw):
        if v is not None and a + dt.timedelta(hours=i + 1) > now:
            raise ValueError("future observation " + st["id"])
        if v is None:
            values.append(None)
            continue
        if spec["code"] == "WD":
            values.append(v)
            continue
        v2 = v * spec["scale"]
        valid = (
            (v2 >= 0 or spec["code"] == "TEMP")
            and (spec["code"] != "HUM" or v2 <= 100)
            and (spec["code"] != "TEMP" or -60 <= v2 <= 70)
            and (spec["code"] != "WS" or v2 <= 150)
        )
        values.append(round(v2, 6) if valid else None)
        if not valid:
            quality[i] = "範囲外・原値保持、集計除外"
    good = [i for i, x in enumerate(values) if x is not None]
    n = len(good)
    last = good[-1] if good else None
    agg = aggregate(values, spec["aggregation"])
    complete = n == 24
    loc = {
        "id": "osaka-air-all:" + st["id"],
        "name": st["name"] + "（" + st["type"] + "局）",
        "kind": "station",
        "region": st["region"],
        "owner": st["owner"],
        "station_type": st["type"],
        "timezone": "Asia/Tokyo",
        "station_key": st["id"],
    }
    extra = {
        "parameter_code": spec["code"],
        "source_variable": spec["code"],
        "station_key": st["id"],
        "station_catalog": {
            "owner": st["owner"],
            "region": st["region"],
            "name": st["name"],
            "type": st["type"],
            "status_circle": True,
        },
        "status_catalog_hash": status_hash,
        "status_url": STATUS,
        "raw_unit": spec["raw_unit"],
        "hourly_raw_values": raw,
        "source_cell_tokens": source_cells,
        "hourly_quality": quality,
        "hourly_values": values,
        "hourly_start_jst": day.isoformat() + "T00:00",
        "hourly_time_convention": "interval_end_1_to_24_JST",
        "latest_end": c.iso(a + dt.timedelta(hours=last + 1)) if last is not None else None,
        "latest_value": values[last] if last is not None else None,
        "latest_raw": raw[last] if last is not None else None,
        "aggregation": spec["aggregation"],
        "formula": "valid hourly "
        + spec["aggregation"]
        + "; full day only when 24 valid intervals",
        "conversion_factor": spec["scale"],
        "conversion_reference": "25°C / 101325 Pa ideal gas reference"
        if spec["code"] in ("SO2", "NO2", "CO")
        else "provider reporting scale",
        "published_at_unknown": True,
        "value_available": bool(n),
    }
    if spec["code"] == "SO2":
        extra.update(hourly_raw_ppb=raw, latest_ppb=raw[last] if last is not None else None)
    out = []
    for metric in spec["metrics"]:
        # partial results displayed from hourly samples, never saved as a complete daily aggregate.
        value = (
            agg if complete and agg is not None else "日平均未確定" if n else "測定対象・有効値なし"
        )
        r = c.record(
            SOURCE,
            metric,
            day,
            "OBS",
            value,
            spec["unit"],
            now,
            digest,
            url,
            loc,
            "公式○局・速報（確定値でない）" if n else "公式○局・欠測／未受信、数値なし",
            coverage={"valid_hours": n, "expected": 24, "complete_time_window": complete},
            extra=extra,
            raw=raw,
        )
        r["adapter_version"] = VERSION
        out.append(r)
    return out


def fetch(url):
    if not (url == STATUS or url.startswith(DAILY + "?")):
        raise ValueError("allowlist")
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "StudyPortal Osaka air observations noncommercial",
            "Accept": "text/html",
        },
    )
    with c.OPENER.open(req, timeout=25) as r:
        data = r.read(3_000_001)
        if r.status != 200 or len(data) > 3_000_000:
            raise ValueError("HTTP/size")
    return data


def evidence(folder, label, raw, url, now):
    digest = hashlib.sha256(raw).hexdigest()
    p = folder / (label + "_" + digest[:16])
    p.with_suffix(".html").write_bytes(raw)
    p.with_suffix(".meta.json").write_text(
        json.dumps(
            {"source_url": url, "fetched_at": c.iso(now), "sha256": digest}, ensure_ascii=False
        )
    )
    return digest


def summarize_quality(rows):
    """Separate verified record existence, valid hours and complete daily values."""
    result = {}
    for row in rows:
        item = result.setdefault(
            row["metric_id"],
            {"rows": 0, "valid_series": 0, "complete_days": 0, "missing_series": 0},
        )
        item["rows"] += 1
        if row["extra"]["value_available"]:
            item["valid_series"] += 1
            if row["coverage"]["complete_time_window"]:
                item["complete_days"] += 1
        else:
            item["missing_series"] += 1
    return result


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--mode", choices=["probe", "collect"], default="probe")
    p.add_argument("--days", type=int, default=2)
    p.add_argument("--raw-dir", default="osaka_air_raw")
    a = p.parse_args()
    if not 1 <= a.days <= 7:
        p.error("days 1..7")
    if a.mode == "collect" and os.getenv("WORLD_OSAKA_AIR_ALL_ENABLED") != "true":
        p.error("WORLD_OSAKA_AIR_ALL_ENABLED=true required")
    folder = Path(a.raw_dir)
    folder.mkdir(exist_ok=True, parents=True)
    start = dt.datetime.now(c.UTC)
    today = start.astimezone(c.JST).date()
    errors = []
    rows = []
    raw = fetch(STATUS)
    status_hash = evidence(folder, "status", raw, STATUS, dt.datetime.now(c.UTC))
    status_audit = {}
    stations, counts = parse_status(raw, status_audit)
    for code, diff in status_audit["known_discrepancies"].items():
        print(
            f"::warning::Official status {code}: {diff['circles']} marked stations vs footer {diff['official_total']}; collecting marked stations only; missing identities not inferred"
        )
    (folder / "station_catalog_verified.json").write_text(
        json.dumps(
            {
                "stations": stations,
                "counts": counts,
                "source_url": STATUS,
                "status_hash": status_hash,
                "status_audit": status_audit,
            },
            ensure_ascii=False,
            indent=2,
        )
    )
    print(
        "official circles:",
        counts,
        "total",
        sum(counts.values()),
        "footer total",
        sum(status_audit["official_totals"].values()),
    )
    for i in range(a.days):
        day = today - dt.timedelta(days=i)
        for code, spec in SPECS.items():
            eligible = [x for x in stations if code in x["parameters"]]
            url = (
                DAILY
                + "?"
                + urllib.parse.urlencode(
                    {"day": day.strftime("%Y年%m月%d日"), "itemSelect": spec["index"]}
                )
            )
            try:
                raw = fetch(url)
                now = dt.datetime.now(c.UTC)
                digest = evidence(folder, day.isoformat() + "_" + code, raw, url, now)
                data = parse_daily(raw, day, spec, eligible)
                if not data:
                    raise ValueError("no matching station rows; check source schema")
                rs = []
                for st in eligible:
                    rs += records(day, st, spec, data.get(st["id"]), now, digest, url, status_hash)
                rows += rs
                print(
                    day,
                    code,
                    "eligible",
                    len(eligible),
                    "report rows",
                    len(data),
                    "valid series",
                    sum(r["extra"]["value_available"] for r in rs),
                    "saved candidates",
                    len(rs),
                )
            except Exception as e:
                errors.append(day.isoformat() + " " + code + ": " + str(e))
                print("::warning::" + errors[-1])
            time.sleep(0.35)
    # Probe is read-only and must validate all categories. Subsequent collect preserves only validated item/day batches; never silently counts failure as success.
    if a.mode == "probe":
        if errors or not rows:
            raise SystemExit("probe failed: " + str(errors))
        print("PROBE OK; no DB writes:", len(rows), "candidate rows")
        return
    accepted = 0
    verified_rows = []
    db_error = False
    # Keep request URLs and payload sizes bounded for station/hourly evidence.
    for i in range(0, len(rows), 40):
        batch = rows[i : i + 40]
        try:
            changed, confirmed = ingest_verified(batch, shared_report=True)
            if confirmed != len(batch):
                raise ValueError("incomplete readback")
            accepted += changed
            verified_rows.extend(batch)
        except Exception as exc:
            db_error = True
            errors.append(f"DB batch {i}: {type(exc).__name__}")
    summary = {
        "source_id": SOURCE,
        "candidate_rows": len(rows),
        "inserted_or_revised": accepted,
        "verified_rows": len(verified_rows),
        "metrics": summarize_quality(verified_rows),
        "errors": errors,
    }
    (folder / "quality_summary.json").write_text(
        json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    c.db_request(
        "rpc/world500_log",
        {
            "p_run": {
                "run_id": c.sha([VERSION, c.iso(start)]),
                "source_id": SOURCE,
                "start_at": c.iso(start),
                "end_at": c.iso(dt.datetime.now(c.UTC)),
                "status": "failed" if db_error or not rows else "partial" if errors else "success",
                "accepted": len(verified_rows),
                "error": "; ".join(errors)[:500] or None,
                "adapter_version": VERSION,
            }
        },
    )
    print("inserted/revised", accepted, "verified", len(verified_rows))
    if errors or not rows:
        raise SystemExit("collect incomplete: " + str(errors))


if __name__ == "__main__":
    main()
