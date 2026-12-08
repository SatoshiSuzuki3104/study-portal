"""Independent public-data adapters. Probe is read-only; records are never invented.
Date conventions: weather and earthquake JST; NOAA daily indices UTC and ECB publication date are explicitly labelled.
"""

import argparse, collections, datetime as dt, hashlib, json, math, os, re, sys, urllib.request, urllib.parse, xml.etree.ElementTree as ET
import collect as c
from nexus_core import inclusive_date_window
from sea_readback import audit_marine_rows
import expanded as x

VERSION = "5.0.6-extra2"
SWPC = "https://services.swpc.noaa.gov"
URLS = {
    "om_extra_surface": (
        c.BASE["om_forecast"],
        c.DOC["om_forecast"],
        "Open-Meteo / underlying model providers",
    ),
    "om_extra_upper": (
        c.BASE["om_forecast"],
        c.DOC["om_forecast"],
        "Open-Meteo / underlying model providers",
    ),
    "om_extra_conv": (
        c.BASE["om_forecast"],
        c.DOC["om_forecast"],
        "Open-Meteo / underlying model providers",
    ),
    "om_extra_air": (x.DEFS["om_air"][0], x.DEFS["om_air"][1], "Open-Meteo / CAMS"),
    "om_extra_marine": (
        x.DEFS["om_marine"][0],
        x.DEFS["om_marine"][1],
        "Open-Meteo / underlying marine models",
    ),
    "noaa_solar_daily": (
        SWPC + "/text/daily-solar-indices.txt",
        "https://www.spaceweather.gov/products/solar-cycle-progression",
        "NOAA SWPC Daily Solar Data",
    ),
    "noaa_kp_series": (
        SWPC + "/products/noaa-planetary-k-index.json",
        c.DOC["noaa_swpc"],
        "NOAA SWPC estimated Kp",
    ),
    "noaa_plasma": (
        SWPC + "/json/rtsw/rtsw_wind_1m.json",
        "https://www.spaceweather.gov/products/solar-wind",
        "NOAA SWPC RTSW active spacecraft",
    ),
    "noaa_mag": (
        SWPC + "/json/rtsw/rtsw_mag_1m.json",
        "https://www.spaceweather.gov/products/solar-wind",
        "NOAA SWPC RTSW active spacecraft",
    ),
    "ecb_fx": (
        "https://www.ecb.europa.eu/stats/eurofxref/eurofxref-hist-90d.xml",
        "https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/index.en.html",
        "European Central Bank reference rates",
    ),
    "usgs_japan_box": (c.USGS_COUNT, c.DOC["usgs"], "USGS Earthquake Catalog"),
}
# Strict per-variable bounds and units; unsupported model variables remain missing, never zero-filled.
SURFACE = {
    "temperature_2m": (("°C",), -100, 70),
    "dew_point_2m": (("°C",), -100, 70),
    "pressure_msl": (("hPa",), 800, 1150),
    "wind_speed_10m": (("m/s",), 0, 150),
    "wind_direction_10m": (("°",), 0, 360),
    "precipitation": (("mm",), 0, 2000),
}
UPPER = {
    "temperature_850hPa": (("°C",), -120, 70),
    "relative_humidity_850hPa": (("%",), 0, 100),
    "surface_pressure": (("hPa",), 300, 1100),
    "wind_direction_850hPa": (("°",), 0, 360),
    "wind_direction_300hPa": (("°",), 0, 360),
    "geopotential_height_1000hPa": (("m",), -1000, 30000),
    "geopotential_height_500hPa": (("m",), -1000, 30000),
}
CONV = {
    "convective_inhibition": (("J/kg",), -15000, 15000),
    "total_column_integrated_water_vapour": (("kg/m²", "mm"), 0, 150),
}
AIR = {"us_aqi": (("USAQI", "US AQI", "AQI", ""), 0, 1000)}
MARINE = {
    "wave_direction": (("°",), 0, 360),
    "ocean_current_direction": (("°",), 0, 360),
    "ocean_current_velocity": (("m/s",), 0, 20),
}
# metric, unit, descriptive route. Used by ledger generator and tests.
ROUTES = {
    "om_extra_surface": {
        "WX.03": ("℃", "hourly temperature mean"),
        "WX.09": ("g/m³", "absolute humidity from T and dew point"),
        "WX.11": ("hPa", "vapour pressure from dew point"),
        "WX.14": ("hPa", "daily mean MSL pressure difference"),
        "WX.16": ("m/s", "max hourly 10m mean wind speed, not gust"),
        "WX.18": ("°", "speed-weighted vector mean direction"),
        "WX.20": ("mm", "max hourly precipitation"),
        "UP.27": ("m", "approximate surface parcel LCL height AGL"),
    },
    "om_extra_upper": {
        "UP.06": ("K", "Bolton equivalent potential temperature at 850 hPa"),
        "UP.07": ("K", "dry potential temperature at 850 hPa"),
        "UP.16": ("°", "circular mean wind direction 850 hPa"),
        "UP.20": ("°", "circular mean wind direction 300 hPa"),
        "UP.23": ("m", "1000–500 hPa geopotential thickness"),
    },
    "om_extra_conv": {
        "UP.26": ("J/kg", "hourly CIN daily maximum magnitude"),
        "UP.30": ("mm", "total column water vapour daily mean"),
    },
    "om_extra_air": {
        "AIR.14": ("US AQI", "daily max of hourly US AQI model, not official daily AQI")
    },
    "om_extra_marine": {
        "SEA.12": ("°", "circular mean wave direction"),
        "SEA.18": ("m/s", "daily mean ocean current speed"),
        "SEA.19": ("°", "speed-weighted current direction toward"),
    },
    "noaa_solar_daily": {
        "SW.01": ("個", "SESC daily sunspot number UTC"),
        "SW.02": ("sfu", "daily F10.7 UTC"),
        "SW.05": ("件", "M + X class daily flare count UTC"),
    },
    "noaa_kp_series": {
        "SW.12": ("Kp", "last completed 3-hour interval of JST day, all intervals in details"),
        "SW.15": ("G", "estimated daily maximum G class from Kp, provisional"),
    },
    "noaa_plasma": {
        "SW.06": ("km/s", "latest valid active spacecraft speed per JST day"),
        "SW.07": ("個/cm³", "latest valid active proton density per JST day"),
        "SW.08": ("K", "latest valid active proton temperature per JST day"),
        "SW.11": ("nPa", "proton-only dynamic pressure at latest valid paired density and speed"),
    },
    "noaa_mag": {
        "SW.09": ("nT", "latest valid active Bt per JST day"),
        "SW.10": ("nT", "latest valid active Bz GSM per JST day"),
    },
    "ecb_fx": {
        "FIN.07": ("円/USD", "ECB EUR cross reference rate"),
        "FIN.08": ("円/EUR", "ECB reference rate"),
        "FIN.09": ("USD/EUR", "ECB reference rate"),
        "FIN.10": ("円/GBP", "ECB EUR cross reference rate"),
        "FIN.23": ("円", "USDJPY change vs previous published business day"),
    },
    "usgs_japan_box": {"EQ.02": ("件", "USGS M>=3 box 24–46 N, 122–150 E, earthquake only")},
}


