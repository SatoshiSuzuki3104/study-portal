"""Daily forecast, hydrology, earthquake and Treasury extension. 5.2.0."""

import argparse, datetime as dt, hashlib, math, os, statistics as st, sys, urllib.parse, urllib.request, xml.etree.ElementTree as ET
from collections import defaultdict
from zoneinfo import ZoneInfo
import collect as c
import extra512 as base

VERSION = "5.2.0"
DOC_WEATHER = "https://open-meteo.com/en/docs/dwd-api"
DOC_AIR = "https://open-meteo.com/en/docs/air-quality-api"
DOC_FLOOD = "https://open-meteo.com/en/docs/flood-api"
DOC_EQ = "https://earthquake.usgs.gov/fdsnws/event/1/"
DOC_TREAS = "https://home.treasury.gov/treasury-daily-interest-rate-xml-feed"
FLOOD = "https://flood-api.open-meteo.com/v1/flood"
AIR = "https://air-quality-api.open-meteo.com/v1/air-quality"
TREAS = "https://home.treasury.gov/resource-center/data-chart-center/interest-rates/pages/xml"
SOURCES = {}
ROUTES = defaultdict(dict)
FIELDS = defaultdict(dict)


def source(s, doc, attr, kind):
    SOURCES[s] = (doc, attr, kind)


source("om_surface520", DOC_WEATHER, "Open-Meteo / DWD ICON Global", "FCST")
source("om_upper520", DOC_WEATHER, "Open-Meteo / DWD ICON Global", "FCST")
source("om_air520", DOC_AIR, "Open-Meteo / CAMS Global", "FCST")
source("om_windsoil520", DOC_WEATHER, "Open-Meteo / DWD ICON Global", "FCST")
source("glofas520", DOC_FLOOD, "Open-Meteo / Copernicus GloFAS", "FCST")
source("usgs_world520", DOC_EQ, "USGS Earthquake Catalog", "OBS")
source("usgs_japan520", DOC_EQ, "USGS Earthquake Catalog", "OBS")
source("treasury_nom520", DOC_TREAS, "U.S. Department of the Treasury", "OBS")
source("treasury_real520", DOC_TREAS, "U.S. Department of the Treasury", "OBS")


def route(s, m, n, u, keys, formula, fn=None, p=0):
    assert m not in {k for r in ROUTES.values() for k in r}
    ROUTES[s][m] = dict(name=n, unit=u, keys=list(keys), formula=formula, fn=fn, p=p)


def field(s, k, u, lo, hi):
    FIELDS[s][k] = (u, lo, hi)
    return k


T = ("°C", -100, 80)
H = ("%", 0, 100)
P = ("hPa", 300, 1100)
W = ("m/s", 0, 200)
Z = ("m", -500, 30000)
M = ("m³/m³", 0, 1)
s = "om_surface520"
for i, (name, k, unit, spec, fn, formula) in enumerate(
    [
        ("体感温度 日最低", "apparent_temperature", "℃", T, min, "24時刻の最小"),
        ("体感温度 日最高", "apparent_temperature", "℃", T, max, "24時刻の最大"),
        ("相対湿度 日最低", "relative_humidity_2m", "%", H, min, "24時刻の最小"),
        ("相対湿度 日最高", "relative_humidity_2m", "%", H, max, "24時刻の最大"),
        ("視程 日最低", "visibility", "m", ("m", 0, 200000), min, "24時刻の最小"),
        ("海面更正気圧 日最低", "pressure_msl", "hPa", P, min, "24時刻の最小"),
        ("海面更正気圧 日最高", "pressure_msl", "hPa", P, max, "24時刻の最大"),
        (
            "全雲量10%以下の時刻数",
            "cloud_cover",
            "h",
            H,
            lambda a: sum(v <= 10 for v in a),
            "全雲量10%以下の正時数（時間相当）",
        ),
        (
            "弱風時刻数（0.5m/s未満）",
            "wind_speed_10m",
            "h",
            W,
            lambda a: sum(v < 0.5 for v in a),
            "10m風速0.5m/s未満の正時数（時間相当）",
        ),
        ("10m突風速度 日平均", "wind_gusts_10m", "m/s", W, st.mean, "24時刻のモデル突風速度の平均"),
    ],
    53,
):
    route(s, f"WX.{i}", name, unit, [field(s, k, *spec)], formula, fn)
