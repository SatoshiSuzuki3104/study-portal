"""Dispatch the legacy collector through its established adapter interfaces."""


def dispatch_source(ctx, expanded, source, now, mode, days):
    window = days if mode in ("probe", "backfill") else 7
    if source in expanded.DEFS:
        return expanded.run(source, now, window)
    if source.startswith("om_"):
        return ctx.weather(source, now, window)
    if source == "usgs":
        return ctx.usgs(now, window)
    return ctx.noaa(now, 7)
