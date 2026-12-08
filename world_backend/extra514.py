"""Forecast-only extension. Distinct metric definitions, no substitution or fake zero."""

import argparse, datetime as dt, math, os, statistics, sys
import collect as c
import extra512 as prev

VERSION = "5.1.4"
DOC = "https://open-meteo.com/en/docs/dwd-api"
AIR_DOC = "https://open-meteo.com/en/docs/air-quality-api"
AIR_URL = "https://air-quality-api.open-meteo.com/v1/air-quality"
SOURCES = {
    "om_air514": "大気化学・日最大",
    "om_wind514": "高度別風況・理論風力密度",
    "om_stability514": "高層気象・安定度",
    "om_water514": "降水・水循環",
    "om_soil514": "土壌日変化",
}
ROUTES = {s: {} for s in SOURCES}
FIELDS = {s: {} for s in SOURCES}
TEMP = ("°C", -100, 80)
RH = ("%", 0, 100)
PRESS = ("hPa", 300, 1100)
WIND = ("m/s", 0, 200)
DIR = ("°", 0, 360)
HEIGHT = ("m", -500, 30000)
MM = ("mm", 0, 500)
MOIST = ("m³/m³", 0, 1)
POLL = ("μg/m³", 0, 100000)
mean = statistics.mean


def field(s, k, spec):
    FIELDS[s][k] = spec
    return k


def route(s, m, n, u, keys, formula, fn, shift=0, pressure=0):
    assert m not in {x for r in ROUTES.values() for x in r}
    ROUTES[s][m] = (n, u, tuple(keys), formula, fn, shift, pressure)


S = "om_air514"
for i, (n, k) in enumerate(
    [
        ("PM2.5", "pm2_5"),
        ("PM10", "pm10"),
        ("NO₂", "nitrogen_dioxide"),
        ("SO₂", "sulphur_dioxide"),
        ("CO", "carbon_monoxide"),
        ("O₃", "ozone"),
    ],
    16,
):
    field(S, k, POLL)
    route(S, f"AIR.{i}", n + " 日最大（時別モデル値）", "μg/m³", [k], "24時刻モデル濃度の最大", max)
field(S, "aerosol_optical_depth", ("", 0, 30))
route(
    S,
    "AIR.22",
    "エアロゾル光学的厚さ 日最大",
    "1",
    ["aerosol_optical_depth"],
    "24時刻の550nm AOD最大",
    max,
)
route(
    S,
    "AIR.23",
    "PM2.5／PM10 日平均濃度比",
    "%",
    ["pm2_5", "pm10"],
    "日平均PM2.5÷日平均PM10×100（分母0または物理範囲外は欠測）",
    lambda a, b: 100 * sum(a) / sum(b) if sum(b) > 0 and sum(a) <= sum(b) else None,
)
S = "om_wind514"
for i, z in enumerate((80, 120, 180), 1):
    k = field(S, f"wind_speed_{z}m", WIND)
    route(S, f"WND.{i:02}", f"地上{z}m風速 日平均", "m/s", [k], "24時刻の風速平均", mean)
    route(
        S,
        f"WND.{i + 3:02}",
        f"地上{z}m 理論風力密度（標準密度）",
        "W/m²",
        [k],
        "0.5×1.225 kg/m³×風速³の24時刻平均（発電量ではない）",
        lambda a: mean(0.5 * 1.225 * v**3 for v in a),
    )
S = "om_stability514"
field(S, "surface_pressure", PRESS)
for i, p in enumerate((925, 300), 38):
    k = field(S, f"relative_humidity_{p}hPa", RH)
    route(
        S,
        f"UP.{i}",
        f"{p}hPa相対湿度 日平均",
        "%",
        [k, "surface_pressure"],
        "24時刻平均、地下気圧面を除外",
        lambda a, b: mean(a),
        pressure=p,
    )
k = field(S, "geopotential_height_925hPa", HEIGHT)
route(
    S,
    "UP.40",
    "925hPaジオポテンシャル高度 日平均",
    "m",
    [k, "surface_pressure"],
    "24時刻平均、地下気圧面を除外",
    lambda a, b: mean(a),
    pressure=925,
)


def direction(a, b, sp):
    # circular mean of directions of non-calm samples; no artificial north
    r = [math.radians(d) for v, d in zip(a, b) if v >= 0.1]
    if not r:
        return None
    x = mean(math.cos(t) for t in r)
    y = mean(math.sin(t) for t in r)
    return math.degrees(math.atan2(y, x)) % 360 if math.hypot(x, y) > 1e-6 else None