s = "om_upper520"
field(s, "surface_pressure", *P)
for i, p in enumerate((925, 850, 700, 500, 300), 46):
    route(
        s,
        f"UP.{i}",
        f"{p}hPa風速 日最大",
        "m/s",
        [field(s, f"wind_speed_{p}hPa", *W), "surface_pressure"],
        "24時刻の最大（地下気圧面除外）",
        lambda a, b: max(a),
        p,
    )
for i, p in enumerate((925, 850, 700, 500, 300), 51):
    route(
        s,
        f"UP.{i}",
        f"{p}hPa気温 日較差",
        "℃",
        [field(s, f"temperature_{p}hPa", *T), "surface_pressure"],
        "24時刻最大−最小（地下気圧面除外）",
        lambda a, b: max(a) - min(a),
        p,
    )
for i, p in enumerate((850, 700, 500, 300), 56):
    route(
        s,
        f"UP.{i}",
        f"{p}hPaジオポテンシャル高度 日較差",
        "m",
        [field(s, f"geopotential_height_{p}hPa", *Z), "surface_pressure"],
        "24時刻最大−最小（地下気圧面除外）",
        lambda a, b: max(a) - min(a),
        p,
    )
s = "om_air520"
for i, (name, k, u, spec, fn, formula) in enumerate(
    [
        (
            "地表付近CO₂モデル濃度 日平均",
            "carbon_dioxide",
            "ppm",
            ("ppm", 0, 3000),
            st.mean,
            "24時刻平均（全球観測網平均ではない）",
        ),
        (
            "地表付近メタンモデル濃度 日平均",
            "methane",
            "μg/m³",
            ("μg/m³", 0, 100000),
            st.mean,
            "24時刻平均（質量濃度）",
        ),
        (
            "晴天仮定UV指数 日最大",
            "uv_index_clear_sky",
            "指数",
            ("", 0, 30),
            max,
            "晴天仮定の24時刻最大",
        ),
        ("ダストモデル濃度 日最大", "dust", "μg/m³", ("μg/m³", 0, 100000), max, "24時刻最大"),
        (
            "UV指数6以上の時刻数",
            "uv_index",
            "h",
            ("", 0, 30),
            lambda a: sum(v >= 6 for v in a),
            "UV指数6以上の正時数（時間相当）",
        ),
        (
            "オゾン 日内最大8時間平均",
            "ozone",
            "μg/m³",
            ("μg/m³", 0, 100000),
            lambda a: max(st.mean(a[j : j + 8]) for j in range(17)),
            "日内連続8時刻平均の最大（規制判定用ではない）",
        ),
    ],
    24,
):
    route(s, f"AIR.{i}", name, u, [field(s, k, *spec)], formula, fn)
s = "om_windsoil520"
for i, z in enumerate((80, 120, 180), 7):
    route(
        s,
        f"WND.{i:02}",
        f"地上{z}m風速 日最大",
        "m/s",
        [field(s, f"wind_speed_{z}m", *W)],
        "24時刻最大",
        max,
    )
