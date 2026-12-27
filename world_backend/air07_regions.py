"""AIR.07 only. Additional official station series and separate CAMS requests.
Existing 252 and om_air collectors stay untouched. Never manufacture observations.
"""

import argparse, datetime as dt, hashlib, json, os, re, statistics, urllib.parse, urllib.request
from pathlib import Path
from bs4 import BeautifulSoup
import collect as c
import air07_obs as old

CAT = json.loads(Path(__file__).with_name("air07_regions.json").read_text())
VERSION = CAT["version"]
OBS = old.SOURCE
FCST = "om_air07_region"
URL = "https://air-quality-api.open-meteo.com/v1/air-quality"
c.DOC[FCST] = CAT["sources"]["forecast"]
c.ATTR[FCST] = "Open-Meteo / Copernicus CAMS (noncommercial API)"


class StationRowAbsentError(ValueError):
    """A verified hourly table has station data but no row for the requested station."""


def hourly_values(cells):
    values = []
    for value in cells:
        if value in ("", "****", "-", "—", "－"):
            values.append(None)
        elif re.fullmatch(r"[+-]?\d+", value) and -100 <= int(value) <= 10000:
            values.append(int(value))
        else:
            raise ValueError("unknown SO2 cell " + value)
    return values


def parse_station(raw, day, station):
    # Same date/unit/time validation as the deployed 252 parser; allow only registered names/types.
    soup = BeautifulSoup(raw, "html.parser")
    norm = old.norm
    dates = {norm(x.get("value", "")) for x in soup.select('input[name="day"], input#day')}
    forms = {
        day.isoformat(),
        day.strftime("%Y年%m月%d日"),
        f"{day.year}年{day.month}月{day.day}日",
        day.strftime("%Y/%m/%d"),
    }
    if not dates & forms:
        raise ValueError("response date not proven")
    sel = soup.select_one('select[name="itemSelect"],select#itemSelect')
    opt = (sel.select_one("option[selected]") or sel.select_one("option")) if sel else None
    if (
        not opt
        or opt.get("value") != "0"
        or not re.search(r"SO2|二酸化硫黄", norm(opt.get_text()).upper())
    ):
        raise ValueError("SO2 selector not proven")
    if "PPB" not in norm(opt.get_text()).upper() and not re.search(
        r"(?:SO2|二酸化硫黄)[(（]?PPB", norm(soup.get_text()).upper()
    ):
        raise ValueError("SO2 ppb unit not proven")
    names = {norm(x) for x in [station["name"], *station.get("aliases", [])]}
    matches = []
    has_station_rows = False
    allowed = ("自", "自排") if station["type"] == "自排" else ("般", "一般")
    for table in soup.find_all("table"):
        if not any(
            [norm(x.get_text()) for x in tr.find_all(["th", "td"], recursive=False)][-25:-1]
            == [f"{i}時" for i in range(1, 25)]
            for tr in table.find_all("tr")
        ):
            continue
        for tr in table.find_all("tr"):
            cells = [norm(x.get_text()) for x in tr.find_all(["td", "th"], recursive=False)]
            hit = [i for i, x in enumerate(cells) if x in names]
            if not hit:
                # Missing target rows can be diagnosed only against a usable station row.
                if (
                    not has_station_rows
                    and len(cells) in (27, 28)
                    and all(cells[:-26])
                    and cells[-26] in ("自", "自排", "般", "一般")
                ):
                    try:
                        other_values = hourly_values(cells[-25:-1])
                    except ValueError:
                        continue
                    has_station_rows = any(v is not None and v >= 0 for v in other_values)
                continue
            if len(hit) != 1:
                raise ValueError("ambiguous station row")
            i = hit[0]
            if (
                i not in (0, 1)
                or len(cells) != i + 27
                or cells[i + 1] not in allowed
                or (i == 1 and cells[0] != norm(station["owner"]))
            ):
                raise ValueError("station identity/columns mismatch")
            matches.append(hourly_values(cells[i + 2 : i + 26]))
    if not matches:
        if has_station_rows:
            raise StationRowAbsentError("station row absent")
        raise ValueError("hourly station rows not proven")
    if len(matches) != 1:
        raise ValueError("ambiguous station rows")
    return matches[0]


