"""Forecast-only soil, surface and pressure-level metrics. No observation substitution."""

import argparse, datetime as dt, math, os, statistics, sys
import collect as c

VERSION = "5.1.2"
DOC = "https://open-meteo.com/en/docs"
URL = c.BASE["om_forecast"]
MODEL = "icon_global"
SOURCES = {
    "om_soil512": "土壌・地表環境",
    "om_surface512": "地上気象・水収支",
    "om_shear512": "高層気象・鉛直シア",
    "om_vorticity512": "500hPa相対渦度",
}
# input variable, source unit, permitted physical range
SOIL = {
    **{f"soil_temperature_{n}cm": ("°C", -100, 100) for n in (0, 6, 18, 54)},
    **{
        f"soil_moisture_{n}cm": ("m³/m³", 0, 1)
        for n in ("0_to_1", "1_to_3", "3_to_9", "9_to_27", "27_to_81")
    },
}
SURFACE = {
    "vapour_pressure_deficit": ("kPa", 0, 20),
    "evapotranspiration": ("mm", -20, 30),
    "et0_fao_evapotranspiration": ("mm", 0, 30),
    "precipitation": ("mm", 0, 500),
}
UPPER = {
    "surface_pressure": ("hPa", 300, 1100),
    **{
        f"{k}_{p}hPa": u
        for p in (925, 850, 500)
        for k, u in [("wind_speed", ("m/s", 0, 200)), ("wind_direction", ("°", 0, 360))]
    },
    **{
        f"{k}_{p}hPa": u
        for p in (850, 500)
        for k, u in [("temperature", ("°C", -100, 65)), ("geopotential_height", ("m", -500, 20000))]
    },
}
VORT = {
    "wind_speed_500hPa": ("m/s", 0, 200),
    "wind_direction_500hPa": ("°", 0, 360),
    "surface_pressure": ("hPa", 300, 1100),
}
# id, display name, unit, variables, aggregation / formula
ROUTES = {s: {} for s in SOURCES}


def route(s, m, name, unit, keys, formula):
    ROUTES[s][m] = (name, unit, tuple(keys), formula)


for i, n in enumerate((0, 6, 18, 54), 1):
    route(
        "om_soil512",
        f"SOIL.{i:02}",
        "地温 " + str(n) + "cm 日平均",
        "℃",
        [f"soil_temperature_{n}cm"],
        "24時刻の算術平均",
    )
for i, (a, b) in enumerate(((0, 1), (1, 3), (3, 9), (9, 27), (27, 81)), 5):
    route(
        "om_soil512",
        f"SOIL.{i:02}",
        f"土壌水分 {a}–{b}cm 日平均",
        "m³/m³",
        [f"soil_moisture_{a}_to_{b}cm"],
        "24時刻の体積含水率平均",
    )
route("om_soil512", "SOIL.10", "地表面最低温度", "℃", ["soil_temperature_0cm"], "24時刻の最小値")
route("om_soil512", "SOIL.11", "地表面最高温度", "℃", ["soil_temperature_0cm"], "24時刻の最大値")
route(
    "om_soil512",
    "SOIL.12",
    "土壌水分 0–27cm 層平均",
    "m³/m³",
    list(SOIL)[4:8],
    "各層厚1・2・6・18cmで加重平均し24時刻平均",
)
route(
    "om_surface512",
    "WX.36",
    "水蒸気圧不足量 VPD 日平均",
    "kPa",
    ["vapour_pressure_deficit"],
    "24時刻平均",
)
route(
    "om_surface512",
    "WX.37",
    "水蒸気圧不足量 VPD 日最大",
    "kPa",
    ["vapour_pressure_deficit"],
    "24時刻最大",
)
route(
    "om_surface512",
    "WX.38",
    "蒸発散量",
    "mm",
    ["evapotranspiration"],
    "JST 0時〜翌0時の前1時間量24個合計",
)
route(
    "om_surface512",
    "WX.39",
    "基準蒸発散量 ET₀",
    "mm",
    ["et0_fao_evapotranspiration"],
    "JST 0時〜翌0時の前1時間量24個合計・FAO56",
)
route(
    "om_surface512",
    "WX.40",
    "降水時間数（0.1mm以上）",
    "h",
    ["precipitation"],
    "JST 0時〜翌0時の1時間降水量0.1mm以上の時間数",
)
for m, a, b in [("UP.31", 850, 500), ("UP.33", 925, 850)]:
    route(
        "om_shear512",
        m,
        f"{a}–{b}hPa 鉛直風シア",
        "m/s",
        [
            "surface_pressure",
            *[f"{k}_{p}hPa" for p in (a, b) for k in ("wind_speed", "wind_direction")],
        ],
        "24時刻の水平風ベクトル差の大きさの平均",
    )
