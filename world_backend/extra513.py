"""Daily model forecasts; no substitution for station or marine observations."""

import argparse, datetime as dt, math, os, statistics, sys
import collect as c
from sea_readback import audit_marine_rows
import extra512 as prev

VERSION = "5.1.3a"
DOC = "https://open-meteo.com/en/docs/dwd-api"
MARINE_DOC = "https://open-meteo.com/en/docs/marine-weather-api"
MARINE = "https://marine-api.open-meteo.com/v1/marine"
SOURCES = {
    "om_solar513": "太陽放射・傾斜面日射",
    "om_thermo513": "大気熱力学",
    "om_wave513": "海象・波浪",
    "om_balance513": "地表環境・水収支",
}
ROUTES = {s: {} for s in SOURCES}
FIELDS = {s: {} for s in SOURCES}
TEMP = ("°C", -100, 80)
RH = ("%", 0, 100)
PRESS = ("hPa", 300, 1100)
RAD = ("W/m²", 0, 1800)
HEIGHT = ("m", 0, 40)
PERIOD = ("s", 0, 60)
MM = ("mm", 0, 500)


def field(s, k, spec):
    FIELDS[s][k] = spec
    return k


def route(s, m, n, u, keys, formula, fn, shift=0, pressure=0):
    ROUTES[s][m] = (n, u, tuple(keys), formula, fn, shift, pressure)


mean = statistics.mean
S = "om_solar513"
for k in (
    "shortwave_radiation",
    "direct_normal_irradiance",
    "diffuse_radiation",
    "global_tilted_irradiance",
    "terrestrial_radiation",
):
    field(S, k, RAD)
for m, n, k in [
    ("SOL.01", "直達法線日射 日積算", "direct_normal_irradiance"),
    ("SOL.02", "南向き30°傾斜面日射 日積算", "global_tilted_irradiance"),
    ("SOL.03", "大気上端水平面日射 日積算", "terrestrial_radiation"),
]:
    route(
        S, m, n, "kWh/m²", [k], "前1時間平均W/m² × 1h の24個積算 ÷1000", lambda a: sum(a) / 1000, 1
    )
route(
    S,
    "SOL.04",
    "散乱日射割合",
    "%",
    ["diffuse_radiation", "shortwave_radiation"],
    "散乱日射積算÷全天日射積算×100（分母0なら欠測）",
    lambda a, b: 100 * sum(a) / sum(b) if sum(b) > 0 and sum(a) <= sum(b) else None,
    1,
)
route(
    S,
    "SOL.05",
    "全天日射 1時間平均最大",
    "W/m²",
    ["shortwave_radiation"],
    "24個の前1時間平均値の最大",
    max,
    1,
)
route(
    S,
    "SOL.06",
    "南向き30°傾斜面日射 1時間平均最大",
    "W/m²",
    ["global_tilted_irradiance"],
    "24個の前1時間平均値の最大",
    max,
    1,
)
S = "om_thermo513"
field(S, "surface_pressure", PRESS)
field(S, "wet_bulb_temperature_2m", TEMP)
for p in (850, 700, 500):
    field(S, f"temperature_{p}hPa", TEMP)
for p in (850, 700):
    field(S, f"relative_humidity_{p}hPa", RH)


def theta(t, p):
    return (t + 273.15) * (1000 / p) ** (287.05 / 1004.0)


def mix(t, rh, p):
    e = rh / 100 * 6.112 * math.exp(17.67 * t / (t + 243.5))
    return 622 * e / (p - e) if e < p else None


for i, p in enumerate((700, 500), 34):
    route(
        S,
        f"UP.{i}",
        f"{p}hPa 温位",
        "K",
        [f"temperature_{p}hPa", "surface_pressure"],
        f"(T+273.15)×(1000/{p})^(Rd/cp) の24時刻平均",
        lambda a, b, p=p: mean(theta(t, p) for t in a),
        pressure=p,
    )
