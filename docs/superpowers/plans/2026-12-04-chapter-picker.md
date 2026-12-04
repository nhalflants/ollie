# Chapter Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the `/books/[book]` placeholder with the chapter page. It shows the book's progress, a compact grid of chapter tiles with a gold check on finished chapters and the current chapter filled, a tap that jumps Lire to the chapter's first verse, and a long-press menu to mark a chapter read or unread.

**Architecture:**
- The books domain gets three things: a pure `finishedChapters` helper (sharing the length pre-filter with `isBookFinished`), a `markChapterUnread` store action, and a "go to chapter" action. That action sets the resume point and bumps a non-persisted counter.
- Lire keys its feed on that counter, so the feed remounts at the new resume point.
- The page is a feature view in `features/books`. Each tile is wrapped in an `@expo/ui` `ContextMenu`, with `ActionSheetIOS` as the fallback.

**Tech Stack:** Expo SDK 58, Expo Router, `@expo/ui` (swift-ui `Host`, `ContextMenu`, `Button`, `RNHostView`), React Native, expo-haptics, `node:test`.

**Spec:** `docs/superpowers/specs/2026-12-04-chapter-picker-design.md` (builds on `2026-12-03-book-picker-design.md`)

## Global Constraints

- Copy (exact):
  - `{n} / {total} chapitres lus`, the same at total / total.
  - Menu: «&nbsp;Marquer comme lu&nbsp;» / «&nbsp;Marquer comme non lu&nbsp;». The fallback sheet adds «&nbsp;Annuler&nbsp;».
  - Tile label: `Chapitre {n}`, then `, lu` and `, en cours de lecture` as they apply.
- Finished = `isChapterFinished` in the version being read. Mark read = `bookStore.markChapterRead(ref, verseIds(version, ref))`. Mark unread = delete `read[ref]`. Likes and resume are untouched. No confirmation.
- Tiles: 5 per row, square, at least `layout.hitTarget`, `radius.md` with `borderCurve: "continuous"`, `bg.inset`. Gap `spacing.sm`. Number in `uiTitle` with tabular numerals.
  - Finished: a small `checkmark` (about 12 pt) in `accent.primary`, top-right.
  - Current: `text.primary` fill, number in `bg.app`.
- Tap: the current chapter only closes the sheet. Any other chapter calls `goToChapter`, then closes the sheet.
- The haptic on mark is `Haptics.selectionAsync()`.
- Imports follow `docs/engineering/architecture.md`. Tests cover pure files, import with `.ts`, and start with `/// <reference types="node" />`.
- Commits add only their task's files.

## Review Focus

1. **AELF Esther chapter 0:** it shows tile «&nbsp;0&nbsp;» first, and the progress total counts it (11). Pinned in Task 1 (`finishedChapters` with chapter 0) and Task 2 (labels).
2. **A chapter read only in the other version** (ids that aren't this version's): not finished, and «&nbsp;Marquer comme lu&nbsp;» is offered. Pinned in Task 1.
3. **Mark unread on a chapter that was never read:** nothing changes, and nothing throws. Pinned in Task 1 (`withoutChapter` returns the same object).
4. **Tapping the current chapter** must not reset Lire to verse 1. Checked on the Simulator in Task 3.
5. **The resume verse in another book:** no tile is current. Pinned in Task 2 (`currentChapterIn` returns null).

---

### Task 1: Books domain — finished chapters, unread, go to chapter

**Files:**
- Modify: `src/domains/books/utils.ts`, `src/domains/books/store.ts`, `src/domains/books/index.ts`
- Test: `src/domains/books/utils.test.ts`

**Interfaces:**
- Produces (from `@/domains/books`):
  - `finishedChapters(book: BookSummary, read: Record<string, string[]>, verseIdsOf: (ref: ChapterRef) => string[]): Set<number>`, the chapter numbers finished in this version.
  - `withoutChapter(read: Record<string, string[]>, ref: ChapterRef): Record<string, string[]>`, the same object when `ref` is absent.
  - `bookStore.markChapterUnread(ref: ChapterRef): void`
  - `bookStore.goToChapter(ref: ChapterRef, firstVerseId: string): void`, which sets `resume` to `${ref}.${firstVerseId}` and bumps the jump counter.
  - `useChapterJumps(): number`, the non-persisted counter, starting at 0.

- [ ] **Step 1: Failing tests** in `utils.test.ts`, reusing the `book` / `idsOf` helpers already there:
  - `finishedChapters lists the finished chapters, chapter 0 included`: Esther `[[0,1],[4,3]]`, read `{ "EST.0": ["1"], "EST.4": ["17"] }` → `new Set([0])`.
  - `finishedChapters counts only this version's verses`: ids `{"EST.4": ["17","17b","18"]}`. Read `["17","17a","17b"]` → empty set, and `verseIdsOf` is called once.
  - `withoutChapter removes one chapter and keeps the rest`: `{ "EST.4": ["1"], "GEN.1": ["1"] }` minus `EST.4` → `{ "GEN.1": ["1"] }`. An absent ref returns the same object (`assert.equal`).
