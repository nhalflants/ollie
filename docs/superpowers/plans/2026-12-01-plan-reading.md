---
title: Plan reading — one verse feed, two entry points (implementation plan)
status: built 2026-12-01
updated: 2026-12-01
read-when: Before building or reviewing the shared verse feed, plan reading or the day-complete page.
related:
  - docs/superpowers/specs/2026-12-01-plan-reading-design.md # the spec
  - docs/product/features.md # F2, F3, F6, F16
---

# Plan reading Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** One verse feed shared by Lire (free reading, no end page, no effect on plans) and plan reading (day *d*'s chapters, ending on a day-complete celebration that completes the day).

**Architecture:** `VerseFeed` (features/read) is mode-agnostic and takes a `ReadingSession`: the chapters in order, where to start, two effect callbacks and an optional end slide. `useBibleSession` builds Lire's session from `bookStore`. `usePlanDaySession` builds a plan's session from `planStore`. Plan progress is per chapter and is completed when the reader arrives on the day-complete slide. It writes one way into the Bible record.

**Tech Stack:** Expo SDK 58, Expo Router (native Stack, NativeTabs), React Native, Reanimated, TypeScript, `node --test --experimental-strip-types` (Node 22).

**Spec:** `docs/superpowers/specs/2026-12-01-plan-reading-design.md`

## Global Constraints

- **Lire never imports or calls `planStore`.** Only `features/plan` writes plan progress.
- **One way: plan → Bible.** Completing a plan day marks its chapters read in `bookStore.read`. Nothing in `bookStore` ever changes `planStore`.
- **Plan reading never calls `bookStore.setResume`.** Each plan has its own `resume`.
- **No migrations:** pre-release. Reshape `PlanProgress` directly and keep the `oliva.plans.v1` key.
- **Imports flow** `app → features → domains / components → theme`. Outside a domain, import `@/domains/books` / `@/domains/plans`, never their files. Inside a domain, use relative imports with the `.ts` extension wherever a file is loaded by `npm test`.
- **Semantic tokens only** (`useColors()`, `spacing`, `radius`). Never hard-code a color.
- **Exact copy** (French, *tu*, never "en retard", "rattraper", "manqué"):
  - day-complete eyebrow «&nbsp;Jour {d} terminé&nbsp;»; final day «&nbsp;Plan terminé&nbsp;»
  - teaser «&nbsp;À suivre · Jour {n} : {dayChapters}&nbsp;» (e.g. «&nbsp;À suivre · Jour 2 : Jean 2&nbsp;»)
  - primary button «&nbsp;Terminé&nbsp;»; secondary link «&nbsp;Lire le jour suivant&nbsp;»
  - the prompt card stays as is: «&nbsp;Prends le temps de respirer.&nbsp;» / «&nbsp;Qu’est-ce qui t’a marqué dans ce chapitre ?&nbsp;»
  - top-bar close button VoiceOver label «&nbsp;Fermer&nbsp;»
- Before calling any task done, run `npx tsc --noEmit`, `npx expo lint` and `npm test` (AGENTS.md).
- **Uncommitted work:** `src/app/_layout.tsx` and `src/features/plan/components/plan-view.tsx` already have uncommitted user edits. Build on them and never revert them.

## Review Focus

1. **Swiping fast to the day's end.** Verses settled for less than 1.5 s must still complete the day on arrival. → Test in Task 2 (`completeDay` doesn't look at verse masks) and Simulator check in Task 4.
2. **Coming back to the slide.** Arriving on the day-complete slide twice, or swiping back and forth, must not replay the celebration or the haptic. The second `completeDay` call must change nothing, so Today's order (`updatedAt`) stays put. → `completeDay` idempotency test in Task 2.
3. **An old or foreign resume key** (a plan `resume` from another day, a missing `resume` on saved data, or a Lire `resume` of `null`) must open at a sensible place, never crash. → `planDayStart` tests in Task 2. `useBibleSession` falls back to `{ chapter: 0, verse: 1 }` (Task 3).
4. **Hidden tab bar after closing a plan.** The chrome store is global, so hiding chrome in the plan modal must not leave Lire's tab bar hidden. → `chromeStore.show()` on unmount, Task 4.
5. **The last chapter of the Bible in Lire** (JHN 21). A firm pull past the last verse must bounce: no title card, no crash. → `hasNext` false when `chapterIndex` is the last one, Task 3 Simulator check.