def install():
    for s, (url, doc, attr) in URLS.items():
        c.DOC[s] = doc
        c.ATTR[s] = attr


def fetch_raw(source, params=None):
    url = URLS[source][0]
    if params:
        url += "?" + urllib.parse.urlencode(params)
    with c.OPENER.open(
        urllib.request.Request(
            url, headers={"User-Agent": "StudyPortal-WorldLog/5.0.6 noncommercial", "Accept": "*/*"}
        ),
        timeout=35,
    ) as r:
        raw = r.read(12_000_001)
        if r.status != 200 or len(raw) > 12_000_000 or not raw:
            raise ValueError("invalid HTTP response")
    return raw, hashlib.sha256(raw).hexdigest(), url


def rec(s, m, day, kind, v, now, digest, url, loc, quality, **extra):
    if isinstance(v, (int, float)):
        if not math.isfinite(v):
            raise ValueError("nonfinite")
        v = round(v, 6)
    r = c.record(
        s,
        m,
        day,
        kind,
        v,
        ROUTES[s][m][0],
        now,
        digest,
        url,
        loc,
        quality,
        snapshot=c.iso(now) if kind == "FCST" else "",
        extra={"formula": ROUTES[s][m][1], **extra},
    )
    r["adapter_version"] = VERSION
    return r


def mean(v):
    return sum(v) / len(v)


def e_sat(t):
    return 6.112 * math.exp(17.67 * t / (t + 243.5))


def lcl_t(t, td):
    return 1 / (1 / (td - 56) + math.log(t / td) / 800) + 56


