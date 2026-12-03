# Book Picker Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A tap on the book pill in Lire opens a form sheet with every book of the version being read, in two testament sections, searchable, with a check on finished books. A tap on a book pushes a placeholder chapter screen inside the sheet.

**Architecture:** A `src/app/books/` route group (its own Stack) is presented by the root stack as a `formSheet`. The list (`/books`) uses the native header search bar and a `SectionList`. The chapter screen (`/books/[book]`) is a placeholder. The book list and the "book finished" rule are pure code in `domains/books`. Search, sections and copy are pure code in `features/books/utils.ts`.

**Tech Stack:** Expo SDK 58, Expo Router (native Stack, `headerSearchBarOptions`, `Stack.Toolbar`), React Native `SectionList`, expo-sqlite (`bible.db`), `node:test`.

**Spec:** `docs/superpowers/specs/2026-12-03-book-picker-design.md`

## Global Constraints

- Copy (French, exact): sheet title «&nbsp;Livres&nbsp;». Sections «&nbsp;Ancien Testament&nbsp;», «&nbsp;Nouveau Testament&nbsp;». Search placeholder «&nbsp;Rechercher un livre&nbsp;». Counts «&nbsp;1 chapitre&nbsp;» / «&nbsp;{n} chapitres&nbsp;». No match: `Aucun livre ne correspond à « {query} ».` (narrow no-break spaces inside the guillemets, as elsewhere in the app). Chapter placeholder: «&nbsp;Le choix du chapitre arrive bientôt.&nbsp;» Pill hint «&nbsp;Choisir un livre&nbsp;». VoiceOver adds «&nbsp;lu&nbsp;» for a finished book and «&nbsp;en cours de lecture&nbsp;» for the current one.
- The list follows `bookStore.version`, in `bible.db` book order (`books.position`). Names, testament and chapter count come from that version. The chapter count is the number of chapter rows, so Esther in AELF counts its chapter 0.
- A book is finished when every chapter the version has is finished by `isChapterFinished`. Nothing new is stored.
- Tokens only: rows `uiBody` / `text.primary`, count `uiCallout` / `text.secondary` with tabular numerals, section headers `uiTitle`, current book name `accent.primary`, check `checkmark.circle.fill` in `state.success`, background `bg.sheet`, rows ≥ `layout.hitTarget`, hairline separators `border.hairline`.
- Sheet: `presentation: "formSheet"`, `sheetAllowedDetents: [1]`, `sheetGrabberVisible: false`, native close button (`Stack.Toolbar`, `xmark`, «&nbsp;Fermer&nbsp;»). Fallback `presentation: "modal"` only if Task 1's Simulator check fails.
- The pill opens the sheet in Lire only. In plan reading it is not pressable.
- Imports follow `docs/engineering/architecture.md`: app → features → domains. Tests cover pure files only, import with `.ts`, and start with `/// <reference types="node" />`.
- Commits add only the files of their task: the working tree holds unrelated daily-readings edits.

## Review Focus

1. **Esther in AELF starts at chapter 0:** it counts 11 chapters, and the finished check reads `EST.0`. Pinned in Task 2 (`bookList` fixture, `isBookFinished`).
2. **Verses read in the other version:** an AELF reader has `17a` in `read["EST.4"]`, and JND lacks it. The read list is long enough, but a JND id is missing, so the book is not finished. All JND ids plus extra ids means finished. Pinned in Task 2.
3. **The resume verse is in a book this version lacks** (`TOB.1.1` while reading JND): the list opens at the top, with no current book and no crash. Pinned in Task 3 (`bookLocation` returns null).
4. **Search with capitals, accents, spaces around or inside the query** («&nbsp;  GENESE &nbsp;», «&nbsp;1co&nbsp;», «&nbsp;cantique des&nbsp;»): it finds the book. A query that is only spaces shows the full list. Pinned in Task 3.
5. **A search matching one testament only** («&nbsp;corinthiens&nbsp;»): the empty section disappears instead of showing a bare header. Pinned in Task 3.

---

### Task 1: Sheet routes and the pill (Simulator spike)

This task settles the one open risk first: a nested stack and a header search bar inside a `formSheet`.

**Files:**
- Create: `src/app/books/_layout.tsx`, `src/app/books/index.tsx`, `src/app/books/[book].tsx`
- Modify: `src/app/_layout.tsx` (register `books`), `src/features/read/components/top-bar.tsx`, `src/features/read/components/verse-feed.tsx`, `src/features/read/components/bible-feed-view.tsx`

