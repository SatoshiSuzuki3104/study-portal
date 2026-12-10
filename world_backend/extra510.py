"""Public reference series and reproducible derived metrics. No trading endpoints."""

import argparse, datetime as dt, hashlib, json, math, os, sys, urllib.parse, urllib.request
from collections import defaultdict
import collect as c
from sea_readback import audit_marine_rows
import extra508 as power

VERSION = "5.1.0"
ARCH = c.BASE["om_archive"]
CLIMDOC = "https://open-meteo.com/en/docs/historical-weather-api"
IERS = "https://data.iers.org/products/eop/rapid/daily/finals2000A.daily"
IERSDOC = "https://maia.usno.navy.mil/products/bulletin-a"
GMO = "https://api.coin.z.com/public/v1/klines"
GMODOC = "https://api.coin.z.com/docs/"
TIDE = "https://www.mirc.jha.or.jp/online/w/w-tide/knowledge/SN-det.html"
SOURCES = {
    "era5_climate510": (ARCH, CLIMDOC, "Open-Meteo / Copernicus ERA5 (CC BY 4.0)"),
    "iers_lod510": (IERS, IERSDOC, "IERS Rapid Service / USNO Bulletin A"),
    "gmo_btc510": (GMO, GMODOC, "GMOコイン BTC/JPY 現物"),
    "gmo_eth510": (GMO, GMODOC, "GMOコイン ETH/JPY 現物"),
    "kansai_renew510": (power.MONTH, power.POWER, "関西電力送配電 エリア需給実績"),
    "tide_phase510": (TIDE, TIDE, "Astronomy Engine・MIRC方式の潮名区分（計算）"),
}
ROUTES = {
    "era5_climate510": {
        "WX.05": ("℃", "同一ERA5格子・同月同日の1991–2020年日最高平均からの偏差"),
        "WX.06": ("℃", "同一ERA5格子・同月同日の1991–2020年日最低平均からの偏差"),
        "BIO.08": ("℃・日", "1月1日からの日平均気温の代数和（ERA5）"),
        "BIO.09": ("℃・日", "1月1日からの日平均気温の10℃超過分の積算（基準10℃、ERA5）"),
    },
    "iers_lod510": {"EQ.15": ("ms", "UTC日付0時のLOD（86400秒からの差、Bulletin A速報観測値）")},
    "gmo_btc510": {"FIN.20": ("円", "GMO現物BTCの確定日足終値、取引所日界")},
    "gmo_eth510": {"FIN.21": ("円", "GMO現物ETHの確定日足終値、取引所日界")},
    "kansai_renew510": {
        "PWR.18": (
            "%",
            "最新同時刻の太陽光・風力・一般水力・バイオマス合計÷公表6電源区分合計（地熱・その他・揚水・蓄電池・連系線除外）",
        )
    },
    "tide_phase510": {"SEA.06": ("", "月−太陽黄経差・0時JST、MIRC方式の潮名推算")},
}
KINDS = {
    "era5_climate510": "DERIVED",
    "iers_lod510": "OBS",
    "gmo_btc510": "OBS",
    "gmo_eth510": "OBS",
    "kansai_renew510": "DERIVED",
    "tide_phase510": "CALC",
}


def install():
    for s, (_, doc, attr) in SOURCES.items():
        c.DOC[s] = doc
        c.ATTR[s] = attr
    power.install()


def rec(s, m, d, v, now, digest, url, loc, extra=None, coverage=None):
    u, f = ROUTES[s][m]
    r = c.record(
        s,
        m,
        d,
        KINDS[s],
        v,
        u,
        now,
        digest,
        url,
        loc,
        "提供元の日付・定義を保持。計算値・速報値は確定実測と区別。",
        extra={"formula": f, **(extra or {})},
        coverage=coverage,
    )
    r["adapter_version"] = VERSION
    return r


def fetch(url):
    p = urllib.parse.urlparse(url)
    if p.scheme != "https" or p.hostname not in ("data.iers.org", "api.coin.z.com"):
        raise ValueError("source allowlist")
    with c.OPENER.open(
        urllib.request.Request(
            url, headers={"User-Agent": "StudyPortal-WorldLog/5.1.0 noncommercial", "Accept": "*/*"}
        ),
        timeout=40,
    ) as r:
        raw = r.read(8_000_001)
        if r.status != 200 or not raw or len(raw) > 8_000_000:
            raise ValueError("invalid response")
    return raw, hashlib.sha256(raw).hexdigest()


FIELDS = ("temperature_2m_max", "temperature_2m_min", "temperature_2m_mean")