route(
    s,
    "SOIL.17",
    "地温54cm 日較差",
    "℃",
    [field(s, "soil_temperature_54cm", *T)],
    "24時刻最大−最小",
    lambda a: max(a) - min(a),
)
route(
    s,
    "SOIL.18",
    "土壌水分27–81cm 日較差",
    "m³/m³",
    [field(s, "soil_moisture_27_to_81cm", *M)],
    "24時刻最大−最小",
    lambda a: max(a) - min(a),
)
# Approximate public river vicinity points; the API selects a model river grid, not an identified gauge.
RIVERS = [
    ("yodo", 34.71, 135.47, "淀川下流付近"),
    ("kizu", 34.74, 135.82, "木津川・木津付近"),
    ("katsura", 35.01, 135.68, "桂川・嵐山付近"),
    ("uji", 34.89, 135.80, "宇治川・宇治付近"),
]
for j, (key, lat, lon, name) in enumerate(RIVERS):
    route(
        "glofas520",
        f"RIV.{17 + j * 2}",
        name + " GloFAS流量予報中央値",
        "m³/s",
        ["river_discharge_median"],
        "アンサンブル中央値・UTC原典日、観測所流量ではない",
    )
    route(
        "glofas520",
        f"RIV.{18 + j * 2}",
        name + " GloFAS流量予報四分位範囲",
        "m³/s",
        ["river_discharge_p75", "river_discharge_p25"],
        "アンサンブル75%点−25%点・UTC原典日",
    )
for i, (n, u) in enumerate(
    [
        ("全球 M5以上地震数", "件"),
        ("全球 M6以上地震数", "件"),
        ("全球 M7以上地震数", "件"),
        ("全球 M4.5以上 浅発地震数（70km未満）", "件"),
        ("全球 M4.5以上 中深発地震数（70–300km未満）", "件"),
        ("全球 M4.5以上 深発地震数（300km以上）", "件"),
        ("全球 M4.5以上 地震深さ中央値", "km"),
    ],
    16,
):
    route("usgs_world520", f"EQ.{i}", n, u, ["mag", "depth", "time"], n + "・JST完了日")
for i, (n, u) in enumerate(
    [
        ("日本周辺固定矩形 M4以上地震数", "件"),
        ("日本周辺固定矩形 M5以上地震数", "件"),
        ("日本周辺固定矩形 最大マグニチュード（M3以上）", "M"),
    ],
    23,
):
    route("usgs_japan520", f"EQ.{i}", n, u, ["mag", "depth", "time"], n + "・JST完了日")
NOM = [
    ("1か月", "BC_1MONTH"),
    ("2か月", "BC_2MONTH"),
    ("3か月", "BC_3MONTH"),
    ("4か月", "BC_4MONTH"),
    ("6か月", "BC_6MONTH"),
    ("1年", "BC_1YEAR"),
    ("2年", "BC_2YEAR"),
    ("3年", "BC_3YEAR"),
    ("5年", "BC_5YEAR"),
    ("7年", "BC_7YEAR"),
    ("20年", "BC_20YEAR"),
    ("30年", "BC_30YEAR"),
]
for i, (name, k) in enumerate(NOM, 51):
    route(
        "treasury_nom520",
        f"FIN.{i}",
        f"米国債{name}パー利回り",
        "%",
        [k],
        "米国財務省の公表値・米国市場日",
    )
for i, p in enumerate((5, 7, 10, 20, 30), 63):
    route(
        "treasury_real520",
        f"FIN.{i}",
        f"米国債{p}年実質パー利回り",
        "%",
        [f"TC_{p}YEAR"],
        "米国財務省の実質パー利回り・米国市場日",
    )
for i, (n, a, b) in enumerate(
    [
        ("米国債10年−2年利回り差", "BC_10YEAR", "BC_2YEAR"),
        ("米国債10年−3か月利回り差", "BC_10YEAR", "BC_3MONTH"),
        ("米国債30年−5年利回り差", "BC_30YEAR", "BC_5YEAR"),
    ],
    68,
):
    route(
        "treasury_nom520", f"FIN.{i}", n, "pt", [a, b], "同一米国市場日のパー利回り差（ポイント）"
    )


def install():
    c.BASE.update(om_air520=AIR, glofas520=FLOOD)
    for s, (doc, attr, kind) in SOURCES.items():
        c.DOC[s] = doc
        c.ATTR[s] = attr


