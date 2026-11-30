---
title: Lamp — Design System
status: draft v1
updated: 2026-11-30
owner: design
read-when: Before building or changing any screen, component, animation, haptic or sound. Single source of truth for how Lamp looks, moves and sounds.
related:
  - docs/brand/foundations.md        # principles and voice that this system expresses
  - docs/product/features.md         # which screens use which components
  - docs/research/redesign-report/index.html   # visual mockups of the key screens
platform: iOS 17+ (SwiftUI), iPhone first; iPad later
---

# Lamp — Design System

The visual idea comes from **illuminated manuscripts**: lapis-blue ink, gold leaf, red rubrics, parchment. It is translated into a calm iOS feed with a light and a dark mode that follow the system setting. Full-screen "scenes" that change with the text are parked for now (§3).

Contents

1. [Principles](#1-principles)
2. [Color](#2-color)
3. [Scenes (feed backgrounds)](#3-scenes-feed-backgrounds)
4. [Typography](#4-typography)
5. [Layout, spacing, radius, elevation](#5-layout-spacing-radius-elevation)
6. [Iconography](#6-iconography)
7. [Components](#7-components)
8. [Motion](#8-motion)
9. [Haptics](#9-haptics)
10. [Sound](#10-sound)
11. [Illustration: the olive tree](#11-illustration-the-olive-tree)
12. [Accessibility](#12-accessibility)
13. [Implementation notes (SwiftUI)](#13-implementation-notes-swiftui)
14. [Do / Don't](#14-do--dont)

---

## 1. Principles

1. **Scripture first.** The verse is the largest, highest-contrast element on every feed screen. Chrome recedes.
2. **Vary the scene, never the words.** Novelty comes from backgrounds, pacing and context cards — never from altering, decorating or animating the text itself beyond a gentle reveal.
3. **Quiet chrome.** Controls are translucent "glass", small, and consistent in position so the thumb learns them once.
4. **Calm motion.** Springs are soft and slightly slow. Nothing bounces, shakes or flashes.
5. **Sound is opt-in.** The app is silent by default except for narration the user starts.
6. **Reverent imagery.** Abstract gradients, light, nature, symbols. No figures, faces, or depictions of the divine.

---

## 2. Color

### 2.1 Brand palette (manuscript pigments)

| Token | Hex | Role |
|---|---|---|
| `lapis.900` | `#0F1424` | Default feed ground ("Ink" scene), dark surfaces |
| `lapis.800` | `#18213A` | Primary text on light; dark elevated surfaces |
| `lapis.500` | `#2B4C9B` | Links, selected states on light |
| `lapis.300` | `#8EA9F2` | Links, selected states on dark |
| `gold.400` | `#F2C766` | **Primary accent on dark**: Amen active, progress, primary buttons, highlighted words |
| `gold.600` | `#9A6F16` | Primary accent on light (AA-compliant on parchment/white) |
| `parchment.100` | `#F6F2E8` | Context cards, light reading surfaces |
| `parchment.200` | `#F0EDE3` | Inset fields on parchment |
| `olive.500` | `#7E9152` | Olive tree foliage, streak checks |
| `olive.700` | `#4E5E2E` | Olives, dark foliage |
| `bark.600` | `#6B5434` | Tree trunk, warm neutrals |
| `rubric.600` | `#B3261E` | Destructive actions, errors (light) |
| `rubric.300` | `#F2877D` | Destructive actions, errors (dark) |

### 2.2 Semantic tokens

Components use **only** semantic tokens. Light/dark values (both modes are built; the app follows the system appearance). In code the names nest the same way: `bg.app` is `colors.bg.app`, read through `useColors()`:

| Semantic token | Light | Dark |
|---|---|---|
| `bg.app` | `#F7F5EF` | `#0E1220` |
| `bg.surface` | `#FFFFFF` | `#161B2C` |
| `bg.sheet` | `#FBFAF6` | `#1A2033` |
| `bg.inset` | `#F0EDE3` | `#222A40` |
| `text.primary` | `#1D1B16` | `#F3F1EA` |
| `text.secondary` | `#6B6455` | `#B4B9C8` |
| `text.tertiary` | `#8A8473` | `#7F879C` |
| `text.onAccent` | `#1A1405` | `#1A1405` |
| `accent.primary` | `gold.600` | `gold.400` |
| `accent.link` | `lapis.500` | `lapis.300` |
| `border.hairline` | `#0000001A` | `#FFFFFF1F` |
| `state.success` | `#25734A` | `#71CF98` |
| `state.error` | `rubric.600` | `rubric.300` |
| `glass.fill` | `#FFFFFFD9` | `#FFFFFF24` |
| `glass.stroke` | `#00000014` | `#FFFFFF29` |

### 2.3 On-scene colors

The feed is always rendered on a scene (section 3), not on `bg.app`. On dark scenes, text is `#F3F1EA` (warm white, never pure `#FFFFFF`); on light scenes (Light, Parchment, Olive), text is `#1E1608`–`#231C10`. Each scene declares its own `text`, `textSecondary`, `accent`.

### 2.4 Rules

- Gold is the only accent. Use it for one thing per screen where possible (the primary action or the active state).
- Rubric red is for errors and destructive actions only — never decoration, never for the words of Jesus (no "red-letter" mode in MVP; revisit as a reader setting post-MVP).
- Minimum contrast: scripture text ≥ 7:1 (AAA) against its scene at the text's position; UI text ≥ 4.5:1.

---

## 3. Scenes (feed backgrounds)

> **Parked (2026-11-30).** The feed currently sits on `bg.app` of the active color mode; no scenes are built. Switching between light-text and dark-text scenes per verse made every component depend on the scene and felt arbitrary. **When scenes return, one rule applies: every scene within a mode shares that mode's tone**, so text and chrome colors depend only on light/dark mode, never on the verse. That retires the `light` moment override and on-scene colors (§2.3). The catalogue below is kept as reference.

A **scene** is a full-screen background matched to the genre or moment of the text. Scenes are the main source of novelty in the feed.

### 3.1 Scene catalogue

| Scene | Look | Gradient (top → bottom unless noted) | Text | Used for |
|---|---|---|---|---|
| `ink` | Deep, focused night blue, flat | `#0F1424` solid, 3% grain | light | Default / Epistles |
| `cosmos` | Night sky with sparse stars | radial at top center: `#24305E` → `#0B0F22` (60%) → `#05060D` | light | Creation, prophetic visions, Revelation |
| `dawn` | Warm sunrise rising from the bottom | radial at bottom center: `#E7A35B` → `#9D4E4A` (35%) → `#2B2348` (75%) → `#141529` | light | Torah, Gospels (default) |
| `dusk` | Violet to rose evening | `#2C2550` → `#7A4C6E` (55%) → `#D98E6A` | light | Wisdom & Poetry (Psalms, Proverbs, Job, Song) |
| `water` | Deep sea blue-green | `#0D1F33` → `#123B52` (55%) → `#1F5A66` | light | Acts, flood, Red Sea, Jonah, Galilee |
| `stone` | Warm desert stone | `#2A2622` → `#4A4038` (55%) → `#6E6152` | light | Historical books |
| `light` | Glowing gold center | radial center 42%: `#FFF3D1` → `#F0C56A` (30%) → `#7E5A2D` (70%) → `#2B2015` | dark | **Moment override only**: verses centred on light (Gen 1:3, John 1:5, Isa 9:2, Matt 5:14…) |
| `parchment` | Flat paper | `#F6F2E8` solid, 2% paper grain | dark | Context cards only |
| `olive` | Pale sage | `#F4F1E6` → `#E5E8D8` | dark | Growth / streak surfaces only |

Stars (`cosmos`): 6–12 static points, 1–1.4 pt, white at 35–60% opacity. With Reduce Motion off, they twinkle with a 4–7 s random opacity cycle.

### 3.2 Genre → default scene (by book code, as used in `jnd.json`)

| Genre | Book codes | Default scene |
|---|---|---|
| Torah | GEN EXO LEV NUM DEU | `dawn` |
| History | JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST | `stone` |
| Wisdom & Poetry | JOB PSA PRO ECC SNG | `dusk` |
| Major prophets | ISA JER LAM EZK DAN | `cosmos` |
| Minor prophets | HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL | `cosmos` (JON → `water`) |
| Gospels | MAT MRK LUK JHN | `dawn` |
| Acts | ACT | `water` |
| Epistles | ROM … JUD | `ink` |
| Apocalyptic | REV | `cosmos` |

### 3.3 Overrides

Overrides live in a data file (`src/data/scenes.json`), keyed by `BOOK.chapter` or `BOOK.chapter.verse`:

```json
{
  "GEN.1": "cosmos",
  "GEN.1.3": "light",
  "GEN.7": "water",
  "EXO.14": "water",
  "PSA.23": "dusk",
  "JHN.1.5": "light",
  "MAT.14": "water"
}
```

Resolution order: verse override → chapter override → book default.

### 3.4 Scene transitions

- Within the same scene: no transition; only the verse changes.
- Between scenes: cross-fade over **600 ms**, `easeInOut`, started when the incoming slide is 50% visible. Never a hard cut.
- Subtle parallax: the scene moves at 20% of scroll velocity (disabled with Reduce Motion).

---

## 4. Typography

### 4.1 Typefaces

| Role | Typeface | Why | License |
|---|---|---|---|
| **Scripture** | EB Garamond (Regular, Italic, Medium) | Book typography of printed Bibles; excellent at large sizes; full Latin incl. French accents | SIL OFL — bundle |
| **Display** | Fraunces (opsz 9–144, 500 / 650) | Warm, characterful serif for headings and moments (Selah, streak numbers) | SIL OFL — bundle |
| **UI** | SF Pro (system) | Native feel, Dynamic Type, legibility at small sizes | Apple system font |
| **Labels / references** | SF Mono | Verse references and small uppercase labels ("PSALM 23:1") | Apple system font |
| **Original languages** | SBL Hebrew / SBL Greek, or Noto Serif Hebrew / Noto Serif Greek | Correct RTL Hebrew with vowel points; polytonic Greek | Check SBL licence; Noto is OFL |

The HTML mockups use Public Sans and JetBrains Mono as web stand-ins for SF Pro and SF Mono.

### 4.2 Type scale

| Style | Font | Size / line height (pt) | Weight | Tracking | Use |
|---|---|---|---|---|---|
| `verse` | EB Garamond | 24 / 33 | 400 | 0 | Every verse in the feed |
| `display.xl` | Fraunces | 44 / 46 | 650 | -0.5 | Streak number, milestones |
| `display.l` | Fraunces | 30 / 34 | 500 | -0.2 | "Selah", screen titles |
| `display.m` | Fraunces | 22 / 27 | 500 | 0 | Card titles, onboarding headlines |
| `ui.title` | SF Pro | 17 / 22 | 600 | 0 | Sheet titles, list headers |
| `ui.body` | SF Pro | 15 / 21 | 400 | 0 | Body text, study notes |
| `ui.callout` | SF Pro | 13 / 18 | 500 | 0 | Pills, chips, secondary text |
| `ui.caption` | SF Pro | 11 / 14 | 600 | 0 | Rail counts, tab labels |
| `label.ref` | SF Mono | 11 / 14 | 500 | +1.5 (14%) uppercase | Verse references |
| `label.eyebrow` | SF Mono | 10 / 13 | 500 | +1.4 uppercase | Card eyebrows ("WORD STUDY · HEBREW") |

**One fixed verse size** (decided 2026-11-30, replacing four length-based sizes): reading feels steady, and readers, many of them older, choose their size once with iOS Dynamic Type (Settings → Accessibility → Larger Text). All styles scale with Dynamic Type. Scripture is **never capped**; when a verse doesn't fit the reading area, the slide scrolls internally (§7.1). Chrome labels (pills, rail) are capped at 1.3–1.4× so they never cover the verse. An in-app reading-size control is planned with Settings (F13).

### 4.3 Scripture setting rules

- Centered, `text-wrap: pretty` equivalent (avoid single-word last lines; use `.lineLimit(nil)` + manual balancing for ≤ 3-line verses).
- Max measure: ~30 characters per line at default size (set by the feed margins).
- Keep the translation's punctuation and capitalisation (e.g. "LORD" small caps in KJV as plain caps; Darby's "Éternel").
- **Highlighted words** (key terms chosen editorially per verse, max 2): `gold.400` on dark scenes, `gold.600` on light; same weight. Never underline or bold scripture.
- Reference below the verse in `label.ref`, 12 pt gap, 75% opacity of the scene's text color. Format: `GENESIS 1:3` (localised book name) + optional ` · KJV`.
- Verse numbers are not shown in the feed (the reference carries them); they are shown in the chapter reader list.

---

## 5. Layout, spacing, radius, elevation

### 5.1 Spacing scale (pt)

`2, 4, 6, 8, 12, 16, 20, 24, 32, 40, 56, 72`. Screen side margins: **16** (UI screens), **26 left / 40 right** in the feed (right side clears the action rail).

### 5.2 Feed slide anatomy (iPhone 15/16, 393 × 852 pt)

```
┌───────────────────────────────┐
│ status bar                    │  safe area top
│ [Book Ch ▾]        [3 / 31]   │  top bar, y = safe + 8, glass pills
│┃                              │  progress thread, x = 9, from y=92 to bottom-96
│┃                              │
│┃      verse text (centered)   │  vertical center at 46% of height
│┃      GENESIS 1:3             │
│┃                          ♡   │  action rail, right = 10, bottom = 92
│┃                          ▢   │
│┃                          ↑   │
│┃                          ◎   │
│ [presence line]               │  (V1.1) bottom-left, y = bottom - 70
│ ( Today  Read  Discover  … )  │  floating glass tab bar, 12 pt inset, h = 52
└───────────────────────────────┘
```

Verse block is optically centered at **46%** of screen height (slightly above center, so it clears the tab bar and feels balanced).

### 5.3 Radius

| Token | Value | Use |
|---|---|---|
| `radius.xs` | 4 | Tags, verdict pills |
| `radius.s` | 8 | Inset fields, suggestion rows |
| `radius.m` | 14 | Buttons, list cards |
| `radius.l` | 16–22 | Glass cards, sheets (top corners 22) |
| `radius.pill` | 999 | Pills, chips, tab bar (24 at 52 pt height) |

Use continuous corners (`.continuous`) everywhere.

### 5.4 Elevation

Lamp uses translucency instead of shadows on scenes.

| Level | Treatment | Use |
|---|---|---|
| `glass` | `.ultraThinMaterial` (iOS 26: Liquid Glass `.glassEffect()`), stroke `glass.stroke` 1 pt | Top-bar pills, tab bar, glass cards on scenes |
| `sheet` | `bg.sheet`, shadow `0 -10 30 #00000059` | Study sheet, pickers |
| `card` | `bg.surface`, no shadow, hairline border on light | Today cards, settings rows |

---

## 6. Iconography

- **Base set:** SF Symbols, weight `.regular`, scale `.medium`; 1.6 pt stroke look at 22 pt in the rail.
- **Custom glyphs** (draw to match SF Symbols metrics): `amen` (hands / heart hybrid — current mockup uses an outlined heart; final glyph TBD, must not be a cross), `selah` (pause mark), `olive-tree` (4 growth states), `lamp` (app mark).
- **Rail icons (feed):** Amen `heart` → custom `amen`, Reflect `bubble.left`, Share `square.and.arrow.up`, Study `book.closed` (mockup uses a clock-like circle; replace).
- **Tab icons:** Today `house`, Read `book`, Discover `magnifyingglass`, Together (V1.1) `person.2`.
- **Never** use religious symbols (cross, dove, crown of thorns, praying hands) as UI icons. They're sacred symbols, not buttons. The reference app's crown-of-thorns "study" button is the anti-example.
- App icon: a minimal oil-lamp flame in `gold.400` on `lapis.900`. No cross.

---

## 7. Components

Each component lists anatomy, states and rules. Names match the SwiftUI view names to use.

### 7.1 `VerseSlide`
- **Anatomy:** scene background · verse text (`verse.*`) · reference (`label.ref`) · optional highlighted words.
- **States:** default · *revealing* (on enter) · *amened* (brief gold glow behind text, 1.2 s) · *dimmed* (study sheet open: text at 55% opacity, slide shifted up to sit above the sheet).
- **Gestures:** swipe up/down = next/previous; double-tap = Amen; long-press (0.35 s) = open StudySheet; single tap = toggle chrome (hide top bar, rail, tab bar for distraction-free reading).
- **Overflow:** if the verse doesn't fit with the user's Dynamic Type, the text block scrolls internally with a soft fade at top/bottom, and its right margin widens to clear the action rail; once scrolled to its end, the next swipe pages on.

### 7.2 `ContextCard`
- Full-screen slide on the `parchment` scene, inserted between verses.
- **Anatomy:** eyebrow (`label.eyebrow`, `gold.600`, e.g. "WORD STUDY · HEBREW") · title (`display.m`) or original-language word (SBL Hebrew 46 pt, RTL) · transliteration + gloss (EB Garamond 18 italic) · body (`ui.body`, max 4 lines ≈ 60 words) · up to 3 `ReferenceChip`s · footer hint ("Swipe to keep reading ↑", `ui.caption`, 60%).
- **Types:** `wordStudy`, `didYouKnow`, `context` (history/culture), `map` (static map image + caption), `person` (who is this?), `crossRef` (this verse echoes…).
- **Rules:** never two in a row; never in the first 3 verses of a chapter; never in the last 2 (they lead into Selah). Frequency: every 6–10 verses, randomised, editorial content only.

### 7.3 `ActionRail`
- Vertical stack, 14 pt gap, right-aligned. Each item: 22 pt icon + `ui.caption` label/count, text shadow `0 1 3 #00000059` for legibility on any scene.
- **Amen** states: default (outline, scene text color) · active (filled `gold.400`, label `gold.400`) · count formatting `999`, `1.2K`, `41K`.
- In MVP, counts are hidden (Amen is private) and labels read "Amen", "Reflect", "Share", "Study". Counts arrive with V1.1.

### 7.4 `ProgressThread`
- 3 pt wide vertical track on the left edge, `#FFFFFF26`; fill `gold.400`; height proportional to position in chapter.
- **Drag to scrub:** touch area 24 pt wide. While dragging, a `glass` bubble shows the verse number and the first 6 words of that verse; light selection haptic per verse; release jumps there.

### 7.5 `TopBar`
- Left: chapter pill (`Book Ch ▾`) → opens ChapterPicker. Right: position pill (`3 / 31`) — or the genre label on poetry ("Poetry") for 2 s after entering a new book.
- Both `glass` pills, `ui.callout`, height 28.

### 7.6 `TabBar`
- Floating glass capsule, 12 pt from the screen edges and bottom safe area, height 52, radius 26.
- MVP tabs: **Today · Read · Discover**. V1.1 adds **Together**.
- Active: 100% opacity + `ui.caption` 600; inactive 60%. Hidden when chrome is toggled off.

### 7.7 `StudySheet`
- Bottom sheet, detents `.fraction(0.64)` and `.large`, `bg.sheet`, grabber.
- **Anatomy:** `ChipSegment` (Simply · Original word · Context · Cross-refs) · answer text (`ui.body`, original-language terms in italic) · "Ask a follow-up" with 2–3 `SuggestionRow`s · `SourceFooter` (`ui.caption`, `text.tertiary`: "Sources: Strong's H7503 · BDB. AI-assisted, reviewed.").
- Locked chips (free tier) show a small `lock` glyph and open the Lamp+ sheet.

### 7.8 `SelahScreen`
- Full screen on the chapter's scene (usually `cosmos` or the book default).
- **Anatomy:** completion ring (54 pt, 3 pt stroke, `gold.400`, check mark) · "Selah" (`display.l`) · stats line (`ui.callout`: "Genesis 1 complete · 31 verses"; no time spent) · `GlassCard` with reflection prompt (EB Garamond 17) and inline text field · `GlassCard` "Up next" preview · primary button "Continue to {Book} {Ch+1}" (`gold.400` fill) · secondary button "I'm done for today" (glass, **same size**).

### 7.9 Buttons
| Variant | Fill | Text | Height | Use |
|---|---|---|---|---|
| `primary` | `accent.primary` | `text.onAccent` | 48 | One per screen |
| `secondary` | `glass.fill` (on scenes) / `bg.inset` | scene text / `text.primary` | 48 | Equal-weight alternative (Selah) |
| `tertiary` | none | `accent.link` | 44 | Inline actions |
| `destructive` | none | `state.error` | 44 | Reset, delete |
Pressed: scale 0.97, 120 ms. Disabled: 40% opacity.

### 7.10 Small parts
- `Pill` (glass, 28 h), `Chip` (999 radius, 1 pt border, selected = inverted fill), `ReferenceChip` (tapping jumps the feed to that verse, with a "Back to Genesis 1:3" pill shown for 6 s), `GlassCard`, `ProgressRing` (28 pt mini / 54 pt large), `WeekDots` (7 × 22 pt circles: done = `olive.500` + check, rest = dashed `bark` outline + moon, today = ring), `StreakNumber` (`display.xl`), `ShareCanvas` (9:16 render of a VerseSlide with watermark "read on Lamp", 60% opacity, `ui.caption`).

---

## 8. Motion

### 8.1 Motion tokens

| Token | Spec | Use |
|---|---|---|
| `spring.page` | `.spring(response: 0.42, dampingFraction: 0.86)` | Feed snap paging |
| `spring.soft` | `.spring(response: 0.35, dampingFraction: 0.8)` | Sheets, cards, chips |
| `spring.pop` | `.spring(response: 0.28, dampingFraction: 0.6)` | Amen icon only |
| `ease.fade` | `easeInOut`, 600 ms | Scene cross-fade |
| `ease.reveal` | `easeOut`, 320 ms | Verse reveal |
| `ease.press` | `easeOut`, 120 ms | Button press |
| `ease.grow` | `easeInOut`, 1200 ms | Olive tree leaf/branch growth |
| `ease.ring` | `easeOut`, 900 ms | Selah ring fill |

### 8.2 Choreography

- **Verse reveal:** when a slide settles, the verse fades from 0 → 1 and rises 8 pt over `ease.reveal`; the reference follows 80 ms later. Only on first arrival at a verse, not when scrubbing back and forth.
- **Amen:** icon scales 1 → 1.25 → 1 with `spring.pop` and fills gold; a soft gold radial glow (opacity 0 → 0.35 → 0) blooms behind the verse over 1.2 s. No particles, no confetti.
- **Context card arrival:** the card slides in like any slide; the eyebrow and word fade in 120 ms after settle.
- **Selah:** scene settles → ring draws over `ease.ring` → check mark strokes in (200 ms) → success haptic → text and cards fade in with 60 ms stagger.
- **Streak / tree:** on the first open of the day after reading, the new leaf grows (`ease.grow`) with a gentle sway (±2°, 3 s loop, stops after 2 cycles).
- **Chrome toggle:** top bar, rail and tab bar fade + move 6 pt outward, 200 ms.

### 8.3 Reduce Motion

All movement is replaced with opacity cross-fades of ≤ 200 ms. No parallax, no twinkling stars, no sway, no rise on reveal. Paging still snaps (system behaviour).

---

## 9. Haptics

| Event | Generator | Default |
|---|---|---|
| Verse change (settle) | `UISelectionFeedbackGenerator` | **On**, toggle in Settings ("Feel each verse") |
| Scrubbing past a verse | `selectionChanged` | On |
| Amen | `UIImpactFeedbackGenerator(.soft)`, intensity 0.7 | On |
| Long-press opens study | `.rigid`, intensity 0.5 | On |
| Selah complete | `UINotificationFeedbackGenerator(.success)` | On |
| Milestone (7, 30, 100 days; book finished) | custom `CHHapticPattern`: three soft taps, 120 ms apart, decreasing intensity | On |

Never use `.error` or `.warning` haptics for anything other than real errors.

---

## 10. Sound

Silent by default. The app never plays sound the user didn't start, and always respects the ring/silent switch for UI sounds.

| Sound | Spec | Default | Tier |
|---|---|---|---|
| **Narration** | Human-narrated audio per verse/chapter where licensed; otherwise a calm, neutral TTS voice. Same voice throughout — never a distinct "voice of God/Jesus". Auto-advances the feed in sync (V1.1). | Off until started | Lamp+ (V1.1) |
| **Selah chime** | One soft bell/bowl strike, ~1.2 s decay, around -20 LUFS, fundamental ~528–600 Hz. | Off (toggle) | Free |
| **Page sound** | Barely audible paper/air whisper, 80 ms, -30 LUFS. | Off (toggle) | Free |
| **Ambient scenes** | Looped beds matched to scenes: night (crickets/air) for `cosmos`, gentle water for `water`, wind for `stone`, birdsong at dawn for `dawn`. 60–120 s seamless loops, ducked -12 dB under narration. | Off | Lamp+ (V1.1) |

Audio session: `.ambient` for UI sounds (mixes with the user's music); `.playback` with `.spokenAudio` mode for narration (supports background playback and lock-screen controls).

---

## 11. Illustration: the olive tree

The growth symbol (see `docs/research/avatar-evaluation.md` for why it's a tree and not a character).

- **Style:** flat vector, no outlines, organic ellipse foliage, 3 palette colors (`olive.500`, `olive.700`, `bark.600`) plus ground `#C9CDB4`.
- **Stages:** Seed (day 1, two leaves) · Sapling (7 days) · Young olive (30 days, 3 branches) · Bearing fruit (100 days, olives appear) · Old olive (365 days, wider trunk, more olives). Between stages, leaves are added procedurally — 1 per finished chapter, capped at 1 per day visually.
- **Never:** wilting, brown leaves, falling leaves, sad states, faces, eyes.
- **Grove (V1.1):** group members' trees side by side on one ground line, each labelled with initials.
- Delivered as layered SVG → SwiftUI `Shape`s (or Rive later) so leaves can animate individually.

---

## 12. Accessibility

- **Dynamic Type:** all text styles scale; scripture styles up to AX3, beyond that the slide scrolls internally.
- **VoiceOver:** each VerseSlide reads "{verse text}. {Book} chapter {c}, verse {v}." Rail buttons have labels ("Amen", "Amen, selected", "Study this verse"). Custom rotor: "Verses" to move between verses without swiping. Context cards are announced with their type first ("Word study: …").
- **Contrast:** scripture ≥ 7:1 at text position (against `bg.app` in both modes); UI ≥ 4.5:1; focus/selection indicators ≥ 3:1.
- **Reduce Motion / Reduce Transparency:** glass becomes solid `bg.surface` at 92% opacity; motion per 8.3.
- **Hit targets:** ≥ 44 × 44 pt everywhere, including the rail and progress thread.
- **Color independence:** active Amen = fill + color; completed days = check + color; never color alone.
- **Hebrew/Greek:** correct RTL shaping and `accessibilityLanguage` set ("he", "grc") with transliteration read first.

---

## 13. Implementation notes (SwiftUI)

- Tokens live in one `DesignSystem` Swift package: `Color` assets with light/dark variants in an `.xcassets` catalog, `Font` extensions for each text style (`Font.verse(.l)`), `Animation` extensions for motion tokens, `Haptics` and `Sound` services.
- Feed: `ScrollView(.vertical)` + `LazyVStack(spacing: 0)` + `.scrollTargetLayout()` + `.scrollTargetBehavior(.paging)`; each slide `.containerRelativeFrame(.vertical)`; track position with `.scrollPosition(id:)`.
- Scene backgrounds: render behind the scroll view in a single `ZStack` layer that cross-fades between the current and next scene (avoid re-rendering gradients per slide).
- Glass: `.background(.ultraThinMaterial)` on iOS 17–18, `.glassEffect()` on iOS 26+.
- Fonts: bundle EB Garamond and Fraunces (OFL) and register in `Info.plist` (`UIAppFonts`); use `Font.custom(_:size:relativeTo:)` for Dynamic Type scaling.
- Share cards: `ImageRenderer` on a `ShareCanvas` view at 1080 × 1920 px.

---

### 13.1 Expo implementation (current app)

The app is built with Expo SDK 58 / React Native, not SwiftUI. The sections above stay the spec; this is where each part lives and where the Expo build deviates.

| Spec | Lives in | Notes |
|---|---|---|
| Color tokens §2.2 | `src/theme/colors.ts`: `light` and `dark` sets, read with `useColors()` | Nested names mirror the spec (`colors.glass.fill`). Never hard-code a color outside `src/theme/`. |
| Type, spacing, radius, motion | `src/theme/` (`import { type, spacing } from "@/theme"`) | Only app-wide values live in the theme. Fonts bundled via `@expo-google-fonts`: EB Garamond 400, Fraunces 500/600 (`display.xl` uses 600; 650 isn't a static weight). SF Mono via `ui-monospace`. |
| Component and feature sizes | Named constants next to their code | Button height in `button.tsx`, `PILL_HEIGHT` in `pill.tsx`, feed margins / 46% anchor / tab bar clearance in `src/features/read/feed-layout.ts`, thread geometry inside `progress-thread.tsx`. |
| Text styles | `ThemedText` with a `variant` | |
| `glass` elevation, `Pill`, buttons | `GlassSurface`, `Pill`, `Button`, `PressableScale` in `src/components/` | Liquid Glass (`expo-glass-effect`) on iOS 26+, follows light/dark by itself; translucent fill + hairline stroke otherwise. |
| `TabBar` §7.6 | `expo-router/native-tabs` | **Deviation:** the native iOS tab bar (Liquid Glass on iOS 26) instead of a custom capsule. Hidden with the rest of the chrome. |
| Feed components §7.1–7.5, `SelahScreen` §7.8 | `src/features/read/` | Paging `FlatList`; motion via Reanimated 4, gestures via Gesture Handler 3, haptics via `expo-haptics`. |

## 14. Do / Don't

| Do | Don't |
|---|---|
| Let one verse own the screen. | Put two verses on one slide in the feed. |
| Use scenes and context cards for variety. | Animate, color or restyle the words of Scripture for effect. |
| Use gold for the one thing that matters. | Use gold, red and blue accents on the same screen. |
| Show progress that only grows. | Show anything decaying, dying or "at risk". |
| Use abstract light, sky, water, stone, paper. | Depict God, Jesus, angels or biblical figures; use religious symbols as buttons. |
| Keep sounds optional and soft. | Autoplay audio, use reward "dings" or slot-machine sounds. |
| Give "stop" and "continue" equal weight. | Hide the exit, pre-select "continue", auto-advance past Selah. |
