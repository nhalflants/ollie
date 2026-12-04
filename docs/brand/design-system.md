---
title: Oliva — Design System
status: draft v2
updated: 2026-12-04
owner: design
read-when: Before building or changing any screen, component, animation, haptic or sound. Single source of truth for how Oliva looks, moves and sounds.
related:
  - docs/brand/foundations.md # principles and voice that this system expresses
  - docs/product/features.md # which screens use which components
  - docs/research/redesign-report/index.html # visual mockups of the key screens
  - docs/brand/assets/oliva-art-direction.webp # Oliva character art direction
  - assets/images/oliva/ # Oliva cutouts (transparent PNG)
  - assets/images/streak/ # Growth streak flame (transparent PNG)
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
6. [Streak flame artwork](#6-streak-flame-artwork)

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

| Role                    | Typeface                                                        | Why                                                                                          | License                        |
| ----------------------- | --------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------ |
| **Scripture**           | EB Garamond (Regular, Italic, Medium)                           | Book typography of printed Bibles; excellent at large sizes; full Latin incl. French accents | SIL OFL — bundle               |
| **Display**             | Fraunces (opsz 9–144, 500 / 650)                                | Warm, characterful serif for headings and moments (day complete, title cards, streak numbers) | SIL OFL — bundle               |
| **UI**                  | SF Pro (system)                                                 | Native feel, Dynamic Type, legibility at small sizes                                         | Apple system font              |
| **Labels / references** | SF Mono                                                         | Verse references and small uppercase labels ("PSALM 23:1")                                   | Apple system font              |
| **Original languages**  | SBL Hebrew / SBL Greek, or Noto Serif Hebrew / Noto Serif Greek | Correct RTL Hebrew with vowel points; polytonic Greek                                        | Check SBL licence; Noto is OFL |

The HTML mockups use Public Sans and JetBrains Mono as web stand-ins for SF Pro and SF Mono.

### 2.2 Type scale

| Style           | Font        | Size / line height (pt) | Weight | Tracking             | Use                                              |
| --------------- | ----------- | ----------------------- | ------ | -------------------- | ------------------------------------------------ |
| `verse`         | EB Garamond | 24 / 33                 | 400    | 0                    | Every verse in the feed                          |
| `display.xl`    | Fraunces    | 44 / 46                 | 650    | -0.5                 | Streak number, milestones                        |
| `display.l`     | Fraunces    | 30 / 34                 | 500    | -0.2                 | Day-complete and title-card titles, screen titles |
| `display.m`     | Fraunces    | 22 / 27                 | 500    | 0                    | Card titles, onboarding headlines                |
| `ui.title`      | SF Pro      | 17 / 22                 | 600    | 0                    | Sheet titles, list headers                       |
| `ui.body`       | SF Pro      | 15 / 21                 | 400    | 0                    | Body text, study notes                           |
| `ui.callout`    | SF Pro      | 13 / 18                 | 500    | 0                    | Pills, chips, secondary text                     |
| `ui.caption`    | SF Pro      | 11 / 14                 | 600    | 0                    | Rail counts, tab labels                          |
| `label.ref`     | SF Mono     | 11 / 14                 | 500    | +1.5 (14%) uppercase | Verse references                                 |
| `label.eyebrow` | SF Mono     | 10 / 13                 | 500    | +1.4 uppercase       | Card eyebrows ("WORD STUDY · HEBREW")            |
| `scripture.card` | EB Garamond | 17 / 24                | 400    | 0                    | Reflection prompts, verse previews on cards      |
| `scripture.reading` | EB Garamond | 20 / 30             | 400    | 0                    | Passages read in full as running text (the day's readings) |
| `verse.number`  | SF Pro      | 12 / inherits           | 600    | 0                    | Verse numbers inside running Scripture           |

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
| `ease.ring`   | `easeOut`, 900 ms                                | Chapter-end ring              |

### 3.2 Choreography

- **Verse reveal:** when a slide settles, the verse fades from 0 → 1 and rises 8 pt over `ease.reveal`; the reference follows 80 ms later. Only on first arrival at a verse, not when scrubbing back and forth.
- **Like:** the heart icon fills with `accent.like` and scales 1 → 1.15 → 1 with `spring.pop`. Nothing else moves: no glow behind the verse, no particles, no confetti. Reduce Motion: the heart fills without scaling.
- **Day complete (plans, F6):** the page lands nearly empty → ring draws over `ease.ring` → Oliva's celebration sprite plays once (1 s) with the success haptic, and the eyebrow «&nbsp;Jour {d} terminé&nbsp;» and plan title fade in (320 ms) as she starts → 200 ms pause → card, teaser, then the «&nbsp;Terminé&nbsp;» button with the quiet «&nbsp;Lire le jour suivant&nbsp;» link under it fade in and rise 8 pt, 140 ms apart. On the last day the eyebrow reads «&nbsp;Plan terminé&nbsp;», the plan's grown tree (64 pt) fades in under the title, and there is no teaser or link. Lire has no end page: a firm pull on a chapter's last verse plays the title card. A revisit in the same session shows the final state at once. Reduce Motion: fades only (ring already full, Oliva on her last frame).
- **Chapter transitions** (one chapter per feed, F3): the feed and its chrome fade out, a title card (eyebrow `label.eyebrow` + `display.l` title, at the verse anchor) fades in and holds, the chapter swaps while hidden, the card fades out, then the feed fades back in.
  - Triggers: Continue, or a firm pull at release (≥ 110 pt of overscroll past the end page; ≥ 90 pt above verse 1). Light pulls and flicks only bounce. Input is ignored while a transition plays; no haptic during it.
  - Reduce Motion: no drift, every phase halved except the hold. Values: `chapterMotion` in `src/theme/motion.ts`.
- **Chrome toggle:** top bar, rail and tab bar fade + move 6 pt outward, 200 ms.

### 3.3 Oliva motion

Gentle, not cartoonish: Oliva moves like a plant in a light breeze, not like a bouncing mascot.

| Token             | Spec                                                                                                                                                                                             | Use                                                                                                                                                                        |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `oliva.breathe`   | scale 1 → 1.015 → 1, `easeInOut`, 4 s loop                                                                                                                                                       | Idle, whenever Oliva is on screen                                                                                                                                          |
| `oliva.sway`      | rotate ±2° from the soil (anchor bottom center), `easeInOut`, 3.5 s loop                                                                                                                         | Idle leaves / whole figure                                                                                                                                                 |
| `oliva.blink`     | eyes closed 120 ms, every 4–7 s (random)                                                                                                                                                         | Idle (needs layered art)                                                                                                                                                   |
| `oliva.greet`     | rise 4 pt + scale 1 → 1.04 → 1 with `spring.soft`                                                                                                                                                | Arriving on Today, onboarding                                                                                                                                              |
| `oliva.celebrate` | 24 sprite frames at 24 fps (1 s): anticipation → one rise to the jump apex, leaves open, fixed soil, no particles; hold the last frame, no landing or loop. Canvas ~170 pt keeps the hop ≤ 8 pt. | Day complete (inside the ring, 120 pt, from the 512 px sheet), milestones; once, never looping. Asset and playback details: [`oliva-celebration.md`](oliva-celebration.md). |
| `oliva.grow`      | cross-fade + scale from soil 0.92 → 1 over `ease.grow` (1200 ms)                                                                                                                                 | Moving to the next growth stage                                                                                                                                            |

Rules: squash/stretch at most 3%; no spins, shakes, wobbles, or fast loops; idle motion pauses after 2 cycles when the screen is static for more than 10 s; at most one Oliva animation running at a time; celebrations never repeat on revisits. Pair `oliva.celebrate` with the day-complete success haptic, never with sound unless the day-complete chime is on.

### 3.4 Reduce Motion

All movement is replaced with opacity cross-fades of ≤ 200 ms. No parallax, no twinkling stars, no sway, no rise on reveal. Oliva is still: no breathe, sway or hop — expressions and growth stages change by cross-fade only. Paging still snaps (system behaviour).

---

## 4. Haptics

| Event                                      | Generator                                                                     | Default                                        |
| ------------------------------------------ | ----------------------------------------------------------------------------- | ---------------------------------------------- |
| Verse change (settle)                      | `UISelectionFeedbackGenerator`                                                | **On**, toggle in Settings ("Feel each verse"). Not built yet: arrives with Settings (F13) |
| Scrubbing past a verse                     | `selectionChanged`                                                            | On                                             |
| Like                                       | `UIImpactFeedbackGenerator(.soft)`, intensity 0.7                             | On                                             |
| Long-press opens study                     | `.rigid`, intensity 0.5                                                       | On                                             |
| Day complete (as Oliva celebrates)         | `UINotificationFeedbackGenerator(.success)`                                   | On                                             |
| Milestone (7, 30, 100 days; book finished) | custom `CHHapticPattern`: three soft taps, 120 ms apart, decreasing intensity | On                                             |

Never use `.error` or `.warning` haptics for anything other than real errors.

## 5. Oliva static artwork

The 18 unique static Oliva drawings use **200 pt transparent square canvases**. Each filename in `assets/images/oliva/` has a 200 × 200 px base PNG, 400 × 400 px `@2x` PNG and 600 × 600 px `@3x` PNG. The existing `oliva-growth-5-grown` name shares the back-view painting, so the 19 runtime names produce 57 PNGs. All densities are downsampled directly from native **1254 × 1254 px** redraw masters, following the approved curious-pose painting quality. Clean alpha preserves painted edges and opaque eye highlights. The wordmark retains transparent letter counters.

Keep the permanent masters in [`assets/oliva-masters/`](assets/oliva-masters/), alongside generated white sources, exact prompts, legacy layout references and a fingerprint manifest. These reference files stay outside the app's runtime image directory. The folder's [`README.md`](assets/oliva-masters/README.md) documents storage, cleanup and export. Rebuild runtime images with `python3 scripts/build-oliva-static.py`; prepare a newly generated master with `python3 scripts/prepare-oliva-master.py oliva-name` (Pillow + NumPy for cleanup).

Character soil baselines are at 190 pt, with a maximum 180 pt artwork extent. Legacy measurements preserve relative growth-stage sizes and each pose's available content box; individual redraw proportions are preserved. The wordmark is centered. Redraws can change fine contours and pigment details; the old hero cutout's accidental lettering is omitted. Export manifests, validation, light/dark previews and the download ZIP live in `output/imagegen/oliva-static-200pt/`. The celebration atlases keep their separate geometry and are unchanged by this exporter.

### 5.1 Reading-day growth stages

Oliva's stage comes from total qualified reading days, not the current streak. The stage never moves backward: 0 days uses `oliva-growth-1-seed`, 1–6 days `oliva-growth-2-sprout`, 7–29 days `oliva-growth-3-seedling`, 30–99 days `oliva-growth-4-oliva`, and 100 or more days `oliva-growth-5-grown`. The small Today card frames each painting to keep the seed legible; the Growth page can show the full 200 pt canvas.

## 6. Streak flame artwork

The Growth streak hero uses one flame illustration, separate from Oliva. Its transparent 200 pt square canvas is exported as `assets/images/streak/streak-flame.png` (200 × 200), `streak-flame@2x.png` (400 × 400), and `streak-flame@3x.png` (600 × 600). The 1254 × 1254 source and generation prompt are in `output/imagegen/streak-flame/`. The flame is decorative, has no face or badge, and does not replace Oliva as the app's character.