def make(s, m, d, v, now, digest, url, loc, coverage=None, utc_day=False, extra=None):
    r = ROUTES[s][m]
    kind = SOURCES[s][2]
    out = c.record(
        s,
        m,
        d,
        kind,
        round(v, 9),
        r["unit"],
        now,
        digest,
        url,
        loc,
        "モデル予報・実測でない" if kind == "FCST" else "原典公表値・改訂あり",
        coverage=coverage,
        extra={"formula": r["formula"], "input_variables": r["keys"], **(extra or {})},
    )
    out["adapter_version"] = VERSION
    if utc_day:
        a = dt.datetime.combine(d, dt.time(), c.UTC)
        out.update(valid_from=c.iso(a), valid_to=c.iso(a + dt.timedelta(days=1)))
    return out


def forecast(s, now, days):
    start = now.astimezone(c.JST).date()
    end = start + dt.timedelta(days=min(days, 3) - 1)
    air = s == "om_air520"
    params = dict(
        latitude=c.LAT,
        longitude=c.LON,
        timezone="Asia/Tokyo",
        start_date=str(start),
        end_date=str(end),
        hourly=",".join(FIELDS[s]),
    )
    if air:
        params["domains"] = "cams_global"
    else:
        params.update(models="icon_global", wind_speed_unit="ms", cell_selection="land")
    data, digest, url = c.fetch(AIR if air else c.BASE["om_forecast"], params)
    h, grid = base.parse_grid(data, {}, start, end, c.LAT, c.LON)
    n = 24 * ((end - start).days + 1)
    h = h.copy()
    warnings = []
    for k, (unit, lo, hi) in FIELDS[s].items():
        actual = data.get("hourly_units", {}).get(k)
        a = h.get(k)
        ok = (
            actual == unit
            or (unit == "μg/m³" and actual == "µg/m³")
            or (unit == "" and actual in ("index", "Index", "1", "dimensionless"))
        )
        if (
            not ok
            or not isinstance(a, list)
            or len(a) != n
            or any(v is not None and not c.number(v, lo, hi) for v in a)
        ):
            h[k] = [None] * n
            warnings.append(f"{k}: unavailable or invalid unit {actual!r}, expected {unit!r}")
    model = "cams_global" if air else "icon_global"
    loc = {
        "id": f"tsukamoto-{model}:{grid[0]:.4f},{grid[1]:.4f}",
        "name": "塚本周辺・" + model + "モデル格子",
        "kind": "grid",
        "latitude": grid[0],
        "longitude": grid[1],
    }
    out = []
    for i in range((end - start).days + 1):
        d = start + dt.timedelta(days=i)
        for m, r in ROUTES[s].items():
            arrays = [h[k][24 * i : 24 * (i + 1)] for k in r["keys"]]
            if any(len(a) != 24 or any(v is None for v in a) for a in arrays) or (
                r["p"] and min(arrays[-1]) < r["p"]
            ):
                warnings.append(f"{m} {d} missing/underground")
                continue
            v = r["fn"](*arrays)
            if c.number(v, -1e15, 1e15):
                out.append(
                    make(
                        s,
                        m,
                        d,
                        v,
                        now,
                        digest,
                        url,
                        loc,
                        {"valid_samples": 24, "expected_samples": 24},
                        extra={"model": model, "date_basis": "JST forecast target day"},
                    )
                )
    return out, warnings