---

### Task 1: Books domain — chapter refs, full chapter mask, Bible order

**Files:**
- Modify: `src/domains/books/types.ts` (add `ChapterRef`)
- Modify: `src/domains/books/utils.ts` (switch the import to `./types.ts`; add helpers)
- Modify: `src/domains/books/repository.ts` (add `bibleChapters`)
- Modify: `src/domains/books/store.ts` (add `markChapterRead`)
- Modify: `src/domains/books/index.ts`
- Modify: `src/domains/plans/types.ts` (re-use `ChapterRef` from books)
- Test: `src/domains/books/utils.test.ts` (new)

**Interfaces:**
- Produces:
  - `type ChapterRef = \`${BookCode}.${number}\`` exported from `@/domains/books`. `@/domains/plans` keeps re-exporting it, so existing imports still work.
  - `parseChapterRef(ref: string): { book: BookCode; chapter: number } | null`
  - `fullMask(verses: string[]): string`: `"1"` for each verse with text, `"0"` for each empty verse.
  - `bibleChapters(): ChapterRef[]`: every chapter of every bundled book, in `BOOK_CODES` order (GEN.1 … GEN.50, JHN.1 … JHN.21).
  - `bookStore.markChapterRead(chapterKey: string, verses: string[]): void`: does nothing if `isChapterFinished` is already true, otherwise sets `read[chapterKey] = fullMask(verses)`.

- [ ] **Step 1: Write the failing tests** in `src/domains/books/utils.test.ts` (header `/// <reference types="node" />`, import `./utils.ts`):

```ts
test("fullMask marks verses with text and skips empty ones", () => {
  assert.equal(fullMask(["a", "", "b"]), "101");
});
test("a full mask finishes the chapter", () => {
  const verses = ["a", "", "b"];
  assert.equal(isChapterFinished(fullMask(verses), verses), true);
});
test("parseChapterRef reads a bundled book's chapter", () => {
  assert.deepEqual(parseChapterRef("JHN.3"), { book: "JHN", chapter: 3 });
});
test("parseChapterRef rejects unknown books and malformed refs", () => {
  assert.equal(parseChapterRef("XYZ.1"), null);
  assert.equal(parseChapterRef("JHN"), null);
  assert.equal(parseChapterRef("JHN.0"), null);
});
```

- [ ] **Step 2: Run `npm test`.** Expected: FAIL (`fullMask` / `parseChapterRef` not exported).
- [ ] **Step 3: Implement.** Move `ChapterRef` into `books/types.ts`. `plans/types.ts` does `import type { ChapterRef } from "@/domains/books"` and re-exports it. Change `books/utils.ts`'s import to `"./types.ts"` so Node can load it. Add the three helpers, `bibleChapters` (uses `getBook(code).chapters.length`) and `markChapterRead`. Export the new names from `books/index.ts`.
- [ ] **Step 4: Run `npm test && npx tsc --noEmit && npx expo lint`.** Expected: all pass.
- [ ] **Step 5: Commit** `feat(books): chapter refs, full chapter mask, Bible chapter order`.

---

### Task 2: Plans domain — complete a day, own resume point; Lire stops counting

**Files:**
- Modify: `src/domains/plans/types.ts` (`PlanProgress.resume`)
- Modify: `src/domains/plans/utils.ts` (`completeDay`, `planDayStart`)
- Modify: `src/domains/plans/store.ts` (remove `recordChapterFinished`, add `completeDay`, `setResume`, reset `resume` in `start`)
- Modify: `src/domains/plans/index.ts`
- Modify: `src/features/read/components/verse-feed-view.tsx` (delete the two `planStore.recordChapterFinished` calls, the `chapterFinished` helper and the `planStore` import)
- Test: `src/domains/plans/utils.test.ts`