for i, p in enumerate((850, 700), 36):
    route(
        S,
        f"UP.{i}",
        f"{p}hPa 水蒸気混合比（水面基準近似）",
        "g/kg",
        [f"temperature_{p}hPa", f"relative_humidity_{p}hPa", "surface_pressure"],
        f"e=RH×水面飽和水蒸気圧、622e/({p}−e) の平均",
        lambda a, b, sp, p=p: mean(mix(t, r, p) for t, r in zip(a, b)),
        pressure=p,
    )
route(
    S, "WX.41", "湿球温度 日平均", "℃", ["wet_bulb_temperature_2m"], "2m湿球温度の24時刻平均", mean
)
route(
    S, "WX.42", "湿球温度 日最大", "℃", ["wet_bulb_temperature_2m"], "2m湿球温度の24時刻最大", max
)
S = "om_wave513"
for k in ("wave_height", "wind_wave_height", "swell_wave_height"):
    field(S, k, HEIGHT)
for k in ("wind_wave_period", "wave_period", "wind_wave_peak_period", "swell_wave_peak_period"):
    field(S, k, PERIOD)
for i, (n, k, fn) in enumerate(
    [
        ("有義波高 日最大", "wave_height", max),
        ("風浪波高 日平均", "wind_wave_height", mean),
        ("風浪波高 日最大", "wind_wave_height", max),
        ("風浪平均周期 日平均", "wind_wave_period", mean),
        ("全波平均周期 日最大", "wave_period", max),
        ("風浪ピーク周期 日平均", "wind_wave_peak_period", mean),
        ("うねりピーク周期 日平均", "swell_wave_peak_period", mean),
        ("うねり波高 日最大", "swell_wave_height", max),
    ],
    21,
):
    route(
        S,
        f"SEA.{i}",
        n,
        "m" if k.endswith("height") else "s",
        [k],
        "24時刻の" + ("最大" if fn == max else "平均"),
        fn,
    )
S = "om_balance513"
for k, spec in [
    ("temperature_2m", TEMP),
    ("relative_humidity_2m", RH),
    ("dew_point_2m", TEMP),
    ("precipitation", MM),
    ("et0_fao_evapotranspiration", MM),
]:
    field(S, k, spec)
route(
    S,
    "WX.43",
    "氷点下気温 時間数",
    "h",
    ["temperature_2m"],
    "毎正時の気温が0℃未満のサンプル数（時間の近似）",
    lambda a: sum(t < 0 for t in a),
)
route(
    S,
    "WX.44",
    "暖房度日 基準18℃",
    "℃・日",
    ["temperature_2m"],
    "max(0,18−日平均気温)",
    lambda a: max(0, 18 - mean(a)),
)
route(
    S,
    "WX.45",
    "冷房度日 基準24℃",
    "℃・日",
    ["temperature_2m"],
    "max(0,日平均気温−24)",
    lambda a: max(0, mean(a) - 24),
)
route(
    S,
    "WX.46",
    "気候水収支 P−ET₀",
    "mm",
    ["precipitation", "et0_fao_evapotranspiration"],
    "JST日降水量−基準蒸発散量（実際の流出量ではない）",
    lambda a, b: sum(a) - sum(b),
    1,
)
route(
    S,
    "WX.47",
    "高湿度 時間数（90%以上）",
    "h",
    ["relative_humidity_2m"],
    "毎正時RH≥90%のサンプル数（時間の近似）",
    lambda a: sum(x >= 90 for x in a),
)
route(S, "WX.48", "露点温度 日最大", "℃", ["dew_point_2m"], "24時刻の最大", max)


def install():
    c.BASE["om_wave513"] = MARINE
    for s in SOURCES:
        c.DOC[s] = MARINE_DOC if s == "om_wave513" else DOC
        c.ATTR[s] = (
            "Open-Meteo / marine model providers (CC BY 4.0 data; non-commercial API)"
            if s == "om_wave513"
            else "Open-Meteo / DWD ICON Global (CC BY 4.0 data; non-commercial API)"
        )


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
        round(v, 6),
        u,
        now,
        digest,
        url,
        loc,
        "モデル予報・24サンプルすべて有効・実測ではない",
        coverage={"valid_samples": 24, "expected_samples": 24},
        extra={
            "formula": formula,
            "input_variables": list(k),
            "model": "marine best_match" if s == "om_wave513" else "icon_global",
            "aggregation_timezone": "Asia/Tokyo",
            "panel_tilt": 30 if s == "om_solar513" else None,
            "panel_azimuth": 0 if s == "om_solar513" else None,
            "no_observation_substitution": True,
        },
    )
    r["adapter_version"] = VERSION
    return r


