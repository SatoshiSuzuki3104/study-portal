"""Record analysis inputs, executable source and environment; replay offline.

This is a reproducibility contract, not an execution sandbox or long-term store.
Only the current trusted analysis implementation is executed, never archived code.
"""

import argparse
import datetime as dt
import hashlib
import importlib.metadata
import json
import platform
import tempfile
from pathlib import Path

import sounding_analysis

SCHEMA = "nexus-sounding-analysis-replay-v1"


def canonical(value):
    return json.dumps(
        value, ensure_ascii=False, sort_keys=True, separators=(",", ":"), allow_nan=False
    ).encode("utf-8")


def sha(data):
    return hashlib.sha256(data).hexdigest()


def environment():
    return {
        "python": platform.python_version(),
        "system": platform.system(),
        "machine": platform.machine(),
        "packages": sorted(
            [dist.metadata["Name"], dist.version]
            for dist in importlib.metadata.distributions()
            if dist.metadata["Name"]
        ),
    }


def analysis_source():
    return Path(sounding_analysis.__file__).read_bytes()


def create(input_path, directory):
    raw = input_path.read_bytes()
    profiles = json.loads(raw)
    source = analysis_source()
    # Stage complete output before making it available under the requested name.
    if directory.exists():
        raise FileExistsError(directory)
    with tempfile.TemporaryDirectory(dir=directory.parent) as tmp:
        stage = Path(tmp)
        report = sounding_analysis.analyze(profiles, stage / "emagram.png")
        files = {
            "observation.json": raw,
            "analysis-source.txt": source,
            "analysis.json": canonical(report),
        }
        for name, data in files.items():
            (stage / name).write_bytes(data)
        files["emagram.png"] = (stage / "emagram.png").read_bytes()
        manifest = {
            "schema": SCHEMA,
            "created_at": dt.datetime.now(dt.timezone.utc).isoformat(),
            "station_id": report["station_id"],
            "nominal_time": report["nominal_time"],
            "environment": environment(),
            "sha256": {name: sha(data) for name, data in files.items()},
            "comparison": "exact canonical numerical report; PNG integrity only",
        }
        (stage / "manifest.json").write_bytes(canonical(manifest))
        # Reserve the destination exclusively; publish the manifest only after
        # all payloads are present. Failed destinations remain quarantined.
        directory.mkdir()
        for name in sorted(files):
            (directory / name).hardlink_to(stage / name)
        (directory / "manifest.json").hardlink_to(stage / "manifest.json")
    return manifest


def replay(directory):
    marker = directory / "manifest.json"
    if not marker.is_file():
        raise ValueError("incomplete replay; retain failed output and retry in a new directory")
    manifest = json.loads(marker.read_bytes())
    expected_names = {"observation.json", "analysis-source.txt", "analysis.json", "emagram.png"}
    if manifest["schema"] != SCHEMA or set(manifest["sha256"]) != expected_names:
        raise ValueError("invalid replay manifest")
    for name in sorted(expected_names):
        if sha((directory / name).read_bytes()) != manifest["sha256"][name]:
            raise ValueError("artifact checksum mismatch: " + name)
    if sha(analysis_source()) != manifest["sha256"]["analysis-source.txt"]:
        raise ValueError("analysis code differs; use the recorded trusted version")
    if environment() != manifest["environment"]:
        raise ValueError("environment differs; restore the recorded dependencies")
    profiles = json.loads((directory / "observation.json").read_bytes())
    with tempfile.TemporaryDirectory() as tmp:
        report = sounding_analysis.analyze(profiles, Path(tmp) / "replayed.png")
    if canonical(report) != (directory / "analysis.json").read_bytes():
        raise ValueError("numerical report differs")
    if (report["station_id"], report["nominal_time"]) != (
        manifest["station_id"],
        manifest["nominal_time"],
    ):
        raise ValueError("observation identity differs")
    return {
        "replay": "exact_numerical_match",
        "station_id": report["station_id"],
        "nominal_time": report["nominal_time"],
        "report_sha256": manifest["sha256"]["analysis.json"],
        "cape_j_kg": report["cape_j_kg"],
        "cin_j_kg": report["cin_j_kg"],
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path)
    parser.add_argument("--input", type=Path)
    args = parser.parse_args()
    result = create(args.input, args.directory) if args.input else replay(args.directory)
    print(json.dumps(result, ensure_ascii=False, allow_nan=False))


if __name__ == "__main__":
    main()