def direction(vals, weights=None):
    if not vals:
        return None
    w = weights or [1] * len(vals)
    sx = sum(a * math.sin(math.radians(v)) for v, a in zip(vals, w))
    sy = sum(a * math.cos(math.radians(v)) for v, a in zip(vals, w))
    if sum(w) <= 0 or math.hypot(sx, sy) < 1e-6 * sum(w):
        return None
    return math.degrees(math.atan2(sx, sy)) % 360


def theta_e(t, rh):
    if rh <= 0:
        return None
    tk = t + 273.15
    e = e_sat(t) * rh / 100
    if not 0 < e < 850:
        return None
    ln = math.log(e / 6.112)
    td = 243.5 * ln / (17.67 - ln) + 273.15
    tl = lcl_t(tk, min(td, tk))
    r = 0.622 * e / (850 - e)
    return (
        tk
        * (1000 / (850 - e)) ** 0.2854
        * (tk / tl) ** (0.28 * r)
        * math.exp((3036 / tl - 1.78) * r * (1 + 0.448 * r))
    )


def parse_weather(s, data, digest, url, now, start, end):
    fields, lat, lon, label = {
        "om_extra_surface": (SURFACE, c.LAT, c.LON, "塚本周辺モデル格子"),
        "om_extra_upper": (UPPER, c.LAT, c.LON, "塚本周辺モデル格子"),
        "om_extra_conv": (CONV, c.LAT, c.LON, "塚本周辺モデル格子"),
        "om_extra_air": (AIR, c.LAT, c.LON, "塚本周辺大気モデル格子"),
        "om_extra_marine": (MARINE, 34.55, 135.15, "大阪湾代表海上格子"),
    }[s]
    x.check_grid(data, lat, lon)
    loc = x.make_loc(
        data, lat, lon, label, "osaka-bay" if s == "om_extra_marine" else "tsukamoto-grid"
    )
    days = x.days_between(start, end)
    h = data["hourly"]
    units = data["hourly_units"]
    times = [f"{d.isoformat()}T{i:02}:00" for d in days for i in range(24)]
    if h["time"] != times:
        raise ValueError("hourly time coverage mismatch")
    for k, (u, lo, hi) in fields.items():
        if units.get(k) not in u or not isinstance(h.get(k), list) or len(h[k]) != len(times):
            raise ValueError("missing column or unit: " + k + " " + str(units.get(k)))
        if any(v is not None and not c.number(v, lo, hi) for v in h[k]):
            raise ValueError("invalid number " + k)
    rows = []
    prev = None
    for i, d in enumerate(days):
        z = {k: h[k][i * 24 : (i + 1) * 24] for k in fields}

        def agg(m, vals, fn=mean, **extra):
            valid = [v for v in vals if v is not None]
            if not valid:
                return
            v = fn(valid)
            if v is None:
                return
            r = rec(
                s,
                m,
                d,
                "FCST",
                v,
                now,
                digest,
                url,
                loc,
                "モデル予報・日集計（実測ではない）",
                **extra,
            )
            r["coverage"] = {"valid_hours": len(valid), "expected": 24}
            rows.append(r)

        def pair(*ks):
            return [
                (j, tuple(z[k][j] for k in ks))
                for j in range(24)
                if all(z[k][j] is not None for k in ks)
            ]

        def calc(m, ks, fn):
            vs = [None] * 24
            for j, args in pair(*ks):
                vs[j] = fn(*args)
            agg(m, vs)

        if s == "om_extra_surface":
            agg("WX.03", z["temperature_2m"])
            agg("WX.16", z["wind_speed_10m"], max)
            agg("WX.20", z["precipitation"], max)
            agg("WX.11", [e_sat(t) if t is not None else None for t in z["dew_point_2m"]])
            calc(
                "WX.09",
                ("temperature_2m", "dew_point_2m"),
                lambda t, td: 216.7 * e_sat(td) / (t + 273.15),
            )
            calc(
                "UP.27",
                ("temperature_2m", "dew_point_2m"),
                lambda t, td: max(
                    0, (t + 273.15 - lcl_t(t + 273.15, min(td, t) + 273.15)) * 1004 / 9.80665
                ),
            )
            a = pair("wind_direction_10m", "wind_speed_10m")
            a = [v for _, v in a if v[1] > 0]
            if a:
                v = direction([p[0] for p in a], [p[1] for p in a])
                agg("WX.18", [v] * len(a))
            pressure = z["pressure_msl"]
            cur = mean(pressure) if all(v is not None for v in pressure) else None
            if prev is not None and cur is not None:
                agg(
                    "WX.14", [cur - prev] * 24, previous_date=(d - dt.timedelta(days=1)).isoformat()
                )
            prev = cur
        elif s == "om_extra_upper":
            # Mask subterranean pressure levels, including the 1000 hPa thickness endpoint.
            for k in list(z):
                if k.endswith("hPa"):
                    lev = int(k.split("_")[-1][:-3])
                    z[k] = [
                        v if sp is not None and sp >= lev else None
                        for v, sp in zip(z[k], z["surface_pressure"])
                    ]
            calc("UP.06", ("temperature_850hPa", "relative_humidity_850hPa"), theta_e)
            calc("UP.07", ("temperature_850hPa",), lambda t: (t + 273.15) * (1000 / 850) ** 0.2854)
            agg("UP.16", z["wind_direction_850hPa"], direction)
            agg("UP.20", z["wind_direction_300hPa"], direction)
            calc(
                "UP.23",
                ("geopotential_height_1000hPa", "geopotential_height_500hPa"),
                lambda a, b: b - a if b >= a else None,
            )
        elif s == "om_extra_conv":
            agg(
                "UP.26",
                [abs(v) if v is not None else None for v in z["convective_inhibition"]],
                max,
            )
            agg("UP.30", z["total_column_integrated_water_vapour"])
        elif s == "om_extra_air":
            agg("AIR.14", z["us_aqi"], max, standard="US AQI; maximum hourly model index")
        elif s == "om_extra_marine":
            agg("SEA.12", z["wave_direction"], direction)
            agg("SEA.18", z["ocean_current_velocity"])
            a = [
                v for _, v in pair("ocean_current_direction", "ocean_current_velocity") if v[1] > 0
            ]
            if a:
                agg("SEA.19", [direction([p[0] for p in a], [p[1] for p in a])] * len(a))
    return rows


