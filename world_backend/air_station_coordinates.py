"""Inspect official NIES station metadata without approving forecast matches.

Format: https://tenbou.nies.go.jp/download/TM_manu.pdf, section 3 (2026-09).
Input: original TMyyyy0027.txt (Osaka), Shift JIS CSV, downloaded from NIES.
"""

import argparse
import csv
import hashlib
import io
import json
import math
from pathlib import Path
import re
import unicodedata

SOURCE = "https://tenbou.nies.go.jp/download/"
FORMAT = "https://tenbou.nies.go.jp/download/TM_manu.pdf"
STATION_HEADER_FIELDS = {
    0: "年度",
    1: "国環研局番",
    3: "自治体局番_1",
    4: "自治体局番_2",
    5: "測定局名",
    6: "8文字名",
    7: "自治体名",
    9: "緯度_度",
    10: "緯度_分",
    11: "緯度_秒",
    12: "経度_度",
    13: "経度_分",
    14: "経度_秒",
    16: "都道府県コード",
    20: "市区町村名",
    22: "住所",
    26: "測定局区分",
    29: "継続状況",
    33: "廃止_年",
    34: "廃止_月",
    35: "廃止_日",
}


def norm(value):
    return re.sub(r"\s+", "", unicodedata.normalize("NFKC", value))


def degrees(d, m, s, maximum):
    d, m, s = int(d), int(m), float(s)
    if not (0 <= d < maximum and 0 <= m < 60 and math.isfinite(s) and 0 <= s < 60):
        raise ValueError("invalid DMS coordinate")
    return d + m / 60 + s / 3600


def parse_station_file(raw, year):
    """Keep invalid/missing coordinates as explicit issues, not guessed locations."""
    stations = {}
    first_nonblank_row = True
    for row in csv.reader(io.StringIO(raw.decode("cp932")), strict=True):
        if not row or not any(x.strip() for x in row):
            continue
        row = [norm(x) for x in row]
        if first_nonblank_row:
            first_nonblank_row = False
            if len(row) >= 36 and all(
                row[i] == label for i, label in STATION_HEADER_FIELDS.items()
            ):
                continue
        if len(row) < 36 or row[0] != str(year) or row[16] != "27":
            raise ValueError("wrong year, prefecture or station file layout")
        code = row[1]
        if not re.fullmatch(r"\d{8}", code) or code in stations:
            raise ValueError("invalid or duplicate NIES station code")
        station = {
            "nies_code": code,
            "local_codes": [v for v in row[3:5] if v],
            "names": [v for v in row[5:8] if v],
            "municipality": row[20],
            "address": row[22],
            "type": {"1": "一般", "2": "自排"}.get(row[26], "その他"),
            "continuity_code": row[29],
            "closure_date_fields": row[33:36],
            "latitude": None,
            "longitude": None,
            "coordinate_issue": None,
        }
        try:
            lat = degrees(*row[9:12], 90)
            lon = degrees(*row[12:15], 180)
            if not (34 <= lat <= 35.2 and 134.8 <= lon <= 136):
                raise ValueError("coordinate outside Osaka envelope")
            station.update(latitude=lat, longitude=lon)
        except (TypeError, ValueError):
            station["coordinate_issue"] = "missing_or_invalid_coordinate"
        stations[code] = station
    if not stations:
        raise ValueError("empty station file")
    return stations


def match_catalog(catalog, stations):
    results = []
    for current in catalog["stations"]:
        names = {norm(current["name"]), *(norm(x) for x in current.get("aliases", []))}
        local_code = str(int(current["code"]))
        matches = []
        for historic in stations.values():
            codes = {str(int(x)) for x in historic["local_codes"] if re.fullmatch(r"\d+", x)}
            if (
                local_code in codes
                and names.intersection(historic["names"])
                and current["type"] == historic["type"]
            ):
                matches.append(historic)
        status = "unmatched"
        if len(matches) > 1:
            status = "ambiguous"
        elif len(matches) == 1:
            status = "candidate"
        match = matches[0] if len(matches) == 1 else None
        if match and match["coordinate_issue"]:
            status = "coordinate_invalid"
        results.append(
            {
                "current_code": current["code"],
                "current_name": current["name"],
                "current_address": current["address"],
                "station_type": current["type"],
                "status": status,
                "historic_candidates": [m["nies_code"] for m in matches],
                "historic_metadata": match,
                "approved_for_evaluation": False,
                "review_required": [
                    "current station address and relocation history",
                    "model grid coordinates and representativeness",
                    "measurement and model aggregation convention",
                ],
            }
        )
    return results


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("file", type=Path)
    p.add_argument("--year", type=int, required=True)
    p.add_argument("--output", default="air_station_coordinate_candidates.json", type=Path)
    args = p.parse_args()
    if args.file.name.lower() != f"tm{args.year}0027.txt":
        p.error("expected official Osaka station file TMyyyy0027.txt")
    raw = args.file.read_bytes()
    stations = parse_station_file(raw, args.year)
    catalog = json.loads(Path(__file__).with_name("air07_regions.json").read_text())
    output = {
        "source": SOURCE,
        "format": FORMAT,
        "source_year": args.year,
        "source_sha256": hashlib.sha256(raw).hexdigest(),
        "current_catalog_as_of": catalog["verified_catalog_as_of"],
        "stations": match_catalog(catalog, stations),
        "scope": "historical station metadata candidates; no automatic approvals or database writes",
    }
    serialized = json.dumps(output, ensure_ascii=False, indent=2)
    args.output.write_text(serialized, encoding="utf-8")


if __name__ == "__main__":
    main()