for i, p in enumerate((700, 500), 41):
    k = field(S, f"wind_speed_{p}hPa", WIND)
    d = field(S, f"wind_direction_{p}hPa", DIR)
    route(
        S,
        f"UP.{i}",
        f"{p}hPa風向 円平均",
        "°",
        [k, d, "surface_pressure"],
        "非静穏時の風向円平均（風速0.1m/s未満除外）",
        direction,
        pressure=p,
    )
k = field(S, "temperature_925hPa", TEMP)
route(
    S,
    "UP.43",
    "925hPa温位 日平均",
    "K",
    [k, "surface_pressure"],
    "(T+273.15)×(1000/925)^(287.05/1004) の平均",
    lambda a, b: mean((t + 273.15) * (1000 / 925) ** (287.05 / 1004) for t in a),
    pressure=925,
)


def lapse(a, b, z, w, sp):
    return (
        mean((t - u) / (q - p) * 1000 for t, u, p, q in zip(a, b, z, w))
        if all(q - p >= 100 for p, q in zip(z, w))
        else None
    )


for i, (p, q) in enumerate(((700, 500), (850, 700)), 44):
    keys = (
        [field(S, f"temperature_{x}hPa", TEMP) for x in (p, q)]
        + [field(S, f"geopotential_height_{x}hPa", HEIGHT) for x in (p, q)]
        + ["surface_pressure"]
    )
    route(
        S,
        f"UP.{i}",
        f"{p}–{q}hPa気温減率",
        "℃/km",
        keys,
        f"(T{p}−T{q})/(Z{q}−Z{p})×1000の平均",
        lapse,
        pressure=p,
    )
S = "om_water514"
for i, (k, n) in enumerate(
    (("rain", "非対流性雨量（モデル区分）"), ("showers", "対流性雨量（モデル区分）")), 49
):
    field(S, k, MM)
    route(S, f"WX.{i}", n, "mm", [k], "JST日内の前1時間量24個合計", sum, 1)
field(S, "precipitation", MM)
for i, h in enumerate((3, 6), 51):
    route(
        S,
        f"WX.{i}",
        f"日内最大{h}時間降水量",
        "mm",
        ["precipitation"],
        f"JST日内連続{h}時間の移動積算最大（日境界を越えない）",
        lambda a, h=h: max(sum(a[j : j + h]) for j in range(25 - h)),
        1,
    )
S = "om_soil514"
keys = [
    field(S, f"soil_moisture_{a}_to_{b}cm", MOIST)
    for a, b in ((0, 1), (1, 3), (3, 9), (9, 27), (27, 81))
]
route(
    S,
    "SOIL.13",
    "土壌水分 0–81cm 層平均",
    "m³/m³",
    keys,
    "各層厚1・2・6・18・54cm加重平均後24時刻平均",
    lambda *a: mean(sum(v * w for v, w in zip(t, (1, 2, 6, 18, 54))) / 81 for t in zip(*a)),
)
route(
    S,
    "SOIL.14",
    "土壌水分 0–1cm 日較差",
    "m³/m³",
    [keys[0]],
    "24時刻最大−最小",
    lambda a: max(a) - min(a),
)
for i, z in enumerate((6, 18), 15):
    k = field(S, f"soil_temperature_{z}cm", TEMP)
    route(
        S, f"SOIL.{i}", f"地温 {z}cm 日較差", "℃", [k], "24時刻最大−最小", lambda a: max(a) - min(a)
    )


def install():
    c.BASE["om_air514"] = AIR_URL
    for s in SOURCES:
        c.DOC[s] = AIR_DOC if s == "om_air514" else DOC
        c.ATTR[s] = (
            "Open-Meteo / CAMS Global (CC BY 4.0 data; non-commercial API)"
            if s == "om_air514"
            else "Open-Meteo / DWD ICON Global (CC BY 4.0 data; non-commercial API)"
        )


def parse(s, data, start, end):
    # Validate common grid/time first, then quarantine individual unavailable or invalid fields.
    h, grid = prev.parse_grid(data, {}, start, end, c.LAT, c.LON)
    h = h.copy()
    units = data.get("hourly_units", {})
    n = 24 * ((end - start).days + 1)
    for k, (u, lo, hi) in FIELDS[s].items():
        a = h.get(k)
        actual = units.get(k)
        # equivalent Unicode micro symbol or explicitly dimensionless representation only
        ok = (
            actual == u
            or (u == "μg/m³" and actual == "µg/m³")
            or (u == "" and actual in ("1", "dimensionless"))
        )
        if (
            not ok
            or not isinstance(a, list)
            or len(a) != n
            or any(v is not None and not c.number(v, lo, hi) for v in a)
        ):
            print(
                f"::warning::{s} invalid/unavailable {k}: unit={actual!r} expected={u!r}; dependent metrics omitted"
            )
            h[k] = [None] * n
    return h, grid


