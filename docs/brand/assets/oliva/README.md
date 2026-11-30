---
title: Oliva — High-resolution static masters
status: current reference library
updated: 2026-11-30
read-when: Reviewing Oliva artwork, creating a new pose, or rebuilding static image exports.
related:
  - docs/brand/design-system.md
  - docs/brand/foundations.md
  - scripts/build-oliva-static.py
---

# Oliva static masters

This is the permanent reference home for the **high-resolution static Oliva assets**. The clean transparent masters are **1254 × 1254 px**. Keep this folder in version control. It lives with the brand references, outside the app's runtime image directory.

## Folder map

The matching runtime exports live in `assets/images/oliva/`: a 200 × 200 px base file, 400 × 400 px `@2x` file and 600 × 600 px `@3x` file for each name. All represent the same **200 pt square canvas**. The larger reference masters and white sources are not imported by the app.

## Rebuild exports

From the repository root, run:

```bash
python3 scripts/build-oliva-static.py
```

Pillow is required. The builder downsamples each transparent master directly using premultiplied-alpha Lanczos sampling. It does not generate artwork, upscale a source, or resize one exported density into another. Legacy cutout measurements preserve the relative growth-stage sizes and each pose's available content box; all character soil baselines are at 190 pt. The wordmark is centered. Individual redraw proportions are preserved.

The builder checks geometry, transparent borders, aspect ratios, source fingerprints and unchanged celebration atlases. It writes the export manifest, validation report, light/dark contact sheets and `oliva-static-200pt.zip` under `output/imagegen/oliva-static-200pt/`.
