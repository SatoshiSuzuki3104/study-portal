"""Offline observed-sounding emagram and stability analysis.

The input is a JMA detailed sounding JSON, not a model or a daily composite.
This module never writes to the observation database.
"""

import argparse
import json
import math
from pathlib import Path


def observed_levels(profile, kind):
    if (
        profile.get("source_id") != "jma_upper_air"
        or profile.get("data_type") != "OBS"
        or profile.get("kind") != kind
        or not profile.get("station_id")
        or not profile.get("nominal_time")
    ):
        raise ValueError("expected one JMA observation")
    rows = profile["levels"]
    if not rows:
        raise ValueError("empty observation")
    for row in rows:
        pressure = row["pressure_hpa"]
        height = row["geopotential_height_m"]
        if not math.isfinite(pressure) or not 1 <= pressure <= 1100:
            raise ValueError("invalid pressure")
        if not math.isfinite(height) or not -500 <= height <= 45000:
            raise ValueError("invalid height")
    return sorted(rows, key=lambda row: row["geopotential_height_m"])


def scalar(quantity, unit):
    value = float(quantity.to(unit).magnitude)
    return value if math.isfinite(value) else None


def analyze(profiles, image_path):
    import matplotlib

    matplotlib.use("Agg")
    import matplotlib.pyplot as plt
    import metpy
    import metpy.calc as mp
    import numpy as np
    from metpy.plots import SkewT
    from metpy.units import units

    thermo, wind = profiles
    for key in ("station_id", "nominal_time"):
        if thermo.get(key) != wind.get(key):
            raise ValueError("different station or observation time")
    rows = observed_levels(thermo, "thermo")
    winds = observed_levels(wind, "wind")
    pressure = units.Quantity([row["pressure_hpa"] for row in rows], "hPa")
    if np.any(np.diff(pressure.magnitude) >= 0):
        raise ValueError("non-decreasing or duplicate pressure; no silent repair")
    temperature = units.Quantity(
        [
            row["temperature_c"] if row["temperature_c"] is not None else np.nan
            for row in rows
        ],
        "degC",
    )
    humidity = np.array(
        [
            row["relative_humidity_pct"] if row["relative_humidity_pct"] is not None else np.nan
            for row in rows
        ],
        dtype=float,
    )
    valid = np.isfinite(temperature.magnitude) & np.isfinite(humidity)
    valid &= (humidity > 0) & (humidity <= 100)
    dewpoint = units.Quantity(np.full(len(rows), np.nan), "degC")
    if valid.any():
        dewpoint[valid] = mp.dewpoint_from_relative_humidity(
            temperature[valid], humidity[valid] / 100
        ).to("degC")
    result = {
        "source_id": thermo["source_id"],
        "data_type": "DERIVED",
        "parent_data_type": "OBS",
        "station_id": thermo["station_id"],
        "nominal_time": thermo["nominal_time"],
        "input_raw_hashes": [thermo.get("raw_hash"), wind.get("raw_hash")],
        "method": "MetPy " + metpy.__version__ + "; lowest observed parcel",
        "thermo_levels": len(rows),
        "wind_levels": len(winds),
        "dewpoint_levels": int(valid.sum()),
        "lcl_hpa": None,
        "lfc_hpa": None,
        "el_hpa": None,
        "cape_j_kg": None,
        "cin_j_kg": None,
        "stability_status": "insufficient observed humidity",
        "inversions": [],
        "bulk_shear_0_6km_ms": None,
    }
    for lower, upper in zip(rows, rows[1:]):
        low_temp, high_temp = lower["temperature_c"], upper["temperature_c"]
        low_height = lower["geopotential_height_m"]
        high_height = upper["geopotential_height_m"]
        if (
            low_temp is not None
            and high_temp is not None
            and high_height > low_height
            and high_temp > low_temp
        ):
            result["inversions"].append(
                {"bottom_m": low_height, "top_m": high_height, "delta_c": high_temp - low_temp}
            )
    first_missing = next((index for index, ok in enumerate(valid) if not ok), len(rows))
    if first_missing:
        lcl_pressure, _ = mp.lcl(pressure[0], temperature[0], dewpoint[0])
        result["lcl_hpa"] = scalar(lcl_pressure, "hPa")
    if first_missing >= 6:
        p = pressure[:first_missing]
        t = temperature[:first_missing]
        td = dewpoint[:first_missing]
        parcel = mp.parcel_profile(p, t[0], td[0]).to("degC")
        lfc_pressure, _ = mp.lfc(p, t, td, parcel_temperature_profile=parcel, which="bottom")
        el_pressure, _ = mp.el(p, t, td, parcel_temperature_profile=parcel, which="top")
        result["lfc_hpa"] = scalar(lfc_pressure, "hPa")
        result["el_hpa"] = scalar(el_pressure, "hPa")
        if result["lfc_hpa"] is not None and result["el_hpa"] is not None:
            cape, cin = mp.cape_cin(p, t, td, parcel, which_lfc="bottom", which_el="top")
            result["cape_j_kg"] = scalar(cape, "J/kg")
            result["cin_j_kg"] = scalar(cin, "J/kg")
            result["stability_status"] = "observed moisture covers LFC and EL"
        else:
            result["stability_status"] = "LFC or EL not established in continuous moist profile"
    # Use observed endpoints only; report no shear if the nearest 6-km point
    # differs by more than 150 m. The origin is the lowest observed wind level.
    first = winds[0]
    target = first["geopotential_height_m"] + 6000
    last = min(winds, key=lambda row: abs(row["geopotential_height_m"] - target))
    if abs(last["geopotential_height_m"] - target) <= 150:
        pairs = [
            (row["wind_speed_ms"], row["wind_direction_deg"]) for row in (first, last)
        ]
        if all(speed is not None and direction is not None for speed, direction in pairs):
            speed = units.Quantity([pair[0] for pair in pairs], "m/s")
            direction = units.Quantity([pair[1] for pair in pairs], "degrees")
            u, v = mp.wind_components(speed, direction)
            result["bulk_shear_0_6km_ms"] = scalar(np.hypot(u[1] - u[0], v[1] - v[0]), "m/s")
            result["shear_height_span_m"] = (
                last["geopotential_height_m"] - first["geopotential_height_m"]
            )
    fig = plt.figure(figsize=(8, 9))
    graph = SkewT(fig, rotation=0, aspect="auto")
    graph.ax.set_ylim(max(1050, float(pressure[0].magnitude)), 100)
    graph.ax.set_xlim(-90, 45)
    graph.plot(pressure, temperature, color="firebrick", label="Temperature (observed)")
    graph.plot(pressure, dewpoint, color="darkgreen", label="Dewpoint (from RH)")
    graph.plot_dry_adiabats(alpha=0.35)
    graph.plot_moist_adiabats(alpha=0.35)
    graph.plot_mixing_lines(alpha=0.35)
    graph.ax.legend(loc="best")
    graph.ax.set_title(thermo["station_id"] + " | " + thermo["nominal_time"])
    fig.savefig(image_path, dpi=140, bbox_inches="tight")
    plt.close(fig)
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", type=Path)
    parser.add_argument("--image", type=Path, required=True)
    parser.add_argument("--report", type=Path, required=True)
    args = parser.parse_args()
    profiles = json.loads(args.input.read_text(encoding="utf-8"))
    report = analyze(profiles, args.image)
    args.report.write_text(json.dumps(report, ensure_ascii=False, allow_nan=False), encoding="utf-8")


if __name__ == "__main__":
    main()