def flood(now, days):
    s = "glofas520"
    start = now.date()
    end = start + dt.timedelta(days=min(days, 7) - 1)
    times = [str(start + dt.timedelta(days=i)) for i in range((end - start).days + 1)]
    out = []
    warnings = []
    for j, (key, lat, lon, name) in enumerate(RIVERS):
        try:
            data, digest, url = c.fetch(
                FLOOD,
                dict(
                    latitude=lat,
                    longitude=lon,
                    timezone="GMT",
                    start_date=str(start),
                    end_date=str(end),
                    daily="river_discharge_median,river_discharge_p25,river_discharge_p75",
                ),
            )
            a, b = data.get("latitude"), data.get("longitude")
            h = data.get("daily", {})
            units = data.get("daily_units", {})
            if (
                data.get("utc_offset_seconds") != 0
                or not c.number(a, lat - 0.15, lat + 0.15)
                or not c.number(b, lon - 0.15, lon + 0.15)
                or h.get("time") != times
            ):
                raise ValueError("flood grid/date mismatch")
            loc = {
                "id": f"glofas-{key}:{a:.4f},{b:.4f}",
                "name": name + "・モデル河道候補格子（観測所未照合）",
                "kind": "grid",
                "latitude": a,
                "longitude": b,
                "requested_latitude": lat,
                "requested_longitude": lon,
            }

            def get(k, i):
                z = h.get(k)
                return (
                    z[i]
                    if units.get(k) == "m³/s"
                    and isinstance(z, list)
                    and len(z) == len(times)
                    and c.number(z[i], 0, 1e7)
                    else None
                )

            for i, t in enumerate(times):
                med, lo, hi = [get("river_discharge_" + k, i) for k in ("median", "p25", "p75")]
                d = dt.date.fromisoformat(t)
                for m, v in [
                    (f"RIV.{17 + j * 2}", med),
                    (
                        f"RIV.{18 + j * 2}",
                        hi - lo if lo is not None and hi is not None and hi >= lo else None,
                    ),
                ]:
                    if v is None:
                        warnings.append(f"{m} {d} unavailable")
                        continue
                    out.append(
                        make(
                            s,
                            m,
                            d,
                            v,
                            now,
                            digest,
                            url,
                            loc,
                            utc_day=True,
                            extra={
                                "model": "GloFAS",
                                "date_basis": "UTC original model day",
                                "gauge_verified": False,
                            },
                        )
                    )
        except Exception as e:
            warnings.append(name + ": " + str(e)[:160])
    # Same selected cell for two nearby candidates is not independent. Keep first, mark others unavailable.
    seen = set()
    filtered = []
    duplicate = set()
    for r in out:
        loc = r["location"]
        key = (r["local_date"], loc["latitude"], loc["longitude"], r["extra"]["input_variables"][0])
        if key in seen:
            duplicate.add(r["metric_id"])
            continue
        seen.add(key)
        filtered.append(r)
    if duplicate:
        warnings.append("duplicate selected model cells omitted: " + ",".join(sorted(duplicate)))
    return filtered, warnings


