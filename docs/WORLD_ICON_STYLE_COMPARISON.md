# Icon style comparison

Run the independent, read-only audit:

```sh
python scripts/world_icon_style_audit.py --source assets/world-icons --output /tmp/nexus-style-review.json
```

The five measurements are normalized mean HSV saturation (opaque pixels), fraction of blue/cyan-blue/violet-blue hue bins 128–191 in Pillow HSV among sufficiently chromatic opaque pixels, average grayscale difference of opaque horizontal/vertical neighbors, alpha>=128 coverage, and maximum axis displacement of the visible pixel centroid. Hue and contrast return null when fewer than 100 relevant samples are available. Categories are canonical ID prefixes. For groups with at least 10 valid values per metric, flag deviations greater than max(metric-specific floor, 3*1.4826*MAD). Floors are exploratory, not acceptance criteria. Hue fractions do not measure color fidelity; contrast is not a direct measure of contour sharpness; centroid is not a measure of symmetry. Scientific colors, deliberate asymmetric motifs and meaningful size differences must be preserved. No automatic recoloring, resizing or replacement. The report records SHA-256 per file; the output cannot overwrite existing files or be placed inside the source. Use the existing integrity audit independently to check inventory. Review candidates on actual theme backgrounds. The sample run of 700 icons at the audited baseline identified 122 distinct candidates; counts may change as artwork changes. No additional production image bytes. Integration is governed by Issue #249.
