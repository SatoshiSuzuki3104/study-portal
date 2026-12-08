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

## Manual review ledger

Generate a portable offline HTML contact sheet and UTF-8 CSV (with BOM for Excel):

```sh
python scripts/world_icon_review.py --output-dir reports/world-icons
```

The quality gate also publishes both files in the `world-icon-review` Actions artifact.
The HTML includes category and text filters, status filtering, 80 px icon previews and four
approximate theme backgrounds. It embeds the PNG bytes and does not need network access.
The backgrounds are review aids, not an exact rendering of the application.

The CSV separates scientific/semantic and design decisions. Enter `pending`, `pass` or
`revise` in the `semantic` and `design` columns and record evidence or correction notes
in `notes`. Keep the previous CSV and re-use it:

```sh
python scripts/world_icon_review.py --output-dir reports/world-icons --prior-csv previous.csv
```

Prior decisions are retained only if the ID, category, name, unit and image SHA-256 match.
A changed asset or changed metric metadata resets both decisions to pending. No review is
automatically marked pass; an actual reviewer must inspect the motif and verify the parameter
definition. Generated reports are not required at runtime and should not be committed.
