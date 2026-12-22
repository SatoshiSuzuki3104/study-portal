"""Read-only adapter evidence outside the historical World 502 projection."""

import json
from pathlib import Path

import jma_osaka_common as osaka
import jma_osaka_hourly as hourly
import jma_temperature_live as live
import jma_upper_air_records as upper
import nra_air_dose as dose
import sea_wave as wave


def adapter_routes():
    routes = {}

    def register(source, kind, metrics, url):
        for metric in metrics:
            key = (metric, source)
            if key in routes and routes[key] != (kind, url):
                raise ValueError(f"Conflicting adapter evidence for {key}")
            routes[key] = (kind, url)

    for fields in osaka.FIELDS.values():
        register(osaka.SOURCE, "OBS", fields, osaka.DOC)
    register(osaka.SOURCE, "DERIVED", ("WX.05", "WX.06", "WX.07", "WX.44", "WX.45"), osaka.DOC)
    register(osaka.SOURCE, "DERIVED", hourly.ROUTES, hourly.ROOT)
    register(live.SOURCE, "OBS", live.METRICS, live.DOC)
    for fields in upper.DIRECT.values():
        register(upper.SOURCE, "OBS", fields.values(), upper.DOC)
    register(upper.SOURCE, "DERIVED", upper.THETA.values(), upper.DOC)
    register(wave.SOURCE, "FCST", wave.METRICS.values(), wave.DOC)
    register(dose.SOURCE, "OBS", ("AIR.15",), dose.INDEX)
    # The parser uses this same mapping. Avoid loading its HTML parser in the audit.
    air = json.loads(Path(__file__).with_name("osaka_air_catalog.json").read_text(encoding="utf-8"))
    for spec in air["parameters"].values():
        register(
            "osaka_air_all_obs",
            "OBS",
            spec["metrics"],
            "https://taiki.kankyo.pref.osaka.jp/report/dayreport_item/",
        )
    return routes


ADAPTER_ROUTES = adapter_routes()