def daily(data, start, end, fields=FIELDS):
    lat, lon = data.get("latitude"), data.get("longitude")
    dd = data.get("daily", {})
    units = data.get("daily_units", {})
    if (
        not (c.number(lat, c.LAT - 0.5, c.LAT + 0.5) and c.number(lon, c.LON - 0.5, c.LON + 0.5))
        or data.get("utc_offset_seconds") != 32400
    ):
        raise ValueError("ERA5 grid/timezone mismatch")
    dates = [start + dt.timedelta(days=i) for i in range((end - start).days + 1)]
    if dd.get("time") != [d.isoformat() for d in dates]:
        raise ValueError("ERA5 date coverage mismatch")
    for k in fields:
        if units.get(k) != "°C" or not isinstance(dd.get(k), list) or len(dd[k]) != len(dates):
            raise ValueError("ERA5 column/unit mismatch " + k)
        if any(v is not None and not c.number(v, -90, 65) for v in dd[k]):
            raise ValueError("ERA5 invalid temperature")
    out = {d: tuple(dd[k][i] for k in fields) for i, d in enumerate(dates)}
    for v in out.values():
        if len(v) == 3 and all(x is not None for x in v) and not v[1] <= v[2] <= v[0]:
            raise ValueError("ERA5 daily extrema inconsistent")
    return (lat, lon), out


def climate_rows(base, actual, start, end, now, digest, grid, url):
    s = "era5_climate510"
    loc = {
        "id": f"tsukamoto-era5:{grid[0]:.4f},{grid[1]:.4f}",
        "name": "塚本周辺 ERA5再解析格子",
        "kind": "grid",
        "latitude": grid[0],
        "longitude": grid[1],
    }
    norm = defaultdict(list)
    for d, v in base.items():
        if 1991 <= d.year <= 2020:
            norm[(d.month, d.day)].append(v)
    out = []
    year = None
    total = eff = 0
    complete = True
    prev = None
    for d, v in sorted(actual.items()):
        if d.year != year:
            year = d.year
            total = eff = 0
            complete = d == dt.date(year, 1, 1)
            prev = None
        if prev and d != prev + dt.timedelta(days=1):
            complete = False
        prev = d
        if v[2] is None:
            complete = False
        elif complete:
            total += v[2]
            eff += max(v[2] - 10, 0)
        if not start <= d <= end:
            continue
        b = norm[(d.month, d.day)]
        expected = sum(1 for y in range(1991, 2021) if d.month != 2 or d.day != 29 or y % 4 == 0)
        for i, m in enumerate(("WX.05", "WX.06")):
            if len(b) == expected and all(x[i] is not None for x in b) and v[i] is not None:
                avg = sum(x[i] for x in b) / expected
                out.append(
                    rec(
                        s,
                        m,
                        d,
                        round(v[i] - avg, 3),
                        now,
                        digest,
                        url,
                        loc,
                        {
                            "baseline": "1991–2020 同月同日 ERA5",
                            "baseline_mean_c": round(avg, 4),
                            "sample_years": expected,
                            "actual_c": v[i],
                            "not_jma_station_normal": True,
                        },
                    )
                )
        if complete:
            for m, val in [("BIO.08", total), ("BIO.09", eff)]:
                out.append(
                    rec(
                        s,
                        m,
                        d,
                        round(val, 3),
                        now,
                        digest,
                        url,
                        loc,
                        {
                            "start_date": f"{year}-01-01",
                            "base_temperature_c": 10 if m == "BIO.09" else None,
                            "model": "ERA5",
                            "not_species_specific": True,
                        },
                    )
                )
    return out


def climate(now, days):
    end = now.astimezone(c.JST).date() - dt.timedelta(days=7)
    start = end - dt.timedelta(days=days - 1)
    base = {}
    actual = {}
    hashes = []
    grid = None

    def get(a, b, fields):
        nonlocal grid
        data, digest, url = c.fetch(
            ARCH,
            {
                "latitude": c.LAT,
                "longitude": c.LON,
                "start_date": str(a),
                "end_date": str(b),
                "daily": ",".join(fields),
                "timezone": "Asia/Tokyo",
                "models": "era5",
            },
        )
        g, rows = daily(data, a, b, fields)
        if grid is not None and grid != g:
            raise ValueError("ERA5 reference and actual grids differ")
        grid = g
        hashes.append(digest)
        return rows, url

    # Bounded yearly batches; baseline fetched as 3 decades (API may limit range; failure stays visible).
    for y in (1991, 2001, 2011):
        rows, _ = get(dt.date(y, 1, 1), dt.date(y + 9, 12, 31), FIELDS[:2])
        base.update(rows)
    for y in range(start.year, end.year + 1):
        rows, url = get(dt.date(y, 1, 1), min(end, dt.date(y, 12, 31)), FIELDS)
        actual.update(rows)
    return climate_rows(base, actual, start, end, now, c.sha(hashes), grid, url)


