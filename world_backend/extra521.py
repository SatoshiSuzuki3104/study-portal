"""5.2.1: ECB cross rates, marine, solar observations, seismic regions and climate indices.
All adapters are read-only in probe; absent data are never replaced by zero.
"""

import argparse, csv, io, datetime as dt, hashlib, json, math, os, re, statistics as st, sys, urllib.parse, urllib.request, xml.etree.ElementTree as ET
from collections import defaultdict
from zoneinfo import ZoneInfo
import collect as c
from sea_readback import audit_marine_rows
import extra506 as old
import extra520 as prev

VERSION = "5.2.1a"
ECB_DOC = old.URLS["ecb_fx"][1]
ECB = old.URLS["ecb_fx"][0]
MARINE = "https://marine-api.open-meteo.com/v1/marine"
MARINE_DOC = "https://open-meteo.com/en/docs/marine-weather-api"
SWPC = "https://services.swpc.noaa.gov"
SWDOC = "https://www.spaceweather.gov/products/solar-wind"
SOLAR_DOC = "https://www.spaceweather.gov/products/solar-and-geophysical-activity-summary"
CPC = "https://ftp.cpc.ncep.noaa.gov/cwlinks/"
SOURCES = {}
ROUTES = defaultdict(dict)
FIELDS = defaultdict(dict)


def source(s, doc, attr, kind):
    SOURCES[s] = (doc, attr, kind)


source(
    "ecb_cross521",
    ECB_DOC,
    "ECB reference rates; JPY cross calculated by Study Portal (not trade prices)",
    "DERIVED",
)
for s in ("marine_osaka521", "marine_kii521"):
    source(
        s,
        MARINE_DOC,
        "Open-Meteo / MeteoFrance MFWAM, SMOC (EU Copernicus Marine Service), ECMWF WAM, NOAA GFS, DWD GWAM; non-commercial model forecast",
        "FCST",
    )
source("solar_plasma521", SWDOC, "NOAA SWPC RTSW primary spacecraft", "OBS")
source("solar_mag521", SWDOC, "NOAA SWPC RTSW primary spacecraft", "OBS")
source("solar_daily521", SOLAR_DOC, "NOAA SWPC Daily Solar Data", "OBS")
source("usgs_regions521", prev.DOC_EQ, "USGS Earthquake Catalog", "OBS")
source(
    "treasury_spread521",
    prev.DOC_TREAS,
    "U.S. Treasury; nominal minus real par yield calculated by Study Portal",
    "DERIVED",
)
CPC_SPEC = {
    "ao": (
        "北極振動 AO",
        "norm.daily.ao.cdas.z1000.19500101_current.csv",
        "https://www.cpc.ncep.noaa.gov/products/precip/CWlink/daily_ao_index/ao_body.html",
    ),
    "aao": (
        "南極振動 AAO",
        "norm.daily.aao.cdas.z700.19790101_current.csv",
        "https://www.cpc.ncep.noaa.gov/products/precip/CWlink/daily_ao_index/aao/aao_body.html",
    ),
    "nao": (
        "北大西洋振動 NAO",
        "norm.daily.nao.cdas.z500.19500101_current.csv",
        "https://www.cpc.ncep.noaa.gov/products/precip/CWlink/pna/nao_body.html",
    ),
    "pna": (
        "太平洋・北米パターン PNA",
        "norm.daily.pna.cdas.z500.19500101_current.csv",
        "https://www.cpc.ncep.noaa.gov/products/precip/CWlink/pna/pna_body.html",
    ),
}
for k, (n, f, d) in CPC_SPEC.items():
    source("cpc_" + k + "521", d, "NOAA NWS Climate Prediction Center", "ANALYSIS")


def route(s, m, n, u, keys, formula, fn=None):
    assert all(m not in r for r in ROUTES.values())
    ROUTES[s][m] = dict(name=n, unit=u, keys=list(keys), formula=formula, fn=fn)


