# Icon change review

Run a read-only comparison of two directories containing PNG icons:

```sh
python scripts/world_icon_change_review.py --before /tmp/icons-before --after /tmp/icons-after --output /tmp/icon-diff.json
```

Record added/removed files, total bytes, per-file SHA-256 and byte deltas, exact decoded RGBA pixel changes (including invisible RGB), decoded Pillow metadata differences, and changed RGB pixels and bounds after compositing against four approximate review theme backgrounds. Unchanged encoded files need no per-file diff. Added/removed files are reported separately; run the canonical inventory/integrity checker on both revisions. A lower total byte count cannot compensate for missing icons. Any decoded pixel or metadata change requires review, even if the white-background composite is unchanged. Exact decoded equality does not establish semantic correctness, and the decoded metadata comparison is not a full PNG chunk-preservation audit; use the strict lossless staging tool for that purpose. Native pixel composites are not actual browser rendering or physical-device verification. This tool provides evidence only, not a quality pass, and does not overwrite the input images or existing reports. Integration remains under Issue #249.
