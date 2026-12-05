---
title: Reading plans — Discover shelves, plan sheet, Today card (design)
status: built 2026-12-01
updated: 2026-12-04
read-when: Before building or changing the plan shelves in Discover, the plan sheet or the plan card in Today.
related:
  - docs/product/features.md # F2 Today, F9 Discover, F16 Reading plans
  - docs/brand/foundations.md # grace not guilt, an Oliva for every seed planted, voice
  - docs/brand/design-system.md # tokens, Oliva static artwork
  - docs/superpowers/plans/2026-12-01-reading-plans.md # the data layer this builds on
  - docs/research/mobbin-references.md # where the patterns come from
---

# Reading plans — screens (design)

From the 2026-12-01 brainstorm.

## Why

The Bible feels too big to read like an ordinary book from start to finish. Reading plans give the reader a short guided path through one part of it, a few minutes a day. People come back because they **feel they are growing through the path**, day after day, not because they are under pressure. The data layer (catalogue, progress store, validator) is built. This step adds the first screens: a place to find plans, a page for each plan, and a card in Today showing the plan in progress.

## Goals

- **Découvrir** shows the catalogue as shelves of plan cards, grouped as in `plan-groups.json`.
- Each plan has its own **plan sheet**, where the reader starts, follows, restarts or leaves it.
- **Aujourd'hui** shows the plan the reader touched most recently: which day they're on, their progress and the plan's tree.
- Each plan grows its own small tree, from seed to grown, as its days are done.

## Non-goals (this step)

- **Reading inside a plan.** The feed is not changed. A per-plan reading session, its bookmark at verse level and the plan version of the chapter-end page come later.
- **The orchard** (« Mon verger »): a place that keeps every tree you've planted, including those from plans you left. When it's built, leaving a plan will keep its tree instead of wiping it.
- Search, topics and saved verses in Découvrir (the rest of F9).
- Free vs Oliva+ plans (open question in F16). All plans are free for now.
- Analytics events: there is no analytics layer yet. The F16 event names stay as specified, for later.

## Anti-goals (a failure even if it works)

- Anything that makes the reader feel **behind**: no "missed", "late" or "catch up", no calendar dates for plan days, no red states. Plans are self-paced (F16).
- **Duolingo-style game pieces**: locks, chests, XP, trophies. Future days are just quieter, never locked.
- *(Reversed 2026-12-04.)* This spec first ruled out a second Oliva. Each plan now grows its own Oliva (foundations §5, "An Oliva for every seed planted").
- **Childish path maps** with a character standing on the current step (the Ahead pattern was considered and rejected).

## Approaches considered