FX = dict(
    AUD="豪ドル",
    CAD="カナダドル",
    CHF="スイスフラン",
    CNY="人民元",
    HKD="香港ドル",
    SGD="シンガポールドル",
    KRW="韓国ウォン",
    INR="インドルピー",
    IDR="インドネシアルピア",
    MYR="マレーシアリンギット",
    THB="タイバーツ",
    PHP="フィリピンペソ",
    NZD="NZドル",
    SEK="スウェーデンクローナ",
    NOK="ノルウェークローネ",
    DKK="デンマーククローネ",
    PLN="ポーランドズロチ",
    CZK="チェココルナ",
    HUF="ハンガリーフォリント",
    RON="ルーマニアレウ",
    ISK="アイスランドクローナ",
    MXN="メキシコペソ",
    BRL="ブラジルレアル",
    ZAR="南アフリカランド",
    TRY="トルコリラ",
    ILS="イスラエルシェケル",
)
for i, (k, n) in enumerate(FX.items(), 71):
    route(
        "ecb_cross521",
        f"FIN.{i}",
        f"{n}対円 ECB換算（{k}）",
        f"円/{k}",
        ["JPY", k],
        f"同一欧州営業日のEUR基準JPY/{k}。独自換算・取引価格ではない",
    )
for i, y in enumerate((5, 7, 10, 20, 30), 97):
    route(
        "treasury_spread521",
        f"FIN.{i}",
        f"米国債{y}年 名目−実質パー利回り差",
        "pt",
        [f"BC_{y}YEAR", f"TC_{y}YEAR"],
        "米国市場日の同年限名目−実質パー利回り。期待インフレの参考指標で厳密な予測ではない",
    )
PLASMA = {"proton_speed": (0, 3000), "proton_density": (0, 1000), "proton_temperature": (0, 1e8)}
MAG = {"bt": (0, 500), "bz_gsm": (-500, 500), "by_gsm": (-500, 500)}
for i, (n, u, k, fn) in enumerate(
    [
        ("太陽風速度 早朝平均", "km/s", ["proton_speed"], st.mean),
        ("太陽風速度 早朝最大", "km/s", ["proton_speed"], max),
        ("太陽風陽子密度 早朝平均", "個/cm³", ["proton_density"], st.mean),
        ("太陽風陽子密度 早朝最大", "個/cm³", ["proton_density"], max),
        ("太陽風陽子温度 早朝平均", "K", ["proton_temperature"], st.mean),
        (
            "太陽風陽子動圧 早朝平均",
            "nPa",
            ["proton_density", "proton_speed"],
            lambda n, v: st.mean(1.67262192369e-6 * a * b * b for a, b in zip(n, v)),
        ),
    ],
    21,
):
    route(
        "solar_plasma521",
        f"SW.{i}",
        n,
        u,
        k,
        "JST 00:00–06:00の主衛星1分値の" + ("最大" if fn == max else "平均"),
        fn,
    )
for i, (n, u, k, fn) in enumerate(
    [
        ("惑星間磁場Bt 早朝平均", "nT", ["bt"], st.mean),
        ("惑星間磁場Bt 早朝最大", "nT", ["bt"], max),
        ("惑星間磁場Bz GSM 早朝平均", "nT", ["bz_gsm"], st.mean),
        ("惑星間磁場Bz GSM 早朝最小", "nT", ["bz_gsm"], min),
        ("惑星間磁場By GSM 早朝平均", "nT", ["by_gsm"], st.mean),
        (
            "南向き磁場Bz 早朝時間割合",
            "%",
            ["bz_gsm"],
            lambda a: 100 * sum(x < 0 for x in a) / len(a),
        ),
    ],
    27,
):
    route("solar_mag521", f"SW.{i}", n, u, k, "JST 00:00–06:00の主衛星1分値：" + n, fn)
SOLAR = [
    ("黒点総面積", "百万分の太陽半球", 5),
    ("新活動領域数", "件", 6),
    ("C級X線フレア数", "件", 9),
    ("M級X線フレア数", "件", 10),
    ("X級X線フレア数", "件", 11),
    ("光学フレア S級件数", "件", 12),
    ("光学フレア 1級件数", "件", 13),
    ("光学フレア 2級件数", "件", 14),
    ("光学フレア 3級件数", "件", 15),
]
for i, (n, u, j) in enumerate(SOLAR, 33):
    route(
        "solar_daily521",
        f"SW.{i}",
        n,
        u,
        [f"DSD_column_{j + 1}"],
        "NOAA Daily Solar Data 原典UTC暦日",
    )


def circular(a, weights=None):
    weights = [1] * len(a) if weights is None else weights
    z = sum(
        w * complex(math.cos(math.radians(v)), math.sin(math.radians(v)))
        for v, w in zip(a, weights)
    )
    total = sum(weights)
    return (
        math.degrees(math.atan2(z.imag, z.real)) % 360
        if total > 0 and abs(z) > total * 1e-8
        else None
    )