# Only these model-dependent variables may be unavailable. Never trust numeric
# values with unknown units, and never substitute the mean period.
OPTIONAL_WAVE_FIELDS = {"wind_wave_peak_period", "swell_wave_peak_period"}
OPTIONAL_WAVE_METRICS = {"SEA.26", "SEA.27"}


def parse_wave_grid(data, start, end, lat, lon):
    h0 = data.get("hourly", {})
    u0 = data.get("hourly_units", {})
    if not isinstance(h0, dict) or not isinstance(u0, dict):
        raise ValueError("invalid marine response")
    fields = FIELDS["om_wave513"].copy()
    h0 = h0.copy()
    u0 = u0.copy()
    n = 24 * ((end - start).days + 1)
    for k in sorted(OPTIONAL_WAVE_FIELDS):
        arr = h0.get(k)
        unit = u0.get(k)
        if unit in (None, "undefined") and (
            arr is None or (isinstance(arr, list) and len(arr) == n and all(x is None for x in arr))
        ):
            print(f"::warning::Marine variable unavailable: {k}; unit={unit!r}; no value saved")
            fields.pop(k)
            h0[k] = [None] * n
        elif unit != fields[k][0]:
            raise ValueError(f"unit mismatch {k}: {unit!r} expected s")
    # All required variables, grid coordinates, timestamps and supplied optional
    # fields still pass the unchanged strict validator.
    return prev.parse_grid(dict(data, hourly=h0, hourly_units=u0), fields, start, end, lat, lon)


def run(s, now, days):
    start = now.astimezone(c.JST).date()
    end = start + dt.timedelta(days=min(days, 3) - 1)
    fetch_end = end + dt.timedelta(days=1) if any(r[5] for r in ROUTES[s].values()) else end
    marine = s == "om_wave513"
    lat, lon = (34.55, 135.15) if marine else (c.LAT, c.LON)
    params = {
        "latitude": lat,
        "longitude": lon,
        "timezone": "Asia/Tokyo",
        "start_date": str(start),
        "end_date": str(fetch_end),
        "hourly": ",".join(FIELDS[s]),
        "cell_selection": "sea" if marine else "land",
    }
    if not marine:
        params["models"] = "icon_global"
    if s == "om_solar513":
        params.update(tilt=30, azimuth=0)
    data, digest, url = c.fetch(MARINE if marine else c.BASE["om_forecast"], params)
    # Same strict unit/time/coordinate validation as 5.1.2.
    h, grid = (
        parse_wave_grid(data, start, fetch_end, lat, lon)
        if marine
        else prev.parse_grid(data, FIELDS[s], start, fetch_end, lat, lon)
    )
    loc = {
        "id": f"{'osaka-bay-marine' if marine else 'tsukamoto-icon'}:{grid[0]:.4f},{grid[1]:.4f}",
        "name": "大阪湾代表海上モデル格子" if marine else "塚本周辺・ICON Global格子",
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
    if o.mode == "collect" and os.getenv("WORLD_513_ENABLED") != "true":
        p.error("WORLD_513_ENABLED must be true for writes")
    s = o.source
    now = dt.datetime.now(c.UTC)
    err = None
    accepted = 0
    partial = None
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
                batch = rows[i : i + 100]
                response = c.db_request("rpc/world500_ingest", {"p_rows": batch})
                accepted += int(response) if s == "om_wave513" else len(batch)
            audit_marine_rows(rows)
        if missing:
            required_missing = missing - (OPTIONAL_WAVE_METRICS if s == "om_wave513" else set())
            if required_missing:
                raise ValueError("some requested metrics absent: " + ",".join(sorted(missing)))
            partial = "optional marine metrics unavailable: " + ",".join(sorted(missing))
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