**Interfaces:**
- Produces: the routes `/books` and `/books/[book]` (`book` is a `BookCode`). `TopBar` prop `onChooseBook?: () => void`. `VerseFeed` prop `onChooseBook?: () => void`.

- [ ] **Step 1: Register the sheet.** In the root `Stack`, add `<Stack.Screen name="books" options={…}/>` with the sheet options from Global Constraints and `contentStyle.backgroundColor` = `bg.sheet`, as the `plan/[id]/index` screen does.
- [ ] **Step 2: Nested stack.** In `src/app/books/_layout.tsx`, a `Stack` with `headerShown: true`, `contentStyle` `bg.sheet`, `index` titled «&nbsp;Livres&nbsp;», and `[book]`.
- [ ] **Step 3: Temporary route bodies.** `index.tsx` sets `headerSearchBarOptions` (placeholder «&nbsp;Rechercher un livre&nbsp;», `hideWhenScrolling: false`, `onChangeText` logging the text). It also adds a close button (`Stack.Toolbar` placement right, as `CloseButton` in `plan-view.tsx`) and a `ScrollView` (`contentInsetAdjustmentBehavior="automatic"`) with a `Link href="/books/GEN"`. `[book].tsx` shows its `book` param. Tasks 4 and 5 replace these bodies.
- [ ] **Step 4: Wire the pill.** `TopBar` makes the book pill pressable only when `onChooseBook` is set, and passes the hint «&nbsp;Choisir un livre&nbsp;» only then. Remove the old no-op and the «&nbsp;bientôt disponible&nbsp;» hint. `VerseFeed` passes `onChooseBook` through. `BibleFeed` passes `() => router.push("/books")`. `PlanReadingView` passes nothing.
- [ ] **Step 5: Simulator check (iOS).** Run `npx expo start`, open Lire, then:
  - Tap the pill: the sheet appears at full height with the title «&nbsp;Livres&nbsp;», the search bar and the close button.
  - Type in the search bar: the text is logged.
  - Tap the link: `/books/GEN` is pushed inside the sheet with a back button. Swipe back works.
  - Close dismisses the sheet. In plan reading, the pill does nothing.

  **If the header, the search bar or the push does not render inside the `formSheet`,** switch the root option to `presentation: "modal"`, keep everything else, rerun the check, and note the switch in the spec's "Decided" section.
- [ ] **Step 6: Lint and typecheck.** Run `npm run lint && npm run typecheck`. Expected: no errors.
- [ ] **Step 7: Commit** the files above: `feat(books): open a books sheet from the Lire book pill`.

### Task 2: Books domain — the book list and the finished rule

**Files:**
- Modify: `src/domains/books/types.ts`, `src/domains/books/repository.ts`, `src/domains/books/utils.ts`, `src/domains/books/index.ts`
- Test: `src/domains/books/repository.test.ts`, `src/domains/books/utils.test.ts`

**Interfaces:**
- Produces (exported from `@/domains/books`):
  - `type Testament = "old" | "new"`
  - `type BookSummary = { code: BookCode; name: string; testament: Testament; chapters: { chapter: number; verseCount: number }[] }`
  - `bookList(version: VersionId): BookSummary[]`, in book order with chapters ascending, memoised per version.
  - `verseIds(version: VersionId, ref: ChapterRef): string[]`, verse ids in reading order (`"17"`, `"17a"`), `[]` when the version lacks the chapter.
  - `isBookFinished(book: BookSummary, read: Record<string, string[]>, verseIdsOf: (ref: ChapterRef) => string[]): boolean`

- [ ] **Step 1: Failing repository tests** in `repository.test.ts`, on the existing fixture:
  - `bookList lists books in order with their chapters`: `bookList("aelf")` maps to `[["GEN", "Genèse", "old", [{chapter:1, verseCount:1}]], ["EST", "Esther", "old", [{chapter:4, verseCount:3}]], ["DAN", …]]`. Add an `('aelf','EST',0,1)` chapter and its verse to the fixture, and assert Esther's chapters are `[0, 4]`.
  - `verseIds returns ids in reading order`: `verseIds("aelf", "EST.4")` → `["17", "17a", "17b"]`, and `verseIds("jnd", "EST.4")` → `[]`.
