"""Public-data adapters for power and Dst. Explicit opt-in; never fill missing samples."""

import argparse, csv, datetime as dt, hashlib, io, json, math, os, re, sys, unicodedata, urllib.request, urllib.parse
from collections import defaultdict
import collect as c
from nexus_core import inclusive_date_window

VERSION = "5.0.8e"
POWER = "https://www.kansai-td.co.jp/denkiyoho/area-performance/index.html"
DEMAND = "https://www.kansai-td.co.jp/yamasou/juyo_06_{day}.csv"
MONTH = (
    "https://www.kansai-td.co.jp/interchange/denkiyoho/area-performance/eria_jukyu_{month}_06.csv"
)
EXPLAIN = "https://www.kansai-td.co.jp/denkiyoho/explanation-popup.html"
HAPI = "https://wdc.kugi.kyoto-u.ac.jp/hapi/data"
SOURCES = {
    "kansai_demand": (DEMAND, EXPLAIN, "関西電力送配電 でんき予報"),
    "kansai_mix": (MONTH, POWER, "関西電力送配電 関西エリア需給実績"),
    "kyoto_dst": (
        HAPI,
        "https://wdc.kugi.kyoto-u.ac.jp/dstae/index-j.html",
        "京都大学地磁気世界資料解析センター WDC Kyoto / Dst観測網",
    ),
}
ROUTES = {
    "kansai_demand": {
        "PWR.01": ("MW", "最新の実績1時間平均"),
        "PWR.02": ("MW", "当日取得範囲の実績最大1時間平均"),
        "PWR.03": ("MWh", "24時間実績の積算（全時間揃う場合のみ）"),
        "PWR.04": ("MW", "公表された予想最大電力"),
        "PWR.05": ("MW", "最新実績と同時刻の供給力想定値"),
        "PWR.06": ("%", "最新実績/同時刻供給力想定値×100"),
        "PWR.07": ("%", "(同時刻供給力想定値−実績)/実績×100（算定値、公式広域予備率ではない）"),
    },
    "kansai_mix": {
        f"PWR.{n:02d}": ("MW", d)
        for n, d in [
            (8, "太陽光発電実績"),
            (9, "風力発電実績"),
            (10, "一般水力"),
            (11, "火力燃料別合計"),
            (12, "原子力"),
            (13, "バイオマス"),
            (14, "揚水発電（正値）"),
            (15, "揚水動力（負値の絶対値）"),
            (16, "蓄電池正味（正＝放電）"),
            (17, "連系線正味（正＝受電）"),
        ]
    },
    "kyoto_dst": {"SW.14": ("nT", "取得範囲のDst最小時値（JST日）")},
}

ROUTES["kansai_mix"].update({m: ROUTES["kansai_demand"][m] for m in ("PWR.01", "PWR.02", "PWR.03")})
ROUTES["kansai_mix"]["PWR.01"] = ("MW", "最新の実績30分平均")
ROUTES["kansai_mix"]["PWR.02"] = ("MW", "当日取得範囲の実績最大30分平均")
ROUTES["kansai_mix"]["PWR.03"] = ("MWh", "48区間の30分電力積算（全区間揃う場合のみ）")


def install():
    for s, (_, doc, attr) in SOURCES.items():
        c.DOC[s] = doc
        c.ATTR[s] = attr


def window(now, days):
    return inclusive_date_window(now, days, c.JST)


def fetch(url):
    with c.OPENER.open(
        urllib.request.Request(
            url, headers={"User-Agent": "StudyPortal-WorldLog/5.0.8 noncommercial", "Accept": "*/*"}
        ),
        timeout=40,
    ) as r:
        raw = r.read(8_000_001)
        if r.status != 200 or not raw or len(raw) > 8_000_000:
            raise ValueError("invalid HTTP response")
    return raw, hashlib.sha256(raw).hexdigest()


def norm(s):
    return re.sub(r"\s+", "", unicodedata.normalize("NFKC", s)).lower()


def decode(raw):
    for enc in ("utf-8-sig", "cp932"):
        try:
            return raw.decode(enc)
        except UnicodeDecodeError:
            pass
    raise ValueError("unrecognized CSV encoding")


def num(s):
    s = norm(str(s)).replace(",", "")
    if s in ("", "-", "--", "―", "欠測", "na", "n/a", "*", "***", "－", "―", "×"):
        return None
    x = float(s)
    if not math.isfinite(x):
        raise ValueError("nonfinite value")
    return x


