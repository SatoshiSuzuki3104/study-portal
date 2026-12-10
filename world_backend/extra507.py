"""Read-only public data adapters; explicit opt-in for writes. No fabricated missing values."""

import argparse, csv, datetime as dt, hashlib, io, json, math, os, re, sys, urllib.request, urllib.parse, unicodedata
from collections import defaultdict
import time
import collect as c
from nexus_core import inclusive_date_window

VERSION = "5.0.7"
GOES = "https://services.swpc.noaa.gov/json/goes/primary/"
FRED = "https://fred.stlouisfed.org/"
MOF = "https://www.mof.go.jp/jgbs/reference/interest_rate/"
SCALE = "https://www.swpc.noaa.gov/noaa-scales-explanation"
FRED_SERIES = {
    "fred_us10y": (
        "FIN.12",
        "DGS10",
        "%",
        "米連邦準備制度理事会 / FRED",
        "米国10年コンスタントマチュリティ利回り",
    ),
    "fred_wti": ("FIN.14", "DCOILWTICO", "USD/bbl", "EIA / FRED", "WTI Cushing現物価格"),
    "fred_brent": ("FIN.15", "DCOILBRENTEU", "USD/bbl", "EIA / FRED", "Brent Europe現物価格"),
    "fred_gas": ("FIN.16", "DHHNGSP", "USD/MMBtu", "EIA / FRED", "Henry Hub現物価格"),
}
SOURCES = {
    s: (FRED + "graph/fredgraph.csv", FRED + "series/" + v[1], v[3]) for s, v in FRED_SERIES.items()
}
SOURCES.update(
    {
        "mof_jgb10": (MOF + "data/jgbcm_all.csv", MOF + "index.htm", "財務省 国債金利情報"),
        "goes_xray": (GOES + "xrays-7-day.json", SCALE, "NOAA SWPC GOES primary"),
        "goes_proton": (GOES + "integral-protons-7-day.json", SCALE, "NOAA SWPC GOES primary"),
        "goes_electron": (
            GOES + "integral-electrons-7-day.json",
            "https://www.swpc.noaa.gov/products/goes-electron-flux",
            "NOAA SWPC GOES primary",
        ),
        "goes_flare": (
            GOES + "xray-flares-7-day.json",
            "https://www.swpc.noaa.gov/products/goes-x-ray-flux",
            "NOAA SWPC GOES primary",
        ),
    }
)
ROUTES = {s: {v[0]: (v[2], v[4])} for s, v in FRED_SERIES.items()}
ROUTES.update(
    {
        "mof_jgb10": {"FIN.11": ("%", "財務省主要年限10年金利")},
        "goes_xray": {
            "SW.03": ("W/m²", "0.1–0.8 nm 日内観測最大"),
            "SW.17": ("R", "観測最大X線からのR相当、公式警報ではない"),
        },
        "goes_proton": {
            "SW.18": ("pfu", ">=10 MeV 日内観測最大"),
            "SW.16": ("S", "観測最大陽子からのS相当、公式警報ではない"),
        },
        "goes_electron": {"SW.19": ("particles/(cm² s sr)", ">=2 MeV 日内観測最大")},
        "goes_flare": {"SW.04": ("class", "掲載イベント最大クラス、ピーク日時基準")},
    }
)


def install():
    c.register_source_metadata(SOURCES)


def fetch(s, params=None):
    url = SOURCES[s][0] + ("?" + urllib.parse.urlencode(params) if params else "")
    with c.OPENER.open(
        urllib.request.Request(
            url, headers={"User-Agent": "StudyPortal-WorldLog/5.0.7 noncommercial", "Accept": "*/*"}
        ),
        timeout=45,
    ) as r:
        raw = r.read(15_000_001)
        if r.status != 200 or not raw or len(raw) > 15_000_000:
            raise ValueError("invalid HTTP response")
    return raw, hashlib.sha256(raw).hexdigest(), url


def record(s, m, d, v, now, digest, url, loc, quality, extra=None, coverage=None, kind="OBS"):
    unit, formula = ROUTES[s][m]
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
    )
    r["adapter_version"] = VERSION
    return r


def date_window(now, days):
    return inclusive_date_window(now, days, c.JST)


def numeric(v):
    if isinstance(v, bool):
        raise ValueError("boolean is not numeric")
    x = float(v)
    if not math.isfinite(x):
        raise ValueError("nonfinite")
    return x


def parse_fred(s, raw, digest, url, now, days):
    m, series, _, _, desc = FRED_SERIES[s]
    rows = csv.DictReader(io.StringIO(raw.decode("utf-8-sig")))
    fields = rows.fieldnames or []
    datecol = next((k for k in ("observation_date", "DATE") if k in fields), None)
    if not datecol or series not in fields:
        raise ValueError("FRED header mismatch")
    start, end = date_window(now, days)
    out = []
    seen = set()
    for row in rows:
        d = dt.date.fromisoformat(row[datecol])
        v = row[series].strip()
        if not start <= d <= end or v in ("", ".", "NA"):
            continue
        if d in seen:
            raise ValueError("duplicate observation date")
        seen.add(d)
        value = numeric(v)
        if not -1000 <= value <= 10000:
            raise ValueError("out-of-range price/yield")
        out.append(
            record(
                s,
                m,
                d,
                value,
                now,
                digest,
                url,
                {
                    "id": series.lower(),
                    "name": desc,
                    "kind": "market",
                    "timezone": "provider observation date",
                },
                "公表された観測日ベース・終値/先物とは異なる場合あり・公表遅延あり",
                {
                    "series_id": series,
                    "date_basis": "FRED observation_date (not publication timestamp)",
                },
            )
        )
    return out