**Interfaces:**
- Consumes: `ChapterRef` (Task 1).
- Produces:
  - `PlanProgress.resume: string | null`, the plan's last settled verse key (`"JHN.3.5"`). Saved data without it is read as `null`.
  - `completeDay(plan: ReadingPlan, entry: PlanProgress, day: number, now: string): PlanProgress` (pure). It adds every chapter of `plan.days[day - 1]` missing from `done`, with time `now`, and sets `updatedAt = now`. It sets `finishedAt = now` when `isPlanComplete`. It returns **the same object** when nothing changes: day out of range, `finishedAt` already set, or every chapter already done.
  - `planDayStart(plan: ReadingPlan, progress: PlanProgress, day: number): { chapter: number; verse: number }` (pure; `chapter` is an index into `plan.days[day - 1]`). If `resume` is in one of the day's chapters, it returns that chapter and verse. Otherwise it returns the first chapter of the day not in `done`, verse 1. Otherwise `{ chapter: 0, verse: 1 }`. Parse `resume` with `split(".")` so the file keeps type-only imports.
  - `planStore.completeDay(planId: string, day: number): void` calls the pure function and calls `update` only when the result is a new object.
  - `planStore.setResume(planId: string, verseKey: string): void` is a no-op when unchanged and **does not** touch `updatedAt`.

- [ ] **Step 1: Write the failing tests.** Add `resume: null` to the `doneThrough` helper. Add a two-day plan helper `const twoDay = { ...makePlan("t", 2), days: [["JHN.1", "JHN.2"], ["JHN.3"]] as ChapterRef[][] }`. Then:

```ts
describe("completeDay", () => {
  test("adds every chapter of the day, even if none was read verse by verse", () => {
    const next = completeDay(twoDay, doneThrough(0), 1, "T1");
    assert.deepEqual(next.done, { "JHN.1": "T1", "JHN.2": "T1" });
    assert.equal(next.updatedAt, "T1");
    assert.equal(next.finishedAt, null);
  });
  test("arriving again changes nothing (same object)", () => {
    const once = completeDay(twoDay, doneThrough(0), 1, "T1");
    assert.equal(completeDay(twoDay, once, 1, "T2"), once);
  });
  test("the last remaining day finishes the plan", () => {
    const once = completeDay(twoDay, doneThrough(0), 1, "T1");
    assert.equal(completeDay(twoDay, once, 2, "T2").finishedAt, "T2");
  });
  test("a finished plan or a day out of range is left as is", () => {
    const finished = doneThrough(21, { finishedAt: T0 });
    assert.equal(completeDay(plan, finished, 21, "T1"), finished);
    const entry = doneThrough(0);
    assert.equal(completeDay(plan, entry, 0, "T1"), entry);
    assert.equal(completeDay(plan, entry, 22, "T1"), entry);
  });
});

describe("planDayStart", () => {
  test("resumes on the plan's own verse when it is in today's chapters", () => {
    assert.deepEqual(planDayStart(twoDay, doneThrough(0, { resume: "JHN.2.7" }), 1), { chapter: 1, verse: 7 });
  });
  test("ignores a resume point from another day", () => {
    assert.deepEqual(planDayStart(twoDay, doneThrough(0, { resume: "JHN.3.4" }), 1), { chapter: 0, verse: 1 });
  });
  test("opens on the day's first unfinished chapter", () => {
    const entry = { ...doneThrough(0), done: { "JHN.1": T0 } };
    assert.deepEqual(planDayStart(twoDay, entry, 1), { chapter: 1, verse: 1 });
  });
  test("missing resume opens on verse 1", () => {
    const legacy = { ...doneThrough(0) } as Partial<PlanProgress>;
    delete legacy.resume;
    assert.deepEqual(planDayStart(twoDay, legacy as PlanProgress, 2), { chapter: 0, verse: 1 });
  });
});
```

