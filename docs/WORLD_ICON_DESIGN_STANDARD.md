# NEXUS E-style icon design and maintenance priorities

Priority order: consistent E-style artwork; display and lossless size optimization;
continuous quality management. Semantic corrections remain important, but should not
displace these priorities unless an icon is materially misleading.

## Production standard

- Use the existing approved E-style icons as references, not a new visual family.
- Static transparent PNG, 120 × 120 pixels, RGBA; filename exactly the canonical metric ID.
- Prefer light blue gradients, clean blue/white edges, simple readable motifs, and short
  white/blue identifier badges where needed. Preserve category-specific meaningful colors.
- Keep comparable motifs and badges at consistent visual scale and baseline.
- Review against white, dark, light-green and sepia backgrounds at actual card size.
- Avoid arbitrary recoloring, stretched artwork, unnecessary text and heavy decoration.
- Do not infer design approval from a numerical measurement alone.

## Repeatable measurements

```sh
python scripts/world_icon_design_audit.py --output reports/world-icons/design-audit.json
```

CI publishes this JSON alongside the existing review HTML and CSV. The report measures
alpha bounding boxes (alpha >= 32), left/top/right/bottom margins, coverage, edge proximity,
centering and small motifs. Thresholds are deliberately advisory: edge margin < 2 px,
longest motif dimension < 96 px, horizontal margin imbalance > 8 px, vertical imbalance
> 12 px, or coverage < 30%. Some meaningful shapes legitimately differ.

The report also measures potential lossless PNG savings with Pillow. It compares the
entire decoded RGBA byte array, excludes files with metadata from savings estimates,
and never writes back the original images. Reported savings are not realized savings.
Any later compression change must preserve the decoded pixel array and relevant metadata.

## Display and lifecycle

Existing world card rendering uses lazy loading and asynchronous decoding. The service
worker uses network-first retrieval with offline fallback for icon URLs. Verify actual
device layouts and cache recovery separately before claiming display improvements.
Do not delete unrelated caches or user data. Keep the structural CI and revision-bound
review ledger active; a changed image or metric identity invalidates old visual approval.

No bulk repaint, compression, production CSS or service worker change is included in this
measurement phase. Review candidate flags alongside the existing contact sheet before
changing artwork. A full E-style visual sign-off requires actual image review.

## Runtime follow-up

World icon files use a dedicated, persistent cache rather than the versioned app shell.
Requests remain network-first with exact URL keys; offline requests can reuse a previously
downloaded PNG across application upgrades. A network 404 removes the exact cached entry.
Successful non-PNG responses cannot replace valid cached artwork. This does not alter
encyclopedia revision policies or user data.

CI exercises icon cache migration, updates, offline recovery, 404 eviction and revision
identity. The browser card regression uses an actual 120 px PNG and checks layout at
1200/768/390/320 px under all four themes. These are Chromium viewport simulations,
not physical-device or Safari results.

## High-resolution artwork and capacity

The base production PNG remains 120 × 120 RGBA and must fit the capacity gate. Prefer
new source artwork with at least 512 × 512 usable pixels per icon, rather than cropping
small cells from a large catalog or upscaling a 120 px derivative. Downsample once with
antialiasing; inspect at 80 px and under magnification, including on dark backgrounds.
Retain the existing artwork when no meaningful visual improvement is demonstrated.

Do not add 700 higher-resolution variants by default. A separate, selective 240 px
pilot requires measured byte costs, original source resolution, actual improvement at
high device-pixel ratios, and a unified budget that includes any new variant directory
and cache policy. Keep high-resolution working masters outside the production asset tree.

## Visible-detail review (non-destructive)

The design audit measures grayscale differences between adjacent pixels only when both
pixels have alpha >= 224. This excludes transparent background edges and hidden RGB.
It records mean interior luminance difference and the fraction of adjacent pairs with
an absolute luminance difference >= 24 (on an 8-bit scale). Fewer than 100 eligible
pairs yields no score. Categories with at least ten measurable icons are screened for
low-detail candidates using the strict lower-tail threshold (sorted score at index
floor(group size / 10), with ties at the threshold excluded).

These measurements are prioritization hints, not a blur detector or design approval.
Simple, smooth, low-contrast or hue-only motifs can legitimately score low, and noisy
artwork can score high. Compare the actual artwork and its source at 80 px and enlarged
before replacing anything. No image is modified and no extra image assets are shipped.

## Enclosed transparency review (non-destructive)

The existing design audit also finds four-neighbor connected components of pixels
with alpha below 128. Components touching the canvas edge are excluded; enclosed
components of at least 64 pixels are recorded with area and bounding box. This
identifies candidates such as unintended holes in opaque cloud artwork that may
be hard to see on white backgrounds but conspicuous on dark backgrounds.

This is an advisory screen, not an integrity failure. Intentional openings, rings,
letters and translucent scientific motifs can produce the same topology. Inspect
both light and dark composites and preserve intended transparency; never fill all
holes automatically. The audit does not modify PNGs or increase production image
capacity. Existing CI already publishes the design report, so no shared workflow
changes are necessary.