def observation(day, values, now, digest, url, station):
    a, _ = c.span(day)
    if len(values) != 24 or any(
        v is not None and a + dt.timedelta(hours=i + 1) > now for i, v in enumerate(values)
    ):
        raise ValueError("future observation or invalid coverage")
    vals = [v if v is not None and v >= 0 else None for v in values]
    good = [v for v in vals if v is not None]
    if not good:
        return None
    last = max(i for i, v in enumerate(vals) if v is not None)
    factor = old.FACTOR
    loc = {
        "id": "osaka-air:" + station["code"],
        "name": station["name"] + "（" + station["type"] + "局）",
        "kind": "station",
        "station_code": station["code"],
        "address": station["address"],
        "region": station["region"],
        "timezone": "Asia/Tokyo",
    }
    value = (
        round(statistics.mean(good) * factor, 5)
        if len(good) == 24
        else f"実測速報 {len(good)}/24時間（詳細参照）"
    )
    extra = {
        "raw_unit": "ppb",
        "hourly_values": [round(v * factor, 6) if v is not None else None for v in vals],
        "hourly_raw_ppb": values,
        "hourly_start_jst": day.isoformat() + "T00:00",
        "hourly_time_convention": "interval_end_1_to_24_JST",
        "latest_ppb": vals[last],
        "latest_end": c.iso(a + dt.timedelta(hours=last + 1)),
        "conversion_factor": factor,
        "conversion_reference": "25°C, 101325 Pa; ideal gas; conventional conversion",
        "aggregation": "mean",
        "formula": "24 valid hourly observations only; standard conversion",
        "source_station_type": "roadside" if station["type"] == "自排" else "ambient",
        "published_at_unknown": True,
    }
    r = c.record(
        OBS,
        "AIR.07",
        day,
        "OBS",
        value,
        "μg/m³",
        now,
        digest,
        url,
        loc,
        "速報・負値は原値保持し集計除外",
        coverage={
            "valid_hours": len(good),
            "expected": 24,
            "complete_time_window": len(good) == 24,
        },
        extra=extra,
    )
    r["adapter_version"] = VERSION
    r["attribution"] = "大阪府の大気情報 / " + station["owner"]
    return r


def parse_forecast(obj, point, day, now, digest, url):
    lat, lon = obj.get("latitude"), obj.get("longitude")
    h = obj.get("hourly", {})
    u = obj.get("hourly_units", {})
    if (
        obj.get("utc_offset_seconds") != 32400
        or not c.number(lat, -90, 90)
        or not c.number(lon, -180, 180)
        or abs(lat - point["lat"]) > 0.6
        or abs(lon - point["lon"]) > 0.6
    ):
        raise ValueError("grid/timezone mismatch")
    if u.get("sulphur_dioxide") not in ("μg/m³", "µg/m³") or u.get("time") != "iso8601":
        raise ValueError("unit mismatch")
    days = [day + dt.timedelta(days=i) for i in range(3)]
    times = [f"{d.isoformat()}T{i:02}:00" for d in days for i in range(24)]
    v = h.get("sulphur_dioxide")
    if (
        h.get("time") != times
        or not isinstance(v, list)
        or len(v) != 72
        or any(x is not None and not c.number(x, 0, 10000) for x in v)
    ):
        raise ValueError("forecast time/value mismatch")
    loc = {
        "id": f"air07-request:{point['id']}:{lat:.4f},{lon:.4f}",
        "name": point["name"],
        "kind": "grid",
        "region": point["region"],
        "latitude": lat,
        "longitude": lon,
        "requested_latitude": point["lat"],
        "requested_longitude": point["lon"],
        "timezone": "Asia/Tokyo",
    }
    rows = []
    for i, d in enumerate(days):
        vals = v[i * 24 : (i + 1) * 24]
        good = [x for x in vals if x is not None]
        if not good:
            continue
        extra = {
            "variable": "sulphur_dioxide",
            "raw_unit": u["sulphur_dioxide"],
            "aggregation": "mean",
            "model": "cams_global",
            "point_id": point["id"],
            "hourly_values": vals,
            "hourly_start_jst": d.isoformat() + "T00:00",
            "formula": "mean of non-null hourly samples",
            "hourly_time_convention": "instant_0_to_23_JST",
            "model_run_unverified": True,
            "request_id": point["id"],
        }
        r = c.record(
            FCST,
            "AIR.07",
            d,
            "FCST",
            round(statistics.mean(good), 5),
            "μg/m³",
            now,
            digest,
            url,
            loc,
            "モデル値・地上実測ではない・初期時刻未照合",
            snapshot=c.iso(now),
            coverage={
                "valid_hours": len(good),
                "expected": 24,
                "complete_time_window": len(good) == 24,
            },
            extra=extra,
        )
        r["adapter_version"] = VERSION
        rows.append(r)
    return rows


def get_forecast(point, day):
    params = {
        "latitude": point["lat"],
        "longitude": point["lon"],
        "hourly": "sulphur_dioxide",
        "timezone": "Asia/Tokyo",
        "domains": "cams_global",
        "start_date": day.isoformat(),
        "end_date": (day + dt.timedelta(days=2)).isoformat(),
    }
    url = URL + "?" + urllib.parse.urlencode(params)
    with c.OPENER.open(
        urllib.request.Request(
            url,
            headers={"User-Agent": "StudyPortal AIR07 noncommercial", "Accept": "application/json"},
        ),
        timeout=20,
    ) as r:
        raw = r.read(2_000_001)
        if r.status != 200 or len(raw) > 2_000_000:
            raise ValueError("HTTP/size")
    return raw, url


