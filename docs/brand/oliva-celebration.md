---
title: Oliva — Celebration sprite assets
status: asset ready; played on the chapter-end page (F6)
updated: 2026-12-01
read-when: Exporting or playing the Oliva reading-completion celebration.
related:
  - docs/brand/design-system.md
  - docs/brand/foundations.md
  - docs/product/features.md
---

# Oliva celebration

The reading-completion celebration is a **24-frame, one-second, non-looping animation at 24 fps**. It starts planted, anticipates with a small compression, then rises to the jump apex. **Frame 23 is the end: there is no descent or landing.** Hold that final frame; never wrap to frame 0. This follows the user's revised direction on 2026-11-30 and supersedes the earlier 48-frame full-jump draft.

## Files

Paths below are relative to the repository root.

| File                                                         | Purpose                                                                                                         |
| ------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| `assets/images/oliva/celebration/oliva-celebration-512.png`  | Mobile atlas: 3072 × 2048, 6 columns × 4 rows, 512 × 512 per frame.                                             |
| `assets/images/oliva/celebration/oliva-celebration-512.json` | Frame rectangles, 41/42 ms durations summing to 1000 ms, order and stop behavior.                               |
| `assets/images/oliva/celebration/oliva-celebration-768.png`  | Larger atlas: 4608 × 3072, same grid, 768 × 768 per frame.                                                      |
| `assets/images/oliva/celebration/oliva-celebration-768.json` | Matching coordinates and playback metadata for the larger atlas.                                                |
| `scripts/build-oliva-celebration.py`                         | Reproducible cutout, deformation, export, preview and validation pipeline. Requires Python 3, Pillow and NumPy. |

## Resolution and mobile use

Use the **512-pixel frames for a canvas up to about 170 pt at @3x**. The **768-pixel frames support up to 256 pt at @3x**. These sizes describe the full square frame, including consistent transparent padding; never trim or independently recenter a pose. The source is larger than either rendered character, so neither export enlarges the source artwork.

The 512 atlas uses 24 MiB when decoded as RGBA; the 768 atlas uses 54 MiB. Load one size at a time. Prefer 512 for the normal completion screen, and 768 for a larger presentation. The larger atlas is 4608 pixels wide; check the renderer's texture limit or use the individual frames if necessary. PNG file size is smaller than decoded texture memory.

The painted hop is about 7.8 pt when the frame canvas is 170 pt. A larger display also enlarges the apparent hop. Keep the normal canvas near 170 pt to follow the design system's ≤ 8 pt motion guidance.

## Playback

- Order: left to right, then top to bottom; zero-based indices 0–23.
- Rectangle for index `i`: `x = (i % 6) * frameSize`, `y = floor(i / 6) * frameSize`.
- Use elapsed time to select `min(floor(elapsedMs * 24 / 1000), 23)`. Stop the animation clock at 1000 ms and keep frame 23. Do not use modulo or ping-pong playback.
- All frames use the same center and soil baseline. Full RGBA canvas, straight alpha, sRGB, no rotated or trimmed frames.
- Frames 0–2 are the initial pose; 3–8 build anticipation; 9–23 launch and slow into the apex. The eyes, mouth, cheeks and painted textures come from the same master in every frame. Local deformation affects crown leaves, outer leaf-arms and lower stem; global squash/stretch stays within 3%.
- The soil layer never translates, scales or changes. The rising plant reveals the soil it previously covered.
- Reduce Motion: use a still frame (initial or final), without playing the hop. The asset is silent and includes no haptics.
- No floating leaves, stars, sparkles, hearts, text, frame numbers or background scenery are included.

**In the app:** the chapter-end page (features F6, design-system §7.8) plays the 512 px atlas at 120 pt inside the ring, through `SpriteSheet` (`src/components/sprite-sheet.tsx`), which reads the atlas JSON for grid, frame count and duration and holds frame 23. The sheet is decoded ahead with expo-image `useImage` at the displayed size (`useCelebrationSheet` in `src/components/oliva/celebration.ts`). Reduce Motion shows frame 23 without playing. The two-leaf crown follows the supplied celebration reference; older three-leaf art-direction cutouts remain separate assets.

## Rebuild and verification

Run `python3 scripts/build-oliva-celebration.py` from the repository. The master is fixed: rebuilding reuses its existing pixels and makes no generation or network calls. To change the character drawing, review a new master and update the rig coordinates deliberately.

The build asserts frame count/timing, transparent edges, safe padding, identical soil base pixels, constant soil-layer bytes, no local facial deformation, squash/stretch limits and a final apex. Review the light/dark key-pose sheets and animated previews for visual quality. Also run the repository's lint and typecheck before handing off changes.
