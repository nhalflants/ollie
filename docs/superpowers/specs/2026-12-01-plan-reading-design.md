---
title: Plan reading — one verse feed, two entry points
status: built 2026-12-01
updated: 2026-12-05
read-when: Before changing the verse feed, the plan reading path, the day-complete page, or how reading counts toward plans.
related:
  - docs/product/features.md # F3 Read, F6 Chapter end, F16 Reading plans
  - docs/brand/foundations.md # §3 commitment 3 changes
  - docs/brand/design-system.md # §7.8 end page
  - docs/superpowers/specs/2026-12-01-reading-plan-screens-design.md
---

# Plan reading: one verse feed, two entry points

*Design from the 2026-12-01 brainstorm.*

## Context

The verse feed (`src/features/read/components/verse-feed-view.tsx`) has one entry point, the Lire tab.
Reading plans (F16) have screens, but « Continuer la lecture » isn't wired up, so plans have no reading
path of their own. Two problems with the current code:

1. **Free reading counts toward plans.** The feed calls `planStore.recordChapterFinished` for every active
   plan that contains the chapter (`verse-feed-view.tsx`, before this change),
   and the plan rule reads the shared `bookStore.read` record. Reading half a chapter in Lire and half in a plan "finishes" it.
2. **The feed mixes concerns.** Paging and chrome, chapter order (`neighborChapter`, one book), effects
   (resume point, marking verses read, plan progress) and the end slot (`ChapterEndSlide`) all live in one component.

**Intended outcome:** one shared feed. Lire is free browsing, with no end page and no effect on plans.
The plan path reads day *d*'s chapters, tracks progress that belongs only to that plan, and ends on a
day-complete celebration (the current chapter-end page, renamed and moved).

## Decisions (made by the user)

- **No end page in Lire.** Past a chapter's last verse, a firm pull plays «&nbsp;On continue avec&nbsp;» → the next chapter.
  The celebration belongs only to plans. This changes foundations §3 (commitment 3, "Every chapter has an end", and the
  Closure row in the psychology table) and F6.
- **After day *d*:** full-width primary «&nbsp;Terminé&nbsp;» closes the plan reading and returns to where it was opened. A full-width secondary
  «&nbsp;Continuer la lecture&nbsp;» continues for readers who want to read ahead.
- **Final day:** the same screen and celebration, with plan-finished copy and the plan's fully grown Oliva.
- **Structure: approach A.** A mode-agnostic `VerseFeed` driven by a *reading session*.
- **Plans track chapters, not verses.** Arriving on the day-complete slide marks every chapter of day *d* as done for that
  plan. A plan stores only its `done` chapters (plus its own resume point).
- **One way: plan → Bible.** Completing a plan day also marks its chapters finished in the main Bible record (`bookStore.read`).
  Free reading never changes a plan's `done`.
- **Lire keeps per-verse tracking.** A chapter is finished in the Bible record when every verse with text has stayed on
  screen 1.5 s (unchanged F3 rule). The future books-and-chapters view (F7) reads one yes/no per chapter from it.
- **The active plan card's «&nbsp;Continuer&nbsp;»** (Today and Découvrir) opens plan reading directly. Tapping the card itself
  still opens the plan sheet.

## Verse-range extension (2026-12-04)

The implemented [verse-range design](2026-12-04-plan-verse-ranges-design.md) supersedes chapter-only assumptions below. Sessions now expose `passages: ReadingPassage[]`, each a chapter string or `{ chapter, from, to }` with inclusive string verse IDs. The feed loads and exposes only selected verses. Resume must fall within the selection; range-aware labels include the bounds. Plan completion keys are assignments, retaining existing chapter keys while adding distinct range keys. Arriving on the end page marks only assigned verses read in the Bible record, never the rest of a partial chapter. The prompt says « dans cette lecture ». Lire still supplies whole chapters.

## Day-complete presentation (2026-12-05)

The slide shows a static happy Oliva (`oliva-happy-2`), with no surrounding ring. *(Changed 2026-12-05: was the celebration sprite.)* The plan title is followed by «&nbsp;La lecture du jour est terminée&nbsp;» (or «&nbsp;Plan terminé&nbsp;» on the final day). The reflection question is plain text, with no glass card. The teaser and full-width primary «&nbsp;Terminé&nbsp;» and secondary «&nbsp;Continuer la lecture&nbsp;» buttons sit at the bottom of the slide; the secondary button is absent on the final day. Oliva and the title are in place as the slide comes in; on arrival the prompt and actions fade in. Reduce Motion uses opacity only. The once-per-session fade and haptic rules remain.

## Approaches considered

