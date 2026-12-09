"""Pure selection policy for the Daily World Log legacy collector.

No network, credentials, database access or scheduling side effects.
The registered source order is deliberately retained.
"""

BACKFILL_SOURCES = frozenset(
    {
        "om_archive",
        "usgs",
        "om_hourly_archive",
        "om_cities_archive",
    }
)
SCHEDULED_FORECAST_SOURCES = frozenset(
    {
        "om_forecast",
        "om_hourly",
        "om_air",
        "om_marine",
        "om_cities",
    }
)
FORECAST_HOURS_JST = frozenset({6, 7, 8, 18, 19, 20})


def parse_source_ids(value):
    return {item.strip() for item in value.split(",") if item.strip()}


def select_sources(registered, mode, enabled, requested="", *, scheduled=False, local_hour):
    """Return eligible sources in registry order; never activate a new source."""
    sources = (
        list(registered)
        if mode == "probe"
        else [source for source in registered if source in enabled]
    )
    if requested:
        wanted = parse_source_ids(requested)
        if not wanted <= set(registered):
            raise ValueError("unknown source")
        sources = [source for source in sources if source in wanted]
    if mode == "backfill":
        sources = [source for source in sources if source in BACKFILL_SOURCES]
    if mode == "collect" and scheduled and local_hour not in FORECAST_HOURS_JST:
        sources = [source for source in sources if source not in SCHEDULED_FORECAST_SOURCES]
    return sources