- [ ] **Step 2: Failing utils tests** in `utils.test.ts`, with a `book("EST", [[0, 1], [4, 3]])` helper and a `verseIdsOf` stub that records its calls:
  - `isBookFinished is true when every chapter is read`: read `{ "EST.0": ["1"], "EST.4": ["17", "17a", "17b"] }` gives `true`.
  - `isBookFinished is false when a chapter is missing or partly read`: missing `EST.0`, or `EST.4: ["17"]`, gives `false`.
  - `isBookFinished skips chapters whose read list is too short`: `EST.0` unread means `verseIdsOf` is called 0 times. A read list shorter than `verseCount` never loads ids.
  - `isBookFinished counts only this version's verses`: with ids `["17", "17b", "18"]` for a 3-verse chapter, read `["17", "17a", "17b"]` gives `false`. Read `["17", "17a", "17b", "18"]` gives `true`.
- [ ] **Step 3: Run `npm test`.** Expected: the new tests FAIL (not exported).
- [ ] **Step 4: Implement.** `bookList` uses one query joining `books` and `chapters` ordered by `position, chapter`, grouped in JS. `verseIds` selects `verse, suffix` only (no text). Wire both through the registered repository like `bookName`. `isBookFinished` returns `false` on the first chapter where `(read[ref]?.length ?? 0) < verseCount`, and otherwise checks `isChapterFinished(read[ref], verseIdsOf(ref))`. Export the new names from `index.ts`.
- [ ] **Step 5: Run `npm test && npm run typecheck`.** Expected: PASS.
- [ ] **Step 6: Commit:** `feat(books): list a version's books and tell when a book is finished`.

### Task 3: Feature helpers — search, sections, copy

**Files:**
- Create: `src/features/books/utils.ts`
- Test: `src/features/books/utils.test.ts`

**Interfaces:**
- Consumes: `BookSummary`, `Testament`, `BookCode` (Task 2).
- Produces:
  - `type BookSection = { testament: Testament; title: string; data: BookSummary[] }`
  - `normalizeBookQuery(text: string): string`: NFD, strip combining marks, `toLocaleLowerCase("fr")`, remove all whitespace.
  - `bookSections(books: BookSummary[], query: string): BookSection[]`: Old then New, keeping the input order and leaving out empty sections. A book matches when its normalised name contains the normalised query, and an empty normalised query matches everything.
  - `bookLocation(sections: BookSection[], code: BookCode | null): { sectionIndex: number; itemIndex: number } | null`
  - `chapterCountLabel(count: number): string`
  - `noMatchMessage(query: string): string`: the trimmed query inside the guillemets.

- [ ] **Step 1: Failing tests** with a small list (Genèse/old, Cantique des cantiques/old, Jean/new, 1 Corinthiens/new, 2 Corinthiens/new, 1 Jean/new):
  - `bookSections with no query lists both testaments in order`: the titles are `["Ancien Testament", "Nouveau Testament"]`, all codes are kept in order, and the query `"   "` gives the same result.
  - `search ignores case, accents and spaces`: `"  GENESE "` → `["GEN"]`. `"1co"` → `["1CO"]`. `"cantique des"` → `["SNG"]`. `"jean"` → `["JHN", "1JN"]`.
  - `a search matching one testament drops the other section`: `"corinthiens"` → one section, «&nbsp;Nouveau Testament&nbsp;».
  - `no match gives no sections`: `"xyz"` → `[]`. `noMatchMessage(" xyz ")` → `"Aucun livre ne correspond à « xyz »."` with U+202F inside the guillemets.
  - `bookLocation finds the current book or returns null`: `"1JN"` → `{ sectionIndex: 1, itemIndex: 3 }`. A code that isn't listed, or `null`, → `null`.
  - `chapterCountLabel`: `1` → `"1 chapitre"`, `50` → `"50 chapitres"`.
- [ ] **Step 2: Run `npm test`.** Expected: FAIL.
- [ ] **Step 3: Implement** the signatures above in `utils.ts` (pure, no React).
- [ ] **Step 4: Run `npm test`.** Expected: PASS.
- [ ] **Step 5: Commit:** `feat(books): search and group books for the picker`.

### Task 4: The book list in the sheet

**Files:**
- Create: `src/features/books/components/book-list-view.tsx`, `src/features/books/components/book-row.tsx`
- Modify: `src/app/books/index.tsx` (renders `BookListView`)

**Interfaces:**
- Consumes: `bookList`, `verseIds`, `isBookFinished`, `parseVerseKey`, `useBookStore` (Task 2). `bookSections`, `bookLocation`, `chapterCountLabel`, `noMatchMessage` (Task 3).
- Produces: `BookListView()`. `BookRow({ book, finished, current, onPress })`.