M = ("m", 0, 50)
T = ("°C", -5, 50)
P = ("s", 0, 80)
A = ("°", 0, 360)
V = ("m/s", 0, 20)
L = ("m", -20, 20)


def marine_route(s, i, n, u, fields, fn, formula):
    for k, spec in fields.items():
        FIELDS[s][k] = spec
    route(s, f"SEA.{i}", n, u, list(fields), formula, fn)


s = "marine_osaka521"
prefix = "大阪湾モデル "
for i, n, k, spec, fn in [
    (37, "海面水温 日最低", "sea_surface_temperature", T, min),
    (38, "海面水温 日最高", "sea_surface_temperature", T, max),
    (39, "海流速度 日最大", "ocean_current_velocity", V, max),
]:
    marine_route(
        s,
        i,
        prefix + n,
        "℃" if spec == T else "m/s",
        {k: spec},
        fn,
        "24時刻の" + ("最小" if fn == min else "最大"),
    )
for i, n, f in [(40, "海流東向き成分 日平均", math.sin), (41, "海流北向き成分 日平均", math.cos)]:
    marine_route(
        s,
        i,
        prefix + n,
        "m/s",
        {"ocean_current_velocity": V, "ocean_current_direction": A},
        lambda a, b, f=f: st.mean(v * f(math.radians(d)) for v, d in zip(a, b)),
        "流れの向かう方向を東西・南北成分に分解し24時刻平均",
    )
for i, n, k in [
    (42, "風浪波向 円平均", "wind_wave_direction"),
    (43, "うねり波向 円平均", "swell_wave_direction"),
]:
    marine_route(s, i, prefix + n, "°", {k: A}, circular, "24時刻円平均・波の来る方向")
for i, n, fn in [
    (44, "全球平均海面基準 海面高度 日最低", min),
    (45, "全球平均海面基準 海面高度 日最高", max),
    (46, "全球平均海面基準 海面高度 日較差", lambda a: max(a) - min(a)),
]:
    marine_route(
        s,
        i,
        prefix + n,
        "m",
        {"sea_level_height_msl": L},
        fn,
        "24時刻の海面高度集計。潮位表・実測ではない",
    )
marine_route(
    s,
    47,
    prefix + "気圧による海面高度変化 日平均",
    "m",
    {"invert_barometer_height": L},
    st.mean,
    "逆気圧効果24時刻平均（海面高度に含まれる成分）",
)
marine_route(
    s,
    48,
    prefix + "深海波近似 波形勾配 日平均",
    "無次元",
    {"wave_height": M, "wave_period": P},
    lambda a, b: st.mean(h / (9.80665 * t * t / (2 * math.pi)) for h, t in zip(a, b))
    if all(t > 0 for t in b)
    else None,
    "H/(gT²/2π) の平均・深海波近似参考値、浅海では適用に注意",
)
s = "marine_kii521"
prefix = "紀伊水道沖モデル "
for i, n, k, spec, fn, u in [
    (49, "有義波高 日平均", "wave_height", M, st.mean, "m"),
    (50, "全波平均周期 日平均", "wave_period", P, st.mean, "s"),
    (51, "波向 円平均", "wave_direction", A, circular, "°"),
    (52, "うねり波高 日平均", "swell_wave_height", M, st.mean, "m"),
    (53, "うねり周期 日平均", "swell_wave_period", P, st.mean, "s"),
    (54, "海面水温 日平均", "sea_surface_temperature", T, st.mean, "℃"),
    (55, "海流速度 日平均", "ocean_current_velocity", V, st.mean, "m/s"),
]:
    marine_route(
        s,
        i,
        prefix + n,
        u,
        {k: spec},
        fn,
        "紀伊水道沖の24時刻" + ("円平均" if fn == circular else "平均"),
    )