route(
    "om_shear512",
    "UP.32",
    "850–500hPa 気温減率",
    "℃/km",
    [
        "surface_pressure",
        "temperature_850hPa",
        "temperature_500hPa",
        "geopotential_height_850hPa",
        "geopotential_height_500hPa",
    ],
    "(T850−T500)/(Z500−Z850)×1000 の24時刻平均",
)
route(
    "om_vorticity512",
    "UP.22",
    "500hPa渦度",
    "s⁻¹",
    list(VORT),
    "相対渦度 ζ=[∂v/∂λ−∂(u cosφ)/∂φ]/(R cosφ)、周囲4格子の中心差分・24時刻平均",
)
FIELDS = {
    "om_soil512": SOIL,
    "om_surface512": SURFACE,
    "om_shear512": UPPER,
    "om_vorticity512": VORT,
}
# Nearest ICON grid, points separated by ~0.5 degree. Use returned coordinates in derivatives.
POINTS = [(c.LAT, c.LON - 0.5), (c.LAT, c.LON + 0.5), (c.LAT - 0.5, c.LON), (c.LAT + 0.5, c.LON)]


def install():
    for s in SOURCES:
        c.DOC[s] = DOC
        c.ATTR[s] = "Open-Meteo / DWD ICON Global (CC BY 4.0; non-commercial API)"


def parse_grid(data, fields, start, end, lat, lon):
    if not isinstance(data, dict) or data.get("utc_offset_seconds") != 32400:
        raise ValueError("grid/timezone mismatch")
    a, b = data.get("latitude"), data.get("longitude")
    if not c.number(a, lat - 0.25, lat + 0.25) or not c.number(b, lon - 0.25, lon + 0.25):
        raise ValueError("grid coordinate mismatch")
    h = data.get("hourly", {})
    units = data.get("hourly_units", {})
    times = [
        (dt.datetime.combine(start, dt.time()) + dt.timedelta(hours=i)).isoformat(
            timespec="minutes"
        )
        for i in range(24 * ((end - start).days + 1))
    ]
    if h.get("time") != times:
        raise ValueError("hourly date coverage mismatch")
    for k, (unit, lo, hi) in fields.items():
        if units.get(k) != unit:
            raise ValueError(f"unit mismatch {k}: {units.get(k)!r} expected {unit!r}")
        arr = h.get(k)
        if not isinstance(arr, list) or len(arr) != len(times):
            raise ValueError("column mismatch " + k)
        if any(v is not None and not c.number(v, lo, hi) for v in arr):
            raise ValueError("invalid number " + k)
    return h, (a, b)


def uv(speed, direction):
    r = math.radians(direction)
    return -speed * math.sin(r), -speed * math.cos(r)


def rec(s, m, d, v, now, digest, url, loc):
    name, unit, keys, formula = ROUTES[s][m]
    r = c.record(
        s,
        m,
        d,
        "FCST",
        round(v, 9),
        unit,
        now,
        digest,
        url,
        loc,
        "ICON Global モデル予報から算定・実測ではない・24時刻すべて有効の場合のみ",
        coverage={"valid_samples": 24, "expected_samples": 24},
        extra={
            "formula": formula,
            "input_variables": list(keys),
            "model": MODEL,
            "aggregation_timezone": "Asia/Tokyo",
            "no_observation_substitution": True,
        },
    )
    r["adapter_version"] = VERSION
    return r


def day_values(s, h, i):
    out = {}
    for m, (_, _, keys, _) in ROUTES[s].items():
        shift = 1 if m in ("WX.38", "WX.39", "WX.40") else 0
        z = [h[k][i + shift : i + shift + 24] for k in keys]
        if any(len(a) != 24 or any(v is None for v in a) for a in z):
            continue
        if s == "om_shear512":
            if any(p < (925 if m == "UP.33" else 850) for p in z[0]):
                continue
            if m == "UP.32":
                if any(z5 - z4 < 100 for z4, z5 in zip(z[3], z[4])):
                    continue
                val = statistics.mean(
                    (t1 - t2) / (z5 - z4) * 1000 for t1, t2, z4, z5 in zip(*z[1:])
                )
            else:
                val = statistics.mean(math.dist(uv(a, b), uv(x, y)) for a, b, x, y in zip(*z[1:]))
        elif m == "SOIL.12":
            val = statistics.mean(
                sum(v * w for v, w in zip(a, (1, 2, 6, 18))) / 27 for a in zip(*z)
            )
        elif m == "SOIL.10":
            val = min(z[0])
        elif m in ("SOIL.11", "WX.37"):
            val = max(z[0])
        elif m in ("WX.38", "WX.39"):
            val = sum(z[0])
        elif m == "WX.40":
            val = sum(v >= 0.1 for v in z[0])
        else:
            val = statistics.mean(z[0])
        out[m] = val
    return out