- [ ] **Step 2: Run `npm test`.** Expected: FAIL (not exported).
- [ ] **Step 3: Implement.**
  - Extract the per-chapter test from `isBookFinished` into a private `chapterIsFinished(code, {chapter, verseCount}, read, verseIdsOf)`, used by both functions. `isBookFinished` keeps its early exit.
  - `withoutChapter` is pure.
  - In `store.ts`:
    - `markChapterUnread` calls `update` only when `withoutChapter` returns a new object.
    - `goToChapter` sets `resume` through `update`, then increments a module-level `jumps` and notifies the listeners.
    - `useChapterJumps` uses `useSyncExternalStore(subscribe, () => jumps)`.
  - Export the new names from `index.ts`.
- [ ] **Step 4: Run `npm test && npm run typecheck`.** Expected: PASS.
- [ ] **Step 5: Commit:** `feat(books): finished chapters, mark a chapter unread, go to a chapter`.

### Task 2: Feature helpers — chapter copy and current chapter

**Files:**
- Modify: `src/features/books/utils.ts`
- Test: `src/features/books/utils.test.ts`

**Interfaces:**
- Consumes: the type `BookCode` only. Under `node --test`, a runtime import of `@/domains/books` would load the store (expo-sqlite), so `currentChapterIn` parses the resume key itself: `"<CODE>.<n>.<id>"`.
- Produces:
  - `chapterProgressLabel(done: number, total: number): string`
  - `chapterTileLabel(chapter: number, finished: boolean, current: boolean): string`
  - `markActionLabel(finished: boolean): string`
  - `currentChapterIn(code: BookCode, resume: string | null): number | null`

- [ ] **Step 1: Failing tests:**
  - `chapterProgressLabel(12, 50)` → `"12 / 50 chapitres lus"`, and `(50, 50)` → `"50 / 50 chapitres lus"`.
  - `chapterTileLabel(3, true, true)` → `"Chapitre 3, lu, en cours de lecture"`, and `(0, false, false)` → `"Chapitre 0"`.
  - `markActionLabel(false)` → `"Marquer comme lu"`, and `(true)` → `"Marquer comme non lu"`.
  - `currentChapterIn("GEN", "GEN.5.3")` → `5`. With `"EXO.1.1"` → `null`. With `null` → `null`. With `"EST.0.1a"` for `"EST"` → `0`.
- [ ] **Step 2: Run `npm test`.** Expected: FAIL.
- [ ] **Step 3: Implement** in `utils.ts`.
- [ ] **Step 4: Run `npm test`.** Expected: PASS.
- [ ] **Step 5: Commit:** `feat(books): chapter page copy and current chapter`.

### Task 3: Lire jumps to a chosen chapter

**Files:**
- Modify: `src/features/read/components/bible-feed-view.tsx`

**Interfaces:**
- Consumes: `useChapterJumps` (Task 1).

- [ ] **Step 1:** `BibleFeedView` keys `BibleFeed` on `` `${version}:${jumps}` ``. Update its comment: a version switch or a chapter picked in the book picker remounts the session, which reopens on the resume verse.
- [ ] **Step 2: Temporary check.** In `BookChaptersView`, add a provisional button «&nbsp;Aller au chapitre 5&nbsp;» calling `bookStore.goToChapter("<code>.5", verseIds(version, ref)[0])`, then close the sheet with `router.dismissTo("/")`. If that doesn't close the sheet from inside the nested stack, try `router.dismissAll()` followed by `router.back()`, and write down which call works in the ledger.
- [ ] **Step 3: Simulator check.**
  - From Lire on Exode 1:7, open Genèse, then «&nbsp;Aller au chapitre 5&nbsp;». The sheet closes and Lire shows Genèse 5:1, with «&nbsp;Genèse 5&nbsp;» in the pill.
  - Pull to the previous chapter: Genèse 4 appears (the session is sound).
- [ ] **Step 4: Remove the temporary button.** Keep the close call in a `closeSheet()` helper inside `book-chapters-view.tsx` for Task 4.
- [ ] **Step 5: Run `npm run lint && npm run typecheck`.** Commit: `feat(read): reopen Lire on a chapter picked in the book picker`.

### Task 4: The chapter grid with long-press menu

**Files:**
- Create: `src/features/books/components/chapter-tile.tsx`
- Modify: `src/features/books/components/book-chapters-view.tsx`