marine_route(
    s,
    56,
    prefix + "海流方向 速度加重円平均",
    "°",
    {"ocean_current_direction": A, "ocean_current_velocity": V},
    circular,
    "流れの向かう方向を速度で加重した円平均",
)
REGIONS = [
    ("alaska", "アラスカ周辺", 50, 72, -180, -130),
    ("california", "カリフォルニア周辺", 32, 42, -125, -114),
    ("central", "中米周辺", 7, 24, -105, -77),
    ("andes", "アンデス西岸周辺", -56, 7, -82, -65),
    ("iceland", "アイスランド周辺", 63, 68, -26, -12),
    ("med", "地中海周辺", 30, 46, -6, 40),
    ("himalaya", "ヒマラヤ周辺", 25, 37, 65, 100),
    ("taiwan", "台湾周辺", 21, 26, 119, 122),
    ("indonesia", "インドネシア周辺", -11, 5, 95, 141),
    ("philippines", "フィリピン周辺", 5, 21, 116, 130),
    ("nz", "ニュージーランド周辺", -49, -33, 165, 180),
    ("tonga", "トンガ・フィジー東方周辺", -30, -12, -180, -170),
]
for i, (key, n, la, lb, lo, hi) in enumerate(REGIONS):
    for j, (label, u) in enumerate([("M4.5以上地震数", "件"), ("M4.5以上最大M", "M")]):
        route(
            "usgs_regions521",
            f"EQ.{26 + i * 2 + j}",
            f"{n} 固定矩形 {label}",
            u,
            ["mag", "time", "coordinates"],
            f"JST完了日、M≥4.5、緯度[{la},{lb})経度[{lo},{hi})、{label}。行政境界ではない",
        )
for i, (k, (n, f, d)) in enumerate(CPC_SPEC.items(), 1):
    route(
        "cpc_" + k + "521",
        f"CLM.{i:02}",
        n + " 日指数",
        "指数",
        [k],
        "NOAA CPC 正規化日指数（原典日、解析値）",
    )


def install():
    c.BASE.update(
        marine521=MARINE,
        solar_plasma521=old.URLS["noaa_plasma"][0],
        solar_mag521=old.URLS["noaa_mag"][0],
    )
    for s, (doc, attr, kind) in SOURCES.items():
        c.DOC[s] = doc
        c.ATTR[s] = attr


def raw_fetch(url):
    allowed = {
        ECB,
        SWPC + "/text/daily-solar-indices.txt",
        *[CPC + v[1] for v in CPC_SPEC.values()],
    }
    if url not in allowed:
        raise ValueError("raw source allowlist")
    with c.OPENER.open(
        urllib.request.Request(
            url, headers={"User-Agent": "StudyPortal-WorldLog/5.2.1", "Accept": "*/*"}
        ),
        timeout=25,
    ) as res:
        raw = res.read(4_000_001)
        if res.status != 200 or not raw or len(raw) > 4_000_000:
            raise ValueError("invalid response")
    return raw, hashlib.sha256(raw).hexdigest(), url


def make(s, m, d, v, now, digest, url, loc, *, coverage=None, extra=None, window=None):
    r = ROUTES[s][m]
    kind = SOURCES[s][2]
    quality = {
        "FCST": "モデル予報・実測ではない・航海用途不可",
        "DERIVED": "公式公表値から独自算定",
        "OBS": "原典公表値・速報改訂あり",
        "ANALYSIS": "NOAA CPC解析値・改訂あり",
    }[kind]
    a = c.record(
        s,
        m,
        d,
        kind,
        round(v, 10),
        r["unit"],
        now,
        digest,
        url,
        loc,
        quality,
        coverage=coverage,
        extra={"formula": r["formula"], "input_variables": r["keys"], **(extra or {})},
    )
    a["adapter_version"] = VERSION
    if window:
        a.update(valid_from=c.iso(window[0]), valid_to=c.iso(window[1]))
    return a


def span(d, tz=c.UTC):
    a = dt.datetime.combine(d, dt.time(), tz)
    return a, a + dt.timedelta(days=1)


def window(now, days, tz=c.UTC, completed=False):
    end = now.astimezone(tz).date() - dt.timedelta(days=int(completed))
    return end - dt.timedelta(days=days - 1), end