def vort_values(grids, i):
    # Four distinct, approximately axis-aligned grids. Reject unsuitable geometries.
    (w, gw), (e, ge), (s, gs), (n, gn) = grids
    if (
        len({gw, ge, gs, gn}) != 4
        or not (gw[1] < c.LON < ge[1] and gs[0] < c.LAT < gn[0])
        or abs(gw[0] - ge[0]) > 0.12
        or abs(gs[1] - gn[1]) > 0.12
    ):
        raise ValueError("vorticity stencil geometry mismatch")
    dlon = math.radians(ge[1] - gw[1])
    dlat = math.radians(gn[0] - gs[0])
    phi = math.radians((gs[0] + gn[0] + gw[0] + ge[0]) / 4)
    earth_radius_m = 6371000
    vals = []
    for j in range(i, i + 24):
        row = [
            (h["wind_speed_500hPa"][j], h["wind_direction_500hPa"][j], h["surface_pressure"][j])
            for h, _ in grids
        ]
        if any(None in x or x[2] < 500 for x in row):
            return None
        (uw, vw), (ue, ve), (us, vs), (un, vn) = [uv(x[0], x[1]) for x in row]
        vals.append(
            (
                (ve - vw) / dlon
                - (un * math.cos(math.radians(gn[0])) - us * math.cos(math.radians(gs[0]))) / dlat
            )
            / (earth_radius_m * math.cos(phi))
        )
    return statistics.mean(vals)


def run(s, now, days):
    start = now.astimezone(c.JST).date()
    end = start + dt.timedelta(days=min(days, 3) - 1)
    fetch_end = end + dt.timedelta(days=1) if s == "om_surface512" else end
    fields = FIELDS[s]
    points = POINTS if s == "om_vorticity512" else [(c.LAT, c.LON)]
    params = {
        "latitude": ",".join(str(p[0]) for p in points),
        "longitude": ",".join(str(p[1]) for p in points),
        "timezone": "Asia/Tokyo",
        "start_date": str(start),
        "end_date": str(fetch_end),
        "hourly": ",".join(fields),
        "wind_speed_unit": "ms",
        "models": MODEL,
        "cell_selection": "nearest" if s == "om_vorticity512" else "land",
    }
    data, digest, url = c.fetch(URL, params)
    data = data if isinstance(data, list) else [data]
    if len(data) != len(points):
        raise ValueError("location count mismatch")
    grids = [parse_grid(x, fields, start, fetch_end, *p) for x, p in zip(data, points)]
    loc = {
        "id": "tsukamoto-icon-stencil"
        if len(grids) == 4
        else f"tsukamoto-icon:{grids[0][1][0]:.4f},{grids[0][1][1]:.4f}",
        "name": "塚本周辺・ICON Global" + (" 周囲4格子" if len(grids) == 4 else " 格子"),
        "kind": "grid",
        "latitude": c.LAT if len(grids) == 4 else grids[0][1][0],
        "longitude": c.LON if len(grids) == 4 else grids[0][1][1],
        "grid_coordinates": [list(g) for _, g in grids],
    }
    out = []
    for idx in range((end - start).days + 1):
        d = start + dt.timedelta(days=idx)
        i = idx * 24
        if s == "om_vorticity512":
            v = vort_values(grids, i)
            vals = {} if v is None else {"UP.22": v}
        else:
            vals = day_values(s, grids[0][0], i)
        for m, v in vals.items():
            out.append(rec(s, m, d, v, now, digest, url, loc))
    return out


def main():
    install()
    p = argparse.ArgumentParser()
    p.add_argument("--source", choices=SOURCES, required=True)
    p.add_argument("--mode", choices=["probe", "collect"], default="probe")
    p.add_argument("--days", type=int, default=7)
    o = p.parse_args()
    if not 1 <= o.days <= 30:
        p.error("days 1..30; forecast capped at 3 days")
    if o.mode == "collect" and os.getenv("WORLD_512_ENABLED") != "true":
        p.error("WORLD_512_ENABLED must be true for writes")
    s = o.source
    now = dt.datetime.now(c.UTC)
    err = None
    accepted = 0
    try:
        rows = run(s, now, o.days)
        missing = set(ROUTES[s]) - {r["metric_id"] for r in rows}
        print(s, "validated records", len(rows), "missing metrics", sorted(missing))
        for r in rows:
            print(r["metric_id"], r["local_date"], r["value_numeric"], r["canonical_unit"])
        if not rows:
            raise ValueError("no valid records; no placeholder inserted")
        if o.mode == "collect":
            for i in range(0, len(rows), 100):
                c.db_request("rpc/world500_ingest", {"p_rows": rows[i : i + 100]})
                accepted += len(rows[i : i + 100])
        if missing:
            raise ValueError("some requested metrics absent: " + ",".join(sorted(missing)))
    except Exception as ex:
        err = type(ex).__name__ + ": " + str(ex)[:500]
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
