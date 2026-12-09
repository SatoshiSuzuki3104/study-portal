"""Deterministic daily astronomy, computed (not observations) at a public district point."""

import argparse, datetime as dt, math, os, sys
import collect as c

SOURCE = "astro_calc"
VERSION = "5.0.4-astro1"
DOC = "https://pypi.org/project/astronomy-engine/2.1.19/"
UNITS = {
    1: "JST",
    2: "JST",
    3: "JST",
    4: "°",
    5: "°",
    6: "°",
    7: "s",
    8: "s",
    9: "JST",
    10: "JST",
    11: "JST",
    12: "JST",
    13: "JST",
    14: "JST",
    15: "日",
    16: "%",
    17: "JST",
    18: "JST",
    19: "JST",
    20: "°",
    21: "°",
    22: "°",
    23: "km",
    24: "AU",
    25: "JST",
    26: "JST",
    27: "節気",
}
TERMS = "春分 清明 穀雨 立夏 小満 芒種 夏至 小暑 大暑 立秋 処暑 白露 秋分 寒露 霜降 立冬 小雪 大雪 冬至 小寒 大寒 立春 雨水 啓蟄".split()
EPOCH = dt.datetime(2000, 1, 1, 12, tzinfo=c.UTC)
LOC = {
    "id": "tsukamoto-astro:34.7100,135.4700",
    "name": "塚本周辺・標準地平線（標高0m）",
    "kind": "calculation_point",
    "latitude": c.LAT,
    "longitude": c.LON,
    "altitude": 0,
    "timezone": "Asia/Tokyo",
}


def install():
    c.DOC[SOURCE] = DOC
    c.ATTR[SOURCE] = "Astronomy Engine 2.1.19 (MIT); calculated, not observed"


def moment(t):
    return EPOCH + dt.timedelta(days=t.ut)


def as_time(a, d):
    return a.Time((d.astimezone(c.UTC) - EPOCH).total_seconds() / 86400)


def in_day(t, start, end):
    return t is not None and start <= moment(t) < end


