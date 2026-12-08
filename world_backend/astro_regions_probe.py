"""Read-only regional astronomy probe using NAOJ published reference coordinates."""

import argparse
import datetime as dt
import json

import astro504
import collect as c
import extra509

import astro_location_master as master

# Keep the operational collector's existing six-point scope unchanged.
POINTS = {region: master.POINTS[region] for region in master.KINKI_IDS}


def get_location(region):
    if region == "tsukamoto":
        return dict(astro504.LOC)
    return master.reference_location(region)


def calculate_region(region, day, now, engine):
    location = get_location(region)
    extra509.install()
    rows = astro504.calculate(day, now, engine, location=location)
    rows += extra509.calendar(now, 1, engine, location=location, dates=[day])
    return rows


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    regions = ["tsukamoto", *master.POINTS, *master.EXTRA_POINTS]
    parser.add_argument("--region", choices=regions, default="tsukamoto")
    parser.add_argument("--date", type=dt.date.fromisoformat)
    args = parser.parse_args()
    import astronomy

    now = dt.datetime.now(c.UTC)
    day = args.date or now.astimezone(c.JST).date()
    print(json.dumps(calculate_region(args.region, day, now, astronomy), ensure_ascii=False))


if __name__ == "__main__":
    main()
