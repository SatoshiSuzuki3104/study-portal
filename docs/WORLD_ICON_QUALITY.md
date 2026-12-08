# World observation icon integrity

The canonical list is `world500_catalog.json`. Each metric has one static E-style transparent PNG at `assets/world-icons/<ID>.png`.

Run the check from the repository root:

```sh
python -m pip install Pillow==12.3.0
python scripts/check_world_icons.py
python scripts/check_world_icons.py --json
python -m unittest discover -s tests -p test_world_icons.py -v
```

The NEXUS quality gate runs this check for pull requests. Missing or unexpected PNGs, duplicate IDs or byte-identical files, corrupt images, wrong format/size/mode, animated images, and fully opaque or empty images fail the check. Files over 32 KiB trigger a warning; files over 64 KiB or total icon bytes over 16 MiB fail the check. Image dimensions are 120 × 120 pixels, RGBA. The catalog is read dynamically: adding a metric requires adding its icon.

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

## Initial visual review candidates (2026-12-08)

The new icon preview was inspected and the corresponding PNG blob hashes were matched to main
before recording the following nine candidates. These are suggestions for visual clarification,
not a finding that the numerical data are incorrect, and not a completed review of all 700 icons.

| Metric | Visible motif | Recommended clarification |
|---|---|---|
| SW.26 | Solar wind arrows and Earth, AVG | Add Pdyn/pressure symbol to distinguish dynamic pressure from wind speed. |
| SW.29 | Single upward Bz arrow, AVG | Use a neutral bidirectional Z-axis symbol so the mean is not depicted as always positive. |
| SEA.42 | Windsock above waves, DIR | Add wave propagation direction rather than showing only a wind-direction motif. |
| SEA.43 | Swell wave, DIR | Add a directional arrow or compass to distinguish wave direction from height. |
| FIN.97–101 | Rising line, US flag, maturity label | Show two yield lines and a neutral difference marker, not an assumed upward trend. |

Keep the approved E-style palette and transparent 120 px dimensions. Any revised icon must
pass structural CI and be visually reviewed again. No image change is included in this PR.

## Capacity gate

The current 700-file set is approximately 12 MB. CI reports the total, largest file and
remaining bytes under a 16 MiB budget for the canonical icon directory. The budget is
an explicit engineering limit, not a browser quota or a Supabase limit. Raise it only
with an intentional capacity review; do not reduce image quality to force a pass.