def localdate(s):
    # Reject section titles, numeric summaries and footer rows before calling date().
    value = unicodedata.normalize("NFKC", s).strip()
    m = re.fullmatch(r"(\d{4})([/\-])(\d{1,2})\2(\d{1,2})", value)
    if not m:
        raise ValueError("not a CSV calendar date")
    return dt.date(int(m[1]), int(m[3]), int(m[4]))


def localtime(s):
    parts = list(map(int, unicodedata.normalize("NFKC", s).strip().split(":")))
    if len(parts) not in (2, 3) or len(parts) == 3 and parts[2] != 0:
        raise ValueError("unexpected time")
    return dt.time(*parts)


def describe_table(rows, i, label, now, days):
    start, end = window(now, days)
    dates = []
    samples = []
    outside = []
    in_window = 0
    for row in rows[i + 1 :]:
        if len(row) < 2:
            continue
        if [norm(x) for x in row[:2]] == ["date", "time"]:
            break
        try:
            d = localdate(row[0])
            t = localtime(row[1])
        except (ValueError, IndexError):
            continue
        dates.append(d)
        if len(outside) < 2 and any(v.strip() not in ("", "0", "-", "*") for v in row[2:]):
            outside.append(row[:20])
        if start <= d <= end:
            in_window += 1
            if len(samples) < 3 and any(v.strip() not in ("", "0", "-", "*") for v in row[2:]):
                samples.append(row[:20])
    print(
        label,
        "requested",
        start,
        end,
        "CSV dates",
        min(dates) if dates else None,
        max(dates) if dates else None,
        "rows in window",
        in_window,
    )
    print(label, "preamble/header", repr(rows[max(0, i - 2) : i + 2])[:1800])
    print(label, "sample rows", repr(samples or outside)[:1800])


def rec(s, m, d, v, now, digest, url, kind="OBS", extra=None, coverage=None):
    unit, formula = ROUTES[s][m]
    loc = {
        "id": "kyoto-dst-global" if s == "kyoto_dst" else "kansai-area",
        "name": "全球低緯度地磁気観測網" if s == "kyoto_dst" else "関西電力送配電エリア",
        "kind": "index" if s == "kyoto_dst" else "region",
        "timezone": "Asia/Tokyo",
    }
    quality = "速報・取得範囲の集計・欠測/改訂あり。日内途中の値は確定日値ではない。"
    if s == "kansai_demand" and m in ("PWR.05", "PWR.07"):
        quality += "供給力は想定値、予備率は独自算定。"
    r = c.record(
        s,
        m,
        d,
        kind,
        v,
        unit,
        now,
        digest,
        url,
        loc,
        quality,
        extra={"formula": formula, **(extra or {})},
        coverage=coverage,
        snapshot=now.astimezone(c.JST).strftime("%Y-%m-%dT%H:00+09:00") if kind == "FCST" else "",
    )
    r["adapter_version"] = VERSION
    return r


def read_table(raw, required):
    rows = list(csv.reader(io.StringIO(decode(raw))))
    for i, row in enumerate(rows):
        h = [norm(x) for x in row]
        if len(h) > 2 and h[:2] == ["date", "time"] and required(h):
            return rows, i, h
    raise ValueError("CSV header mismatch; no values saved")


def lookup(h, aliases):
    found = [i for i, k in enumerate(h) if k in aliases]
    if len(found) > 1:
        raise ValueError("ambiguous CSV header")
    return found[0] if found else None


DEMAND_CAPACITY_ALIASES = ("供給力(万kw)", "供給力想定値(万kw)")


def demand_table(raw):
    # Exact hourly actual column excludes the separate five-minute table.
    rows, i, h = read_table(
        raw, lambda h: "当日実績(万kw)" in h and any(k in h for k in DEMAND_CAPACITY_ALIASES)
    )
    if h.count("当日実績(万kw)") != 1 or lookup(h, DEMAND_CAPACITY_ALIASES) is None:
        raise ValueError("ambiguous or missing hourly demand header")
    return rows, i, h