| | Approach | Trade-off | |
|---|---|---|---|
| **A** | `VerseFeed` + a session object (chapters, start, effects, optional end slide) built by `useBibleSession` / `usePlanDaySession` | More refactoring now. The feed can't reach plan state, and cross-book reading comes for free | **Picked** |
| B | One feed with `mode: bible \| plan` and branches inside | Smallest diff, but plan logic stays in the feed and every new entry point (VOTD detour, search) adds a branch | |
| C | Two feeds sharing slides and hooks | Pager, title card and pull gestures get duplicated and drift | |

## Rules (my proposals, accepted in the conversation)

- **Isolation goes one way.** Lire never touches `planStore`. Plan reading also marks verses in `bookStore.read` as they
  settle (1.5 s), so reading days and the main progress measure count all reading.
- **A day counts only for the plan being read,** even if another active plan contains the same chapters.
- **Separate resume points.** Plan reading never moves `bookStore.resume`. Each plan keeps its own `resume`.
- **Inside a day:** a firm pull moves between the day's chapters with the usual title card. A normal swipe past the day's last
  verse lands on the day-complete slide. A firm pull back on the first verse of the day's first chapter bounces.

## Design

### Reading session (features/read)

```ts
// src/features/read/components/verse-feed.tsx
export type ReadingSession = {
  /** In reading order. Lire: every bundled chapter (GEN.1 … GEN.50, JHN.1 … JHN.21). Plan: day d's chapters. */
  chapters: ChapterRef[];
  /** Where the feed opens. */
  start: { chapter: number /* index in chapters */; verse: number };
  /** A verse slide has settled: resume point. */
  onSettle(verseKey: string): void;
  /** A verse stayed settled READ_DWELL_MS. */
  onVerseRead(ref: ChapterRef, verse: number): void;
  /** Slide shown after the last verse of the last chapter. Omitted in Lire. */
  end?: (p: { active: boolean; height: number; readingTop: number; readingBottom: number }) => ReactNode;
};

export function VerseFeed(props: {
  session: ReadingSession;
  /** Space under the reading area: tab bar clearance in Lire, safe area only in the plan modal. */
  bottomClearance: number;
  /** Plan reading: space for the native close button over the top bar. */
  headerRightClearance?: number;
}): JSX.Element;
```

- `VerseFeed` is today's `VerseFeedView` with the effects and end slide removed. It still owns paging, chrome, title card,
  reveal, likes and scrubbing. Chapter changes move through `session.chapters` by index, and the book comes from each ref,
  so the title card reads «&nbsp;On continue avec Jean 1&nbsp;» across books.