| Question | Options | Chosen | Why |
|---|---|---|---|
| How Oliva shows growth through a plan | A. A path Oliva walks, with a lasting olive added when you finish · **B. Each plan grows its own sprout** · C. No visual per plan | **B**, first as faceless trees, since 2026-12-04 as the plan's own Oliva | B gives the strongest "growing" feeling, and lets the plants later gather into an orchard, one per path. |
| Where plans live | One Discover screen for everything · **Shelves in Découvrir + active plan in Aujourd'hui** | **Split** | Découvrir is for finding (Bloom pattern); Aujourd'hui is for coming back (Waking Up's "Day 1 of 28" card). |
| Which active plan Today shows | **The most recent** · A swipeable card for each plan | **Most recent** | Calmer, one thing to do. The others stay one tap away. |
| How a plan keeps its place | Share the single Bible bookmark · **Its own progress** | **Its own** | The plan's `done` map is already its bookmark at chapter level (`nextChapter()`), separate from `bookStore.resume`. A verse-level bookmark comes with the feed work. |

## Data (decided)

- **One store, one record:** `oliva.plans.v1` → `progress[planId]`. No per-plan storage keys.
- **Rename `touchedAt` → `updatedAt`.** It still means "last start or progress". Nothing has shipped and the data model is still changing fast, so there is no migration: test devices clear their saved progress (reinstall, or `localStorage.removeItem("oliva.plans.v1")`) when the shape changes.
- **Active plans** (`activePlans`): entries with `finishedAt === null` whose plan still exists in the catalogue, newest `updatedAt` first. The first one is the plan shown in Today.
- **Plan status** (derived, never stored): not started (no entry) · active (`finishedAt` null) · finished (`finishedAt` set).
- **Current day / progress:** `currentDay()`, `completedDays()`, `nextChapter()` from `src/domains/plans/utils.ts`.
- **Growth stage** (derived): 1 seed · 2 sprout · 3 seedling · 4 Oliva · 5 grown.
  `stage = finished ? 5 : completedDays = 0 ? 1 : 2 + min(2, floor(completedDays / duration × 3))`.
  A 21-day plan is a seed at 0 days done, a sprout for 1–6, a seedling for 7–13, Oliva for 14–20, and grown at the end. It only reaches "grown" when the plan is finished. *(Changed 2026-12-04: it used to stay a seed for the first quarter of the plan, so nothing seemed to grow in the first week.)*

## Screens

### Découvrir (`src/app/(tabs)/discover/index.tsx`)

Large title « Découvrir » (existing stack). Top to bottom:

1. **« En cours »** shelf, shown only when at least one plan is active. It uses **active plan cards** (the same card as Today), newest first; with several, the next card peeks in. This is where Today's « N autres plans » link leads.
2. **One shelf per group**, in catalogue order: the `label` as a small eyebrow, the `title` as the heading, then a horizontal row of plan cards. When a group has a single plan, its card still sits in a row, at the same width.

**Shelf card** (Bloom pattern, about 260 pt wide; it widens with Dynamic Type, up to the screen width, so words never break):
- Image area: the plan's art, or the **fallback** when `image` is `""`: a `bg.inset` panel with the plan's tree at stage 5, centered.
- Title (`title`), caption (`caption`, secondary text).
- Two facts, never progress: « 21 jours » (calendar icon) and « 5 min par jour » (clock icon).
- When the plan is active, a small check (`checkmark.circle.fill`, `state.success`, on a `bg.surface` disc) sits in the artwork's top-right corner, and VoiceOver adds « en cours ».
- Tapping the card opens the plan sheet.

### Plan sheet (`src/app/plan/[id].tsx`)

A route in the **root stack**, presented as a **form sheet** (`presentation: "formSheet"`, grabber, detents ¾ and full height, `bg.sheet`), so both tabs can open it over themselves. A native ✕ button in the header (top right, `Stack.Toolbar`) closes it, as does swiping down. An unknown id shows a plain « Ce plan n'existe plus. » with a back button that closes the sheet.

Top to bottom:
1. Image area (art or fallback, full width, 180 pt).
2. Title, caption, then « 21 jours · 5 min par jour ».
3. Not started: primary « Commencer ».
4. **Progress block**, active and finished only, kept compact: the plan's tree at its stage (58 pt), « Jour 5 sur 21 » (finished: « Plan terminé »), and a progress bar (`completedDays / duration`, `accent.primary` on `thread.track`).
5. Active only: primary « Continuer la lecture ». It does nothing yet; it will open the plan's reading once that is built.
6. Description.
7. **Actions:** the wrapper renders only for active or finished plans, so an unstarted plan has one normal section gap between « Commencer » and the description.
   - Active: secondary « Quitter ce plan ». It opens a confirmation: « Quitter ce plan ? » / « Ta progression repartira du jour 1 si tu le recommences. » with « Quitter » and « Annuler ».
   - Finished: secondary « Recommencer », confirmed with « Recommencer depuis le jour 1 ? ».

   After « Commencer » the sheet switches to its active state in place. There is no list of days (removed 2026-12-01): the progress block and the active plan card carry where the reader is.

### Aujourd'hui (`src/app/(tabs)/today/index.tsx`)

The current placeholder stays, and the **plan card** is added above it when a plan is active:

```
┌──────────────────────────────────┐
│ JOUR 5 SUR 21          [tree]    │
│ Commencer par Jean               │
│ Jean 5 · 5 min                   │
│ ▓▓▓▓▓░░░░░░░░░░░░░░░             │
│ [ Continuer ]                    │
└──────────────────────────────────┘
  2 autres plans  ›
```

- Eyebrow « JOUR n SUR d », the plan title, the next chapter (from `nextChapter()`) with « · c min » (`commitment`), the progress bar, and the tree at its stage (about 64 pt) on the right, or under the text at large Dynamic Type sizes.
- « Reprendre la lecture » below is the secondary button while the card shows (one primary per screen).
- « Continuer » (primary) and a tap on the card both open the plan sheet for now. Once the feed work lands, « Continuer » will open the reading.
- « N autres plans » (singular: « 1 autre plan ») appears when more than one plan is active. It switches to the Découvrir tab.
- With no active plan, the card isn't shown. Today doesn't push the reader to start a plan.

## Growth art

- *(Changed 2026-12-04.)* Each plan's Oliva uses the same growth paintings as the reader's own: `oliva-growth-1-seed`, `-2-sprout`, `-3-seedling`, `-4-oliva`, `-5-grown`, drawn by the shared `PlantGrowth` component. The faceless `-4-flourishing` and `-5-flourishing` paintings are no longer used.
- **Cropped and centred.** The paintings share a square canvas with the soil near the bottom, so the stages line up when shown at full size; the seed fills only about 38 % × 27 % of it. `PlantGrowth` crops each painting to its own drawing (`src/components/plant-growth-frame.ts`, bounds measured per image) and centres it, filling 60 % of the box for the seed up to 100 % for the grown stage, so growth still shows in size but even the seed is legible at 56 pt (design-system §5.1).
- The component takes a stage number, so swapping the art later changes no logic.
- Shown with `expo-image`, decorative (hidden from VoiceOver). The text around it gives the progress.

## Accessibility

- Cards and day rows have full labels:
  - card: « Commencer par Jean, 21 jours, 5 minutes par jour »
  - day row: « Jour 3, Jean 3, lu »
- The progress bar is exposed as a progress value.
- Dynamic Type: the cards grow taller and the text never truncates to nothing (the caption may wrap to two lines).
- Respect Reduce Motion: no animation is required in this step.

## Docs to update in the same change

- **F16:** entry points built, `updatedAt`, tree stages, the plan sheet.
- **F9:** the plan shelves replace "Start here" as Découvrir's starting points; the « En cours » shelf.
- **F2:** item 5, the plan card as specified here.
- **architecture.md:** the new feature folders.
- **docs/README.md:** map rows for this doc and its build plan.

## Builder's calls (left open)

- The exact component split inside each feature, the card width and the image aspect ratio (as long as it follows the design-system tokens).
- How the shared pieces are named (tree, plan image), as long as they follow the import rules in architecture.md.
- Whether the « N autres plans » link uses `router.navigate("/discover")` or the tab API, whichever switches tabs cleanly with NativeTabs.