def weather(s, now, days):
    today = now.astimezone(c.JST).date()
    start = today - dt.timedelta(days=1) if s == "om_extra_surface" else today
    end = today + dt.timedelta(days=2)
    lat, lon = (34.55, 135.15) if s == "om_extra_marine" else (c.LAT, c.LON)
    fields = {
        "om_extra_surface": SURFACE,
        "om_extra_upper": UPPER,
        "om_extra_conv": CONV,
        "om_extra_air": AIR,
        "om_extra_marine": MARINE,
    }[s]
    params = {
        "latitude": lat,
        "longitude": lon,
        "timezone": "Asia/Tokyo",
        "start_date": start.isoformat(),
        "end_date": end.isoformat(),
        "hourly": ",".join(fields),
    }
    if s in ("om_extra_surface", "om_extra_upper", "om_extra_conv", "om_extra_marine"):
        params["wind_speed_unit"] = "ms"
    raw, digest, url = fetch_raw(s, params)
    return [
        r
        for r in parse_weather(s, json.loads(raw), digest, url, now, start, end)
        if r["local_date"] >= today.isoformat()
    ]


def date_window(now, days):
    return inclusive_date_window(now, days, c.JST)


def solar_daily(raw, digest, url, now, days):
    s = "noaa_solar_daily"
    text = raw.decode("ascii")
    start, end = date_window(now, days)
    out = []
    seen = set()
    loc = {
        "id": "sun-utc",
        "name": "太陽・NOAA日次（UTC日付）",
        "kind": "global",
        "timezone": "UTC",
    }
    if "Daily Solar Data" not in text or "Sunspot" not in text or "10.7cm" not in text:
        raise ValueError("solar daily header mismatch")
    for line in text.splitlines():
        if not re.match(r"^\s*\d{4}\s+\d{1,2}\s+\d{1,2}\s+", line):
            continue
        a = line.split()
        if len(a) != 16:
            raise ValueError("solar daily column mismatch")
        day = dt.date(*map(int, a[:3]))
        if day in seen:
            raise ValueError("duplicate solar day")
        seen.add(day)
        if not start <= day <= end or day >= now.date():
            continue
        for m, v in [
            ("SW.01", int(a[4])),
            ("SW.02", int(a[3])),
            ("SW.05", int(a[10]) + int(a[11]) if int(a[10]) >= 0 and int(a[11]) >= 0 else -1),
        ]:
            if v < 0:
                continue
            if not 0 <= v <= 5000:
                raise ValueError("solar daily range")
            r = rec(
                s,
                m,
                day,
                "OBS",
                v,
                now,
                digest,
                url,
                loc,
                "NOAA公表UTC暦日・速報・JST日集計とは異なる",
                provider_date=day.isoformat(),
                date_basis="UTC",
            )
            r["valid_from"] = c.iso(dt.datetime.combine(day, dt.time(), c.UTC))
            r["valid_to"] = c.iso(dt.datetime.combine(day + dt.timedelta(days=1), dt.time(), c.UTC))
            out.append(r)
    return out