- [ ] **Step 2: Run `npm test`.** Expected: FAIL (`completeDay`, `planDayStart` not exported).
- [ ] **Step 3: Implement** the types, the two pure functions, the store methods and the exports. Delete `recordChapterFinished` and its callers in `verse-feed-view.tsx`. From this commit on, Lire no longer counts toward plans.
- [ ] **Step 4: Run `npm test && npx tsc --noEmit && npx expo lint`.** Expected: all pass.
- [ ] **Step 5: Commit** `feat(plans): complete a plan day, plan resume point; Lire no longer counts toward plans`.

---

### Task 3: Shared `VerseFeed` driven by a reading session; Lire without an end page

**Files:**
- Create: `src/features/read/components/verse-feed.tsx` (`VerseFeed`, `ReadingSession`), built from `verse-feed-view.tsx`
- Create: `src/features/read/components/bible-feed-view.tsx`
- Create: `src/features/read/hooks/use-bible-session.ts`
- Delete: `src/features/read/components/verse-feed-view.tsx`
- Modify: `src/features/read/utils.ts`
- Modify: `src/features/read/components/top-bar.tsx` (optional close button)
- Modify: `src/app/(tabs)/index.tsx` (render `BibleFeedView`)

**Interfaces:**
- Consumes: `ChapterRef`, `parseChapterRef`, `parseRefKey`, `bibleChapters`, `bookStore` (Task 1).
- Produces:

```ts
export type EndSlideProps = { active: boolean; height: number; readingTop: number; readingBottom: number };
export type ReadingSession = {
  chapters: ChapterRef[];
  start: { chapter: number; verse: number }; // chapter: index into chapters
  onSettle(verseKey: string): void;
  onVerseRead(ref: ChapterRef, verse: number): void;
  end?: (p: EndSlideProps) => ReactNode;
};
export function VerseFeed(props: { session: ReadingSession; bottomClearance: number; onClose?: () => void }): JSX.Element;
```

  - `read/utils.ts`: `ChapterEndItem` becomes `EndItem` (`type: "end"`, key `"{chapterKey}.end"`). The new `buildChapterFeed(book: Book, chapter: number, withEnd: boolean): ChapterFeed` appends the end item only when `withEnd` is true. `startPosition(feed: ChapterFeed, verse: number): number` returns the slide index for `verse`, or the next verse with text, or `lastVerseIndex(feed)`. Remove `neighborChapter`, because the feed now steps through `session.chapters` by index. `lastVerseIndex` must return the last *verse* index whether or not there's an end item. `releaseIntent` keeps its signature.
  - `TopBar` gains `onClose?: () => void`. When set, a `Pill` with `SymbolView name="xmark"` (`accessibilityRole="button"`, `accessibilityLabel="Fermer"`) renders after the position pill, on the right.

- [ ] **Step 1: Write `read/utils.ts` changes** (signatures above). This file imports `@/` aliases, so `npm test` can't load it. Its checks are the type checker plus the Simulator in Step 5.
- [ ] **Step 2: Build `VerseFeed` from `verse-feed-view.tsx`:**
  - `position` holds `{ chapter: index, index: slide }`. The book for each chapter comes from `parseChapterRef(session.chapters[chapter])` + `getBook`.
  - The feed is `buildChapterFeed(book, n, session.end !== undefined && chapter === session.chapters.length - 1)`. The list `key` is the chapter ref.
  - Settle on a verse: `session.onSettle(item.key)`. After `READ_DWELL_MS`: `session.onVerseRead(ref, item.verse)`. Settle on the end item does nothing. Keep `session` in a ref (`sessionRef.current = session` each render) so the settle effect's dependencies stay `[index, feed]`.
  - `releaseIntent`: `hasPrev = index === 0 && chapter > 0`. `hasNext = !hasEnd && index === lastVerseIndex(feed) && chapter < session.chapters.length - 1`.
  - Title card title: `${targetBook.name} ${targetChapter}`, so the end of Genesis reads «&nbsp;On continue avec Jean 1&nbsp;».
  - `readingBottom = insets.bottom + bottomClearance`. The end item renders `session.end({ active, height, readingTop, readingBottom })`. `onEnd` (top bar stays visible, no thread or rail) is true for the end item.
  - Remove `ChapterEndSlide`, `useCelebrationSheet` and the `played` set from the feed.
