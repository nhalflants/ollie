---
title: Oliva — Design System
status: draft v2
updated: 2026-12-05
owner: design
read-when: Before building or changing any screen, component, animation, haptic or sound. Single source of truth for how Oliva looks, moves and sounds.
related:
  - docs/brand/foundations.md # principles and voice that this system expresses
  - docs/product/features.md # which screens use which components
  - docs/research/redesign-report/index.html # visual mockups of the key screens
  - docs/brand/assets/oliva-art-direction.webp # Oliva character art direction
  - assets/images/oliva/ # Oliva cutouts (transparent PNG)
platform: iOS 17+ (SwiftUI), iPhone first; iPad later
---

# Oliva — Design System

Beside that quiet UI lives one warm, hand-painted element: **Oliva**, a soft watercolor sprout with a little face, expressive leaves and a patch of soil (§5). The UI stays calm and typographic; Oliva brings the warmth and joy, never the noise.

Contents

1. [Color](#2-color)
2. [Typography](#4-typography)
3. [Motion](#8-motion)
4. [Haptics](#9-haptics)
5. [Oliva static artwork](#5-oliva-static-artwork)

## 1. Color

Components use **only** semantic tokens. Light/dark values (both modes are built; the app follows the system appearance). In code the names nest the same way: `bg.app` is `colors.bg.app`, read through `useColors()`:

| Semantic token    | Light        | Dark         |
| ----------------- | ------------ | ------------ |
| `bg.app`          | `#F7F5EF`    | `#0E1220`    |
| `bg.surface`      | `#FFFFFF`    | `#161B2C`    |
| `bg.sheet`        | `#FBFAF6`    | `#1A2033`    |
| `bg.inset`        | `#F0EDE3`    | `#222A40`    |
| `text.primary`    | `#1D1B16`    | `#F3F1EA`    |
| `text.secondary`  | `#6B6455`    | `#B4B9C8`    |
| `text.tertiary`   | `#8A8473`    | `#7F879C`    |
| `text.onAccent`   | `#1A1405`    | `#1A1405`    |
| `accent.primary`  | `gold.600`   | `gold.400`   |
| `accent.link`     | `lapis.500`  | `lapis.300`  |
| `accent.like`     | `#E5364B`    | `#FF5A6E`    |
| `border.hairline` | `#0000001A`  | `#FFFFFF1F`  |
| `state.success`   | `#25734A`    | `#71CF98`    |
| `state.error`     | `rubric.600` | `rubric.300` |
| `glass.fill`      | `#FFFFFFD9`  | `#FFFFFF24`  |
| `glass.stroke`    | `#00000014`  | `#FFFFFF29`  |

---

## 2. Typography

### 2.1 Typefaces

| Role                    | Typeface                                                        | Why                                                                                           | License                        |
| ----------------------- | --------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------ |
| **Scripture**           | EB Garamond (Regular, Italic, Medium)                           | Book typography of printed Bibles; excellent at large sizes; full Latin incl. French accents  | SIL OFL — bundle               |
| **Display**             | Gilda (opsz 9–144, 500 / 650)                                   | Warm, characterful serif for headings and moments (day complete, title cards, streak numbers) | SIL OFL — bundle               |
| **UI**                  | SF Pro (system)                                                 | Native feel, Dynamic Type, legibility at small sizes                                          | Apple system font              |
| **Labels / references** | SF Mono                                                         | Verse references and small uppercase labels ("PSALM 23:1")                                    | Apple system font              |
| **Original languages**  | SBL Hebrew / SBL Greek, or Noto Serif Hebrew / Noto Serif Greek | Correct RTL Hebrew with vowel points; polytonic Greek                                         | Check SBL licence; Noto is OFL |

The HTML mockups use Public Sans and JetBrains Mono as web stand-ins for SF Pro and SF Mono.

### 2.2 Type scale

| Style               | Font        | Size / line height (pt) | Weight | Tracking             | Use                                                        |
| ------------------- | ----------- | ----------------------- | ------ | -------------------- | ---------------------------------------------------------- |
| `verse`             | EB Garamond | 24 / 33                 | 400    | 0                    | Every verse in the feed                                    |
| `display.xl`        | Gilda       | 44 / 46                 | 650    | -0.5                 | Streak number, milestones                                  |
| `display.l`         | Gilda       | 30 / 34                 | 500    | -0.2                 | Day-complete and title-card titles, screen titles          |
| `display.m`         | Gilda       | 22 / 27                 | 500    | 0                    | Card titles, onboarding headlines                          |
| `ui.title`          | SF Pro      | 17 / 22                 | 600    | 0                    | Sheet titles, list headers                                 |
| `ui.body`           | SF Pro      | 15 / 21                 | 400    | 0                    | Body text, study notes                                     |
| `ui.callout`        | SF Pro      | 13 / 18                 | 500    | 0                    | Pills, chips, secondary text                               |
| `ui.caption`        | SF Pro      | 11 / 14                 | 600    | 0                    | Rail counts, tab labels                                    |
| `label.ref`         | SF Mono     | 11 / 14                 | 500    | +1.5 (14%) uppercase | Verse references                                           |
| `label.eyebrow`     | SF Mono     | 10 / 13                 | 500    | +1.4 uppercase       | Card eyebrows ("WORD STUDY · HEBREW")                      |
| `scripture.card`    | EB Garamond | 17 / 24                 | 400    | 0                    | Reflection prompts, verse previews on cards                |
| `scripture.reading` | EB Garamond | 20 / 30                 | 400    | 0                    | Passages read in full as running text (the day's readings) |
| `verse.number`      | SF Pro      | 12 / inherits           | 600    | 0                    | Verse numbers inside running Scripture                     |

**Verse numbers inside running text never set their own line height.** On iOS a paragraph's line spacing comes from its first character, which is the verse number: a smaller line height there crops the first line and squeezes every line of the paragraph.

---

## 3. Motion

### 3.1 Motion tokens

| Token         | Spec                                             | Use                           |
| ------------- | ------------------------------------------------ | ----------------------------- |
| `spring.page` | `.spring(response: 0.42, dampingFraction: 0.86)` | Feed snap paging              |
| `spring.soft` | `.spring(response: 0.35, dampingFraction: 0.8)`  | Sheets, cards, chips          |
| `spring.pop`  | `.spring(response: 0.28, dampingFraction: 0.6)`  | Like icon only                |
| `ease.fade`   | `easeInOut`, 600 ms                              | Scene cross-fade              |
| `ease.reveal` | `easeOut`, 320 ms                                | Verse reveal                  |
| `ease.press`  | `easeOut`, 120 ms                                | Button press                  |
| `ease.grow`   | `easeInOut`, 1200 ms                             | Olive tree leaf/branch growth |

### 3.2 Choreography

- **Verse reveal:** when a slide settles, the verse fades from 0 → 1 and rises 8 pt over `ease.reveal`; the reference follows 80 ms later. Only on first arrival at a verse, not when scrubbing back and forth.
- **Like:** the heart icon fills with `accent.like` and scales 1 → 1.15 → 1 with `spring.pop`. Nothing else moves: no glow behind the verse, no particles, no confetti. Reduce Motion: the heart fills without scaling.
- **Day complete (plans, F6):** happy Oliva (static `oliva-happy-2`, 120 pt), the plan title and «&nbsp;La lecture du jour est terminée&nbsp;» are already in place as the page slides in. When it settles, the success haptic plays and the plain-text reflection question, teaser, then the full-width «&nbsp;Terminé&nbsp;» and secondary «&nbsp;Continuer la lecture&nbsp;» buttons fade in and rise 8 pt over `duration.reveal` (320 ms), 80 ms apart: everything is shown about 0.5 s after arrival. The action area sits at the bottom. On the last day the status reads «&nbsp;Plan terminé&nbsp;», the plan's grown tree (64 pt) appears under the title, and there is no teaser or secondary button. Lire has no end page: a firm pull on a chapter's last verse plays the title card. A revisit in the same session shows the final state at once, with no haptic. Reduce Motion: opacity only. *(Changed 2026-12-05: was Oliva's 1 s celebration sprite on an empty page, with the rest following 1.2 s later.)*
- **Chapter transitions** (one chapter per feed, F3): the feed and its chrome fade out, a title card (eyebrow `label.eyebrow` + `display.l` title, at the verse anchor) fades in and holds, the chapter swaps while hidden, the card fades out, then the feed fades back in.
  - Triggers: Continue, or a firm pull at release (≥ 110 pt of overscroll past the end page; ≥ 90 pt above verse 1). Light pulls and flicks only bounce. Input is ignored while a transition plays; no haptic during it.
  - Reduce Motion: no drift, every phase halved except the hold. Values: `chapterMotion` in `src/theme/motion.ts`.
- **Chrome toggle:** top bar, rail and tab bar fade + move 6 pt outward, 200 ms.

### 3.3 Oliva motion

Gentle, not cartoonish: Oliva moves like a plant in a light breeze, not like a bouncing mascot.

| Token             | Spec                                                                                                                                                                                             | Use                                                                                                                                                                         |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `oliva.breathe`   | scale 1 → 1.015 → 1, `easeInOut`, 4 s loop                                                                                                                                                       | Idle, whenever Oliva is on screen                                                                                                                                           |
| `oliva.sway`      | rotate ±2° from the soil (anchor bottom center), `easeInOut`, 3.5 s loop                                                                                                                         | Idle leaves / whole figure                                                                                                                                                  |
| `oliva.blink`     | eyes closed 120 ms, every 4–7 s (random)                                                                                                                                                         | Idle (needs layered art)                                                                                                                                                    |
| `oliva.greet`     | rise 4 pt + scale 1 → 1.04 → 1 with `spring.soft`                                                                                                                                                | Arriving on Today, onboarding                                                                                                                                               |
| `oliva.celebrate` | 24 sprite frames at 24 fps (1 s): anticipation → one rise to the jump apex, leaves open, fixed soil, no particles; hold the last frame, no landing or loop. Canvas ~170 pt keeps the hop ≤ 8 pt. | **Not used in the app** (removed 2026-12-05: the day-complete page shows a static Oliva). Asset kept: [`oliva-celebration.md`](oliva-celebration.md). |
| `oliva.grow`      | cross-fade + scale from soil 0.92 → 1 over `ease.grow` (1200 ms)                                                                                                                                 | Moving to the next growth stage                                                                                                                                             |

Rules: squash/stretch at most 3%; no spins, shakes, wobbles, or fast loops; idle motion pauses after 2 cycles when the screen is static for more than 10 s; at most one Oliva animation running at a time; celebrations never repeat on revisits. Oliva animations never play sound unless the day-complete chime is on.

### 3.4 Reduce Motion

All movement is replaced with opacity cross-fades of ≤ 200 ms. No parallax, no twinkling stars, no sway, no rise on reveal. Oliva is still: no breathe, sway or hop — expressions and growth stages change by cross-fade only. Paging still snaps (system behaviour).

---

## 4. Haptics

| Event                                      | Generator                                                                     | Default                                                                                    |
| ------------------------------------------ | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Verse change (settle)                      | `UISelectionFeedbackGenerator`                                                | **On**, toggle in Settings ("Feel each verse"). Not built yet: arrives with Settings (F13) |
| Scrubbing past a verse                     | `selectionChanged`                                                            | On                                                                                         |
| Like                                       | `UIImpactFeedbackGenerator(.soft)`, intensity 0.7                             | On                                                                                         |
| Long-press opens study                     | `.rigid`, intensity 0.5                                                       | On                                                                                         |
| Day complete (on arrival)                  | `UINotificationFeedbackGenerator(.success)`                                   | On                                                                                         |
| Milestone (7, 30, 100 days; book finished) | custom `CHHapticPattern`: three soft taps, 120 ms apart, decreasing intensity | On                                                                                         |

Never use `.error` or `.warning` haptics for anything other than real errors.

## 5. Oliva static artwork

The 18 unique static Oliva drawings use **200 pt transparent square canvases**. Each filename in `assets/images/oliva/` has a 200 × 200 px base PNG, 400 × 400 px `@2x` PNG and 600 × 600 px `@3x` PNG. The existing `oliva-growth-5-grown` name shares the back-view painting, so the 19 runtime names produce 57 PNGs. All densities are downsampled directly from native **1254 × 1254 px** redraw masters, following the approved curious-pose painting quality. Clean alpha preserves painted edges and opaque eye highlights. The wordmark retains transparent letter counters.

Keep the permanent masters in [`assets/oliva-masters/`](assets/oliva-masters/), alongside generated white sources, exact prompts, legacy layout references and a fingerprint manifest. These reference files stay outside the app's runtime image directory. The folder's [`README.md`](assets/oliva-masters/README.md) documents storage, cleanup and export. Rebuild runtime images with `python3 scripts/build-oliva-static.py`; prepare a newly generated master with `python3 scripts/prepare-oliva-master.py oliva-name` (Pillow + NumPy for cleanup).

Character soil baselines are at 190 pt, with a maximum 180 pt artwork extent. Legacy measurements preserve relative growth-stage sizes and each pose's available content box; individual redraw proportions are preserved. The wordmark is centered. Redraws can change fine contours and pigment details; the old hero cutout's accidental lettering is omitted. Export manifests, validation, light/dark previews and the download ZIP live in `output/imagegen/oliva-static-200pt/`. The celebration atlases keep their separate geometry and are unchanged by this exporter.

### 5.1 Reading-day growth stages

Every growing Oliva uses the same five paintings: `oliva-growth-1-seed`, `-2-sprout`, `-3-seedling`, `-4-oliva`, `-5-grown`. They are drawn by `PlantGrowth` (`src/components/plant-growth.tsx`), which takes a stage, never the progress behind it.

- **The reader's Oliva** (`growthStage` in `src/domains/streak`) comes from total qualified reading days, not the current streak, and never moves backward: 0 days is a seed, 1–6 days a sprout, 7–29 days a seedling, 30–99 days Oliva, and 100 or more days grown.
- **A plan's Oliva** (`planSummary(…).stage` in `src/domains/plans`) is a seed until the first day is done, then a sprout, a seedling and Oliva over thirds of the plan, and grown only once the plan is finished. A 21-day plan is a seed at 0 days done, a sprout at 1–6, a seedling at 7–13, Oliva at 14–20, and grown at the end.

**Framing.** The paintings share a square canvas with the soil near the bottom, so at small sizes the seed is a speck. `PlantGrowth` crops each painting to its own drawn area (`TREE_BOUNDS` in `src/components/plant-growth-frame.ts`, measured on each @3x PNG as the box of pixels with alpha > 16) and centres it. The drawing's longer side then fills a share of the box that rises with the stage (`TREE_FILL`: 60 % for the seed up to 100 % for grown), so the seed stays legible and growth still shows in size. Re-measure a stage's bounds whenever its painting changes.
