# World observation icon integrity

The canonical list is `world500_catalog.json`. Each metric has one static E-style transparent PNG at `assets/world-icons/<ID>.png`.

Run the check from the repository root:

```sh
python -m pip install Pillow==12.3.0
python scripts/check_world_icons.py
python scripts/check_world_icons.py --json
python -m unittest discover -s tests -p test_world_icons.py -v
```

The NEXUS quality gate runs this check for pull requests. Missing or unexpected PNGs, duplicate IDs or byte-identical files, corrupt images, wrong format/size/mode, animated images, and fully opaque or empty images fail the check. Files over 64 KiB are reported as warnings rather than rejected. Image dimensions are 120 × 120 pixels, RGBA. The catalog is read dynamically: adding a metric requires adding its icon.

This is a structural check, not an assessment of scientific meaning, geographic accuracy, stylistic similarity, contrast, or real-device rendering. Those require separate visual review. Existing browser icon loading already uses lazy loading and asynchronous decoding.
