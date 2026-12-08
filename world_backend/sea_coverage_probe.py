"""Probe marine sources without fabricating missing values."""

import csv
import datetime as dt
import hashlib
import io
import json
import math
import urllib.parse
import urllib.request
from decimal import Decimal, InvalidOperation

import collect as c

BASE = "https://www.data.jma.go.jp/kaiyou/data/db/kaikyo/series/engan/txt/"
AREA = "511"
TEMP = BASE + "area511.txt"
NORMAL = BASE + "area511-stat.txt"
MARINE = "https://marine-api.open-meteo.com/v1/marine"
WATER = "https://www.pref.osaka.lg.jp/documents/133694/r08_osaka_sea_sokuhou.xlsx"
WATER_PREF = "https://www.pref.osaka.lg.jp/documents/133694/r08_osakawan_sea_sokuhou.xlsx"


def download(url):
    allowed = (TEMP, NORMAL, WATER, WATER_PREF)
    if url not in allowed and not url.startswith(MARINE + "?"):
        raise ValueError("unapproved source")
    request = urllib.request.Request(url, headers={"User-Agent": "NEXUS marine coverage probe"})
    with c.OPENER.open(request, timeout=30) as response:
        raw = response.read(2_000_001)
        if response.status != 200 or not raw or len(raw) > 2_000_000:
            raise ValueError("invalid source response")
    return raw


def temperature(value):
    try:
        n = Decimal(value.strip())
    except InvalidOperation:
        return None
    if not n.is_finite() or not Decimal("-3") <= n <= Decimal("45"):
        return None
    return n


def parse_anomalies(observations, normals, start, end):
    normal_lines = normals.decode("ascii").splitlines()
    if not normal_lines or normal_lines[0].strip() != "Period of Norm. : 1991-2020":
        raise ValueError("unexpected normal period")
    if not any(line.strip() == "yyyy,mm,dd,areaNo.,Norm.,Ave.,Max.,Min." for line in normal_lines):
        raise ValueError("unexpected normal header")
    baseline = {}
    for row in csv.reader(normal_lines):
        if len(row) != 8 or row[0] != "0000":
            continue
        if row[3] != AREA:
            raise ValueError("normal area mismatch")
        day = dt.date(2000, int(row[1]), int(row[2]))
        key = (day.month, day.day)
        if key in baseline:
            raise ValueError("duplicate normal date")
        baseline[key] = temperature(row[4])
    if len(baseline) != 366:
        raise ValueError("incomplete official daily climatology")
    obs_lines = observations.decode("ascii").splitlines()
    if not obs_lines or obs_lines[0].strip() != "yyyy,mm,dd,areaNo.,flag,Temp.":
        raise ValueError("unexpected temperature header")
    result = {}
    seen = set()
    for row in csv.reader(obs_lines[1:]):
        if row == ["yyyy", "mm", "dd", "areaNo.", "flag", "Temp."]:
            continue
        if len(row) != 6 or row[3] != AREA or row[4] not in ("P", "R"):
            raise ValueError("unexpected temperature row")
        day = dt.date(*map(int, row[:3]))
        if not start <= day <= end:
            continue
        if day in seen:
            raise ValueError("duplicate temperature date")
        seen.add(day)
        temp = temperature(row[5])
        norm = baseline.get((day.month, day.day))
        if temp is not None and norm is not None:
            result[day.isoformat()] = {
                "anomaly_c": float(temp - norm),
                "sst_c": float(temp),
                "normal_c": float(norm),
                "flag": row[4],
                "area": AREA,
                "normal_period": "1991-2020",
                "data_type": "DERIVED",
            }
    return result


def sst_probe():
    end = dt.datetime.now(c.JST).date() - dt.timedelta(days=1)
    raw, normal = download(TEMP), download(NORMAL)
    rows = parse_anomalies(raw, normal, end - dt.timedelta(days=30), end)
    if not rows:
        raise ValueError("no valid JMA anomaly")
    print("SEA.16", len(rows), "latest", max(rows), rows[max(rows)])
    print("JMA raw SHA256", hashlib.sha256(raw).hexdigest(), hashlib.sha256(normal).hexdigest())


def peak_probe():
    fields = ("wind_wave_peak_period", "swell_wave_peak_period")
    for model in ("best_match", "meteofrance_wave", "ecmwf_wam", "ecmwf_wam025", "gfs_wave"):
        for lat, lon in ((34.55, 135.15), (33.95, 134.95)):
            try:
                params = dict(
                    latitude=lat,
                    longitude=lon,
                    hourly=",".join(fields),
                    models=model,
                    timezone="Asia/Tokyo",
                    forecast_days=2,
                    cell_selection="sea",
                )
                data = json.loads(download(MARINE + "?" + urllib.parse.urlencode(params)))
                if data.get("utc_offset_seconds") != 32400:
                    raise ValueError("timezone mismatch")
                hourly, units = data["hourly"], data["hourly_units"]
                print(
                    "peak probe",
                    model,
                    lat,
                    lon,
                    "returned",
                    data.get("latitude"),
                    data.get("longitude"),
                )
                for field in fields:
                    values = hourly.get(field, [])
                    count = sum(
                        type(v) in (int, float) and math.isfinite(v) and 0 < v <= 60 for v in values
                    )
                    print(field, units.get(field), count, "/", len(hourly.get("time", [])))
            except Exception as exc:
                print("peak probe unavailable", model, lat, lon, type(exc).__name__)


def water_probe():
    from openpyxl import load_workbook

    for url in (WATER, WATER_PREF):
        raw = download(url)
        book = load_workbook(io.BytesIO(raw), read_only=True, data_only=True)
        print("official Osaka workbook SHA256", url, hashlib.sha256(raw).hexdigest())
        try:
            for sheet in book:
                print("sheet", sheet.title, "dimensions", sheet.max_row, sheet.max_column)
                for i, row in enumerate(sheet.iter_rows(max_row=40, values_only=True), 1):
                    cells = [
                        (j + 1, str(v)[:100])
                        for j, v in enumerate(row)
                        if v is not None and (i <= 4 or j + 1 in (1, 2, 3, 4, 12, 13, 102))
                    ]
                    if cells:
                        print(i, cells)
        finally:
            book.close()


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser()
    parser.add_argument("source", choices=("sst", "peak", "water"))
    args = parser.parse_args()
    {"sst": sst_probe, "peak": peak_probe, "water": water_probe}[args.source]()