def demand_points(raw, now, days, diagnostic=False):
    rows, i, h = demand_table(raw)
    if diagnostic:
        describe_table(rows, i, "kansai_demand", now, days)
    actual = h.index("当日実績(万kw)")
    cap = lookup(h, DEMAND_CAPACITY_ALIASES)
    start, end = window(now, days)
    by = defaultdict(dict)
    for row in rows[i + 1 :]:
        if len(row) < 2 or not row[0].strip():
            continue
        if [norm(x) for x in row[:2]] == ["date", "time"]:
            break
        try:
            d = localdate(row[0])
            t = localtime(row[1])
        except (ValueError, IndexError):
            continue  # blank or non-data rows
        if not start <= d <= end or len(row) <= max(actual, cap):
            continue
        a = dt.datetime.combine(d, t, c.JST)
        if t.minute or a + dt.timedelta(hours=1) > now:
            continue
        v = num(row[actual])
        w = num(row[cap])
        if v is None or v <= 0:
            continue  # zero placeholder in actual demand is not an observation
        if not 0 < v < 5000 or w is not None and not 0 <= w < 5000:
            raise ValueError("unexpected demand/capacity range")
        if t.hour in by[d]:
            raise ValueError("duplicate demand hour")
        by[d][t.hour] = (v * 10, w * 10 if w is not None else None)
    if diagnostic:
        print("kansai_demand accepted completed hours", {str(d): len(v) for d, v in by.items()})
    return rows, i, by


def parse_demand(raw, digest, url, now, days):
    rows, i, by = demand_points(raw, now, days, diagnostic=True)
    start, end = window(now, days)
    out = []
    for d, points in by.items():
        hr = max(points)
        v, w = points[hr]
        cov = {
            "valid_hours": len(points),
            "expected_hours": 24,
            "complete_time_window": len(points) == 24,
        }
        extra = {
            "latest_interval_start": f"{d}T{hr:02d}:00+09:00",
            "raw_unit": "万kW",
            "conversion": "×10 MW",
        }

        def add(m, x, kind="OBS"):
            out.append(rec("kansai_demand", m, d, x, now, digest, url, kind, extra, cov))

        add("PWR.01", v)
        add("PWR.02", max(x[0] for x in points.values()), "DERIVED")
        if len(points) == 24:
            add("PWR.03", sum(x[0] for x in points.values()), "DERIVED")
        if w and w > 0:
            add("PWR.05", w)
            add("PWR.06", v / w * 100, "DERIVED")
            add("PWR.07", (w - v) / v * 100, "DERIVED")
    # Forecast peak from labeled section, assigned only when file update date is identifiable.
    if by and end in by:
        for j, row in enumerate(rows[:i]):
            if row and norm(row[0]) == "予想最大電力(万kw)" and j + 1 < i and rows[j + 1]:
                v = num(rows[j + 1][0])
                if v is not None and 0 < v < 5000:
                    out.append(
                        rec(
                            "kansai_demand",
                            "PWR.04",
                            end,
                            v * 10,
                            now,
                            digest,
                            url,
                            "FCST",
                            {"raw_unit": "万kW", "forecast_scope": "当日ピーク予測"},
                        )
                    )
                    break
    return out


# Explicit column aliases; do not infer physical units from magnitude.
MIX_NAMES = {
    "PWR.08": ("太陽光発電実績", "太陽光実績"),
    "PWR.09": ("風力発電実績", "風力実績"),
    "PWR.10": ("水力", "一般水力"),
    "PWR.12": ("原子力",),
    "PWR.13": ("バイオマス",),
    "PWR.14": ("揚水", "揚水(+発電)"),
    "PWR.16": ("蓄電池", "蓄電池(+放電)"),
    "PWR.17": ("連系線", "連系線(+受電)"),
}
THERMAL = [("火力(lng)",), ("火力(石炭)",), ("火力(石油)",), ("火力(その他)",)]


def mix_header(h, rows, i, verified_factor=None):
    # Source CSV may declare one common unit in a preamble, or units in each column.
    pre = " ".join(norm(v) for row in rows[:i] for v in row)
    # NFKC normalizes full-width brackets. The actual provider preamble is 単位[MW平均].
    declared = set()
    for v in re.findall(
        r"(?:単位|unit)[:：]?[\[（(]?(万kw|mw|kw)(?:平均)?(?:[\]）)]|(?=\s|$))", pre
    ):
        declared.add({"万kw": 10, "mw": 1, "kw": 0.001}[v])
    if len(declared) > 1:
        raise ValueError("conflicting generation units")
    common = next(iter(declared), None)
    if common is None and i + 1 < len(rows):
        u = [norm(v).strip("()") for v in rows[i + 1][2:] if v.strip()]
        if u and len(set(u)) == 1:
            common = {"万kw": 10, "mw": 1, "kw": 0.001}.get(u[0])
    if common is None:
        common = verified_factor

    def col(aliases):
        f = []
        for j, k in enumerate(h):
            match = re.search(r"\((万kw|mw|kw)\)$", k)
            base = k[: match.start()] if match else k
            if base in aliases:
                f.append((j, {"万kw": 10, "mw": 1, "kw": 0.001}[match[1]] if match else common))
        if len(f) > 1:
            raise ValueError("ambiguous generation column")
        return f[0] if f else None

    cols = {m: col(a) for m, a in MIX_NAMES.items()}
    cols["PWR.01"] = col(("エリア需要", "関西エリア需要"))
    thermal = [col(a) for a in THERMAL]
    if any(x is not None and x[1] is None for x in [*cols.values(), *thermal]):
        raise ValueError(
            "generation CSV unit not explicitly identified; inspect header: " + str(h)[:350]
        )
    return cols, thermal