def kp_series(raw, digest, url, now, days):
    s = "noaa_kp_series"
    start, end = date_window(now, days)
    out = []
    for base in c.parse_noaa(json.loads(raw), digest, url, now):
        d = dt.date.fromisoformat(base["local_date"])
        vals = base["extra"]["interval_start_values"]
        if not start <= d <= end:
            continue
        latest = max(vals)
        g = max(0, min(5, int(math.floor(max(vals.values()))) - 4))
        quality = "NOAA推定値・完了済み3時間区間・正式な磁気嵐警報ではない"
        for m, v in [("SW.12", vals[latest]), ("SW.15", g)]:
            r = rec(
                s,
                m,
                d,
                "OBS",
                v,
                now,
                digest,
                url,
                base["location"],
                quality,
                samples=vals,
                latest_interval=latest,
            )
            r["coverage"] = base["coverage"]
            out.append(r)
    return out


def parse_time(t):
    if not isinstance(t, str):
        raise ValueError("timestamp missing")
    p = dt.datetime.fromisoformat(t.replace("Z", "+00:00"))
    return p.replace(tzinfo=c.UTC) if p.tzinfo is None else p.astimezone(c.UTC)


def solar_wind(s, raw, digest, url, now, days):
    data = json.loads(raw)
    start, end = date_window(now, days)
    loc = {
        "id": "sun-earth-l1-active",
        "name": "太陽風・L1付近のNOAA選定主衛星",
        "kind": "global",
        "timezone": "UTC",
    }
    out = []
    latest = {}
    if (
        not isinstance(data, list)
        or not data
        or not isinstance(data[0], dict)
        or "active" not in data[0]
    ):
        raise ValueError("RTSW 2026 object format required")
    fields = (
        {
            "SW.06": ("proton_speed", 0, 3000),
            "SW.07": ("proton_density", 0, 1000),
            "SW.08": ("proton_temperature", 0, 1e8),
        }
        if s == "noaa_plasma"
        else {"SW.09": ("bt", 0, 500), "SW.10": ("bz_gsm", -500, 500)}
    )
    for row in data:
        if row.get("active") is not True:
            continue
        t = parse_time(row["time_tag"])
        d = t.astimezone(c.JST).date()
        if not start <= d <= end or t > now:
            continue

        def put(m, v):
            if (d, m) not in latest or t > latest[d, m][0]:
                latest[d, m] = (t, v, row.get("source"))

        for m, (k, lo, hi) in fields.items():
            v = row.get(k)
            if c.number(v, lo, hi):
                put(m, v)
        if (
            s == "noaa_plasma"
            and c.number(row.get("proton_speed"), 0, 3000)
            and c.number(row.get("proton_density"), 0, 1000)
        ):
            put("SW.11", 1.67262192369e-6 * row["proton_density"] * row["proton_speed"] ** 2)
    for (d, m), (t, v, spacecraft) in sorted(latest.items()):
        out.append(
            rec(
                s,
                m,
                d,
                "OBS",
                v,
                now,
                digest,
                url,
                loc,
                "当日取得可能な最新有効1分値・日平均ではない・運用速報",
                sample_time=c.iso(t),
                spacecraft=spacecraft,
            )
        )
    return out


def fx(raw, digest, url, now, days):
    s = "ecb_fx"
    start, end = date_window(now, days)
    root = ET.fromstring(raw)
    history = {}
    out = []
    loc = {
        "id": "ecb-fx",
        "name": "ECB公表基準レート（欧州営業日）",
        "kind": "global",
        "timezone": "Europe/Frankfurt",
    }
    for e in root.iter():
        if "time" not in e.attrib:
            continue
        d = dt.date.fromisoformat(e.attrib["time"])
        rates = {
            a.attrib["currency"]: float(a.attrib["rate"])
            for a in e
            if "currency" in a.attrib and "rate" in a.attrib
        }
        if d in history or not all(
            c.number(rates.get(k), 0.00001, 100000) for k in ("JPY", "USD", "GBP")
        ):
            raise ValueError("ECB reference rate data mismatch")
        history[d] = rates
    if not history:
        raise ValueError("ECB dates missing")
    prev = None
    for d, r in sorted(history.items()):
        usd = r["JPY"] / r["USD"]
        if start <= d <= end and d <= now.date():
            metrics = {
                "FIN.07": usd,
                "FIN.08": r["JPY"],
                "FIN.09": r["USD"],
                "FIN.10": r["JPY"] / r["GBP"],
            }
            if prev is not None:
                metrics["FIN.23"] = usd - prev[1]
            for m, v in metrics.items():
                out.append(
                    rec(
                        s,
                        m,
                        d,
                        "OBS",
                        v,
                        now,
                        digest,
                        url,
                        loc,
                        "ECB公表基準値・終値/リアルタイム取引値ではない・休場日は未記録",
                        provider_date=d.isoformat(),
                        previous_business_date=prev[0].isoformat() if prev else None,
                        raw_eur_rates={k: r[k] for k in ("JPY", "USD", "GBP")},
                    )
                )
        prev = (d, usd)
    return out