- Feed composition: `[v1] … [vN]`, plus `[end]` only on the session's last chapter when `session.end` is set.
- `releaseIntent`: in Lire, "forward" now fires on the last *verse* (there's no end item). When there's an end item, the
  normal swipe reaches it and a firm pull on it does nothing.
- `VerseFeedView` becomes `BibleFeedView` (`features/read/components/bible-feed-view.tsx`), about 10 lines:
  `useBibleSession()` + `<VerseFeed bottomClearance={TAB_BAR_CLEARANCE} />`. The `(tabs)/index.tsx` route renders it.
- `useBibleSession()` (`features/read/hooks/use-bible-session.ts`): chapters from a new `bibleChapters()` in `domains/books`,
  start from `bookStore.resume`, `onSettle → bookStore.setResume`, `onVerseRead → bookStore.markVerseRead`. No `end`.

### Plan reading (features/plan)

- **Route** `/plan/[id]/read` as a `fullScreenModal` in the root stack (no tab bar). `src/app/plan/[id].tsx` moves to
  `src/app/plan/[id]/index.tsx`, and `_layout.tsx` screen names are updated to match. « Continuer la lecture » on the plan
  sheet pushes it. «&nbsp;Terminé&nbsp;» calls `router.back()`.
- `PlanReadingView` (`features/plan/components/plan-reading-view.tsx`) imports `VerseFeed` from `@/features/read/components/verse-feed`.
  A feature importing another feature already has a precedent (Today → discover's `ActivePlanCard`). Note it in architecture.md.
- `usePlanDaySession(planId)` (`features/plan/hooks/use-plan-day-session.ts`):
  - `day = currentDay(plan, progress)` at open, then held in state. `chapters = plan.days[day - 1]`.
  - `start`: the plan's `resume` if it is in today's chapters, otherwise `nextChapter(plan, progress)`, verse 1.
  - `onSettle → planStore.setResume(planId, key)`. `onVerseRead → bookStore.markVerseRead` only.
  - `end` renders `DayCompleteSlide`. When it becomes active (first arrival): `planStore.completeDay(planId, day)` and
    `bookStore.markChapterRead(ref, verses)` for each of the day's chapters.
  - `onReadAhead` sets `day` to the new `currentDay` (now *d*+1) and remounts the feed for it (keyed by day).
- **`DayCompleteSlide`** (`features/plan/components/day-complete-slide.tsx`) is moved from `chapter-end-slide.tsx`. Its current presentation is described in the 2026-12-05 section above.
  Props: `{ planTitle, finished, next: string | null, onArrive, onDone, onReadAhead, active, played, onPlayed, sheet, height, readingTop, readingBottom }`.
  Final day: status «&nbsp;Plan terminé&nbsp;», grown `PlantGrowth` (the plan's Oliva), no teaser or read-ahead button.
- `OLIVA_SIZE` moves to plan constants. *(The `useCelebrationSheet` preloading was removed with the sprite, 2026-12-05.)*

### Plan progress (domains/plans)

- `PlanProgress` gains `resume: string | null` (the plan's own last settled verse). No migration: the app isn't released
  yet. `start()` resets it. `done` keeps its shape (chapter → ISO time).
- `planStore.completeDay(planId, day)`: adds every chapter of `plan.days[day - 1]` missing from `done`, and sets `updatedAt` and
  `finishedAt` when the plan is complete. The pure part is `completeDay(plan, entry, day, now)` in `plans/utils.ts`, which is tested
  (idempotent, no-op on a finished plan, sets `finishedAt` on the last day).
- `planStore.recordChapterFinished` (global, every plan) is **removed**. `planStore.setResume(planId, key)` is added.
- `bookStore.markChapterRead(chapterKey, verses)`: sets every verse with text to read. The pure part is `fullMask(verses)`
  in `domains/books/utils.ts`.
- `ActivePlanCard`: «&nbsp;Continuer&nbsp;» pushes `/plan/[id]/read`. The card press still opens the sheet.

## Files

- Change: `src/features/read/components/verse-feed-view.tsx` → `verse-feed.tsx` (core) + `bible-feed-view.tsx`;
  `src/features/read/utils.ts` (sequence-based `buildChapterFeed`, neighbours by index, `startPosition`, `releaseIntent`);
  `src/domains/plans/{types,store,utils,index}.ts`; `src/domains/books/{utils,index}.ts` (+ `bibleChapters` in repository);
  `src/app/_layout.tsx`; `src/app/(tabs)/index.tsx`; `src/features/plan/components/plan-view.tsx` (wire the button);
  `src/features/discover/components/active-plan-card.tsx` (Continuer → reading).
- Move/rename: `src/features/read/components/chapter-end-slide.tsx` → `src/features/plan/components/day-complete-slide.tsx`.
- New: `src/app/plan/[id]/read.tsx`, `src/features/plan/components/plan-reading-view.tsx`,
  `src/features/read/hooks/use-bible-session.ts`, `src/features/plan/hooks/use-plan-day-session.ts`.
- Tests: `src/domains/plans/utils.test.ts` (completeDay, plan start position), `src/domains/books` (fullMask), the read feature's helpers import `@/` aliases, so
  Node can't load them: the feed is checked with the type checker and the Simulator.
- Docs (same change): `brand/foundations.md` §3 + Closure row; `product/features.md` F2 (card Continuer → reading),
  F3 (gestures, composition, entry points),
  F6 (rewritten as the plan day-complete page or folded into F16), F16 (entry points, "When a chapter counts" → day completes on
  arrival, plan → Bible one way);
  `brand/design-system.md` §7.8 (ChapterEndScreen → day complete); `engineering/architecture.md` (layout, feature→feature import);
  `docs/README.md` (glossary "Chapter end", new spec row).

## Left to the builder

- Plan top bar (resolved 2026-12-04): use the same book/chapter and position pills as Lire, on one row. The chapter label has no picker chevron and cannot open chapter selection. An Expo Router native close button overlays the row at the right; the position pill reserves its hit target and a gap. The button remains available when the feed chrome is hidden. No «&nbsp;Jour d&nbsp;» label is added.
- Where the grown tree sits on the final-day screen (Oliva stays in the ring; the tree is not a character).
- Whether read-ahead remounts the feed behind a title card or cross-fades.

## Verification

- `npm test`, `npx tsc --noEmit`, `npx expo lint`, `npm run validate:plans`.
- Simulator (iOS):
  1. Lire: read John 1 to the end. No end page; a firm pull → «&nbsp;On continue avec Jean 2&nbsp;». Start « Commencer par Jean »: day 1 is still unread.
  2. Plan: Continuer la lecture → John 1 v1, no tab bar. Swipe quickly to the end → day-complete plays once with haptic;
     «&nbsp;Terminé&nbsp;» returns to the sheet showing day 2, and John 1 shows as finished in the Bible record.
     From Today, the card's «&nbsp;Continuer&nbsp;» opens the reading directly and «&nbsp;Terminé&nbsp;» returns to Today.
  3. «&nbsp;Continuer la lecture&nbsp;» opens day 2; Lire's resume point hasn't moved.
  4. Leave the plan mid-chapter and reopen: resumes on the plan's own verse.
  5. Reduce Motion on: fades only, Oliva on her last frame.