- [ ] **Step 3: `useBibleSession(): ReadingSession`.** `chapters = bibleChapters()` (memoised). `start` is computed once from `bookStore.get().resume` with `parseRefKey`: the index of `"{book}.{chapter}"` in `chapters` plus that verse, otherwise `{ chapter: 0, verse: 1 }`. `onSettle = bookStore.setResume`. `onVerseRead = (ref, v) => bookStore.markVerseRead(ref, v)`. No `end`. `BibleFeedView` renders `<VerseFeed session={useBibleSession()} bottomClearance={TAB_BAR_CLEARANCE} />`. `(tabs)/index.tsx` renders `<BibleFeedView />`, with no `bookCode` prop.
- [ ] **Step 4: Run `npx tsc --noEmit && npx expo lint && npm test`.** Expected: all pass. `chapter-end-slide.tsx` is unused until Task 4.
- [ ] **Step 5: Simulator (iOS).** The verse after Genesis 1:31 is not an end page. A light pull bounces. A firm pull plays «&nbsp;On continue avec Genèse 2&nbsp;». A firm pull past Genèse 50's last verse plays «&nbsp;On continue avec Jean 1&nbsp;». A firm pull past Jean 21's last verse bounces. Kill and relaunch: the feed opens on the last settled verse. Start «&nbsp;Commencer par Jean&nbsp;», then read all of Jean 1 in Lire: the plan sheet still shows «&nbsp;Jour 1 sur 21&nbsp;».
- [ ] **Step 6: Commit** `refactor(read): session-driven VerseFeed; Lire reads across books without an end page`.

---

### Task 4: Plan reading — route, day session, day-complete slide

**Files:**
- Move: `src/features/read/components/chapter-end-slide.tsx` → `src/features/plan/components/day-complete-slide.tsx` (`git mv`, then edit)
- Create: `src/features/plan/constants.ts` (`OLIVA_SIZE = 120`, `TITLE_MAX_SCALE = 1.6`; remove `OLIVA_SIZE` from `read/constants.ts`)
- Create: `src/features/plan/hooks/use-plan-day-session.ts`
- Create: `src/features/plan/components/plan-reading-view.tsx`
- Move: `src/app/plan/[id].tsx` → `src/app/plan/[id]/index.tsx`
- Create: `src/app/plan/[id]/read.tsx`
- Modify: `src/app/_layout.tsx` (screen `plan/[id]/index` keeps the form-sheet options; add `plan/[id]/read` with `presentation: "fullScreenModal"` and `contentStyle` `bg.app`)
- Modify: `src/features/plan/components/plan-view.tsx` («&nbsp;Continuer la lecture&nbsp;» pushes the reading; delete the "not built yet" comment)
- Modify: `src/features/discover/components/active-plan-card.tsx` («&nbsp;Continuer&nbsp;» pushes the reading; the card press still opens the sheet)