def fx_parse(raw, now, days, digest, url):
    s = "ecb_cross521"
    root = ET.fromstring(raw)
    start, end = window(now, days, ZoneInfo("Europe/Berlin"))
    out = []
    seen = set()
    warn = []
    loc = {
        "id": "ecb-cross-jpy",
        "name": "ECB公表基準・円クロス換算（欧州営業日）",
        "kind": "region",
    }
    for e in root.iter():
        if "time" not in e.attrib:
            continue
        d = dt.date.fromisoformat(e.attrib["time"])
        rates = {}
        if d in seen:
            raise ValueError("duplicate ECB date")
        seen.add(d)
        for x in e:
            if "currency" not in x.attrib:
                continue
            k = x.attrib["currency"]
            if k in rates:
                raise ValueError("duplicate ECB currency")
            try:
                rates[k] = float(x.attrib["rate"])
            except (KeyError, ValueError):
                rates[k] = None
        if not start <= d <= end:
            continue
        if not c.number(rates.get("JPY"), 0.000001, 1e8):
            warn.append(f"{d}: JPY unavailable")
            continue
        for m, r in ROUTES[s].items():
            k = r["keys"][1]
            v = rates.get(k)
            if not c.number(v, 0.000001, 1e8):
                warn.append(f"{d}: {k} missing")
                continue
            out.append(
                make(
                    s,
                    m,
                    d,
                    rates["JPY"] / v,
                    now,
                    digest,
                    url,
                    loc,
                    extra={
                        "date_basis": "ECB European business date",
                        "raw_eur_rates": {"JPY": rates["JPY"], k: v},
                        "modified": "JPY cross rate calculation; no transaction use",
                    },
                    window=span(d, ZoneInfo("Europe/Berlin")),
                )
            )
    if not seen:
        raise ValueError("ECB dates missing")
    return out, warn


def marine(s, now, days):
    start = now.astimezone(c.JST).date()
    end = start + dt.timedelta(days=min(days, 3) - 1)
    lat, lon = (34.55, 135.15) if s == "marine_osaka521" else (33.95, 134.95)
    label = "大阪湾" if s == "marine_osaka521" else "紀伊水道沖"
    p = dict(
        latitude=lat,
        longitude=lon,
        timezone="Asia/Tokyo",
        start_date=str(start),
        end_date=str(end),
        hourly=",".join(FIELDS[s]),
        cell_selection="sea",
    )
    data, digest, url = c.fetch(MARINE, p)
    if (
        data.get("utc_offset_seconds") != 32400
        or not c.number(data.get("latitude"), lat - 0.25, lat + 0.25)
        or not c.number(data.get("longitude"), lon - 0.25, lon + 0.25)
    ):
        raise ValueError("marine grid/timezone mismatch")
    h = data.get("hourly", {})
    units = data.get("hourly_units", {})
    times = [
        (dt.datetime.combine(start, dt.time()) + dt.timedelta(hours=i)).isoformat(
            timespec="minutes"
        )
        for i in range(24 * ((end - start).days + 1))
    ]
    if h.get("time") != times:
        raise ValueError("marine date mismatch")
    arrays = {}
    warn = []
    out = []
    loc = {
        "id": f"{s}:{data['latitude']:.4f},{data['longitude']:.4f}",
        "name": label + "代表海上モデル格子",
        "kind": "grid",
        "latitude": data["latitude"],
        "longitude": data["longitude"],
        "requested_latitude": lat,
        "requested_longitude": lon,
    }
    for k, (u, lo, hi) in FIELDS[s].items():
        a = h.get(k)
        actual = units.get(k)
        factor = 1
        if k == "ocean_current_velocity" and actual == "km/h":
            factor = 1 / 3.6
        elif actual != u:
            warn.append(f"{k}: unit {actual!r} not {u!r}")
            continue
        if not isinstance(a, list) or len(a) != len(times):
            warn.append(k + ": missing column")
            continue
        arrays[k] = [v * factor if c.number(v, lo / factor, hi / factor) else None for v in a]
    for i in range((end - start).days + 1):
        d = start + dt.timedelta(days=i)
        for m, r in ROUTES[s].items():
            if not all(k in arrays for k in r["keys"]):
                continue
            z = [arrays[k][i * 24 : (i + 1) * 24] for k in r["keys"]]
            if any(len(a) != 24 or None in a for a in z):
                continue
            v = r["fn"](*z)
            if v is not None and math.isfinite(v):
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
                        coverage={"expected_samples": 24, "valid_samples": 24},
                        extra={
                            "model": "marine best_match",
                            "raw_units": {k: units[k] for k in r["keys"]},
                            "not_for_navigation": True,
                        },
                    )
                )
    return out, warn


