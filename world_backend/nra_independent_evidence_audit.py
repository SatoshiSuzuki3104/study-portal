"""Independent NRA PDF table audit; no collector imports or database access."""

import argparse
import datetime as dt
from decimal import Decimal
import hashlib
import json
from pathlib import Path
import re
import unicodedata

STATIONS = {
    "25": ("Shiga", "Otsu", "滋賀県", "大津市"),
    "26": ("Kyoto", "Kyoto", "京都府", "京都市"),
    "27": ("Osaka", "Osaka", "大阪府", "大阪市"),
    "28": ("Hyogo", "Kobe", "兵庫県", "神戸市"),
    "29": ("Nara", "Nara", "奈良県", "奈良市"),
    "30": ("Wakayama", "Wakayama", "和歌山県", "和歌山市"),
}
URL_PATTERN = (
    r"https://radioactivity\.nra\.go\.jp/cont/"
    r"(?:ja/results/air-dose-level-survey|en/results/land/prefecture/air-dose-level-survey)/"
    r"\d+_(\d{8})_(\d{8})\.pdf"
)
MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()
JST = dt.timezone(dt.timedelta(hours=9))


def norm(value):
    return " ".join(unicodedata.normalize("NFKC", str(value or "")).split())


def require(condition, reason):
    if not condition:
        raise ValueError(reason)


def dec(value):
    d = Decimal(str(value))
    require(d.is_finite(), "nonfinite number")
    return d


def one(items, label):
    require(len(items) == 1, "missing or ambiguous " + label)
    return items[0]


def verify_row(row, reading, metadata, pref, digest, day, published):
    english, city, jp, jp_city = pref
    require(row.get("metric_id") == "AIR.15", "metric")
    require(row.get("source_id") == "nra_air_dose_obs", "source")
    require(row.get("data_type") == "OBS", "type")
    require(row.get("canonical_unit") == row.get("raw_unit") == "μSv/h", "unit")
    require(row.get("raw_hash") == digest, "original hash")
    require(row.get("local_date") == day.isoformat(), "observation date")
    extra, loc = row["extra"], row["location"]
    require(extra["published_date_jst"] == published.isoformat(), "publication date")
    start = dt.datetime.combine(day, dt.time(9), JST)
    end = start + dt.timedelta(hours=1)
    require(dt.datetime.fromisoformat(row["valid_from"]) == start, "window start")
    require(dt.datetime.fromisoformat(row["valid_to"]) == end, "window end")
    fetched = dt.datetime.fromisoformat(row["fetched_at"])
    require(fetched.tzinfo is not None and fetched >= end, "fetch time")
    require(fetched.astimezone(JST).date() >= published, "fetch before publication")
    require(row["coverage"]["observed_hours"] == 1, "observed hours")
    require(row["coverage"]["complete_time_window"] is False, "not a daily mean")
    require(
        jp in reading[1] and f"[{english}({city})]" in norm(reading[1]),
        "reading station name",
    )
    require(norm(metadata[0]) == f"{jp} [{english}]", "metadata prefecture")
    require(jp_city in metadata[1], "metadata city")
    require(not norm(reading[5]), "unreviewed remark")
    ranges = re.fullmatch(r"([\d.]+)[~〜～]([\d.]+)(?:\s*\(\*1\))?", norm(reading[2]))
    require(ranges is not None, "normal range format")
    low, high = map(dec, ranges.groups())
    height, value = dec(reading[3]), dec(reading[4])
    lat, lon = dec(metadata[3]), dec(metadata[4])
    require(0 <= low <= high and value >= 0, "invalid readings")
    require(height > 0 and 24 <= lat <= 46 and 122 <= lon <= 146, "invalid location")
    require(dec(metadata[2]) == height, "PDF page height mismatch")
    require(dec(row["value_numeric"]) == dec(row["raw_value"]) == value, "reading")
    require(list(map(dec, extra["reported_normal_range"])) == [low, high], "normal range")
    require(dec(extra["measurement_height_m"]) == dec(loc["height_m"]) == height, "height")
    require(dec(loc["lat"]) == lat and dec(loc["lon"]) == lon, "coordinates")
    require(loc["region"] == jp, "region")
    require(norm(loc["name"]) == norm(jp + " " + metadata[1]), "location name")
    ident = f"nra-air-dose:{english.lower()}:{lat:.6f}:{lon:.6f}:{height.normalize():f}"
    require(row["location_id"] == loc["id"] == ident, "location identity")
    return {"region": jp, "reading": str(value), "record_id": row["record_id"]}