**Interfaces:**
- Consumes: `VerseFeed`, `ReadingSession`, `EndSlideProps` (Task 3); `planStore.completeDay`, `planStore.setResume`, `planDayStart`, `currentDay`, `planStatus`, `dayChapters` (Task 2); `bookStore.markChapterRead`, `bookStore.markVerseRead`, `parseChapterRef`, `getBook` (Task 1).
- Produces:
  - `usePlanDaySession(planId: string): { plan: ReadingPlan; day: number; session: Omit<ReadingSession, "end">; arrive(): void; readAhead(): void } | null`. It returns `null` when the plan is missing or not active. Hooks still run unconditionally before that return.
    - `day` is state, initialised to `currentDay(plan, progress)`.
    - `session.chapters = plan.days[day - 1]`. `session.start = planDayStart(plan, progress, day)`, computed when `day` changes, not on every progress change.
    - `onSettle = (key) => planStore.setResume(planId, key)`. `onVerseRead = bookStore.markVerseRead` (never `setResume` on `bookStore`).
    - `arrive()`: `planStore.completeDay(planId, day)`, then `bookStore.markChapterRead(ref, getBook(book).chapters[chapter - 1])` for each ref of the day.
    - `readAhead()`: `setDay(currentDay(plan, planStore.get().progress[planId]))` when that isn't `null`.
  - `DayCompleteSlide` props: `{ planTitle: string; day: number; finished: boolean; next: string | null; onArrive: () => void; onDone: () => void; onReadAhead: () => void; active: boolean; played: boolean; onPlayed: () => void; sheet: ImageRef | null } & EndSlideProps-sized layout props (height, readingTop, readingBottom)`.
  - Route `/plan/[id]/read`, pushed with `router.push({ pathname: "/plan/[id]/read", params: { id } })`.

- [ ] **Step 1: `DayCompleteSlide`.** Keep the choreography, Reduce Motion handling, `played` rule and haptic exactly as in `chapter-end-slide.tsx`. Changes:
  - At the top of the arrival effect, once `active` is true, call `onArrive()` through a ref. It runs on *every* arrival, before the `played` check; `completeDay` is idempotent.
  - The eyebrow is «&nbsp;Jour {day} terminé&nbsp;», or «&nbsp;Plan terminé&nbsp;» when `finished`. The title (`displayL`) is `planTitle`.
  - When `finished`, a `PlanTree stage={5} size={64}` sits between the title block and the prompt card and fades in with the title.
  - The teaser «&nbsp;À suivre · {next}&nbsp;» shows when `next` is set.
  - The primary `Button` «&nbsp;Terminé&nbsp;» calls `onDone`. It is always shown, appears with the button fade, and is gated by `buttonLive`.
  - Under it, when `!finished`, a link «&nbsp;Lire le jour suivant&nbsp;» calls `onReadAhead`. Style it like Today's «&nbsp;N autres plans&nbsp;» link: `Pressable` `accessibilityRole="link"`, `uiCallout`, `text.secondary`, `hitSlop={spacing.md}`. It uses the same fade and `buttonLive` gate.
- [ ] **Step 2: `usePlanDaySession`** as specified in Interfaces.
- [ ] **Step 3: `PlanReadingView({ id })`.**
  - If `usePlanDaySession` returns `null`, call `router.back()` in an effect and render an empty `bg.app` view.
  - Otherwise render `<VerseFeed key={day} session={{ ...session, end }} bottomClearance={spacing.lg} onClose={router.back} />`.
  - Build `end` with `DayCompleteSlide` and these props:
    - `finished = planStatus(plan, progress) === "finished"`, read with `usePlanStore`.
    - `upcoming = currentDay(plan, progress)` and `next = !finished && upcoming !== null && upcoming !== day ? \`Jour ${upcoming} : ${dayChapters(plan.days[upcoming - 1], bookName)}\` : null`.
    - `onArrive = arrive`, `onDone = router.back`, `onReadAhead = readAhead`, `sheet = useCelebrationSheet(OLIVA_SIZE)`.
    - `played`: a `Set<number>` of days held in state.
  - `useEffect(() => () => chromeStore.show(), [])`.
  - Read-ahead remounts the feed through `key={day}`. There's no title card for it.