**Interfaces:**
- Consumes: Task 1 (`bookList`, `verseIds`, `finishedChapters`, `bookStore.markChapterRead`, `markChapterUnread`, `goToChapter`, `useBookStore`), Task 2 (all four helpers), Task 3 (`closeSheet`).
- Produces:
  - `ChapterTile({ chapter, finished, current, onPress, onToggleRead })`
  - `BookChaptersView({ code })`, unchanged signature.

- [ ] **Step 1: `ChapterTile`.**
  - A `Pressable` square with the number centred and the check top-right when `finished`, styled per Global Constraints.
  - Accessibility: `accessibilityRole="button"`, label `chapterTileLabel(...)`, and `accessibilityActions=[{ name: "toggleRead", label: markActionLabel(finished) }]` with `onAccessibilityAction` calling `onToggleRead`.
  - Long-press menu: `<Host matchContents><ContextMenu><ContextMenu.Items><Button onPress={onToggleRead}>{markActionLabel(finished)}</Button></ContextMenu.Items><ContextMenu.Trigger><RNHostView>{tile}</RNHostView></ContextMenu.Trigger></ContextMenu></Host>`. Check the exact `Button` / `RNHostView` props against `node_modules/@expo/ui/build/swift-ui/*.d.ts`.
- [ ] **Step 2: `BookChaptersView`.**
  - Above the grid, `chapterProgressLabel(done, total)` and `ProgressBar` (value `done / total`, same label).
  - A `ScrollView` (`contentInsetAdjustmentBehavior="automatic"`, the screen's first child) with a wrapping row of tiles. The tile width is `(width − 2·screenMargin − 4·gap) / 5`, measured with `onLayout`.
  - Data: `book` is found in `bookList(version)` by code, `finished = finishedChapters(book, read, (ref) => verseIds(version, ref))` memoised on `[book, read, version]`, and `current = currentChapterIn(code, resume)`.
  - Tap: when `chapter === current`, `closeSheet()`. Otherwise `bookStore.goToChapter(ref, verseIds(version, ref)[0])`, then `closeSheet()`.
  - Toggle: when finished, `markChapterUnread(ref)`. Otherwise `markChapterRead(ref, verseIds(version, ref))`. Then `Haptics.selectionAsync()`.
  - An unknown code keeps the title «&nbsp;Livre&nbsp;» and an empty body.
- [ ] **Step 3: Simulator check, context menu.**
  - Open Psaumes (150 tiles): it should open in under half a second with no visible jank while scrolling.
  - Long-press a tile: the menu lifts it, and «&nbsp;Marquer comme lu&nbsp;» checks it and moves the count to «&nbsp;1 / 150&nbsp;». Long-press again for «&nbsp;Marquer comme non lu&nbsp;».
  - A tap still jumps.
  - **If it's slow, or the tile can't render or press inside the trigger:** replace the `Host`/`ContextMenu` wrapper with `onLongPress` → `ActionSheetIOS.showActionSheetWithOptions({ options: [markActionLabel(finished), "Annuler"], cancelButtonIndex: 1 }, i => i === 0 && onToggleRead())`. Record the switch as a ruling and in the spec's Decided section.
- [ ] **Step 4: Simulator check, the rest.**
  - The current chapter is filled. A tap on it closes the sheet, and Lire stays on its verse.
  - Genèse 5 jumps to 5:1.
  - The book list's check appears once every chapter is marked: mark all 4 chapters of Ruth.
  - Dark mode: the current tile inverts, and the check is visible.
  - Before finishing, mark Ruth's chapters unread so your data is back as it was.
- [ ] **Step 5: Run `npm run lint && npm run typecheck && npm test`.** Commit: `feat(books): chapter grid with progress, quiet checks and a mark-as-read menu`.

### Task 5: Docs

**Files:**
- Modify: `docs/product/features.md` (F7 Behaviour and status, F3 pill row), `docs/README.md` (two rows: this spec and this plan), `docs/superpowers/specs/2026-12-04-chapter-picker-design.md` (status `approved 2026-12-04, built`, plus any ruling from Tasks 3 and 4)

- [ ] **Step 1:** F7 describes:
  - the chapter page as built: progress, grid, gold check, current tile, tap, long-press menu and VoiceOver action;
  - the jump to the first verse, and the current chapter only closing the sheet.

  It drops "Next: chapter grid…" and the resume prompt («&nbsp;Continue at verse 12&nbsp;»), which was decided against (option A). It ticks the "≤ 3 taps" acceptance criterion: pill → book → chapter. F3's pill row adds that picking a chapter reopens Lire there.
- [ ] **Step 2: Run `npm run lint`.** Commit: `docs(books): chapter page in F7, F3 and the docs index`.
