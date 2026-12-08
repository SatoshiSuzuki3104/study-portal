"""Read-only NOAA GloTEC schema inspection. Never write unverified TEC values."""

import datetime as dt
import json
import re
import urllib.request

BASE = "https://services.swpc.noaa.gov/products/glotec/"
DIRECTORY = BASE + "geojson_2d_urt/"
NAME = re.compile(r"glotec_icao_\d{8}T\d{6}Z\.geojson")


def fetch(url):
    if not url.startswith(BASE):
        raise ValueError("Unexpected source")
    request = urllib.request.Request(
        url, headers={"User-Agent": "NEXUS space-weather verification"}
    )
    with urllib.request.urlopen(request, timeout=30) as response:
        raw = response.read(12_000_001)
        if response.status != 200 or len(raw) > 12_000_000 or not raw:
            raise ValueError("Invalid NOAA response")
        return raw


def main():
    listing = fetch(DIRECTORY).decode("utf-8")
    names = sorted(set(NAME.findall(listing)))
    if not names:
        raise ValueError("No NOAA GloTEC files in directory")
    name = names[-1]
    stamp = dt.datetime.strptime(name, "glotec_icao_%Y%m%dT%H%M%SZ.geojson").replace(
        tzinfo=dt.timezone.utc
    )
    data = json.loads(fetch(DIRECTORY + name))
    if data.get("type") != "FeatureCollection" or not data.get("features"):
        raise ValueError("Unexpected NOAA GeoJSON structure")
    feature = data["features"][0]
    print("source:", DIRECTORY + name)
    print("valid_time:", stamp.isoformat())
    print("feature_count:", len(data["features"]))
    print("top_level_keys:", sorted(data))
    print("feature_keys:", sorted(feature))
    print("sample_properties:", json.dumps(feature.get("properties"), ensure_ascii=False))
    print("sample_geometry:", json.dumps(feature.get("geometry"), ensure_ascii=False)[:1000])
    print("Schema probe only; no TEC values saved.")


if __name__ == "__main__":
    main()