def solar_wind(s, data, now, days, digest, url):
    if (
        not isinstance(data, list)
        or not data
        or not isinstance(data[0], dict)
        or "active" not in data[0]
    ):
        raise ValueError("RTSW object format required")
    spec = PLASMA if s == "solar_plasma521" else MAG
    start, end = window(now, days, c.JST)
    byday = defaultdict(dict)
    warn = []
    out = []
    loc = {"id": "rtsw-l1-00-06-jst", "name": "L1 NOAA主衛星・JST早朝00–06時", "kind": "global"}
    for x in data:
        if x.get("active") is not True:
            continue
        t = old.parse_time(x["time_tag"])
        local = t.astimezone(c.JST)
        d = local.date()
        if not start <= d <= end or local.hour >= 6 or t > now or local.second or local.microsecond:
            continue
        minute = local.hour * 60 + local.minute
        if minute in byday[d]:
            raise ValueError("duplicate active minute")
        byday[d][minute] = x
    for d, rs in sorted(byday.items()):
        a, _ = span(d, c.JST)
        b = a + dt.timedelta(hours=6)
        if b > now:
            continue
        for m, r in ROUTES[s].items():
            rows = [
                rs[i]
                for i in sorted(rs)
                if all(c.number(rs[i].get(k), *spec[k]) for k in r["keys"])
            ]
            n = len(rows)
            if n < 324:
                warn.append(f"{d} {m}: only {n}/360 minutes")
                continue
            z = [[x[k] for x in rows] for k in r["keys"]]
            v = r["fn"](*z)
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
                    coverage={
                        "expected_samples": 360,
                        "valid_samples": n,
                        "complete_time_window": True,
                    },
                    extra={
                        "date_basis": "JST fixed 00:00–06:00",
                        "spacecraft": sorted({str(x.get("source", "unknown")) for x in rows}),
                    },
                    window=(a, b),
                )
            )
            if n < 360:
                warn.append(f"{d} {m}: partial {n}/360; no UI comparison")
    return out, warn


def solar_daily(raw, now, days, digest, url):
    s = "solar_daily521"
    text = raw.decode("ascii")
    start, end = window(now, days, c.UTC, True)
    out = []
    seen = set()
    loc = {"id": "solar-dsd-utc", "name": "NOAA 太陽日次UTC", "kind": "global"}
    if not all(k in text for k in ("Daily Solar Data", "Sunspot", "10.7cm", "Optical")):
        raise ValueError("DSD header mismatch")
    for line in text.splitlines():
        if not re.match(r"^\s*\d{4}\s+\d{1,2}\s+\d{1,2}\s+", line):
            continue
        z = line.split()
        if len(z) != 16:
            raise ValueError("DSD column mismatch")
        d = dt.date(*map(int, z[:3]))
        if d in seen:
            raise ValueError("duplicate DSD day")
        seen.add(d)
        if not start <= d <= end:
            continue
        for (m, r), (_, _, j) in zip(ROUTES[s].items(), SOLAR):
            try:
                v = int(z[j])
            except ValueError:
                continue
            if 0 <= v <= 100000:
                out.append(make(s, m, d, v, now, digest, url, loc, window=span(d)))
    if not seen:
        raise ValueError("DSD no dates")
    return out, []


def earthquakes(now, days):
    s = "usgs_regions521"
    start, end = window(now, days, c.JST, True)
    a, _ = c.span(start)
    _, b = c.span(end)
    p = dict(
        format="geojson",
        starttime=c.iso(a),
        endtime=c.iso(b - dt.timedelta(milliseconds=1)),
        minmagnitude=4.5,
        eventtype="earthquake",
        limit=20000,
    )
    data, digest, url = c.fetch(c.BASE["usgs"], p)
    features = data.get("features")
    count = data.get("metadata", {}).get("count")
    if (
        data.get("type") != "FeatureCollection"
        or not isinstance(features, list)
        or len(features) >= 20000
    ):
        raise ValueError("USGS schema or limit")
    if count is None:
        count, _, _ = c.fetch(
            c.USGS_COUNT, {k: v for k, v in p.items() if k not in ("format", "limit")}
        )
    if type(count) is not int or count != len(features):
        raise ValueError("USGS incomplete response")
    buckets = defaultdict(list)
    seen = set()
    out = []
    for x in features:
        prop = x.get("properties", {})
        g = x.get("geometry", {})
        co = g.get("coordinates")
        eid = x.get("id")
        m = prop.get("mag")
        t = prop.get("time")
        if (
            not isinstance(eid, str)
            or not eid
            or eid in seen
            or not c.number(m, 4.5, 10.5)
            or not c.number(t, 0, 1e14)
            or g.get("type") != "Point"
            or not isinstance(co, list)
            or len(co) != 3
            or not c.number(co[0], -180, 180)
            or not c.number(co[1], -90, 90)
        ):
            raise ValueError("invalid USGS event")
        seen.add(eid)
        d = dt.datetime.fromtimestamp(t / 1000, c.UTC).astimezone(c.JST).date()
        if not start <= d <= end:
            raise ValueError("USGS event date outside window")
        lon, lat = co[:2]
        lon = -180 if lon == 180 else lon
        for i, (key, n, la, lb, lo, hi) in enumerate(REGIONS):
            if la <= lat < lb and lo <= lon < hi:
                buckets[d, i].append(m)
    for j in range(days):
        d = start + dt.timedelta(days=j)
        for i, (key, n, *box) in enumerate(REGIONS):
            ev = buckets[d, i]
            loc = {"id": "usgs-box-" + key, "name": n + "固定矩形", "kind": "region", "bounds": box}
            for k, v in enumerate((len(ev), max(ev) if ev else None)):
                if v is not None:
                    out.append(
                        make(
                            s,
                            f"EQ.{26 + i * 2 + k}",
                            d,
                            v,
                            now,
                            digest,
                            url,
                            loc,
                            coverage={"complete_time_window": True, "events": len(ev)},
                            extra={
                                "bounds": box,
                                "minimum_magnitude": 4.5,
                                "no_event_max_missing": True,
                            },
                        )
                    )
    return out, []