def calculate(day, now, a, *, location=None):
    location = LOC if location is None else location
    install()
    start, end = c.span(day)
    t = as_time(a, start)
    noon = as_time(a, start + dt.timedelta(hours=12))
    obs = a.Observer(location["latitude"], location["longitude"], location.get("altitude", 0))
    out = []
    digest = c.sha(
        {"engine": "2.1.19", "adapter": VERSION, "date": day.isoformat(), "location": location}
    )

    def add(i, v, formula, **extra):
        if isinstance(v, (float, int)):
            if not math.isfinite(v):
                raise ValueError("non-finite astronomy value")
            v = round(v, 5)
        r = c.record(
            SOURCE,
            f"AST.{i:02}",
            day,
            "CALC",
            v,
            UNITS[i],
            now,
            digest,
            DOC,
            location,
            "天文計算値・国立天文台未照合・実地地平線や気象の影響を含まない",
            extra={"formula": formula, "engine_version": "2.1.19", **extra},
        )
        r["adapter_version"] = VERSION
        out.append(r)

    def event(i, x, formula):
        if in_day(x, start, end):
            add(
                i,
                moment(x).astimezone(c.JST).strftime("%H:%M"),
                formula,
                event_utc=c.iso(moment(x)),
            )
            return True
        add(i, "当日該当なし", formula)
        out[-1]["status"] = "NOT_APPLICABLE"
        return False

    def hor(body, x):
        eq = a.Equator(body, x, obs, True, True)
        return a.Horizon(x, obs, eq.ra, eq.dec, a.Refraction.Normal)

    def rise_set(body, dir):
        return a.SearchRiseSet(body, obs, dir, t, 1.0)

    sr = rise_set(a.Body.Sun, a.Direction.Rise)
    ss = rise_set(a.Body.Sun, a.Direction.Set)
    for i, j, x in [
        (1, 5, sr),
        (2, 6, ss),
        (17, 21, rise_set(a.Body.Moon, a.Direction.Rise)),
        (18, 22, rise_set(a.Body.Moon, a.Direction.Set)),
    ]:
        body = a.Body.Sun if i < 10 else a.Body.Moon
        if event(i, x, "SearchRiseSet / JST civil day"):
            add(j, hor(body, x).azimuth, "apparent azimuth at rise/set; north=0 east=90")
        else:
            add(j, "当日該当なし", "no rise/set on selected JST day")
            out[-1]["status"] = "NOT_APPLICABLE"
    for i, j, body in [(3, 4, a.Body.Sun), (19, 20, a.Body.Moon)]:
        transit = a.SearchHourAngle(body, obs, 0, t)
        if event(i, transit.time, "upper meridian transit"):
            add(j, transit.hor.altitude, "apparent altitude at upper transit")
        else:
            add(j, "当日該当なし", "no upper transit on selected JST day")
            out[-1]["status"] = "NOT_APPLICABLE"
    if not (in_day(sr, start, end) and in_day(ss, start, end) and sr.ut < ss.ut):
        raise ValueError("sunrise/sunset invalid at calculation point")
    duration = (ss.ut - sr.ut) * 86400
    add(7, duration, "sunset minus sunrise seconds")
    prev = as_time(a, start - dt.timedelta(days=1))
    pr = a.SearchRiseSet(a.Body.Sun, obs, a.Direction.Rise, prev, 1)
    ps = a.SearchRiseSet(a.Body.Sun, obs, a.Direction.Set, prev, 1)
    if pr is None or ps is None:
        raise ValueError("previous daylight missing")
    add(8, duration - (ps.ut - pr.ut) * 86400, "daylight minus previous day daylight seconds")
    for i, alt in [(9, -6), (11, -12), (13, -18)]:
        for j, direction in [(i, a.Direction.Rise), (i + 1, a.Direction.Set)]:
            event(
                j,
                a.SearchAltitude(a.Body.Sun, obs, direction, t, 1, alt),
                f"solar center altitude {alt} degrees (no refraction)",
            )
    new = a.SearchMoonPhase(0, noon, -35)
    nxt = a.SearchMoonPhase(0, noon, 35)
    full = a.SearchMoonPhase(180, noon, 35)
    if (
        new is None
        or nxt is None
        or full is None
        or not 0 <= noon.ut - new.ut <= 31
        or not 0 <= nxt.ut - noon.ut <= 31
        or not 0 <= full.ut - noon.ut <= 31
    ):
        raise ValueError("moon phase search failed")
    add(
        15,
        noon.ut - new.ut,
        "elapsed days since previous new moon at 12:00 JST",
        reference_jst="12:00",
        previous_new_moon_utc=c.iso(moment(new)),
    )
    add(
        16,
        100 * a.Illumination(a.Body.Moon, noon).phase_fraction,
        "illuminated disk fraction at 12:00 JST",
    )
    moon = a.GeoMoon(noon)
    sun = a.GeoVector(a.Body.Sun, noon, True)
    norm = lambda v: math.sqrt(v.x * v.x + v.y * v.y + v.z * v.z)
    add(23, norm(moon) * 149597870.7, "geocentric lunar distance at 12:00 JST")
    add(24, norm(sun), "geocentric solar distance at 12:00 JST")
    for i, x in [(25, nxt), (26, full)]:
        add(
            i,
            moment(x).astimezone(c.JST).strftime("%Y-%m-%d %H:%M"),
            "first lunar phase after 12:00 JST",
            event_utc=c.iso(moment(x)),
        )
    lon = a.SunPosition(noon).elon % 360
    add(
        27,
        TERMS[int(lon // 15)],
        "15 degree solar longitude sector at 12:00 JST",
        solar_longitude_deg=round(lon, 5),
    )
    if {r["metric_id"] for r in out} != {f"AST.{i:02}" for i in UNITS}:
        raise ValueError("incomplete astronomy metric set")
    return out


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--mode", choices=["probe", "collect"], default="probe")
    p.add_argument("--days", type=int, default=7)
    o = p.parse_args()
    if not 1 <= o.days <= 30:
        p.error("days must be 1..30")
    import astronomy as a

    now = dt.datetime.now(c.UTC)
    today = now.astimezone(c.JST).date()
    days = [today + dt.timedelta(days=i) for i in range(1 - o.days, 8)]
    rid = c.sha([SOURCE, c.iso(now), o.mode])
    rows = []
    err = None
    try:
        for d in days:
            rows.extend(calculate(d, now, a))
        if o.mode == "collect":
            if os.environ.get("WORLD_ASTRO_ENABLED") != "true":
                raise ValueError("WORLD_ASTRO_ENABLED must be true for writes")
            for i in range(0, len(rows), 100):
                c.db_request("rpc/world500_ingest", {"p_rows": rows[i : i + 100]})
        print(
            SOURCE,
            "validated records",
            len(rows),
            "metrics",
            len(UNITS),
            "date range",
            days[0],
            days[-1],
        )
        for r in rows:
            if r["local_date"] == today.isoformat():
                print(
                    r["metric_id"],
                    r["value_numeric"] if r["value_numeric"] is not None else r["value_text"],
                    r["canonical_unit"],
                )
    except Exception as e:
        err = type(e).__name__ + ": " + str(e)[:180]
        print(err, file=sys.stderr)
    if o.mode == "collect" and os.environ.get("WORLD_ASTRO_ENABLED") == "true":
        c.db_request(
            "rpc/world500_log",
            {
                "p_run": {
                    "run_id": rid,
                    "source_id": SOURCE,
                    "start_at": c.iso(now),
                    "end_at": c.iso(dt.datetime.now(c.UTC)),
                    "status": "failed" if err else "success",
                    "accepted": 0 if err else len(rows),
                    "error": err,
                    "adapter_version": VERSION,
                }
            },
        )
    if err:
        sys.exit(1)


if __name__ == "__main__":
    main()
