"""Offline preparation of one reviewed #511 image; no runtime API calls."""
import argparse
import hashlib
import io
import json
from pathlib import Path
from PIL import Image

EXPECTED_SIZE = 263913
EXPECTED_SHA1 = 'd2dcf497d20aece075f45496e5a085f5d7a0e081'
EXPECTED_DIMENSIONS = (1366, 680)


def prepare(raw, size=EXPECTED_SIZE, sha1=EXPECTED_SHA1, dims=EXPECTED_DIMENSIONS):
    if len(raw) != size or hashlib.sha1(raw).hexdigest() != sha1:
        raise ValueError('Original byte count or SHA-1 mismatch')
    with Image.open(io.BytesIO(raw)) as source:
        if source.format != 'JPEG' or source.size != dims:
            raise ValueError('Original format or dimensions mismatch')
        rgb = source.convert('RGB')
    output = io.BytesIO()
    rgb.save(output, format='WEBP', lossless=True, method=6)
    candidate = output.getvalue()
    with Image.open(io.BytesIO(candidate)) as decoded:
        if decoded.size != dims or decoded.convert('RGB').tobytes() != rgb.tobytes():
            raise ValueError('Lossless conversion verification failed')
    result, ext = (candidate, 'webp') if len(candidate) < len(raw) else (raw, 'jpg')
    return result, ext


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('original', type=Path)
    parser.add_argument('output_dir', type=Path)
    args = parser.parse_args()
    raw = args.original.read_bytes()
    data, ext = prepare(raw)
    args.output_dir.mkdir(parents=True, exist_ok=True)
    target = args.output_dir / ('gemini1008b.' + ext)
    with target.open('xb') as handle:
        handle.write(data)
    print(json.dumps({'file': str(target), 'bytes': len(data), 'original_bytes': len(raw),
                      'sha256': hashlib.sha256(data).hexdigest(), 'converted': ext == 'webp'}))


if __name__ == '__main__':
    main()
