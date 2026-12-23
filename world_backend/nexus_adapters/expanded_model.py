"""Unverified adapters. Explicit opt-in after provider/license/probe review.
Forecast/analysis are never station observations. No inferred global extreme.
Daily rows carry validated hourly samples for drill-down, not a claim of observed values.
"""

import datetime as dt, math

# metric, provider unit, canonical unit, minimum, maximum, aggregation
F = {
    "temperature_2m": ("WX.04", "°C", "℃", -100, 70, "mean"),
    "relative_humidity_2m": ("WX.08", "%", "%", 0, 100, "mean"),
    "dew_point_2m": ("WX.10", "°C", "℃", -100, 70, "mean"),
    "surface_pressure": ("WX.12", "hPa", "hPa", 300, 1100, "mean"),
    "pressure_msl": ("WX.13", "hPa", "hPa", 800, 1150, "mean"),
    "wind_speed_10m": ("WX.15", "m/s", "m/s", 0, 150, "mean"),
    "snow_depth": ("WX.23", "m", "m", 0, 30, "max"),
    "direct_radiation": ("WX.26", "W/m²", "W/m²", 0, 1600, "mean"),
    "diffuse_radiation": ("WX.27", "W/m²", "W/m²", 0, 1600, "mean"),
    "cloud_cover": ("WX.29", "%", "%", 0, 100, "mean"),
    "cloud_cover_low": ("WX.30", "%", "%", 0, 100, "mean"),
    "cloud_cover_mid": ("WX.31", "%", "%", 0, 100, "mean"),
    "cloud_cover_high": ("WX.32", "%", "%", 0, 100, "mean"),
    "visibility": ("WX.33", "m", "m", 0, 1000000, "mean"),
    "apparent_temperature": ("WX.34", "°C", "℃", -150, 100, "mean"),
    "freezing_level_height": ("UP.24", "m", "m", 0, 30000, "mean"),
    "cape": ("UP.25", "J/kg", "J/kg", 0, 15000, "max"),
}
for levels, field, ids, unit, lo, hi in [
    ([925, 850, 700, 500, 300], "temperature", [1, 2, 3, 4, 5], "°C", -120, 70),
    ([850, 700, 500], "relative_humidity", [8, 9, 10], "%", 0, 100),
    ([850, 700, 500, 300], "geopotential_height", [11, 12, 13, 14], "m", -1000, 30000),
    ([850, 700, 500, 300], "wind_speed", [15, 17, 18, 19], "m/s", 0, 200),
]:
    for level, i in zip(levels, ids):
        F[f"{field}_{level}hPa"] = (
            f"UP.{i:02}",
            unit,
            "℃" if unit == "°C" else unit,
            lo,
            hi,
            "mean",
        )
# The archive uses a deliberately smaller subset, not all forecast variables.
HIST = {
    k: v
    for k, v in F.items()
    if k
    in (
        "temperature_2m",
        "relative_humidity_2m",
        "dew_point_2m",
        "surface_pressure",
        "pressure_msl",
        "wind_speed_10m",
        "snow_depth",
        "direct_radiation",
        "diffuse_radiation",
        "cloud_cover",
        "cloud_cover_low",
        "cloud_cover_mid",
        "cloud_cover_high",
    )
}
AIR = {
    k: (m, "μg/m³", "μg/m³", 0, 100000, "mean")
    for k, m in [
        ("pm2_5", "AIR.01"),
        ("pm10", "AIR.02"),
        ("nitrogen_dioxide", "AIR.04"),
        ("sulphur_dioxide", "AIR.07"),
        ("carbon_monoxide", "AIR.08"),
        ("ozone", "AIR.09"),
        ("dust", "AIR.12"),
    ]
}
AIR["aerosol_optical_depth"] = ("AIR.13", "", "1", 0, 30, "mean")
MARINE = {
    "wave_height": ("SEA.10", "m", "m", 0, 40, "mean"),
    "wave_period": ("SEA.11", "s", "s", 0, 60, "mean"),
    "swell_wave_height": ("SEA.13", "m", "m", 0, 40, "mean"),
    "swell_wave_period": ("SEA.14", "s", "s", 0, 60, "mean"),
    "sea_surface_temperature": ("SEA.15", "°C", "℃", -5, 50, "mean"),
}
CITY = {
    "temperature_2m_max": ("GLB.06", "°C", "℃", -100, 70),
    "temperature_2m_min": ("GLB.07", "°C", "℃", -100, 70),
    "temperature_2m_mean": ("GLB.08", "°C", "℃", -100, 70),
}
# Coordinates are representative city/model points, not certified stations.
CITIES = [
    ("tokyo", "東京", 35.68, 139.76),
    ("osaka", "大阪", 34.69, 135.50),
    ("seoul", "ソウル", 37.57, 126.98),
    ("beijing", "北京", 39.90, 116.41),
    ("singapore", "シンガポール", 1.35, 103.82),
    ("delhi", "デリー", 28.61, 77.21),
    ("dubai", "ドバイ", 25.20, 55.27),
    ("london", "ロンドン", 51.51, -0.13),
    ("paris", "パリ", 48.86, 2.35),
    ("newyork", "ニューヨーク", 40.71, -74.01),
    ("losangeles", "ロサンゼルス", 34.05, -118.24),
    ("sydney", "シドニー", -33.87, 151.21),
    ("capetown", "ケープタウン", -33.92, 18.42),
]


