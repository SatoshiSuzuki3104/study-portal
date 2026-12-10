"""Stage lossless icon PNG candidates without altering production artwork."""

import argparse
import hashlib
from io import BytesIO
import json
from pathlib import Path
import struct
import zlib

from PIL import Image

SIGNATURE = b"\x89PNG\r\n\x1a\n"
ALLOWED_CHUNKS = {b"IHDR", b"IDAT", b"IEND"}


def plain_png(data):
    """Reject metadata, unknown chunks, bad CRCs and trailing data."""
    if not data.startswith(SIGNATURE):
        return False
    offset = len(SIGNATURE)
    kinds = []
    while offset + 12 <= len(data):
        length = struct.unpack_from(">I", data, offset)[0]
        end = offset + 12 + length
        if end > len(data):
            return False
        kind = data[offset + 4 : offset + 8]
        payload = data[offset + 8 : end - 4]
        crc = struct.unpack_from(">I", data, end - 4)[0]
        if kind not in ALLOWED_CHUNKS or zlib.crc32(kind + payload) != crc:
            return False
        kinds.append(kind)
        if kind == b"IEND":
            return (
                length == 0
                and end == len(data)
                and kinds[0] == b"IHDR"
                and len(kinds) >= 3
                and all(item == b"IDAT" for item in kinds[1:-1])
            )
        offset = end
    return False


def lossless_candidate(data, minimum_saving=256):
    """Return a smaller PNG only after full decoded RGBA equality."""
    if minimum_saving < 1:
        raise ValueError("minimum_saving must be positive")
    # Pillow can decode 16-bit RGBA PNGs as 8-bit RGBA, losing low sample bits.
    # Only accept a native 8-bit RGBA IHDR before comparing decoded pixels.
    if not plain_png(data) or data[24:26] != b"\x08\x06":
        return None
    try:
        with Image.open(BytesIO(data)) as original:
            original.verify()
        with Image.open(BytesIO(data)) as original:
            original.load()
            if original.mode != "RGBA" or original.size != (120, 120) or original.info:
                return None
            output = BytesIO()
            original.save(output, format="PNG", optimize=True)
            candidate = output.getvalue()
            if len(data) - len(candidate) < minimum_saving or not plain_png(candidate):
                return None
            with Image.open(BytesIO(candidate)) as decoded:
                decoded.load()
                if (
                    decoded.mode != original.mode
                    or decoded.size != original.size
                    or decoded.info != original.info
                    or decoded.tobytes() != original.tobytes()
                ):
                    return None
            return candidate
    except (OSError, ValueError, SyntaxError, Image.DecompressionBombError):
        return None


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def stage(source, output, exclude=(), minimum_saving=256):
    source = source.resolve()
    output = output.resolve()
    if not source.is_dir():
        raise ValueError("source must be an existing directory")
    if output == source or source in output.parents:
        raise ValueError("output must be outside the source directory")
    if minimum_saving < 1:
        raise ValueError("minimum_saving must be positive")
    output.mkdir(parents=True, exist_ok=False)
    excluded = set(exclude)
    rows = []
    paths = sorted(source.glob("*.png"))
    scanned = 0
    for path in paths:
        if path.stem in excluded or path.is_symlink() or not path.is_file():
            continue
        scanned += 1
        original = path.read_bytes()
        candidate = lossless_candidate(original, minimum_saving)
        if candidate is None:
            continue
        (output / path.name).write_bytes(candidate)
        rows.append(
            {
                "id": path.stem,
                "before_sha256": sha256(original),
                "after_sha256": sha256(candidate),
                "before_bytes": len(original),
                "after_bytes": len(candidate),
                "saving_bytes": len(original) - len(candidate),
            }
        )
    report = {
        "scanned": scanned,
        "excluded_ids": sorted(excluded),
        "minimum_saving": minimum_saving,
        "candidate_count": len(rows),
        "total_saving_bytes": sum(row["saving_bytes"] for row in rows),
        "items": rows,
    }
    (output / "manifest.json").write_text(
        json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--exclude", action="append", default=[])
    parser.add_argument("--minimum-saving", type=int, default=256)
    args = parser.parse_args()
    report = stage(args.source, args.output, args.exclude, args.minimum_saving)
    print(
        f"Lossless candidates: {report['candidate_count']}/{report['scanned']}; "
        f"{report['total_saving_bytes']:,} bytes available"
    )


if __name__ == "__main__":
    main()