def match_mix_unit(rows, i, h, reference):
    # Compare two half-hour means to the same completed hour from the official demand CSV (MW).
    # No inference from size alone. Require >=3 paired hours; all must agree within 5%.
    j = lookup(h, ("エリア需要", "関西エリア需要"))
    if j is None:
        return None
    halves = defaultdict(dict)
    for row in rows[i + 1 :]:
        if len(row) <= j:
            continue
        try:
            d = localdate(row[0])
            t = localtime(row[1])
            v = num(row[j])
        except (ValueError, IndexError):
            continue
        if (
            d not in reference
            or t.hour not in reference[d]
            or t.minute not in (0, 30)
            or v is None
            or v <= 0
        ):
            continue
        k = (d, t.hour)
        if t.minute in halves[k]:
            raise ValueError("duplicate generation interval in unit validation")
        halves[k][t.minute] = v
    pairs = [
        ((v[0] + v[30]) / 2, reference[d][hr][0])
        for (d, hr), v in halves.items()
        if set(v) == {0, 30}
    ]
    valid = [
        f
        for f in (10, 1, 0.001)
        if len(pairs) >= 3 and all(abs(a * f - b) <= max(20, b * 0.05) for a, b in pairs)
    ]
    print("kansai_mix unit check: matched hours", len(pairs), "matching conversion factors", valid)
    return valid[0] if len(valid) == 1 else None


def parse_mix(raw, digest, url, now, days, reference=None):
    rows, i, h = read_table(
        raw, lambda h: any("原子力" in k for k in h) and any("太陽光" in k for k in h)
    )
    describe_table(rows, i, "kansai_mix", now, days)
    unit_evidence = "explicit CSV unit"
    try:
        cols, thermal = mix_header(h, rows, i)
    except ValueError as e:
        if "unit not explicitly identified" not in str(e):
            raise
        factor = match_mix_unit(rows, i, h, reference or {})
        if factor is None:
            raise ValueError(
                "generation CSV unit unconfirmed; inspect sample rows and official graph; no values saved"
            ) from e
        cols, thermal = mix_header(h, rows, i, factor)
        unit_evidence = (
            "same-hour comparison to official demand CSV (>=3 hours), raw-to-MW factor "
            + str(factor)
        )
    start, end = window(now, days)
    by = defaultdict(dict)
    for row in rows[i + 1 :]:
        if len(row) < 2:
            continue
        try:
            d = localdate(row[0])
            t = localtime(row[1])
        except ValueError:
            continue
        if not start <= d <= end:
            continue
        if t.minute not in (0, 30):
            raise ValueError("unexpected interval")
        if dt.datetime.combine(d, t, c.JST) + dt.timedelta(minutes=30) > now:
            continue
        ix = t.hour * 2 + t.minute // 30
        if ix in by[d]:
            raise ValueError("duplicate generation interval")

        def read(col):
            if col is None or len(row) <= col[0]:
                return None
            v = num(row[col[0]])
            return None if v is None else v * col[1]

        vals = {m: read(col) for m, col in cols.items()}
        tv = [read(x) for x in thermal]
        vals["PWR.11"] = sum(tv) if all(v is not None for v in tv) else None
        pump = vals["PWR.14"]
        vals["PWR.14"] = max(0, pump) if pump is not None else None
        vals["PWR.15"] = max(0, -pump) if pump is not None else None
        if any(
            v is not None and (abs(v) > 100000 or m not in ("PWR.16", "PWR.17") and v < 0)
            for m, v in vals.items()
        ):
            raise ValueError("generation value out of range")
        by[d][ix] = vals
    out = []
    for d, points in by.items():
        # Latest interval with at least one nonzero physical generation value; blank future rows are not data.
        valid = [
            i
            for i, vs in points.items()
            if any(
                v is not None and v > 0
                for m, v in vs.items()
                if m in ("PWR.10", "PWR.11", "PWR.12", "PWR.13")
            )
        ]
        if not valid:
            continue
        ix = max(valid)
        for m, v in points[ix].items():
            if v is None or m == "PWR.01" and v <= 0:
                continue
            out.append(
                rec(
                    "kansai_mix",
                    m,
                    d,
                    v,
                    now,
                    digest,
                    url,
                    "DERIVED" if m in ("PWR.11", "PWR.14", "PWR.15") else "OBS",
                    {
                        "latest_interval_start": f"{d}T{ix // 2:02d}:{ix % 2 * 30:02d}+09:00",
                        "aggregation": "30分平均・当日最新有効区間",
                        "unit_evidence": unit_evidence,
                    },
                    {
                        "valid_intervals": len(valid),
                        "expected_intervals": 48,
                        "complete_time_window": len(valid) == 48,
                    },
                )
            )
        demand = [
            points[i]["PWR.01"]
            for i in valid
            if points[i]["PWR.01"] is not None and points[i]["PWR.01"] > 0
        ]
        if demand:
            cov = {
                "valid_intervals": len(demand),
                "expected_intervals": 48,
                "complete_time_window": len(demand) == 48,
            }
            out.append(
                rec(
                    "kansai_mix",
                    "PWR.02",
                    d,
                    max(demand),
                    now,
                    digest,
                    url,
                    "DERIVED",
                    extra={"unit_evidence": unit_evidence},
                    coverage=cov,
                )
            )
            if len(demand) == 48:
                out.append(
                    rec(
                        "kansai_mix",
                        "PWR.03",
                        d,
                        sum(demand) * 0.5,
                        now,
                        digest,
                        url,
                        "DERIVED",
                        extra={"unit_evidence": unit_evidence},
                        coverage=cov,
                    )
                )
    return out


