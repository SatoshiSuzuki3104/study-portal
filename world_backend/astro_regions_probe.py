"""Read-only regional astronomy probe using NAOJ published reference coordinates."""

import argparse
import datetime as dt
import json

import astro504
import collect as c
import extra509

REFERENCE = "https://eco.mtk.nao.ac.jp/koyomi/topics/html/topics2011_1.html"

# Table 3 of NAOJ's reference, in degrees and arcminutes (latitude, longitude).
POINTS = {
    "osaka": ("大阪府・大阪", 34, 41, 135, 29),
    "kyoto": ("京都府・京都", 35, 1, 135, 45),
    "hyogo": ("兵庫県・神戸", 34, 41, 135, 11),
    "nara": ("奈良県・奈良", 34, 41, 135, 50),
    "shiga": ("滋賀県・大津", 35, 0, 135, 52),
    "wakayama": ("和歌山県・和歌山", 34, 14, 135, 10),
}


def get_location(region):
    if region == "tsukamoto":
        return dict(astro504.LOC)
    name, lat_deg, lat_min, lon_deg, lon_min = POINTS[region]
    return {
        "id": "naoj-astro:" + region,
        "name": name + "・国立天文台基準座標（標高0m）",
        "kind": "calculation_point",
        "latitude": lat_deg + lat_min / 60,
        "longitude": lon_deg + lon_min / 60,
        "altitude": 0,
        "timezone": "Asia/Tokyo",
        "coordinate_source_url": REFERENCE,
    }


def calculate_region(region, day, now, engine):
    location = get_location(region)
    extra509.install()
    rows = astro504.calculate(day, now, engine, location=location)
    rows += extra509.calendar(now, 1, engine, location=location, dates=[day])
    return rows


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--region", choices=["tsukamoto", *POINTS], default="tsukamoto")
    parser.add_argument("--date", type=dt.date.fromisoformat)
    args = parser.parse_args()
    import astronomy

    now = dt.datetime.now(c.UTC)
    day = args.date or now.astimezone(c.JST).date()
    print(json.dumps(calculate_region(args.region, day, now, astronomy), ensure_ascii=False))


if __name__ == "__main__":
    main()