def save_raw(raw, url, now, folder, label, ext):
    digest = hashlib.sha256(raw).hexdigest()
    base = folder / (label + "_" + digest[:16])
    base.with_suffix("." + ext).write_bytes(raw)
    base.with_suffix(".meta.json").write_text(
        json.dumps(
            {"source_url": url, "fetched_at": c.iso(now), "sha256": digest}, ensure_ascii=False
        )
    )
    return digest


def main():
    p = argparse.ArgumentParser()
    p.add_argument("--mode", choices=["probe", "collect"], default="probe")
    p.add_argument("--days", type=int, default=2)
    p.add_argument("--forecast", choices=["yes", "no"], default="yes")
    p.add_argument("--raw-dir", default="air07_regions_raw")
    a = p.parse_args()
    if not 1 <= a.days <= 7:
        p.error("days 1..7")
    if a.mode == "collect" and os.getenv("WORLD_AIR07_ALL_OSAKA_ENABLED") != "true":
        p.error("WORLD_AIR07_ALL_OSAKA_ENABLED=true required")
    folder = Path(a.raw_dir)
    folder.mkdir(exist_ok=True, parents=True)
    start = dt.datetime.now(c.UTC)
    today = start.astimezone(c.JST).date()
    rows = []
    errors = {OBS: [], FCST: []}
    counts = {OBS: 0, FCST: 0}
    for i in range(a.days):
        day = today - dt.timedelta(days=i)
        try:
            raw, url = old.fetch(day)
            now = dt.datetime.now(c.UTC)
            digest = save_raw(raw, url, now, folder, str(day) + "_allstations", "html")
        except Exception as e:
            errors[OBS].append(f"{day}: {c.public_error_code(e)}")
            continue
        for s in CAT["stations"]:
            if s["code"] == "252" and a.mode == "collect":
                continue  # existing collector owns this ID
            try:
                r = observation(day, parse_station(raw, day, s), now, digest, url, s)
                if r is None:
                    print(f"::warning::{day} {s['code']}: NO_VALID_HOURS; no record saved")
                    continue
                rows.append(r)
                print(day, s["name"], r["coverage"]["valid_hours"], "hours")
            except StationRowAbsentError:
                errors[OBS].append(f"{day} {s['code']}: SOURCE_STATION_ROW_ABSENT")
            except Exception as e:
                errors[OBS].append(f"{day} {s['code']}: {c.public_error_code(e)}")
    if a.forecast == "yes":
        for point in CAT["forecast_points"]:
            if point.get("legacy") and a.mode == "collect":
                continue
            try:
                raw, url = get_forecast(point, today)
                now = dt.datetime.now(c.UTC)
                digest = save_raw(raw, url, now, folder, point["id"], "json")
                rr = parse_forecast(json.loads(raw), point, today, now, digest, url)
                if not rr:
                    raise ValueError("no valid forecasts")
                rows += rr
                print(point["name"], len(rr), "days", rr[0]["location"]["id"])
            except Exception as e:
                errors[FCST].append(f"{point['id']}: {c.public_error_code(e)}")
    for s in (OBS, FCST):
        subset = [r for r in rows if r["source_id"] == s]
        counts[s] = len(subset)
        for e in errors[s]:
            print("::warning::" + e)
        if a.mode == "collect" and (s == OBS or a.forecast == "yes"):
            accepted = 0
            db_error = None
            try:
                for i in range(0, len(subset), 100):
                    accepted += json.loads(
                        c.db_request("rpc/world500_ingest", {"p_rows": subset[i : i + 100]})
                    )
            except Exception as e:
                db_error = c.public_error_code(e)
                errors[s].append(db_error)
            status = "failed" if db_error or not subset else "partial" if errors[s] else "success"
            c.db_request(
                "rpc/world500_log",
                {
                    "p_run": {
                        "run_id": c.sha([VERSION, s, c.iso(start)]),
                        "source_id": s,
                        "start_at": c.iso(start),
                        "end_at": c.iso(dt.datetime.now(c.UTC)),
                        "status": status,
                        "accepted": accepted,
                        "error": db_error
                        or (
                            ("PARTIAL_COVERAGE" if status == "partial" else "COLLECTION_ERROR")
                            if errors[s]
                            else None
                        ),
                        "adapter_version": VERSION,
                    }
                },
            )
    print("validated", counts, "errors", {s: len(e) for s, e in errors.items()})
    if any(errors.values()) or not counts[OBS] or a.forecast == "yes" and not counts[FCST]:
        raise SystemExit(1)


if __name__ == "__main__":
    c.run_public_cli(main)