def parse_mof_date(value):
    # MOF historical CSV uses dates such as S61.7.5, H1.1.9 and R8.12.4.
    value = unicodedata.normalize("NFKC", value).strip()
    match = re.fullmatch(r"([SHR])(\d{1,2}|元)[./-](\d{1,2})[./-](\d{1,2})", value, re.I)
    if match:
        era, year, month, day = match.groups()
        year = 1 if year == "元" else int(year)
        if year < 1:
            raise ValueError("invalid era year")
        return dt.date({"S": 1925, "H": 1988, "R": 2018}[era.upper()] + year, int(month), int(day))
    match = re.fullmatch(r"(\d{4})[./-](\d{1,2})[./-](\d{1,2})", value)
    if match:
        return dt.date(*(int(part) for part in match.groups()))
    raise ValueError("unrecognized date " + value)


def parse_jgb(raw, digest, url, now, days):
    try:
        text = raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        text = raw.decode("cp932")
    rows = list(csv.reader(io.StringIO(text)))
    header = None
    for i, row in enumerate(rows[:20]):
        h = [unicodedata.normalize("NFKC", v).strip().replace(" ", "") for v in row]
        if (
            "10年" in h
            or "10Y" in h
            or "10" in h
            and any(k in h for k in ("基準日", "日付", "Date"))
        ):
            col = next(j for j, v in enumerate(h) if v in ("10年", "10Y", "10"))
            header = (i, col)
            break
    if header is None:
        raise ValueError("MOF 10-year header not found")
    start, end = date_window(now, days)
    out = []
    seen = set()
    for row in rows[header[0] + 1 :]:
        if len(row) <= header[1]:
            continue
        v = row[header[1]].strip()
        date = row[0].strip()
        if not date or v in ("", "-", "--", "－", "N/A"):
            continue
        try:
            d = parse_mof_date(date)
        except ValueError:
            if re.match(r"^\d|^[HRS](?:\d|元)", unicodedata.normalize("NFKC", date), re.I):
                raise ValueError("MOF unrecognized date " + date)
            continue
        if not start <= d <= end:
            continue
        if d in seen:
            raise ValueError("MOF duplicate date")
        seen.add(d)
        value = numeric(v)
        if not -20 <= value <= 30:
            raise ValueError("MOF yield out of range")
        out.append(
            record(
                "mof_jgb10",
                "FIN.11",
                d,
                value,
                now,
                digest,
                url,
                {
                    "id": "jgb-10y",
                    "name": "日本国債10年・財務省主要年限",
                    "kind": "market",
                    "timezone": "Asia/Tokyo",
                },
                "財務省公表日別金利・休日は欠測ではない",
                {"date_basis": "基準日", "maturity_years": 10},
            )
        )
    return out


def instant(v):
    t = dt.datetime.fromisoformat(v.replace("Z", "+00:00"))
    return t.replace(tzinfo=c.UTC) if t.tzinfo is None else t.astimezone(c.UTC)


def channel(v):
    return re.sub(r"\s+", "", str(v).lower()).replace("≥", ">=").replace("–", "-")


def flux_class(v):
    for label, base in [("X", 1e-4), ("M", 1e-5), ("C", 1e-6), ("B", 1e-7), ("A", 1e-8)]:
        if v >= base:
            return f"{label}{v / base:.1f}"
    return "A未満"


def level(v, thresholds):
    return sum(v >= x for x in thresholds)