def lod(raw, now, days, digest):
    s = "iers_lod510"
    end = now.astimezone(c.UTC).date()
    start = end - dt.timedelta(days=days - 1)
    out = []
    seen = set()
    loc = {"id": "iers-earth-rotation", "name": "地球自転・IERS", "kind": "index"}
    for line in raw.decode("ascii").splitlines():
        if not line.strip():
            continue
        if len(line) < 93 or not line[:2].strip().isdigit():
            continue
        yy, mm, dd = [int(line[i : i + 2]) for i in (0, 2, 4)]
        mjd = float(line[7:15])
        d = dt.date(1858, 11, 17) + dt.timedelta(days=int(mjd))
        if (d.year % 100, d.month, d.day) != (yy, mm, dd) or mjd % 1:
            raise ValueError("IERS date/MJD mismatch")
        if not start <= d <= end or line[57] != "I" or not line[79:86].strip():
            continue
        v = float(line[79:86])
        err = float(line[86:93]) if line[86:93].strip() else None
        if not c.number(v, -30, 30) or err is not None and not c.number(err, 0, 30):
            raise ValueError("IERS LOD range")
        if d in seen:
            raise ValueError("duplicate LOD date")
        seen.add(d)
        r = rec(
            s,
            "EQ.15",
            d,
            v,
            now,
            digest,
            IERS,
            loc,
            {
                "source_date_timezone": "UTC",
                "mjd": mjd,
                "uncertainty_ms": err,
                "bulletin_a_flag": "I",
                "not_final": True,
            },
        )
        r["valid_from"] = c.iso(dt.datetime.combine(d, dt.time(), c.UTC))
        r["valid_to"] = c.iso(dt.datetime.combine(d + dt.timedelta(days=1), dt.time(), c.UTC))
        out.append(r)
    return out


def crypto(raw, s, now, days, digest, url):
    x = json.loads(raw)
    end = now.astimezone(c.JST).date()
    start = end - dt.timedelta(days=days)
    m = "FIN.20" if s == "gmo_btc510" else "FIN.21"
    symbol = "BTC" if m == "FIN.20" else "ETH"
    loc = {
        "id": "gmo-spot-" + symbol.lower() + "-jpy",
        "name": "GMOコイン現物 " + symbol + "/JPY",
        "kind": "market",
    }
    out = []
    seen = set()
    if x.get("status") != 0 or not isinstance(x.get("data"), list):
        raise ValueError("GMO API error")
    for item in x["data"]:
        t = dt.datetime.fromtimestamp(int(item["openTime"]) / 1000, c.UTC)
        local = t.astimezone(c.JST)
        d = local.date()
        close = t + dt.timedelta(days=1)
        if not start <= d <= end or close > now:
            continue
        if local.minute or local.second or local.microsecond:
            raise ValueError("unexpected daily candle boundary")
        v = float(item["close"])
        low = float(item["low"])
        high = float(item["high"])
        op = float(item["open"])
        if (
            not all(c.number(z, 0.000001, 1e10) for z in (v, low, high, op))
            or not low <= v <= high
            or not low <= op <= high
        ):
            raise ValueError("invalid daily candle")
        if d in seen:
            raise ValueError("duplicate daily candle")
        seen.add(d)
        r = rec(
            s,
            m,
            d,
            v,
            now,
            digest,
            url,
            loc,
            {
                "symbol": symbol,
                "market": "spot",
                "open_time": c.iso(t),
                "close_time": c.iso(close),
                "date_basis": "取引所の日足開始日のJST日付",
                "not_realtime": True,
            },
        )
        r["valid_from"] = c.iso(t)
        r["valid_to"] = c.iso(close)
        out.append(r)
    return out


def renew(rows, now):
    s = "kansai_renew510"
    by = defaultdict(dict)
    ids = [f"PWR.{i:02d}" for i in (8, 9, 10, 11, 12, 13)]
    out = []
    for r in rows:
        if r["metric_id"] in ids and r["source_id"] == "kansai_mix":
            t = r["extra"].get("latest_interval_start")
            if t:
                by[(r["local_date"], t)][r["metric_id"]] = r
    for (day, t), m in sorted(by.items()):
        if set(m) != set(ids):
            continue
        vals = {k: r["value_numeric"] for k, r in m.items()}
        if not all(c.number(v, 0, 100000) for v in vals.values()):
            continue
        denom = sum(vals.values())
        num = sum(vals[k] for k in ("PWR.08", "PWR.09", "PWR.10", "PWR.13"))
        if denom <= 0:
            continue
        r = m[ids[0]]
        out.append(
            rec(
                s,
                "PWR.18",
                dt.date.fromisoformat(day),
                round(100 * num / denom, 3),
                now,
                c.sha([v["raw_hash"] for v in m.values()]),
                r["source_url"],
                r["location"],
                {
                    "interval_start": t,
                    "numerator_mw": num,
                    "denominator_mw": denom,
                    "components_mw": vals,
                    "not_total_area_demand_share": True,
                },
                r["coverage"],
            )
        )
    return out