def cpc_parse(s, raw, now, days, digest, url):
    # CDAS analysis CSV; never use GFS/GEFS forecast columns or guess by position.
    key = s[4:-3]
    field = key + "_index_cdas"
    start, end = window(now, days, c.UTC)
    out = []
    seen = set()
    missing = []
    m = next(iter(ROUTES[s]))
    loc = {"id": "cpc-" + key, "name": "NOAA CPC 大気循環解析", "kind": "global"}
    table = csv.reader(io.StringIO(raw.decode("utf-8-sig")), strict=True)
    header = next((row for row in table if any(x.strip() for x in row)), [])
    header = [x.strip().lower() for x in header]
    print(s, "CDAS CSV header", repr(header[:20]), "source", url, flush=True)
    required = ("year", "month", "day", field)
    if len(set(header)) != len(header) or not all(k in header for k in required):
        raise ValueError(
            "CPC CDAS CSV header mismatch; expected "
            + repr(required)
            + "; received "
            + repr(header[:20])
        )
    indices = [header.index(k) for k in required]
    for row in table:
        if not any(x.strip() for x in row):
            continue
        if len(row) != len(header):
            raise ValueError("CPC CDAS row width mismatch at CSV line " + str(table.line_num))
        y, mo, da, value = (row[i].strip() for i in indices)
        try:
            d = dt.date(int(y), int(mo), int(da))
        except ValueError as exc:
            raise ValueError("CPC CDAS invalid date at CSV line " + str(table.line_num)) from exc
        if d in seen:
            raise ValueError("duplicate CPC date " + str(d))
        seen.add(d)
        if not start <= d <= end:
            continue
        if value.lower() in ("", "na", "nan", "null", "n/a", "missing", "--"):
            missing.append(str(d))
            continue
        try:
            v = float(value)
        except ValueError as exc:
            raise ValueError("CPC CDAS invalid index at CSV line " + str(table.line_num)) from exc
        if not c.number(v, -20, 20):
            missing.append(str(d))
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
                extra={"date_basis": "CPC analysis date UTC", "product": "CDAS", "column": field},
                window=span(d),
            )
        )
    if not seen:
        raise ValueError("CPC CDAS empty data")
    out.sort(key=lambda r: r["local_date"])
    print(
        s,
        "available dates",
        min(seen),
        max(seen),
        "requested",
        start,
        end,
        "valid rows",
        len(out),
        flush=True,
    )
    warnings = []
    if missing:
        warnings.append("CPC CDAS missing/invalid values: " + ",".join(missing))
    absent = [
        str(start + dt.timedelta(days=i))
        for i in range(days)
        if start + dt.timedelta(days=i) not in seen
    ]
    if absent:
        warnings.append("CPC CDAS dates not yet available: " + ",".join(absent))
    return out, warnings


