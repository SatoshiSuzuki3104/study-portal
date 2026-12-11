# Lossless icon staging

This is a read-only production-asset maintenance utility. It stages candidates in a new directory outside the source, never overwrites original files, and records each original and candidate SHA-256 and byte count.

```sh
python scripts/world_icon_lossless.py --source assets/world-icons --output /tmp/nexus-icon-staging --exclude WX.60 --minimum-saving 256
```

Add further --exclude arguments for all icons touched by other open PRs. For an exhaustive audit use --minimum-saving 1. Only 120x120 RGBA PNGs consisting of IHDR/IDAT/IEND chunks with valid CRCs and no extra bytes are eligible. Files with ancillary metadata are conservatively skipped. Decoded RGBA bytes (including RGB under transparent pixels), mode, dimensions and Pillow metadata must match exactly. This is not a sharpness enhancement and must not be treated as design approval.

Before any asset PR, check the current main blob/hash and all pending changes, review the manifest, and independently verify exact decoded equality. Do not apply candidates en masse for negligible savings. Integration remains governed by Issue #249. No runtime asset, UI, database, schedule or shared CI configuration is modified by this utility.
