"""Daily Open-Meteo forecasts and reanalysis. Context supplied by the compatibility facade."""

import datetime as dt
import math


def forecast_day_values(routes, source, hourly, offset):
    """Apply each forecast formula to a complete, optionally shifted 24-hour window."""
    values = {}
    for metric, (_, _, keys, _, calculate, shift, pressure) in routes[source].items():
        start = offset + shift
        samples = [hourly[key][start : start + 24] for key in keys]
        if any(len(series) != 24 or any(value is None for value in series) for series in samples):
            continue
        if pressure and any(value < pressure for value in samples[-1]):
            continue
        value = calculate(*samples)
        if value is not None and math.isfinite(value):
            values[metric] = value
    return values


def parse_weather(ctx, data, digest, url, source, now, start, end, snapshot):
    number = ctx.number
    requested_lat = ctx.LAT
    requested_lon = ctx.LON
    forecast_fields = ctx.FORECAST_FIELDS
    archive_fields = ctx.ARCHIVE_FIELDS
    fields = ctx.FIELDS
    record = ctx.record
    d = data.get("daily")
    units = data.get("daily_units")
    lat = data.get("latitude")
    lon = data.get("longitude")
    if (
        not isinstance(d, dict)
        or not isinstance(units, dict)
        or data.get("utc_offset_seconds") != 32400
        or not number(lat, 34, 36)
        or not number(lon, 134, 137)
    ):
        raise ValueError("weather schema / timezone / grid mismatch")
    if abs(lat - requested_lat) > 0.5 or abs(lon - requested_lon) > 0.5:
        raise ValueError("unexpected grid")
    times = d.get("time")
    keys = forecast_fields if source == "om_forecast" else archive_fields
    if not isinstance(times, list) or times != [
        (start + dt.timedelta(days=i)).isoformat() for i in range((end - start).days + 1)
    ]:
        raise ValueError("weather date coverage mismatch")
    for k in keys:
        if not isinstance(d.get(k), list) or len(d[k]) != len(times):
            raise ValueError("missing column " + k)
        expected = fields[k][2] if k in fields else "iso8601"
        if units.get(k) != expected and not (k == "uv_index_max" and units.get(k) in ("", "index")):
            raise ValueError("unit mismatch " + k + ":" + str(units.get(k)))
    out = []
    loc = {
        "id": f"tsukamoto-grid:{lat:.4f},{lon:.4f}",
        "name": "塚本周辺・モデル格子",
        "kind": "grid",
        "latitude": lat,
        "longitude": lon,
        "requested_latitude": requested_lat,
        "requested_longitude": requested_lon,
        "altitude": data.get("elevation"),
        "timezone": "Asia/Tokyo",
    }
    for i, t in enumerate(times):
        day = dt.date.fromisoformat(t)
        hi = d["temperature_2m_max"][i]
        lo = d["temperature_2m_min"][i]
        if hi is not None and lo is not None and hi < lo:
            raise ValueError("max below min")
        for k in keys:
            v = d[k][i]
            if v is None:
                continue  # missing is not zero; day UI labels absence
            if k in ("sunrise", "sunset"):
                local = dt.datetime.fromisoformat(v)
                if local.date() != day or local.tzinfo is not None:
                    raise ValueError("astronomy time mismatch")
                out.append(
                    record(
                        source,
                        "AST.01" if k == "sunrise" else "AST.02",
                        day,
                        "CALC",
                        local.strftime("%H:%M"),
                        "JST",
                        now,
                        digest,
                        url,
                        loc,
                        "提供元天文計算・国立天文台未照合",
                        raw=v,
                        extra={
                            "formula": "provider astronomical calculation",
                            "raw_unit": "iso8601",
                        },
                    )
                )
                continue
            m, u, rawu, l, h = fields[k]
            if not number(v, l, h):
                raise ValueError("invalid " + k)
            kind = (
                "CALC"
                if k == "daylight_duration"
                else "FCST"
                if source == "om_forecast"
                else "ANALYSIS"
            )
            quality = (
                "提供元天文計算・国立天文台未照合"
                if kind == "CALC"
                else "日別モデル予報（発表時刻未提供）"
                if kind == "FCST"
                else "モデル再解析（実測・確定値ではない）"
            )
            out.append(
                record(
                    source,
                    m,
                    day,
                    kind,
                    v,
                    u,
                    now,
                    digest,
                    url,
                    loc,
                    quality,
                    snapshot=snapshot if kind == "FCST" else "",
                    extra={
                        "variable": k,
                        "raw_unit": rawu,
                        "model": "best_match" if source == "om_forecast" else "era5",
                    },
                )
            )
        if number(hi, -90, 65) and number(lo, -90, 65):
            kind = "FCST" if source == "om_forecast" else "ANALYSIS"
            out.append(
                record(
                    source,
                    "WX.07",
                    day,
                    kind,
                    round(hi - lo, 4),
                    "℃",
                    now,
                    digest,
                    url,
                    loc,
                    "同じモデル日別最高−最低",
                    snapshot=snapshot if kind == "FCST" else "",
                    extra={"formula": "WX.01-WX.02", "inputs": [hi, lo]},
                )
            )
    return out


def weather(ctx, source, now, days, start_override=None, end_override=None):
    jst = ctx.JST
    forecast_fields = ctx.FORECAST_FIELDS
    archive_fields = ctx.ARCHIVE_FIELDS
    requested_lat = ctx.LAT
    requested_lon = ctx.LON
    fetch = ctx.fetch
    base_urls = ctx.BASE
    utc = ctx.UTC
    parse_weather = ctx.parse_weather
    today = now.astimezone(jst).date()
    if source == "om_forecast":
        start, end = today, today + dt.timedelta(days=7)
        keys = forecast_fields
        snapshot = now.astimezone(jst).strftime("%Y-%m-%dT%H:00+09:00")
    else:
        end = today - dt.timedelta(days=5)
        start = end - dt.timedelta(days=days - 1)
        keys = archive_fields
        snapshot = ""
    if start_override is not None:
        if (
            source != "om_archive"
            or end_override is None
            or end_override > end
            or start_override > end_override
        ):
            raise ValueError("unsupported archive range")
        start, end = start_override, end_override
    params = {
        "latitude": requested_lat,
        "longitude": requested_lon,
        "daily": ",".join(keys),
        "timezone": "Asia/Tokyo",
        "wind_speed_unit": "ms",
        "start_date": start.isoformat(),
        "end_date": end.isoformat(),
        "models": "era5" if source == "om_archive" else "best_match",
    }
    response = fetch(base_urls[source], params)
    retrieved = dt.datetime.now(utc)
    if source == "om_forecast":
        snapshot = retrieved.astimezone(jst).strftime("%Y-%m-%dT%H:00+09:00")
    return parse_weather(*response, source, retrieved, start, end, snapshot)