def parse_goes(s, raw, digest, url, now, days):
    data = json.loads(raw)
    if not isinstance(data, list) or not data:
        raise ValueError("GOES empty or invalid array")
    start, end = date_window(now, days)
    group = defaultdict(list)
    matched = 0
    if s == "goes_flare":
        for row in data:
            val = row.get("max_class")
            stamp = row.get("max_time")
            if not val or not stamp:
                continue
            match = re.fullmatch(r"([ABCMX])(\d+(?:\.\d+)?)", str(val).strip())
            if not match:
                continue
            t = instant(stamp)
            d = t.astimezone(c.JST).date()
            matched += 1
            if start <= d <= end and t <= now:
                group[d].append(
                    (
                        t,
                        float(match[2]) * dict(A=1e-8, B=1e-7, C=1e-6, M=1e-5, X=1e-4)[match[1]],
                        str(val),
                        row.get("satellite"),
                    )
                )
    else:
        expected = {
            "goes_xray": {"0.1-0.8nm"},
            "goes_proton": {">=10mev", ">10mev"},
            "goes_electron": {">=2mev", ">2mev"},
        }[s]
        for row in data:
            if channel(row.get("energy")) not in expected:
                continue
            matched += 1
            v = row.get("flux")
            stamp = row.get("time_tag")
            if v is None or not stamp:
                continue
            value = numeric(v)
            if value < 0 or value > 1e12:
                continue
            t = instant(stamp)
            d = t.astimezone(c.JST).date()
            if start <= d <= end and t <= now:
                group[d].append((t, value, None, row.get("satellite")))
    if not matched:
        raise ValueError("GOES expected channel/event schema missing")
    out = []
    loc = {
        "id": "goes-primary",
        "name": "GOES primary（提供衛星は変更され得る）",
        "kind": "space",
        "timezone": "Asia/Tokyo",
    }
    for d, points in sorted(group.items()):
        # Do not let a truncated seven-day rolling window overwrite an older day.
        if d < (now - dt.timedelta(days=6)).astimezone(c.JST).date():
            continue
        if s != "goes_flare" and d < end:
            a, b = c.span(d)
            timestamps = [p[0] for p in points]
            if min(timestamps) > a + dt.timedelta(minutes=15) or max(timestamps) < b - dt.timedelta(
                minutes=15
            ):
                continue
        t, v, cls, sat = max(points, key=lambda x: x[1])
        times = {p[0] for p in points}
        a, b = c.span(d)
        coverage = {
            "samples": len(times),
            "from": c.iso(min(times)),
            "through": c.iso(max(times)),
            "complete_time_window": False,
        }
        extra = {
            "peak_time": c.iso(t),
            "satellite_at_peak": sat,
            "channel": None if s == "goes_flare" else sorted(expected)[0],
            "utc_to_jst": True,
        }
        quality = "取得範囲内の最大値・速報/部分日・衛星変更や欠測あり・公式警報ではない"

        def add(m, val, kind="OBS"):
            out.append(record(s, m, d, val, now, digest, url, loc, quality, extra, coverage, kind))

        if s == "goes_xray":
            add("SW.03", v)
            add("SW.17", "R" + str(level(v, [1e-5, 5e-5, 1e-4, 1e-3, 2e-3])), "DERIVED")
        elif s == "goes_proton":
            add("SW.18", v)
            add("SW.16", "S" + str(level(v, [10, 100, 1000, 10000, 100000])), "DERIVED")
        elif s == "goes_electron":
            add("SW.19", v)
        else:
            add("SW.04", cls)
    return out


def run(s, now, days):
    start, end = date_window(now, days)
    params = (
        {"id": FRED_SERIES[s][1], "cosd": str(start), "coed": str(end)}
        if s in FRED_SERIES
        else None
    )
    if s in FRED_SERIES:
        raw, digest, url = fetch(s, params)
        return parse_fred(s, raw, digest, url, now, days)
    if s == "mof_jgb10":
        raw, digest, url = fetch(s, params)
        return parse_jgb(raw, digest, url, now, days)
    # A rolling NOAA JSON feed may be malformed during a transient publication failure.
    # Retry only decoding failures; never repair bytes or suppress schema validation.
    for attempt in range(3):
        raw, digest, url = fetch(s, params)
        try:
            return parse_goes(s, raw, digest, url, now, days)
        except json.JSONDecodeError:
            if attempt == 2:
                raise
            delay = 2**attempt
            print(f"{s}: invalid JSON; retry in {delay}s", file=sys.stderr)
            time.sleep(delay)


def main():
    install()
    p = argparse.ArgumentParser()
    p.add_argument("--source", choices=list(SOURCES), required=True)
    p.add_argument("--days", type=int, default=14)
    p.add_argument("--mode", choices=["probe", "collect"], default="probe")
    o = p.parse_args()
    if not 1 <= o.days <= 30:
        p.error("days 1..30")
    if o.mode == "collect" and os.getenv("WORLD_507_ENABLED") != "true":
        p.error("WORLD_507_ENABLED must be true for writes")
    now = dt.datetime.now(c.UTC)
    s = o.source
    accepted = 0
    err = None
    try:
        rows = run(s, now, o.days)
        if not rows:
            raise ValueError("no valid data in window (no zero inserted)")
        print(
            s,
            "validated records",
            len(rows),
            "metrics",
            sorted({r["metric_id"] for r in rows}),
            "missing metrics",
            sorted(set(ROUTES[s]) - {r["metric_id"] for r in rows}),
        )
        for mid in sorted({r["metric_id"] for r in rows}):
            r = max((r for r in rows if r["metric_id"] == mid), key=lambda r: r["local_date"])
            print(
                mid,
                r["local_date"],
                r["value_numeric"] if r["value_numeric"] is not None else r["value_text"],
                r["canonical_unit"],
            )
        if o.mode == "collect":
            for i in range(0, len(rows), 100):
                c.db_request("rpc/world500_ingest", {"p_rows": rows[i : i + 100]})
                accepted += len(rows[i : i + 100])
    except Exception as e:
        err = type(e).__name__ + ": " + str(e)[:180]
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
