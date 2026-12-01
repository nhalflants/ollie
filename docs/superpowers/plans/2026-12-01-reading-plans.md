---
title: Reading plans — data layer (implementation plan)
status: implemented 2026-12-01
updated: 2026-12-01
read-when: Before building reading-plan screens or changing plan data or progress rules.
related:
  - docs/product/features.md   # F16 Reading plans (the spec)
  - docs/brand/foundations.md  # voice, "no guilt" commitments
---

# Reading plans — schemas and data

## Context

Reading plans are on the 1.1 roadmap (features.md §0 and "Post-MVP roadmap", which says each item needs its own spec before it's built). A plan lets the reader commit to a short daily reading and finish one part of the Bible in a few days, weeks or months. Plans come in **groups** of similar plans (for example "Pour les nouveaux lecteurs", or a New Testament group), like shelves in a library.

This plan covers only the **data layer**: the catalogue schema and its first content, a validator, and the on-device store for the reader's progress. Screens (Discover shelf, plan detail, Today plan card) come later and will build on it.

**Decisions made (2026-12-01):**
- Content is **French only**: plain strings, using *tu* (foundations §4 Language).
- Each plan lists its days explicitly: `days[d - 1]` holds the chapters for day *d*.
- Plans are **self-paced**. Today's reading is the first unfinished day. Nothing "falls behind" and there's no catch-up, which fits foundations ("Guilt, long plans" is a listed pain point).
- Scope is the catalogue **and** the reader's progress.

## 1. Catalogue schema — `src/features/plans/types.ts`

```ts
import type { BookCode } from "@/features/bible/book";

/** A chapter address, written "JHN.1" (AGENTS.md convention, same as chapterKey()). */
export type ChapterRef = `${BookCode}.${number}`;

export type ReadingPlan = {
  /** Stable slug, e.g. "start-with-john". Used in storage and analytics. Never renamed. */
  id: string;
  /** Image key. "" for now: the UI shows a fallback scene. Later it's a key into a static
   *  require() map (Metro can't load images from dynamic paths). */
  image: string;
  title: string;        // "Commencer par Jean"
  caption: string;      // short hook on the card: "Le point de départ n° 1"
  description: string;  // detail-page body
  /** Number of days. Must equal days.length (checked by the validator). */
  duration: number;
  /** Expected minutes of reading per day. */
  commitment: number;
  /** days[d - 1] = the chapters to read on day d, in reading order. Never empty. */
  days: ChapterRef[][];
};

export type PlanGroup = {
  id: string;           // "new-readers"
  label: string;        // small eyebrow: "Pour les nouveaux lecteurs"
  title: string;        // shelf heading: "Recommandé pour débuter"
  plans: ReadingPlan[];
};
```

Notes:
- A plan belongs to exactly one group because it's nested inside it. Plan ids are unique across all groups, so a plan can be found by id alone.
- I added `id` to both types. Progress and analytics need a stable key; titles change.
- `duration` is kept because you asked for it and cards show it. The validator makes sure it never drifts from `days.length`.
- Uneven days are allowed (e.g. `["PSA.1", "PSA.2"]`). One-chapter days are the norm.

## 2. Catalogue data — `src/data/plans/plan-groups.json`

The data is bundled JSON (`PlanGroup[]`), next to `src/data/bible/`, so it works offline (F15). JSON can also be served from the static CDN later without code changes. First content, from your example translated into French:

```json
[
  {
    "id": "new-readers",
    "label": "Pour les nouveaux lecteurs",
    "title": "Recommandé pour débuter",
    "plans": [
      {
        "id": "start-with-john",
        "image": "",
        "title": "Commencer par Jean",
        "caption": "Le point de départ n° 1",
        "description": "Tu n’as jamais lu la Bible ? Commence ici. La Bible est une bibliothèque de 66 livres, et l’Évangile selon Jean est l’un des livres que les pasteurs recommandent le plus pour commencer. « Évangile » veut simplement dire « bonne nouvelle ». C’est le récit d’un témoin de la vie de Jésus, écrit pour que tu comprennes qui il est, pourquoi il est venu et ce que veut dire le suivre. Tu liras un court chapitre par jour et tu auras fini en trois semaines environ. Aucune connaissance préalable n’est nécessaire.",
        "duration": 21,
        "commitment": 5,
        "days": [["JHN.1"], ["JHN.2"], "… one chapter per day …", ["JHN.21"]]
      }
    ]
  }
]
```

(The real file lists all 21 days. The French copy is a draft to check against foundations' voice.)

**Loader — `src/features/plans/catalog.ts`:** `planGroups` (the JSON typed as `PlanGroup[]`), `getPlan(id)` (a Map built once), and `planChapters(plan)` (the flat, de-duplicated list of `ChapterRef`).

## 3. Validator — `scripts/validate-plans.mjs` (`npm run validate:plans`)

It checks the JSON against `data/jnd.json`, in the same style as `scripts/build-bible.mjs`. It fails on:
- a duplicate group id or plan id, or an id that isn't kebab-case
- a missing text field (an empty `image` is allowed)
- `duration !== days.length`, an empty day, or a chapter ref that doesn't exist in jnd.json (unknown book code or chapter out of range)
- a book used by a plan that isn't bundled in `src/data/bible/`

It warns when `commitment` is far (±50%) from an estimate of words per day ÷ 200 words per minute. Measured for John: about 950 words per chapter (520–1,560), so 3–8 min a day, about 5 on average. The declared 5 minutes fits.

## 4. Reader progress — `src/features/plans/plan-store.ts`

The store follows the pattern of `src/features/bible/reading-store.ts`: the `expo-sqlite/localStorage` polyfill, a module-level state, `useSyncExternalStore`, and a selector hook `usePlans`. Storage key: `oliva.plans.v1`.

```ts
type PlanProgress = {
  startedAt: string;               // ISO timestamp
  /** Chapters of this plan finished since it started: "JHN.1" → ISO timestamp. */
  done: Record<string, string>;
  finishedAt: string | null;
  /** Last start or progress. Orders "my plans" and picks the plan shown in Today. */
  touchedAt: string;
};

type PlansState = {
  /** Plans the reader has started, by plan id. Several can run at once. */
  progress: Record<string, PlanProgress>;
};
```

Actions:
- `start(planId)`: creates a fresh entry. Starting a finished plan again restarts it.
- `leave(planId)`: removes the entry. There's no "abandoned" state and no guilt copy.
- `recordChapterFinished(chapterKey)`: for each started, unfinished plan that contains this chapter and hasn't counted it yet, set `done[key] = now` and `touchedAt`. Once every chapter is done, set `finishedAt`.

**Why progress has its own record instead of reading the existing read masks:** the masks have no dates, and they include reading done before the plan started. Someone who read John last year would see the plan as finished on day one. Counting only chapters finished after `startedAt` fixes that. Keying by chapter (not by day number) also keeps progress valid if a plan's days are rearranged in a content update.

**When a chapter counts:** when every verse with text is read (`isChapterFinished`) and either the reader arrives on that chapter's end page (F6) or reads its last unread verse. The end-page path also counts a re-read of a chapter finished before the plan started. `markVerseRead` alone wouldn't, because it returns early for verses read before. Both calls are in [verse-feed.tsx](../../../src/features/read/verse-feed.tsx).

**Derived values — `src/features/plans/plan-progress.ts`** (pure functions, with type-only imports):
- `currentDay(plan, progress)`: the first day with an unfinished chapter, or `null` when the plan is finished. This is "today's reading" (self-paced).
- `completedDays(plan, progress)`: the number of days whose chapters are all done. Reading ahead counts.
- `nextChapter(plan, progress)`: the first unfinished chapter of the current day, where the "Lire" action will open.

## 5. Dependency: bundle John

`BookCode` is `"GEN"` only today ([book.ts](../../../src/features/bible/book.ts)). For the first plan to work:
- Change the `build:bible` script to `node scripts/build-bible.mjs GEN JHN` and run it.
- Add `JHN` to `BookCode` and `BOOK_LOADERS`.

Opening the Read feed on another book is UI work and stays out of this plan. `VerseFeed` already takes a `bookCode` prop.

## 6. Docs (same change)

- `docs/product/features.md`: add **F16 Reading plans (1.1)**. It covers the purpose, the schema summary, self-paced rules, when a chapter counts, the states (not started, in progress, finished, restarted), and analytics: `plan_started{id}`, `plan_day_completed{id,day}`, `plan_finished{id,days_elapsed}`, `plan_left{id,completed_days}`. Add it to the contents list and link it from the 1.1 roadmap line.
- **Open question** to record there: foundations and F14 put plans in **Oliva+**, but "Commencer par Jean" is for the new-believer persona. Should beginner plans be free? If some plans are paid, a per-plan `access: "free" | "plus"` field can be added later without breaking anything.
- Copy this plan to `docs/superpowers/plans/2026-12-01-reading-plans.md` and add rows for it and for `src/data/plans/plan-groups.json` in the `docs/README.md` map.

## Files

New: `src/features/plans/{types,catalog,plan-progress,plan-store}.ts`, `src/data/plans/plan-groups.json`, `scripts/validate-plans.mjs`, `src/data/bible/JHN.json` (generated).
Changed: `src/features/bible/book.ts`, `src/features/read/verse-feed.tsx` (one call), `package.json` (scripts), `docs/product/features.md`, `docs/README.md`.

## Verification

1. `npm run validate:plans` passes. Then break the file on purpose (set duration to 20, use `JHN.22`, add a duplicate id) and confirm each one fails with a clear message.
2. `npx tsc --noEmit` and `npx expo lint` are clean.
3. A scratch script in the scratchpad runs `plan-progress.ts` on the John plan (Node 22 with `--experimental-strip-types`) and checks: empty progress gives day 1; JHN.1 and JHN.3 done gives `currentDay` 2 and `completedDays` 2; all 21 done gives `null`.
4. In the iOS Simulator, temporarily call `planStore.start("start-with-john")`, read JHN 1 to its end page, and confirm `done["JHN.1"]` is set in the persisted `oliva.plans.v1` and survives a reload. Remove the temporary call afterwards.