def days_between(start, end):
    return [start + dt.timedelta(days=i) for i in range((end - start).days + 1)]


def make_loc(data, lat, lon, label, prefix):
    return {
        "id": f"{prefix}:{data['latitude']:.4f},{data['longitude']:.4f}",
        "name": label,
        "kind": "grid",
        "latitude": data["latitude"],
        "longitude": data["longitude"],
        "requested_latitude": lat,
        "requested_longitude": lon,
        "timezone": "Asia/Tokyo",
        "altitude": data.get("elevation"),
    }


class ExpandedAdapter:
    """Model adapter with an explicit collector context; no collector import."""

    def __init__(self, ctx):
        self.ctx = ctx
        self.DEFS = {
            "om_hourly": (
                ctx.BASE["om_forecast"],
                ctx.DOC["om_forecast"],
                F,
                "FCST",
                ctx.LAT,
                ctx.LON,
                "塚本周辺モデル格子",
            ),
            "om_hourly_archive": (
                ctx.BASE["om_archive"],
                ctx.DOC["om_archive"],
                HIST,
                "ANALYSIS",
                ctx.LAT,
                ctx.LON,
                "塚本周辺再解析格子",
            ),
            "om_air": (
                "https://air-quality-api.open-meteo.com/v1/air-quality",
                "https://open-meteo.com/en/docs/air-quality-api",
                AIR,
                "FCST",
                ctx.LAT,
                ctx.LON,
                "塚本周辺大気モデル格子",
            ),
            "om_marine": (
                "https://marine-api.open-meteo.com/v1/marine",
                "https://open-meteo.com/en/docs/marine-weather-api",
                MARINE,
                "FCST",
                34.55,
                135.15,
                "大阪湾代表海上格子",
            ),
            "om_cities": (
                ctx.BASE["om_forecast"],
                ctx.DOC["om_forecast"],
                CITY,
                "FCST",
                None,
                None,
                "世界主要地点モデル格子",
            ),
            "om_cities_archive": (
                ctx.BASE["om_archive"],
                ctx.DOC["om_archive"],
                CITY,
                "ANALYSIS",
                None,
                None,
                "世界主要地点再解析格子",
            ),
        }

    def install(self):
        for s, (url, doc, *_) in self.DEFS.items():
            self.ctx.BASE[s] = url
            self.ctx.DOC[s] = doc
            self.ctx.ATTR[s] = (
                "Open-Meteo / underlying model providers; source-specific attribution and non-commercial terms must be reviewed before activation"
            )

    def check_grid(self, data, lat, lon, limit=0.6):
        if (
            data.get("utc_offset_seconds") != 32400
            or not self.ctx.number(data.get("latitude"), -90, 90)
            or not self.ctx.number(data.get("longitude"), -180, 180)
        ):
            raise ValueError("invalid grid/timezone")
        if abs(data["latitude"] - lat) > limit or abs(data["longitude"] - lon) > limit:
            raise ValueError("grid too far")

    def parse_hourly(self, data, digest, url, source, now, start, end):
        _, _, fields, kind, lat, lon, label = self.DEFS[source]
        self.check_grid(data, lat, lon)
        h = data.get("hourly")
        u = data.get("hourly_units")
        days = days_between(start, end)
        times = [f"{d.isoformat()}T{i:02}:00" for d in days for i in range(24)]
        if not isinstance(h, dict) or not isinstance(u, dict) or h.get("time") != times:
            raise ValueError("hourly coverage/time mismatch")
        for k, (m, unit, _, lo, hi, _) in fields.items():
            if u.get(k) != unit or not isinstance(h.get(k), list) or len(h[k]) != len(times):
                raise ValueError("missing column/unit " + k + ": " + str(u.get(k)))
            if any(v is not None and not self.ctx.number(v, lo, hi) for v in h[k]):
                raise ValueError("out of range " + k)
        loc = make_loc(
            data, lat, lon, label, "osaka-bay" if source == "om_marine" else "tsukamoto-grid"
        )
        out = []
        for i, d in enumerate(days):
            for k, (m, rawunit, unit, lo, hi, agg) in fields.items():
                vals = h[k][i * 24 : (i + 1) * 24]
                # Pressure levels below model ground excluded; if no pressure field, skip such records.
                if "hPa" in k:
                    level = int(k.split("_")[-1][:-3])
                    sp = h.get("surface_pressure", [])[i * 24 : (i + 1) * 24]
                    vals = [
                        v if len(sp) == 24 and sp[j] is not None and sp[j] >= level else None
                        for j, v in enumerate(vals)
                    ]
                valid = [v for v in vals if v is not None]
                if not valid:
                    continue
                v = max(valid) if agg == "max" else sum(valid) / len(valid)
                snap = self.ctx.iso(now) if kind == "FCST" else ""
                # A partial day's mean/max is explicitly a partial aggregate, never a full-day observation.
                summaries = [(m, v, agg, agg + " of non-null hourly samples")]
                if (
                    source == "om_hourly"
                    and k == "visibility"
                    and len(valid) == 24
                    and all(self.ctx.number(sample, 0, 200000) for sample in valid)
                ):
                    # DWD ICON no longer supplies visibility. Reuse the existing
                    # default-model forecast request, preserving its own source ID.
                    summaries.append(("WX.57", min(valid), "min", "min of all 24 hourly samples"))
                for metric, value, aggregation, formula in summaries:
                    out.append(
                        self.ctx.record(
                            source,
                            metric,
                            d,
                            kind,
                            round(value, 5),
                            unit,
                            now,
                            digest,
                            url,
                            loc,
                            "モデル値・観測局実測ではない",
                            snapshot=snap,
                            coverage={"valid_hours": len(valid), "expected": 24},
                            extra={
                                "variable": k,
                                "raw_unit": rawunit,
                                "aggregation": aggregation,
                                "resolution": "day_with_hourly_samples",
                                "hourly_values": vals,
                                "hourly_start_jst": d.isoformat() + "T00:00",
                                "formula": formula,
                            },
                        )
                    )
        return out

    def parse_cities(self, data, digest, url, source, now, start, end):
        kind = self.DEFS[source][3]
        ds = days_between(start, end)
        out = []
        if not isinstance(data, list) or len(data) != len(CITIES):
            raise ValueError("city coverage mismatch")
        for obj, (key, label, lat, lon) in zip(data, CITIES):
            self.check_grid(obj, lat, lon)
            loc = make_loc(obj, lat, lon, label + "・モデル格子", key)
            h = obj.get("daily", {})
            u = obj.get("daily_units", {})
            if h.get("time") != [d.isoformat() for d in ds]:
                raise ValueError("city date mismatch")
            for k, (m, rawunit, unit, lo, hi) in CITY.items():
                if u.get(k) != rawunit or not isinstance(h.get(k), list) or len(h[k]) != len(ds):
                    raise ValueError("city unit/column " + k)
                for d, v in zip(ds, h[k]):
                    if v is None:
                        continue
                    if not self.ctx.number(v, lo, hi):
                        raise ValueError("city temperature invalid")
                    out.append(
                        self.ctx.record(
                            source,
                            m,
                            d,
                            kind,
                            v,
                            unit,
                            now,
                            digest,
                            url,
                            loc,
                            "JST区間・主要地点モデル値（現地暦日/実測ではない）",
                            snapshot=self.ctx.iso(now) if kind == "FCST" else "",
                            extra={
                                "variable": k,
                                "raw_unit": rawunit,
                                "reference_metric": {
                                    "GLB.06": "WX.01",
                                    "GLB.07": "WX.02",
                                    "GLB.08": "WX.03",
                                }[m],
                            },
                        )
                    )
            for hi, lo, mean in zip(
                h["temperature_2m_max"], h["temperature_2m_min"], h["temperature_2m_mean"]
            ):
                if (
                    hi is not None
                    and lo is not None
                    and (hi < lo or mean is not None and not lo <= mean <= hi)
                ):
                    raise ValueError("city extrema inconsistent")
        return out

    def run(self, source, now, days, start_override=None, end_override=None):
        url, doc, fields, kind, lat, lon, _ = self.DEFS[source]
        today = now.astimezone(self.ctx.JST).date()
        archive = kind == "ANALYSIS"
        end = today - dt.timedelta(days=5) if archive else today + dt.timedelta(days=2)
        start = end - dt.timedelta(days=days - 1) if archive else today
        if start_override is not None:
            if (
                not archive
                or end_override is None
                or end_override > end
                or start_override > end_override
            ):
                raise ValueError("unsupported archive range")
            start, end = start_override, end_override
        params = {
            "timezone": "Asia/Tokyo",
            "start_date": start.isoformat(),
            "end_date": end.isoformat(),
        }
        if source.startswith("om_cities"):
            params.update(
                latitude=",".join(str(x[2]) for x in CITIES),
                longitude=",".join(str(x[3]) for x in CITIES),
                daily=",".join(CITY),
                models="era5" if archive else "best_match",
            )
            parser = self.parse_cities
        else:
            params.update(latitude=lat, longitude=lon, hourly=",".join(fields))
            parser = self.parse_hourly
            if source in ("om_hourly", "om_hourly_archive"):
                params.update(wind_speed_unit="ms", models="era5" if archive else "best_match")
        return parser(
            *self.ctx.fetch(url, params), source, dt.datetime.now(self.ctx.UTC), start, end
        )