- [ ] **Step 1: `BookRow`.** A pressable row of at least 44 pt with the name on the left, then the count, then the check when `finished`. Styling follows Global Constraints. The name is in `accent.primary` when `current`. `accessibilityRole="button"`, and the label is `"{name}, {count}"` + `", lu"` + `", en cours de lecture"` as they apply.
- [ ] **Step 2: `BookListView`.**
  - Data: `version` and `read` come from `useBookStore`, and `books = bookList(version)`. A `finished` set is memoised on `[version, read]` with `isBookFinished(b, read, (ref) => verseIds(version, ref))`. `current` is `parseVerseKey(resume)?.book ?? null`.
  - Search: `query` state is set from `headerSearchBarOptions.onChangeText`, keeping Task 1's options and checking the event shape against the router types. `sections = bookSections(books, query)`.
  - List: a `SectionList` with `contentInsetAdjustmentBehavior="automatic"`, `keyboardDismissMode="on-drag"`, a `uiTitle` section header, hairline separators, `initialNumToRender={80}` (every row renders, so scrolling always works), and `ListEmptyComponent` showing `noMatchMessage(query)` in `text.secondary`.
  - First layout only: when `bookLocation(sections, current)` is not null, call `scrollToLocation({ …location, animated: false, viewPosition: 0.3 })`.
  - A row press calls `router.push({ pathname: "/books/[book]", params: { book: code } })`.
  - Keep the close button from Task 1.
- [ ] **Step 3: Simulator check.**
  - Lire on Genèse: the sheet opens with Genèse in gold, and the counts read «&nbsp;50 chapitres&nbsp;».
  - Read Abdias (Obadiah, 1 chapter, 21 verses) to the end in Lire: the green check shows on reopening.
  - «&nbsp;genese&nbsp;», «&nbsp;1co&nbsp;» and «&nbsp;corinthiens&nbsp;» filter as in Task 3. «&nbsp;xyz&nbsp;» shows the no-match line.
  - VoiceOver reads a row's label.
  - The app has no version switch yet, so the AELF list (74 books, Esther with 11 chapters) is covered by Task 2's tests only.
- [ ] **Step 4: Run `npm run lint && npm run typecheck && npm test`.** Expected: no errors, all tests pass.
- [ ] **Step 5: Commit:** `feat(books): list books by testament with search and read marks`.

### Task 5: Chapter placeholder and docs

**Files:**
- Create: `src/features/books/components/book-chapters-view.tsx`
- Modify: `src/app/books/[book].tsx`, `docs/product/features.md` (F3 controls table and implementation status, F7), `docs/engineering/architecture.md` (Layout: `features/books/`), `docs/README.md` (map rows for the spec and this plan), `docs/superpowers/specs/2026-12-03-book-picker-design.md` (status `approved 2026-12-03`)

**Interfaces:**
- Consumes: `bookName`, `useBookStore`, `parseChapterRef`-style code validation (`BOOK_CODES.includes`).
- Produces: `BookChaptersView({ code }: { code: string })`.

- [ ] **Step 1: `BookChaptersView`.** It sets the header title with `<Stack.Screen options={{ title }} />`, where `title` is `bookName(version, code)`, or «&nbsp;Livre&nbsp;» for an unknown code. The body is «&nbsp;Le choix du chapitre arrive bientôt.&nbsp;» in `ui.body` / `text.secondary`, centred, on `bg.sheet`. The route passes `useLocalSearchParams<{ book: string }>().book`.
- [ ] **Step 2: Docs.**
  - F7's Layout and Behaviour describe this sheet: a single list with two testament sections, count and check, search, and a push to the chapter screen. The chapter grid and the jump move to "next step" on the chapter screen, and the segmented control, genre groups and progress bars are dropped (decided 2026-12-03).
  - F3's row becomes «&nbsp;Tap book pill → book picker (F7)&nbsp;», and its "Not yet" list loses "chapter picker" and gains "chapter choice".
  - Architecture lists `features/books/`.
  - README gets the two new rows.
- [ ] **Step 3: Simulator check.** Tap Genèse: «&nbsp;Genèse&nbsp;» is the title, the placeholder text shows, and back returns to the list with the search kept.
- [ ] **Step 4: Run `npm run lint && npm run typecheck && npm test`.** Expected: clean.
- [ ] **Step 5: Commit:** `feat(books): chapter screen placeholder; docs for the book picker`.