def earthquakes(s, now, days):
    end = now.astimezone(c.JST).date() - dt.timedelta(days=1)
    start = end - dt.timedelta(days=days - 1)
    a, _ = c.span(start)
    _, b = c.span(end)
    japan = s == "usgs_japan520"
    params = dict(
        format="geojson",
        starttime=c.iso(a),
        endtime=c.iso(b - dt.timedelta(milliseconds=1)),
        minmagnitude=3 if japan else 4.5,
        eventtype="earthquake",
        limit=20000,
    )
    if japan:
        params.update(minlatitude=24, maxlatitude=46, minlongitude=122, maxlongitude=150)
    data, digest, url = c.fetch(c.BASE["usgs"], params)
    features = data.get("features")
    count = data.get("metadata", {}).get("count")
    if (
        data.get("type") != "FeatureCollection"
        or not isinstance(features, list)
        or len(features) >= 20000
    ):
        raise ValueError("USGS schema/limit")
    if count is None:
        count, _, _ = c.fetch(
            c.USGS_COUNT, {k: v for k, v in params.items() if k not in ("format", "limit")}
        )
    if type(count) is not int or count != len(features):
        raise ValueError("USGS incomplete count")
    seen = set()
    buckets = defaultdict(list)
    for x in features:
        p = x.get("properties", {})
        g = x.get("geometry", {})
        co = g.get("coordinates")
        eid = x.get("id")
        mag = p.get("mag")
        t = p.get("time")
        if (
            not eid
            or eid in seen
            or not c.number(mag, params["minmagnitude"], 10.5)
            or not c.number(t, 0, 1e14)
            or g.get("type") != "Point"
            or not isinstance(co, list)
            or len(co) != 3
            or not c.number(co[2], -20, 800)
        ):
            raise ValueError("USGS invalid event")
        if japan and not (24 <= co[1] <= 46 and 122 <= co[0] <= 150):
            raise ValueError("USGS box mismatch")
        seen.add(eid)
        d = dt.datetime.fromtimestamp(t / 1000, c.UTC).astimezone(c.JST).date()
        if not start <= d <= end:
            raise ValueError("USGS date mismatch")
        buckets[d].append((mag, co[2]))
    loc = {
        "id": "japan-box-24-46-122-150" if japan else "world",
        "name": "日本周辺固定矩形" if japan else "全球 USGS",
        "kind": "region" if japan else "global",
    }
    out = []
    for i in range(days):
        d = start + dt.timedelta(days=i)
        ev = buckets[d]
        mags = [m for m, z in ev]
        depth = [z for m, z in ev]
        vals = (
            [sum(m >= 4 for m in mags), sum(m >= 5 for m in mags), max(mags) if mags else None]
            if japan
            else [sum(m >= q for m in mags) for q in (5, 6, 7)]
            + [
                sum(z < 70 for z in depth),
                sum(70 <= z < 300 for z in depth),
                sum(z >= 300 for z in depth),
                st.median(depth) if depth else None,
            ]
        )
        for m, v in zip(ROUTES[s], vals):
            if v is not None:
                out.append(
                    make(
                        s,
                        m,
                        d,
                        v,
                        now,
                        digest,
                        url,
                        loc,
                        {"complete_time_window": True, "events": len(ev)},
                        extra={
                            "date_basis": "JST completed day",
                            "catalog_provisional": True,
                            "minimum_catalog_magnitude": params["minmagnitude"],
                        },
                    )
                )
    return out, []


def xml_fetch(url):
    if not url.startswith(TREAS + "?"):
        raise ValueError("Treasury allowlist")
    with c.OPENER.open(
        urllib.request.Request(
            url, headers={"User-Agent": "StudyPortal-WorldLog/5.2.0", "Accept": "application/xml"}
        ),
        timeout=25,
    ) as r:
        raw = r.read(2_000_001)
        if r.status != 200 or not raw or len(raw) > 2_000_000:
            raise ValueError("Treasury response invalid")
    return raw, hashlib.sha256(raw).hexdigest()


def treasury_parse(s, raw):
    root = ET.fromstring(raw)
    ns = {
        "a": "http://www.w3.org/2005/Atom",
        "m": "http://schemas.microsoft.com/ado/2007/08/dataservices/metadata",
        "d": "http://schemas.microsoft.com/ado/2007/08/dataservices",
    }
    if root.tag != "{" + ns["a"] + "}feed":
        raise ValueError("Treasury XML feed expected")
    out = {}
    for entry in root.findall("a:entry", ns):
        p = entry.find(".//m:properties", ns)
        if p is None:
            raise ValueError("Treasury properties missing")
        fields = {e.tag.split("}")[-1]: e.text for e in p if e.tag.startswith("{" + ns["d"] + "}")}
        d = dt.date.fromisoformat(fields["NEW_DATE"][:10])
        if d in out:
            raise ValueError("duplicate Treasury date")
        vals = {}
        for m, r in ROUTES[s].items():
            try:
                z = [float(fields[k]) for k in r["keys"]]
            except (KeyError, TypeError, ValueError):
                continue
            if all(c.number(v, -20, 30) for v in z):
                vals[m] = z[0] if len(z) == 1 else z[0] - z[1]
        out[d] = vals
    return out