def tide_name(angle):
    if not c.number(angle, 0, 360):
        raise ValueError("invalid moon phase")
    a = angle % 360
    for limit, name in [
        (31, "大潮"),
        (67, "中潮"),
        (103, "小潮"),
        (115, "長潮"),
        (127, "若潮"),
        (163, "中潮"),
        (211, "大潮"),
        (247, "中潮"),
        (283, "小潮"),
        (295, "長潮"),
        (307, "若潮"),
        (343, "中潮"),
        (360, "大潮"),
    ]:
        if a < limit:
            return name


def tide(now, days, a):
    import astro504 as astro

    s = "tide_phase510"
    today = now.astimezone(c.JST).date()
    out = []
    loc = {"id": "japan-tide-phase", "name": "日本周辺・暦上の潮回り", "kind": "calculation_point"}
    for i in range(1 - days, 8):
        d = today + dt.timedelta(days=i)
        t = astro.as_time(a, c.span(d)[0])
        angle = a.MoonPhase(t) % 360
        out.append(
            rec(
                s,
                "SEA.06",
                d,
                tide_name(angle),
                now,
                c.sha([VERSION, str(d), angle]),
                TIDE,
                loc,
                {
                    "moon_sun_longitude_difference_deg": angle,
                    "method": "MIRC方式・0時JST・境界は下限含む",
                    "not_local_tidal_measurement": True,
                },
            )
        )
    return out


def run(s, now, days):
    if s == "era5_climate510":
        return climate(now, days)
    if s == "iers_lod510":
        raw, d = fetch(IERS)
        return lod(raw, now, days, d)
    if s == "kansai_renew510":
        return renew(power.run("kansai_mix", now, days), now)
    if s == "tide_phase510":
        import astronomy as a

        return tide(now, days, a)
    end = now.astimezone(c.JST).date()
    start = end - dt.timedelta(days=days)
    sym = "BTC" if s == "gmo_btc510" else "ETH"
    out = []
    for year in range(start.year, end.year + 1):
        url = GMO + "?" + urllib.parse.urlencode({"symbol": sym, "interval": "1day", "date": year})
        raw, d = fetch(url)
        out += crypto(raw, s, now, days, d, url)
    return out


def main():
    install()
    p = argparse.ArgumentParser()
    p.add_argument("--source", choices=SOURCES, required=True)
    p.add_argument("--mode", choices=["probe", "collect"], default="probe")
    p.add_argument("--days", type=int, default=14)
    o = p.parse_args()
    if not 1 <= o.days <= 30:
        p.error("days 1..30")
    if o.mode == "collect" and os.getenv("WORLD_510_ENABLED") != "true":
        p.error("WORLD_510_ENABLED must be true for writes")
    if (
        o.mode == "collect"
        and o.source.startswith("gmo_")
        and os.getenv("WORLD_510_MARKET_ALLOWED") != "true"
    ):
        p.error(
            "WORLD_510_MARKET_ALLOWED must be true after reviewing market data usage and public display conditions"
        )
    now = dt.datetime.now(c.UTC)
    s = o.source
    accepted = 0
    err = None
    try:
        rows = run(s, now, o.days)
        if not rows:
            raise ValueError("no valid records; no placeholder inserted")
        print(
            s,
            "validated records",
            len(rows),
            "metrics",
            sorted({r["metric_id"] for r in rows}),
            "missing metrics",
            sorted(set(ROUTES[s]) - {r["metric_id"] for r in rows}),
        )
        for m in sorted({r["metric_id"] for r in rows}):
            r = max((r for r in rows if r["metric_id"] == m), key=lambda r: r["local_date"])
            print(
                m,
                r["local_date"],
                r["value_numeric"] if r["value_numeric"] is not None else r["value_text"],
                r["canonical_unit"],
            )
        if o.mode == "collect":
            for i in range(0, len(rows), 100):
                batch = rows[i : i + 100]
                response = c.db_request("rpc/world500_ingest", {"p_rows": batch})
                accepted += int(response) if s == "tide_phase510" else len(batch)
            audit_marine_rows(rows)
    except Exception as e:
        err = type(e).__name__ + ": " + str(e)[:500]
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