def audit_report(pdf, rows):
    import fitz

    require(isinstance(rows, list) and len(rows) == 6, "expected six station rows")
    require(len({r["record_id"] for r in rows}) == 6, "duplicate record IDs")
    url = one(list({r["source_url"] for r in rows}), "report URL")
    dates = re.fullmatch(URL_PATTERN, url)
    require(dates is not None, "unrecognized official URL")
    day, published = (dt.datetime.strptime(s, "%Y%m%d").date() for s in dates.groups())
    require(day <= published, "publication order")
    digest = hashlib.sha256(pdf).hexdigest()
    require(len(pdf) <= 10_000_000, "PDF size")
    with fitz.open(stream=pdf, filetype="pdf") as doc:
        require(len(doc) == 2, "unexpected PDF page count")
        first = norm(doc[0].get_text())
        require(
            f"{MONTHS[published.month - 1]} {published.day}, {published.year}" in first,
            "publication header",
        )
        require(f"[{day.day}-{MONTHS[day.month - 1]}]" in first, "observation header")
        require("9-10 am" in first and "μSv/h" in first, "window or unit")
        tables = [one(page.find_tables().tables, "PDF table").extract() for page in doc]
    require(all(len(t) == 49 and all(len(r) == 6 for r in t) for t in tables), "table shape")
    verified = []
    for number, pref in STATIONS.items():
        reading = one([r for r in tables[0] if norm(r[0]) == number], "reading row")
        metadata = one(
            [r for r in tables[1] if norm(r[0]) == f"{pref[2]} [{pref[0]}]"], "metadata row"
        )
        record = one([r for r in rows if r["location"]["region"] == pref[2]], "record")
        verified.append(verify_row(record, reading, metadata, pref, digest, day, published))
    return {"url": url, "observation_date": day.isoformat(), "sha256": digest, "rows": verified}


def audit_folder(folder):
    pdfs = sorted(folder.glob("*/report.pdf"))
    require(0 < len(pdfs) <= 31, "missing or excessive report evidence")
    require(len(list(folder.glob("*/records.json"))) == len(pdfs), "incomplete evidence")
    reports = []
    for pdf in pdfs:
        records = json.loads(pdf.with_name("records.json").read_text(encoding="utf-8"))
        reports.append(audit_report(pdf.read_bytes(), records))
    require(len({r["observation_date"] for r in reports}) == len(reports), "duplicate dates")
    if (folder / "quality_summary.json").exists():
        prior = json.loads((folder / "quality_summary.json").read_text(encoding="utf-8"))
        require(prior["status"] == "success", "collector reported failure")
        require(prior["reports"] == len(reports), "missing official reports")
        require(prior["parsed_records"] == 6 * len(reports), "collector count mismatch")
        if prior["mode"] == "collect":
            require(prior["verified_in_database"] == 6 * len(reports), "readback count mismatch")
    return {
        "status": "success",
        "method": "PyMuPDF independent table extraction; stored evidence only",
        "reports": len(reports),
        "verified_rows": 6 * len(reports),
        "details": reports,
    }


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("folder", type=Path)
    p.add_argument("--output", type=Path, default=Path("nra_independent_audit.json"))
    args = p.parse_args()
    try:
        summary = audit_folder(args.folder)
    except Exception as exc:
        summary = {"status": "failed", "error": str(exc)}
    args.output.write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps({k: v for k, v in summary.items() if k != "details"}, ensure_ascii=False))
    if summary["status"] != "success":
        raise SystemExit(1)


if __name__ == "__main__":
    main()