def treasury(s, now, days):
    end = now.astimezone(ZoneInfo("America/New_York")).date()
    start = end - dt.timedelta(days=days - 1)
    months = sorted({(start + dt.timedelta(days=i)).strftime("%Y%m") for i in range(days)})
    out = []
    warnings = []
    loc = {"id": "us-treasury-market", "name": "米国財務省・米国市場日", "kind": "region"}
    for month in months:
        url = (
            TREAS
            + "?"
            + urllib.parse.urlencode(
                {
                    "data": "daily_treasury_real_yield_curve"
                    if s == "treasury_real520"
                    else "daily_treasury_yield_curve",
                    "field_tdr_date_value_month": month,
                }
            )
        )
        try:
            raw, digest = xml_fetch(url)
            data = treasury_parse(s, raw)
        except Exception as e:
            warnings.append(month + " " + str(e)[:180])
            continue
        for d, vals in data.items():
            if d.strftime("%Y%m") != month:
                raise ValueError("Treasury returned wrong month")
            if not start <= d <= end:
                continue
            if len(vals) != len(ROUTES[s]):
                warnings.append(
                    f"{d}: missing fields " + ",".join(sorted(set(ROUTES[s]) - set(vals)))
                )
            for m, v in vals.items():
                r = make(
                    s,
                    m,
                    d,
                    v,
                    now,
                    digest,
                    url,
                    loc,
                    extra={"date_basis": "US Eastern market date; no holiday fill"},
                )
                a = dt.datetime.combine(d, dt.time(), ZoneInfo("America/New_York"))
                r.update(valid_from=c.iso(a), valid_to=c.iso(a + dt.timedelta(days=1)))
                out.append(r)
    return out, warnings


def run(s, now, days):
    if s.startswith("om_"):
        return forecast(s, now, days)
    if s == "glofas520":
        return flood(now, days)
    if s.startswith("usgs_"):
        return earthquakes(s, now, days)
    return treasury(s, now, days)


def main():
    install()
    p = argparse.ArgumentParser()
    p.add_argument("--source", required=True, choices=SOURCES)
    p.add_argument("--mode", choices=["probe", "collect"], default="probe")
    p.add_argument("--days", type=int, default=31)
    o = p.parse_args()
    if not 1 <= o.days <= 31:
        p.error("days 1..31")
    if o.mode == "collect" and os.getenv("WORLD_520_ENABLED") != "true":
        p.error("WORLD_520_ENABLED must be true")
    s = o.source
    now = dt.datetime.now(c.UTC)
    err = None
    warnings = []
    accepted = 0
    try:
        rows, warnings = run(s, now, o.days)
        seen = {r["metric_id"] for r in rows}
        print(s, "validated", len(rows), "records; metric coverage", len(seen), "/", len(ROUTES[s]))
        for m in sorted(seen):
            rs = [r for r in rows if r["metric_id"] == m]
            last = max(rs, key=lambda r: r["local_date"])
            print(
                m,
                len(rs),
                "dates; latest",
                last["local_date"],
                last["value_numeric"],
                last["canonical_unit"],
            )
        missing = set(ROUTES[s]) - seen
        if missing:
            warnings.append("no values in window: " + ",".join(sorted(missing)))
        if not rows:
            raise ValueError(
                "no valid values; no zero/placeholder saved; " + "; ".join(warnings)[:400]
            )
        if o.mode == "collect":
            for i in range(0, len(rows), 100):
                batch = rows[i : i + 100]
                c.db_request("rpc/world500_ingest", {"p_rows": batch})
                accepted += len(batch)
    except Exception as e:
        err = type(e).__name__ + ": " + str(e)[:500]
        print(err, file=sys.stderr)
    for w in warnings:
        print("::warning::" + w)
    if o.mode == "collect":
        c.db_request(
            "rpc/world500_log",
            {
                "p_run": {
                    "run_id": c.sha([s, c.iso(now), o.mode]),
                    "source_id": s,
                    "start_at": c.iso(now),
                    "end_at": c.iso(dt.datetime.now(c.UTC)),
                    "status": "failed" if err else "partial" if warnings else "success",
                    "accepted": accepted,
                    "error": err or ("; ".join(warnings)[:500] if warnings else None),
                    "adapter_version": VERSION,
                }
            },
        )
    if err:
        sys.exit(1)


if __name__ == "__main__":
    main()