def day_values(s, h, i):
    out = {}
    for m, (_, _, keys, _, fn, shift, pressure) in ROUTES[s].items():
        z = [h[k][i + shift : i + shift + 24] for k in keys]
        if any(len(a) != 24 or any(v is None for v in a) for a in z):
            continue
        if pressure and any(v < pressure for v in z[-1]):
            continue
        val = fn(*z)
        if val is not None and math.isfinite(val):
            out[m] = val
    return out


def rec(s, m, d, v, now, digest, url, loc):
    n, u, k, formula, fn, shift, pressure = ROUTES[s][m]
    r = c.record(
        s,
        m,
        d,
        "FCST",
        round(v, 9),
        u,
        now,
        digest,
        url,
        loc,
        "モデル予報から算定・実測ではない",
        coverage={"valid_samples": 24, "expected_samples": 24},
        extra={
            "formula": formula,
            "input_variables": list(k),
            "model": "cams_global" if s == "om_air514" else "icon_global",
            "aggregation_timezone": "Asia/Tokyo",
            "no_observation_substitution": True,
        },
    )
    r["adapter_version"] = VERSION
    return r


def run(s, now, days):
    start = now.astimezone(c.JST).date()
    end = start + dt.timedelta(days=min(days, 3) - 1)
    fetch_end = end + dt.timedelta(days=1) if any(r[5] for r in ROUTES[s].values()) else end
    air = s == "om_air514"
    params = {
        "latitude": c.LAT,
        "longitude": c.LON,
        "timezone": "Asia/Tokyo",
        "start_date": str(start),
        "end_date": str(fetch_end),
        "hourly": ",".join(FIELDS[s]),
    }
    if air:
        params["domains"] = "cams_global"
    else:
        params.update(models="icon_global", wind_speed_unit="ms", cell_selection="land")
    data, digest, url = c.fetch(AIR_URL if air else c.BASE["om_forecast"], params)
    h, grid = parse(s, data, start, fetch_end)
    model = "cams-global" if air else "icon"
    loc = {
        "id": f"tsukamoto-{model}:{grid[0]:.4f},{grid[1]:.4f}",
        "name": "塚本周辺・" + ("CAMS Global" if air else "ICON Global") + "モデル格子",
        "kind": "grid",
        "latitude": grid[0],
        "longitude": grid[1],
    }
    return [
        rec(s, m, start + dt.timedelta(days=i), v, now, digest, url, loc)
        for i in range((end - start).days + 1)
        for m, v in day_values(s, h, i * 24).items()
    ]


def main():
    install()
    p = argparse.ArgumentParser()
    p.add_argument("--source", choices=SOURCES, required=True)
    p.add_argument("--mode", choices=["probe", "collect"], default="probe")
    p.add_argument("--days", type=int, default=7)
    o = p.parse_args()
    if not 1 <= o.days <= 30:
        p.error("days 1..30; forecast capped at 3 days")
    if o.mode == "collect" and os.getenv("WORLD_514_ENABLED") != "true":
        p.error("WORLD_514_ENABLED must be true for writes")
    s = o.source
    now = dt.datetime.now(c.UTC)
    err = None
    accepted = 0
    partial = None
    try:
        rows = run(s, now, o.days)
        start = now.astimezone(c.JST).date()
        expected = {
            (str(start + dt.timedelta(days=i)), m) for i in range(min(o.days, 3)) for m in ROUTES[s]
        }
        missing = expected - {(r["local_date"], r["metric_id"]) for r in rows}
        print(s, "validated records", len(rows), "missing date/metric", sorted(missing))
        for r in rows:
            print(r["metric_id"], r["local_date"], r["value_numeric"], r["canonical_unit"])
        if not rows:
            raise ValueError("no valid records; no placeholder inserted")
        if o.mode == "collect":
            for i in range(0, len(rows), 100):
                c.db_request("rpc/world500_ingest", {"p_rows": rows[i : i + 100]})
                accepted += len(rows[i : i + 100])
        if missing:
            partial = f"{len(missing)} missing date/metric pairs: " + ",".join(
                f"{d}:{m}" for d, m in sorted(missing)
            )
            print("::warning::" + partial + "; no replacement or zero saved")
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
                    "status": "failed" if err else "partial" if partial else "success",
                    "accepted": accepted,
                    "error": err or partial,
                    "adapter_version": VERSION,
                }
            },
        )
    if err:
        sys.exit(1)


if __name__ == "__main__":
    main()