- [ ] **Step 4: Routes and entry points** (files above). `read.tsx` reads `id` with `useLocalSearchParams` and renders `PlanReadingView`.
- [ ] **Step 5: Run `npx tsc --noEmit && npx expo lint && npm test`.** Expected: all pass. `rg "ChapterEndSlide|chapter-end-slide|recordChapterFinished" src` returns nothing.
- [ ] **Step 6: Simulator (iOS).** Restart «&nbsp;Commencer par Jean&nbsp;» from the plan sheet (start it fresh if needed).
  1. «&nbsp;Continuer la lecture&nbsp;» → full screen, no tab bar, «&nbsp;Jean 1&nbsp;» with a close button.
  2. Swipe through quickly (< 1.5 s per verse) to the end. The ring draws, Oliva celebrates once, the haptic plays, and the slide reads «&nbsp;Jour 1 terminé&nbsp;», «&nbsp;À suivre · Jour 2 : Jean 2&nbsp;».
  3. Swipe back to the last verse and forward again: final state, no replay, no haptic.
  4. «&nbsp;Terminé&nbsp;» → the sheet shows «&nbsp;Jour 2 sur 21&nbsp;». Lire's resume point hasn't moved.
  5. Today card «&nbsp;Continuer&nbsp;» → reading opens directly on Jean 2. Leave mid-chapter with the close button, reopen: it resumes on that verse.
  6. Hide chrome with a tap, then close: Lire's tab bar is visible.
  7. Finish day 2 and tap «&nbsp;Lire le jour suivant&nbsp;»: Jean 3 opens.
  8. Turn Reduce Motion on: fades only, Oliva on her last frame.
- [ ] **Step 7: Commit** `feat(plans): plan reading with the day-complete page`.

---

### Task 5: Docs

**Files:**
- Modify: `docs/brand/foundations.md`:
  - Commitment 3 becomes «&nbsp;**Every reading has an end.** A plan day closes with a day-complete page: a pause, Oliva's small celebration, and no pressure to go on. In Lire, moving to the next chapter always takes a deliberate pull; nothing auto-advances.&nbsp;» Add *(Revised 2026-12-01: was "Every chapter has an end".)*
  - Commitment 2: "chapter-end pages" → "day-complete pages".
  - Closure row (§ psychology table): "Day-complete page (plans) + one-line «&nbsp;À suivre&nbsp;» teaser".
- Modify: `docs/product/features.md`:
  - F2 item 5: «&nbsp;Continuer&nbsp;» opens plan reading. Tapping the card opens the sheet.
  - F3: entry points add plan reading. In the gesture table, the "Swipe up on last verse" row becomes a firm pull → title card → the next chapter, across bundled books. The bounce at the last bundled chapter is noted. Drop `[chapter end]` from the composition. Update the implementation status.
  - F6: keep the ID, retitle it "Day complete (plans)" and rewrite it from the spec's day-complete section. Copy, behaviour, «&nbsp;Terminé&nbsp;» / «&nbsp;Lire le jour suivant&nbsp;», final day, arrival completes the day. Keep the acceptance criteria that still apply.
  - F16: entry points add `/plan/[id]/read`. Replace "When a chapter counts" with: a day completes when the reader arrives on its day-complete page in that plan's reading; it counts only for that plan; it marks the day's chapters read in the Bible record (one way); Lire never counts toward plans; each plan has its own resume point. Add `resume` to the Progress line.
- Modify: `docs/brand/design-system.md`: the "Chapter end" motion line (§8.2), the `oliva.celebrate` usage row and the haptics row now say "Day complete (plans)". Add the grown tree on the final day and the secondary link.
- Modify: `docs/engineering/architecture.md`:
  - Layout: `read/` holds the shared `VerseFeed` and `BibleFeedView`; `plan/` holds `PlanReadingView` and `DayCompleteSlide`.
  - Rules: a feature may import another feature's component when that feature owns it (plan → read's `VerseFeed`, today → discover's `ActivePlanCard`).
- Modify: `docs/README.md`: the glossary "Chapter end" becomes "Day complete" (features F6); the map row for `research/chapter-end/` notes it is now the day-complete page.
- Modify: `docs/superpowers/specs/2026-12-01-plan-reading-design.md` and this plan: `status: built 2026-12-01`.

- [ ] **Step 1: Make the edits above.** Update each doc's `updated:` front matter to 2026-12-01.
- [ ] **Step 2: Check.** `rg -n "Every chapter has an end|recordChapterFinished|ChapterEndScreen|until plan reading is built" docs` returns nothing that is still current.
- [ ] **Step 3: Commit** `docs: plan reading, day-complete page, Lire without an end page`.