def treasury_fields(raw, month, keys):
    root = ET.fromstring(raw)
    ns = {
        "a": "http://www.w3.org/2005/Atom",
        "m": "http://schemas.microsoft.com/ado/2007/08/dataservices/metadata",
        "d": "http://schemas.microsoft.com/ado/2007/08/dataservices",
    }
    out = {}
    if root.tag != "{" + ns["a"] + "}feed":
        raise ValueError("Treasury XML expected")
    for ent in root.findall("a:entry", ns):
        props = ent.find(".//m:properties", ns)
        if props is None:
            raise ValueError("Treasury properties missing")
        z = {e.tag.split("}")[-1]: e.text for e in props if e.tag.startswith("{" + ns["d"] + "}")}
        d = dt.date.fromisoformat(z["NEW_DATE"][:10])
        if d in out or d.strftime("%Y%m") != month:
            raise ValueError("Treasury date mismatch")
        out[d] = {}
        for k in keys:
            try:
                v = float(z[k])
            except (KeyError, ValueError, TypeError):
                continue
            if c.number(v, -20, 30):
                out[d][k] = v
    return out


def treasury(now, days):
    s = "treasury_spread521"
    tz = ZoneInfo("America/New_York")
    start, end = window(now, days, tz)
    months = sorted({(start + dt.timedelta(days=i)).strftime("%Y%m") for i in range(days)})
    loc = {"id": "treasury-us-market", "name": "米国財務省・市場日", "kind": "region"}
    out = []
    warn = []
    for month in months:
        urls = [
            prev.TREAS
            + "?"
            + urllib.parse.urlencode({"data": k, "field_tdr_date_value_month": month})
            for k in ("daily_treasury_yield_curve", "daily_treasury_real_yield_curve")
        ]
        try:
            raw1, h1 = prev.xml_fetch(urls[0])
            raw2, h2 = prev.xml_fetch(urls[1])
            nom = treasury_fields(raw1, month, {r["keys"][0] for r in ROUTES[s].values()})
            real = treasury_fields(raw2, month, {r["keys"][1] for r in ROUTES[s].values()})
        except Exception as e:
            warn.append(month + " " + str(e)[:150])
            continue
        for d in sorted(set(nom) & set(real)):
            if not start <= d <= end:
                continue
            for m, r in ROUTES[s].items():
                a, b = r["keys"]
                if a in nom[d] and b in real[d]:
                    out.append(
                        make(
                            s,
                            m,
                            d,
                            nom[d][a] - real[d][b],
                            now,
                            c.sha([h1, h2]),
                            urls[0],
                            loc,
                            extra={
                                "real_source_url": urls[1],
                                "date_basis": "US market date",
                                "nominal": nom[d][a],
                                "real": real[d][b],
                            },
                            window=span(d, tz),
                        )
                    )
    return out, warn


def run(s, now, days):
    if s == "ecb_cross521":
        raw, h, u = raw_fetch(ECB)
        return fx_parse(raw, now, days, h, u)
    if s.startswith("marine_"):
        return marine(s, now, days)
    if s in ("solar_plasma521", "solar_mag521"):
        data, h, u = c.fetch(c.BASE[s])
        return solar_wind(s, data, now, days, h, u)
    if s == "solar_daily521":
        raw, h, u = raw_fetch(SWPC + "/text/daily-solar-indices.txt")
        return solar_daily(raw, now, days, h, u)
    if s == "usgs_regions521":
        return earthquakes(now, days)
    if s == "treasury_spread521":
        return treasury(now, days)
    if s.startswith("cpc_"):
        raw, h, u = raw_fetch(CPC + CPC_SPEC[s[4:-3]][1])
        return cpc_parse(s, raw, now, days, h, u)
    raise ValueError("unknown source")


def main():
    install()
    p = argparse.ArgumentParser()
    p.add_argument("--source", required=True, choices=SOURCES)
    p.add_argument("--mode", choices=["probe", "collect"], default="probe")
    p.add_argument("--days", type=int, default=31)
    o = p.parse_args()
    if not 1 <= o.days <= 31:
        p.error("days 1..31")
    if o.mode == "collect" and os.getenv("WORLD_521_ENABLED") != "true":
        p.error("WORLD_521_ENABLED must be true")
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
        if set(ROUTES[s]) - seen:
            warnings.append("no values in window: " + ",".join(sorted(set(ROUTES[s]) - seen)))
        if not rows:
            raise ValueError("no valid rows; no placeholders saved")
        if o.mode == "collect":
            for i in range(0, len(rows), 100):
                batch = rows[i : i + 100]
                response = c.db_request("rpc/world500_ingest", {"p_rows": batch})
                if s in ("marine_osaka521", "marine_kii521"):
                    accepted += int(response)
                else:
                    accepted += len(batch)
            audit_marine_rows(rows)
    except Exception as e:
        err = type(e).__name__ + ": " + str(e)[:500]
        print(err, file=sys.stderr)
    for w in warnings[:100]:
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
