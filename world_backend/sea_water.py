"""Official Osaka Prefecture spot sampling: no interpolation or daily duplication."""

import argparse
import datetime as dt
import hashlib
import io
import json
import os
import re
import unicodedata

import collect as c
from sea_coverage_probe import WATER_PREF, download

SOURCE = "osaka_pref_sea_water"
DOC = "https://www.pref.osaka.lg.jp/o120070/kankyohozen/osaka-wan/sokuho_sea_r8.html"
VERSION = "sea-water-1"
STATIONS = {
    "A-2": "忠岡港沖",
    "A-3": "りんくう沖",
    "A-6": "関空北",
    "A-7": "尾崎沖",
    "A-10": "関空西",
    "A-11": "観音崎沖",
    "B-3": "築港沖",
    "B-4": "泉大津沖",
    "B-5": "二色沖",
    "C-3": "南港西",
    "C-4": "堺泉北港西",
    "C-5": "阪南港西",
    "C-7": "尾崎港内",
    "C-8": "淡輪港内",
    "C-9": "深日港内",
}
LAYERS = {"表": "surface", "底": "bottom", "最下": "lowest"}
METRICS = {"DO": ("SEA.20", "mg/L", 30), "塩分": ("SEA.17", "無次元", 45)}


def norm(value):
    return re.sub(r"\s+", "", unicodedata.normalize("NFKC", str(value or "")))


def parse_sheet(name, rows, today):
    if not re.fullmatch(r"20\d{4}", name) or len(rows) < 4:
        raise ValueError("unexpected monthly sheet")
    dates = [
        re.fullmatch(r"調査日:令和(\d+)年(\d+)月(\d+)日", norm(v)) for v in rows[1]
    ]
    dates = [m for m in dates if m]
    if len(dates) != 1:
        raise ValueError("missing or ambiguous sampling date")
    year, month, day = map(int, dates[0].groups())
    date = dt.date(2018 + year, month, day)
    if date.strftime("%Y%m") != name or date > today:
        raise ValueError("sampling date mismatch")
    if norm(rows[2][2]) != "層" or norm(rows[3][0]) != "採取時刻":
        raise ValueError("station header mismatch")
    stations = {i: norm(v) for i, v in enumerate(rows[2]) if norm(v) in STATIONS}
    if len(stations) != len(STATIONS) or set(stations.values()) != set(STATIONS):
        raise ValueError("station identity mismatch")
    result = []
    metric = None
    seen = set()
    for row in rows[4:]:
        label = norm(row[0])
        if label:
            metric = label if label in METRICS else None
            if metric == "DO" and norm(row[1]) != "(mg/L)":
                raise ValueError("DO unit mismatch")
            if metric == "塩分" and norm(row[1]) not in ("", "無次元", "PSU"):
                raise ValueError("salinity unit mismatch")
        layer = norm(row[2])
        if not metric or layer not in LAYERS:
            continue
        mid, unit, upper = METRICS[metric]
        for col, station in stations.items():
            value = row[col]
            if not c.number(value, 0, upper):
                continue
            when = rows[3][col]
            if not isinstance(when, dt.time):
                raise ValueError("sampling time missing")
            key = (mid, station, layer)
            if key in seen:
                raise ValueError("duplicate sampling series")
            seen.add(key)
            result.append((date, mid, station, layer, when, float(value), unit))
    return result


def records(raw, now):
    from openpyxl import load_workbook

    today = now.astimezone(c.JST).date()
    digest = hashlib.sha256(raw).hexdigest()
    c.DOC[SOURCE] = DOC
    c.ATTR[SOURCE] = "大阪府 大阪湾水質速報"
    result = []
    book = load_workbook(io.BytesIO(raw), read_only=True, data_only=True)
    try:
        for sheet in book:
            values = list(sheet.iter_rows(values_only=True))
            for day, mid, station, layer, when, value, unit in parse_sheet(
                sheet.title, values, today
            ):
                loc = {
                    "id": f"osaka-pref-sea:{station}:{LAYERS[layer]}",
                    "name": f"{STATIONS[station]}（{station}・{layer}層）",
                    "kind": "station",
                    "layer": layer,
                }
                row = c.record(
                    SOURCE,
                    mid,
                    day,
                    "OBS",
                    value,
                    unit,
                    now,
                    digest,
                    WATER_PREF,
                    loc,
                    "公式速報・採水時点の実測（連続観測・日平均ではない）",
                    coverage={"valid_samples": 1, "expected_samples": 1},
                    extra={
                        "sample_at": c.iso(dt.datetime.combine(day, when, c.JST)),
                        "sampling_layer": layer,
                        "station_code": station,
                        "sheet": sheet.title,
                        "raw_unit": "原表単位欄なし" if mid == "SEA.17" else unit,
                        "formula": "原表の採水値、日平均化なし",
                    },
                )
                row["adapter_version"] = VERSION
                result.append(row)
    finally:
        book.close()
    if {row["metric_id"] for row in result} != {"SEA.17", "SEA.20"}:
        raise ValueError("missing official water metrics")
    if len({r["record_id"] for r in result}) != len(result):
        raise ValueError("duplicate record identity")
    return result


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--mode", choices=("probe", "collect"), default="probe")
    args = parser.parse_args()
    if args.mode == "collect" and os.getenv("WORLD_SEA_ENABLED") != "true":
        parser.error("WORLD_SEA_ENABLED required")
    now = dt.datetime.now(c.UTC)
    rows = records(download(WATER_PREF), now)
    for mid in ("SEA.17", "SEA.20"):
        subset = [r for r in rows if r["metric_id"] == mid]
        latest = max(r["local_date"] for r in subset)
        example = next(r for r in subset if r["local_date"] == latest)
        print(mid, len(subset), "latest", latest, example["location_id"], example["value_numeric"])
    if args.mode == "collect":
        accepted = 0
        error = None
        try:
            for i in range(0, len(rows), 100):
                response = c.db_request("rpc/world500_ingest", {"p_rows": rows[i : i + 100]})
                accepted += int(json.loads(response))
        except Exception as exc:
            error = type(exc).__name__
            raise
        finally:
            c.db_request(
                "rpc/world500_log",
                {
                    "p_run": {
                        "run_id": c.sha([SOURCE, c.iso(now), args.mode]),
                        "source_id": SOURCE,
                        "start_at": c.iso(now),
                        "end_at": c.iso(dt.datetime.now(c.UTC)),
                        "status": "failed" if error else "success",
                        "accepted": accepted,
                        "error": error,
                        "adapter_version": VERSION,
                    }
                },
            )
        print("DB accepted", accepted)


if __name__ == "__main__":
    main()