def japan_eq(now, days):
    s = "usgs_japan_box"
    start, end = date_window(now, days)
    out = []
    loc = {
        "id": "japan-box-24-46-122-150",
        "name": "日本周辺固定矩形（北緯24–46°、東経122–150°）",
        "kind": "region",
        "timezone": "Asia/Tokyo",
    }
    for d in x.days_between(start, end):
        a, b = c.span(d)
        last = min(now, b - dt.timedelta(milliseconds=1))
        if last < a:
            continue
        raw, digest, url = fetch_raw(
            s,
            {
                "starttime": c.iso(a),
                "endtime": last.isoformat(timespec="milliseconds"),
                "minmagnitude": 3,
                "minlatitude": 24,
                "maxlatitude": 46,
                "minlongitude": 122,
                "maxlongitude": 150,
                "eventtype": "earthquake",
            },
        )
        n = json.loads(raw)
        if type(n) is not int or not 0 <= n <= 100000:
            raise ValueError("USGS count not a nonnegative integer")
        r = rec(
            s,
            "EQ.02",
            d,
            "OBS",
            n,
            now,
            digest,
            url,
            loc,
            "USGSカタログ速報・国内有感地震数ではない・検知能力の地域差あり",
            minmagnitude=3,
            box=[24, 46, 122, 150],
        )
        r["coverage"] = {"through": c.iso(last), "complete_time_window": now >= b}
        out.append(r)
    return out


def run(s, now, days):
    if s.startswith("om_extra_"):
        return weather(s, now, days)
    if s == "usgs_japan_box":
        return japan_eq(now, days)
    raw, digest, url = fetch_raw(s)
    if s == "noaa_solar_daily":
        return solar_daily(raw, digest, url, now, days)
    if s == "noaa_kp_series":
        return kp_series(raw, digest, url, now, days)
    if s in ("noaa_plasma", "noaa_mag"):
        return solar_wind(s, raw, digest, url, now, days)
    if s == "ecb_fx":
        return fx(raw, digest, url, now, days)
    raise ValueError("unknown source")


def main():
    install()
    p = argparse.ArgumentParser()
    p.add_argument("--mode", choices=["probe", "collect"], default="probe")
    p.add_argument("--days", type=int, default=7)
    p.add_argument("--source", choices=tuple(URLS), required=True)
    o = p.parse_args()
    s = o.source
    if not 1 <= o.days <= 30:
        p.error("days 1..30")
    if o.mode == "collect" and os.getenv("WORLD_EXTRA_ENABLED") != "true":
        p.error("WORLD_EXTRA_ENABLED must be true for writes")
    now = dt.datetime.now(c.UTC)
    rows = []
    err = None
    accepted = 0
    try:
        rows = run(s, now, o.days)
        if not rows:
            raise ValueError("no valid records in requested interval; not a zero")
        ids = {r["metric_id"] for r in rows}
        print(
            s,
            "validated records",
            len(rows),
            "metrics",
            sorted(ids),
            "missing metrics",
            sorted(set(ROUTES[s]) - ids),
        )
        for m in sorted(ids):
            r = max((r for r in rows if r["metric_id"] == m), key=lambda r: r["local_date"])
            print(
                m,
                r["local_date"],
                r["value_numeric"] if r["value_numeric"] is not None else r["value_text"],
                r["canonical_unit"],
            )
        if o.mode == "collect":
            for i in range(0, len(rows), 100):
                batch = rows[i : i + 100]
                response = c.db_request("rpc/world500_ingest", {"p_rows": batch})
                accepted += int(response) if s == "om_extra_marine" else len(batch)
            audit_marine_rows(rows)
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