def parse_dst(raw, digest, url, now, days):
    start, end = window(now, days)
    by = defaultdict(dict)
    for row in csv.reader(io.StringIO(raw.decode("utf-8-sig"))):
        if not row or row[0].startswith("#"):
            continue
        if len(row) != 2:
            raise ValueError("HAPI CSV expected time + dstValue")
        t = dt.datetime.fromisoformat(row[0].replace("Z", "+00:00"))
        d = t.astimezone(c.JST).date()
        v = num(row[1])
        if v is None or v == 99999 or not start <= d <= end or t > now:
            continue
        if not -3000 <= v <= 2000:
            raise ValueError("Dst outside range")
        if t in by[d]:
            raise ValueError("duplicate Dst timestamp")
        by[d][t] = v
    return [
        rec(
            "kyoto_dst",
            "SW.14",
            d,
            min(vals.values()),
            now,
            digest,
            url,
            "DERIVED",
            {"aggregation": "hourly minimum", "data_version": "速報・暫定・確定が混在し得る"},
            {"samples": len(vals), "expected_samples": 24, "complete_time_window": len(vals) == 24},
        )
        for d, vals in sorted(by.items())
    ]


def demand_url(day):
    return DEMAND.format(day=day.strftime("%Y%m%d"))


def daily_demand(raw, digest, url, now, days, requested):
    # Verify the actual DATE column, not just the filename or HTTP status.
    try:
        rows, i, h = demand_table(raw)
    except ValueError:
        print(
            "kansai_demand diagnostic",
            VERSION,
            "requested",
            requested,
            "url",
            url,
            "bytes",
            len(raw),
            "sha256",
            digest,
        )
        try:
            text = decode(raw)
            table = list(csv.reader(io.StringIO(text)))
            print("kansai_demand public CSV preview", repr([r[:12] for r in table[:12]])[:2200])
            headers = [
                (n, r[:20])
                for n, r in enumerate(table)
                if r
                and any(
                    norm(v) in ("date", "time", "日付", "時刻", "年月日", "時間") for v in r[:3]
                )
            ]
            print("kansai_demand candidate headers", repr(headers[:8])[:1800])
            if not headers:
                print("kansai_demand response prefix", repr(text[:300]))
        except (ValueError, csv.Error) as exc:
            print("kansai_demand preview unavailable", type(exc).__name__, str(exc)[:120])
        raise
    actual_dates = set()
    for row in rows[i + 1 :]:
        if len(row) < 2:
            continue
        if [norm(x) for x in row[:2]] == ["date", "time"]:
            break
        try:
            d = localdate(row[0])
            localtime(row[1])
        except (ValueError, IndexError):
            continue
        actual_dates.add(d)
    if actual_dates != {requested}:
        raise ValueError(
            f"demand CSV date mismatch: requested={requested}, actual={sorted(str(d) for d in actual_dates)}"
        )
    return parse_demand(raw, digest, url, now, days)


