"""Read-only adapter evidence outside the historical World 502 projection."""

import json
from pathlib import Path

import extra515
import extra516
import extra518
import extra519
import jma_osaka_common as osaka
import jma_osaka_hourly as hourly
import jma_temperature_live as live
import jma_upper_air_records as upper
import nra_air_dose as dose
import sea_wave as wave


OSAKA_AIR_SOURCE = "osaka_air_all_obs"
OSAKA_AIR_DOCUMENT = "https://taiki.kankyo.pref.osaka.jp/report/dayreport_item/"
OSAKA_AIR_PARAMETERS = json.loads(
    Path(__file__).with_name("osaka_air_catalog.json").read_text(encoding="utf-8")
)["parameters"]


def runtime_air_metrics(canonical_ids):
    """Derive supplemental audit IDs and units from the deployed adapter mapping."""
    return {
        metric: {
            "id": metric,
            "category": "AIR",
            "supported": True,
            "name": spec["label"],
            "unit": spec["unit"],
            "source_document": OSAKA_AIR_DOCUMENT,
            "parameter_code": spec["code"],
        }
        for spec in OSAKA_AIR_PARAMETERS.values()
        for metric in spec["metrics"]
        if metric not in canonical_ids
    }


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
    for spec in OSAKA_AIR_PARAMETERS.values():
        register(OSAKA_AIR_SOURCE, "OBS", spec["metrics"], OSAKA_AIR_DOCUMENT)
    # Regional CAMS forecasts are separate from Osaka station observations.
    regions = json.loads(Path(__file__).with_name("air07_regions.json").read_text(encoding="utf-8"))
    register("om_air07_region", "FCST", ("AIR.07",), regions["sources"]["forecast"])
    # AST.29 is weather forecast context, not an observation of visible planets.
    register("om_forecast", "FCST", ("AST.29",), "https://open-meteo.com/en/docs")
    return routes


ADAPTER_ROUTES = adapter_routes()
ADAPTER_METRIC_IDS = frozenset(metric for metric, _ in ADAPTER_ROUTES)

# The explicit adapter gate is authoritative; do not infer a license from a display label.
WDI_SAVE_HOLDS = frozenset(
    (metric, source)
    for module in (extra515, extra516, extra518, extra519)
    for source, routes in module.ROUTES.items()
    if source.startswith("wb_")
    for metric, spec in routes.items()
    if spec.get("allowed") is False
)

WDI_SAVE_ROUTES = frozenset(
    (metric, source)
    for module in (extra515, extra516, extra518, extra519)
    for source, routes in module.ROUTES.items()
    if source.startswith("wb_")
    for metric, spec in routes.items()
    if spec.get("allowed") is True
)
