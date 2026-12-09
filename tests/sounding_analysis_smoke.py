"""Smoke test of the scientific analysis; all input values are synthetic."""

from pathlib import Path
import sys
import tempfile

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "world_backend"))
from sounding_analysis import analyze


def main():
    common = {
        "station_id": "47778",
        "nominal_time": "2026-01-01T09:00:00+09:00",
        "data_type": "OBS",
        "source_id": "jma_upper_air",
    }
    thermo = {
        **common,
        "kind": "thermo",
        "levels": [
            {
                "pressure_hpa": p,
                "geopotential_height_m": h,
                "temperature_c": t,
                "relative_humidity_pct": rh,
            }
            for p, h, t, rh in (
                (1000, 70, 23, 75),
                (925, 700, 17, 70),
                (850, 1500, 12, 65),
                (700, 3000, 2, 60),
                (500, 5500, -18, 50),
                (400, 7100, -29, 40),
                (300, 9200, -45, None),
                (200, 12000, -60, None),
            )
        ],
    }
    wind = {
        **common,
        "kind": "wind",
        "levels": [
            {
                "pressure_hpa": 1000,
                "geopotential_height_m": 70,
                "wind_speed_ms": 5,
                "wind_direction_deg": 270,
            },
            {
                "pressure_hpa": 470,
                "geopotential_height_m": 6070,
                "wind_speed_ms": 20,
                "wind_direction_deg": 270,
            },
        ],
    }
    with tempfile.TemporaryDirectory() as temp:
        image = Path(temp) / "emagram.png"
        report = analyze([thermo, wind], image)
        assert image.stat().st_size > 1000
        assert report["dewpoint_levels"] == 6
        assert report["lcl_hpa"] is not None
        assert abs(report["bulk_shear_0_6km_ms"] - 15) < 0.001
        thermo["levels"][0]["relative_humidity_pct"] = None
        missing = analyze([thermo, wind], image)
        assert missing["lcl_hpa"] is None
        assert missing["cape_j_kg"] is None
        wind["station_id"] = "47646"
        try:
            analyze([thermo, wind], image)
        except ValueError:
            pass
        else:
            raise AssertionError("cross-station data accepted")


if __name__ == "__main__":
    main()