def run(s, now, days):
    start, end = window(now, days)
    if s == "kansai_demand":
        out = []
        missing = []
        for offset in range(days):
            day = start + dt.timedelta(days=offset)
            url = demand_url(day)
            try:
                raw, digest = fetch(url)
                daily = daily_demand(raw, digest, url, now, days, day)
                if not daily:
                    raise ValueError("no completed valid demand interval")
                out.extend(daily)
            except (OSError, ValueError) as e:
                missing.append(str(day))
                print("kansai_demand unavailable", day, type(e).__name__, str(e)[:250])
        print("kansai_demand missing requested days", missing)
        # Current-day absence after the first completed hour is a real failure,
        # not a successful current-day collection. Past days may be unavailable.
        if str(end) in missing and now.astimezone(c.JST).hour >= 1:
            raise ValueError(
                "current-day demand unavailable; see dated CSV diagnostics; no values saved by this job"
            )
        return out
    if s == "kansai_mix":
        months = sorted({(start + dt.timedelta(days=i)).strftime("%Y%m") for i in range(days)})
        out = []
        reference = {}
        try:
            ref, _ = fetch(demand_url(end))
            _, _, reference = demand_points(ref, now, days, diagnostic=True)
        except Exception as e:
            print("official demand unit reference unavailable:", type(e).__name__, str(e)[:200])
        errors = []
        for month in months:
            url = MONTH.format(month=month)
            raw, digest = fetch(url)
            try:
                out += parse_mix(raw, digest, url, now, days, reference)
            except ValueError as e:
                errors.append(f"{month}: {e}")
                print("month rejected:", errors[-1])
        if errors:
            raise ValueError(" | ".join(errors))
        return out
    a, _ = c.span(start)
    url = (
        HAPI
        + "?"
        + urllib.parse.urlencode(
            {
                "id": "hour_dst",
                "parameters": "dstValue",
                "time.min": c.iso(a),
                "time.max": c.iso(now),
                "format": "csv",
            }
        )
    )
    raw, digest = fetch(url)
    return parse_dst(raw, digest, url, now, days)


def main():
    install()
    p = argparse.ArgumentParser()
    p.add_argument("--source", choices=list(SOURCES), required=True)
    p.add_argument("--days", type=int, default=7)
    p.add_argument("--mode", choices=["probe", "collect"], default="probe")
    o = p.parse_args()
    if not 1 <= o.days <= 30:
        p.error("days 1..30")
    if o.mode == "collect" and os.getenv("WORLD_508_ENABLED") != "true":
        p.error("WORLD_508_ENABLED must be true for writes")
    now = dt.datetime.now(c.UTC)
    s = o.source
    accepted = 0
    err = None
    try:
        rows = run(s, now, o.days)
        if not rows:
            raise ValueError("no valid data in window; no zero inserted")
        print(
            s,
            "validated records",
            len(rows),
            "metrics",
            sorted({r["metric_id"] for r in rows}),
            "missing metrics",
            sorted(set(ROUTES[s]) - {r["metric_id"] for r in rows}),
        )
        for m in sorted({r["metric_id"] for r in rows}):
            r = max((r for r in rows if r["metric_id"] == m), key=lambda r: r["local_date"])
            print(m, r["local_date"], r["value_numeric"], r["canonical_unit"])
        if o.mode == "collect":
            for i in range(0, len(rows), 100):
                c.db_request("rpc/world500_ingest", {"p_rows": rows[i : i + 100]})
                accepted += len(rows[i : i + 100])
    except Exception as e:
        err = type(e).__name__ + ": " + str(e)[:500]
        print(err, file=sys.stderr)
    if o.mode == "collect":
        c.db_request(
            "rpc/world500_log",
            {
                "p_run": {
                    "run_id": c.sha([s, c.iso(now), o.mode]),
                    "source_id": s,
                    "start_at": c.iso(now),
                    "end_at": c.iso(dt.datetime.now(c.UTC)),
                    "status": "failed" if err else "success",
                    "accepted": accepted,
                    "error": err,
                    "adapter_version": VERSION,
                }
            },
        )
    if err:
        sys.exit(1)


if __name__ == "__main__":
    main()
