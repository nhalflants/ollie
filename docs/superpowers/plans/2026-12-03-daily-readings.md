# Daily readings on Aujourd'hui — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show the day's first reading (and second, when there is one) and the Gospel on Aujourd'hui, with a page that shows them in full in JND, fetched from the Catholic Online feed through a new `domains/daily-readings` domain and React Query.

**Architecture:**
- **The domain** (`src/domains/daily-readings/`) holds the pure parsing, formatting and date rules (`utils.ts`), the fetch (`repository.ts`, dependencies injected so it can be tested) and the query (`store.ts`).
- **`src/lib/query-client.ts`** sets up React Query for React Native (focus, online, error reporting).
- **The Today feature** adds the card, refetch when the tab gains focus, and pull-to-refresh. A new route under the Aujourd'hui stack shows the page.
- **Nothing is saved to the device.**

**Tech Stack:** Expo SDK 58, React Native 0.88, Expo Router, `@tanstack/react-query` v5, `expo-network` ~58.0.6, `fast-xml-parser` (installed), Reanimated 4, Node's built-in test runner (`npm test`).

**Spec:** `docs/superpowers/specs/2026-12-03-daily-readings-design.md` (approved 2026-12-03). Read it first; this plan argues from it.

## Global Constraints

- Install packages with `npx expo install <pkg>` only (AGENTS.md). Never edit `ios/` or `android/` by hand.
- Imports flow `app → features → domains / components → theme` (`docs/engineering/architecture.md`). `lib/` may be imported from features and domains and imports none of them.
- Outside a domain, import `@/domains/daily-readings`, never its files. Indexes list named exports, never `export *`.
- Tested files are pure, start with `/// <reference types="node" />`, import the file under test with its `.ts` extension, and import other folders with `import type` only. Node can't resolve `@/` value imports.
- Use semantic tokens from `@/theme` (`useColors()`, `spacing`, `radius`, `layout`, `duration`, `easing`); hard-coded colours are not allowed.
- Copy is French with *tu*, plain, no exclamation marks. Exact strings come from this plan.
- Book names on the card and page always come from the **AELF** version (`bookName("aelf", code)`). Verse text always comes from **JND** (`getChapter("jnd", ref)`).
- Nothing is persisted: no `localStorage`, no React Query persister.
- Run `npm test`, `npx tsc --noEmit` and `npx expo lint` before each commit. All three must pass.
- Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **A reader outside Europe** (Tokyo, New York): the feed's day starts at midnight US Pacific, which is 17:00 in Tokyo and 03:00 in New York. "Yesterday", the caption hour and "tomorrow" must still be right. Tests: Task 2, `readingsDay` with a Tokyo-style `now`.
2. **The US daylight-saving changes** (2026-03-08 and 2026-11-01): the change-over is 08:00 UTC in winter and 07:00 UTC in summer. Tests: Task 2, `feedDayStart` on both edges.
3. **The app left open across midnight:** the card must re-check the date when the tab regains focus and hide readings older than yesterday, even without a new fetch. Tests: Task 2, `readingsDay` returns `stale`. Task 4 recomputes `now` on focus.
4. **A 200 response that isn't the feed** (an HTML error page, an empty channel, readings weeks old): no card, and the error is reported. Tests: Task 3, the repository rejects each case.
5. **A route opened at a part that doesn't exist** (`reading-2` on a weekday), or the page restored with an empty cache: open at the top, and show the "not available" line on failure, never crash. Tests: Task 5, `readingParts` and `partIndex`.

---

### Task 0: Branch

`feat/study-db` was fast-forwarded into `main` on 2026-12-03 (`0af74bb`, not pushed). The readings work (the proof-of-concept edits, this plan, its spec and the verse-of-the-day research) is uncommitted on `main`.

- [ ] **Step 1:** `git switch -c feat/daily-readings`. The uncommitted changes come along.
- [ ] **Step 2:** Run `npm test`. Expected: all tests pass.
- [ ] **Step 3:** Commit the carried-over work: `chore(daily-readings): readings proof-of-concept edits, spec, plan and verse-of-the-day research`.

---

### Task 1: Domain core — parsing, readings and reference formatting

Move the pure code out of `features/today` into the new domain and reshape `DailyReadings` as the spec says.

**Files:**
- Create: `src/domains/daily-readings/types.ts`, `src/domains/daily-readings/utils.ts`, `src/domains/daily-readings/utils.test.ts`
- Modify: `src/features/today/utils.ts` (keep only `otherPlansLabel`), `src/features/today/utils.test.ts` (keep only its tests)
- Delete: `src/features/today/constants.ts` (its book table moves to the domain's `utils.ts`; the URL and timeout move in Task 3)

**Interfaces:**
- Produces (`types.ts`):

```ts
export type ReadingRef = { label: string; reference: string };
export type DailyReadingsItem = { date: string; title: string; link: string; source: string; readings: ReadingRef[] };
export type VersePosition = { chapter: number; verse: number };
export type BiblePassage = { book: BookCode; from: VersePosition; to: VersePosition };
/** One reading of the day. `reference` is French ("Matthieu 7, 21.24-27"). `complete` is false when a piece couldn't be read or isn't fully in JND. */
export type Reading = { reference: string; passages: BiblePassage[]; complete: boolean };
/** `readings[0]` is the first reading, `readings[1]` the second… */
export type DailyReadings = { date: string; readings: Reading[]; gospel: Reading | null };
```

- Produces (`utils.ts`). The first four move unchanged from `features/today/utils.ts`, with `FEED_BOOK_CODES` moved in from `features/today/constants.ts`:
  - `parseDailyReadingsFeed(xml: string): DailyReadingsItem[]`
  - `parseReadingList(description: string): ReadingRef[]`
  - `latestDailyReadings(items: DailyReadingsItem[]): DailyReadingsItem | null`
  - `parseBibleReference(reference: string): BiblePassage | null`
  - `passageVerses(passage, getChapter): { verses: Verse[]; complete: boolean }` (unchanged)
  - **New:** `formatReadingReference(passages: BiblePassage[], bookName: (code: BookCode) => string): string`
  - **New:** `buildDailyReadings(item: DailyReadingsItem, deps: { bookName: (code: BookCode) => string; getChapter: (ref: ChapterRef) => Chapter | null; onProblem: (problem: string) => void }): DailyReadings`
  - **New:** `readingVerses(reading: Reading, getChapter: (ref: ChapterRef) => Chapter | null): Verse[][]`. Returns blocks of verses. A new block starts when a passage doesn't continue the previous one (same chapter and `from.verse === previous.to.verse + 1`).
- Removed: `dailyReadings` and `DailyPassage` from the proof of concept.
- **Deliberate change from the spec:** the spec has the caller add JND lookups on top of `complete`. Here `buildDailyReadings` takes `getChapter` and folds JND completeness into `complete`, so the card and the page read one flag, and incomplete passages are reported where they're found.

- [ ] **Step 1: Move the existing tests.** Move the proof of concept's feed, reference and `passageVerses` tests from `src/features/today/utils.test.ts` to `src/domains/daily-readings/utils.test.ts`, importing from `./utils.ts`. Delete the two `dailyReadings` tests; the next step replaces them.
- [ ] **Step 2: Write the failing tests for the new functions.**

```ts
const names = (code: string) => ({ ISA: "Isaïe", MAT: "Matthieu", MRK: "Marc", WIS: "Sagesse", "1CO": "1 Corinthiens" })[code] ?? code;
const p = (r: string) => parseBibleReference(r)!;

test("formats one range, a merged chapter and several chapters the French way", () => {
  assert.equal(formatReadingReference([p("Isaiah 26:1-6")], names), "Isaïe 26, 1-6");
  assert.equal(formatReadingReference([p("Matthew 7:21"), p("Matthew 7:24-27")], names), "Matthieu 7, 21.24-27");
  assert.equal(
    formatReadingReference([p("Isaiah 63:16-17"), p("Isaiah 63:19"), p("Isaiah 64:2-7")], names),
    "Isaïe 63, 16-17.19 ; 64, 2-7",
  );
  assert.equal(formatReadingReference([p("Isaiah 63:16-64:7")], names), "Isaïe 63, 16 – 64, 7");
});

// `getChapter` fake: reuse the `chapters({...})` helper moved in Step 1.
test("groups the feed into numbered readings and one Gospel, in reading order, without the psalm", () => {
  const problems: string[] = [];
  const day = buildDailyReadings(
    { date: "2026-11-29", title: "", link: "", source: "",
      readings: parseReadingList("Reading 1: Isaiah 64:2-7, Reading 1: Isaiah 63:19, Reading 1: Isaiah 63:16-17, Responsorial Psalm: Psalms 80:2-3, Gospel: Mark 13:33-37, Reading 2: 1 Corinthians 1:3-9") },
    { bookName: names, getChapter: chapters({ "ISA.63": 19, "ISA.64": 11, "MRK.13": 37, "1CO.1": 31 }), onProblem: (m) => problems.push(m) },
  );
  assert.deepEqual(day.readings.map((r) => r.reference), ["Isaïe 63, 16-17.19 ; 64, 2-7", "1 Corinthiens 1, 3-9"]);
  assert.equal(day.gospel?.reference, "Marc 13, 33-37");
  assert.ok(day.readings.every((r) => r.complete) && day.gospel?.complete);
  assert.deepEqual(problems, []);
});

test("a reading with an unreadable piece is incomplete and reported", () => { /* Reading 1: Isaiah 26:1-6 + Reading 1: Hezekiah 1:1 → readings[0].complete === false, reference "Isaïe 26, 1-6", problems.length === 1 */ });
test("a book missing from JND makes the reading incomplete and is reported", () => { /* Reading 1: Wisdom 3:1-9 with chapters({}) → complete === false, reference "Sagesse 3, 1-9", problems.length === 1 */ });
test("verses past a chapter's end make the reading incomplete", () => { /* Reading 1: Revelation 1:14-22 with chapters({ "REV.1": 20 }) → complete === false */ });
test("a reading with no readable piece is dropped and reported", () => { /* Reading 1: Hezekiah 1:1 only → readings === [], problems.length === 1 */ });
test("no Gospel gives gospel === null", () => { /* only Reading 1 → day.gospel === null */ });
test("all Gospel pieces form one Gospel reading", () => { /* Gospel: Matthew 7:24-27, Gospel: Matthew 7:21 → gospel.reference "Matthieu 7, 21.24-27", passages.length === 2 */ });

test("reading verses split into blocks at gaps", () => {
  const reading = { reference: "", complete: true, passages: [p("Matthew 7:21"), p("Matthew 7:24-25")] };
  const blocks = readingVerses(reading, chapters({ "MAT.7": 29 }));
  assert.deepEqual(blocks.map((b) => b.map((v) => v.key)), [["MAT.7.21"], ["MAT.7.24", "MAT.7.25"]]);
});
```

Write the commented tests out in full, with the assertions given in their comments.

- [ ] **Step 3:** Run `npm test`. Expected: FAIL, because `formatReadingReference`, `buildDailyReadings` and `readingVerses` don't exist yet.
- [ ] **Step 4: Implement `types.ts` and `utils.ts`.**
  - **`buildDailyReadings`:**
    - Group by label: `/^reading\b/i` gives a reading, numbered by the digits in the label (or by order of first appearance when there are none). `/^gospel\b/i` gives the Gospel. Other labels are ignored.
    - Sort each group's passages with the proof of concept's `inReadingOrder` rule (book in feed order, then position).
    - `complete` is false when a piece fails `parseBibleReference` or any passage's `passageVerses(...).complete` is false.
    - Call `onProblem` once per unreadable piece (`unreadable reference: Reading 1 · Hezekiah 1:1`) and once per incomplete passage (`not fully in JND: Wisdom 3:1-9`).
  - **`formatReadingReference`:**
    - Group consecutive passages by book (book name once per group; groups joined with " ; ").
    - Inside a group, passages in the same chapter are joined with "." after a single `chapter, ` prefix. A new chapter starts a new " ; " segment.
    - A range across chapters is `c1, v1 – c2, v2` with an en dash and spaces.
- [ ] **Step 5:** Run `npm test`. Expected: PASS (all tests, including the trimmed `features/today/utils.test.ts`).
- [ ] **Step 6:** Run `npx tsc --noEmit`, then commit: `feat(daily-readings): domain types, feed parsing and French reading references`.

---

### Task 2: Date rules — the feed's day, yesterday and the change-over hour

**Files:**
- Modify: `src/domains/daily-readings/utils.ts`, `src/domains/daily-readings/utils.test.ts`

**Interfaces:**
- Produces:
  - `localDateKey(date: Date): string`, giving `YYYY-MM-DD` in the device's time zone (`getFullYear`/`getMonth`/`getDate`, never `toISOString`).
  - `feedDayStart(dateKey: string): Date`, the instant the feed starts showing `dateKey`: midnight US Pacific on that date. That is `Date.UTC(y, m, d, 8)` in winter and `7` in summer, under US rules: summer time from the second Sunday of March to the first Sunday of November, changing at 02:00 local, so midnight on both change days belongs to the earlier period.
  - `readingsDay(readingsDate: string, today: string, now: Date): ReadingsDay`, with:

```ts
export type ReadingsDay =
  | { kind: "today" }
  | { kind: "yesterday"; nextAt: Date | null } // nextAt = feedDayStart(today) while now is before it, else null
  | { kind: "tomorrow" }
  | { kind: "stale" }; // any other date
```

- [ ] **Step 1: Write the failing tests.**

```ts
test("the local date key ignores the time zone of the instant", () => {
  assert.equal(localDateKey(new Date(2026, 11, 3, 23, 59)), "2026-12-03");
  assert.equal(localDateKey(new Date(2026, 0, 1, 0, 0)), "2026-01-01");
});

test("the feed's day starts at midnight US Pacific, winter and summer", () => {
  assert.equal(feedDayStart("2026-12-03").toISOString(), "2026-12-03T08:00:00.000Z");
  assert.equal(feedDayStart("2026-07-01").toISOString(), "2026-07-01T07:00:00.000Z");
});

test("daylight-saving edges: midnight on the change day keeps the earlier offset", () => {
  assert.equal(feedDayStart("2026-03-08").toISOString(), "2026-03-08T08:00:00.000Z");
  assert.equal(feedDayStart("2026-03-09").toISOString(), "2026-03-09T07:00:00.000Z");
  assert.equal(feedDayStart("2026-11-01").toISOString(), "2026-11-01T07:00:00.000Z");
  assert.equal(feedDayStart("2026-11-02").toISOString(), "2026-11-02T08:00:00.000Z");
});

test("today's readings", () => {
  assert.deepEqual(readingsDay("2026-12-03", "2026-12-03", new Date("2026-12-03T10:00:00Z")), { kind: "today" });
});

test("yesterday's readings before the change-over give the hour, after it give none", () => {
  const before = readingsDay("2026-12-02", "2026-12-03", new Date("2026-12-03T07:30:00Z"));
  assert.deepEqual(before, { kind: "yesterday", nextAt: new Date("2026-12-03T08:00:00Z") });
  assert.deepEqual(readingsDay("2026-12-02", "2026-12-03", new Date("2026-12-03T08:30:00Z")), { kind: "yesterday", nextAt: null });
});

test("a Tokyo morning: yesterday's readings, today's arrive at 08:00 UTC", () => {
  // 2026-12-03 10:00 in Tokyo is 2026-12-03T01:00Z; the feed is still on 2026-12-02.
  assert.deepEqual(readingsDay("2026-12-02", "2026-12-03", new Date("2026-12-03T01:00:00Z")), { kind: "yesterday", nextAt: new Date("2026-12-03T08:00:00Z") });
});

test("tomorrow's and older readings", () => {
  assert.deepEqual(readingsDay("2026-12-04", "2026-12-03", new Date("2026-12-03T10:00:00Z")), { kind: "tomorrow" });
  assert.deepEqual(readingsDay("2026-12-01", "2026-12-03", new Date("2026-12-03T10:00:00Z")), { kind: "stale" });
  assert.deepEqual(readingsDay("2026-11-30", "2026-12-01", new Date("2026-12-01T10:00:00Z")), { kind: "stale" });
});

test("yesterday across a month and a year", () => {
  assert.equal(readingsDay("2026-11-30", "2026-12-01", new Date("2026-12-01T07:00:00Z")).kind, "yesterday");
  assert.equal(readingsDay("2026-12-31", "2027-01-01", new Date("2027-01-01T07:00:00Z")).kind, "yesterday");
});
```

- [ ] **Step 2:** Run `npm test`. Expected: FAIL (the functions are not defined).
- [ ] **Step 3: Implement the three functions.** Compute yesterday and tomorrow with `Date.UTC` arithmetic on the parsed key, never local `Date` arithmetic.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5:** Commit: `feat(daily-readings): which day the readings belong to and when the next ones arrive`.

---

### Task 3: Fetching — repository, query, React Query setup, error reporting

**Files:**
- Create: `src/domains/daily-readings/repository.ts`, `src/domains/daily-readings/repository.test.ts`, `src/domains/daily-readings/store.ts`, `src/domains/daily-readings/index.ts`, `src/lib/query-client.ts`, `src/lib/report-error.ts`
- Modify: `src/app/_layout.tsx` (add `QueryClientProvider` inside `SQLiteProvider`, around `ThemeProvider`; call `useQueryFocusAndOnline()` from `RootLayout`), `package.json`
- Delete: `src/features/today/hooks/use-daily-readings-log.ts` and its call in `today-view.tsx`

**Interfaces:**
- Consumes: `parseDailyReadingsFeed`, `latestDailyReadings`, `buildDailyReadings`, `localDateKey`, `readingsDay` (Tasks 1–2); `bookName` and `getChapter` from `@/domains/books`.
- Produces:
  - `repository.ts`:
    - `DAILY_READINGS_URL = "https://www.catholic.org/xml/rss_dailyreadings.php"` and `DAILY_READINGS_TIMEOUT_MS = 10_000`.
    - `createDailyReadingsRepository(deps: { fetch: typeof fetch; now: () => Date; bookName: (code: BookCode) => string; getChapter: (ref: ChapterRef) => Chapter | null; onProblem: (problem: string) => void }): { fetchDailyReadings(signal?: AbortSignal): Promise<DailyReadings> }`
  - `store.ts` (not `repository.ts`, so the repository test never loads `@/` value imports): `fetchDailyReadings(signal?: AbortSignal): Promise<DailyReadings>`, the app instance built with global `fetch`, `() => new Date()`, `(code) => bookName("aelf", code) ?? code`, `(ref) => getChapter("jnd", ref)`, and `onProblem` → `reportError("daily-readings", problem)`.
  - The repository throws `Error` with these messages:
    - `HTTP <status>` for a status that isn't ok;
    - the parser's error when the response isn't RSS;
    - `no dated item` when the feed has none;
    - `stale readings <date>` when `readingsDay(...)` is `stale`;
    - `no readings` when there are no readings and no Gospel.

    It aborts after `DAILY_READINGS_TIMEOUT_MS`, combining the timeout with the caller's `signal`.
  - `store.ts`:
    - `DAILY_READINGS_QUERY_KEY = ["daily-readings"] as const`
    - `useDailyReadings(): UseQueryResult<DailyReadings>`, with `staleTime: 30 * 60_000` and `retry: 2`.
  - `index.ts`: exports the types (including `Reading`), `useDailyReadings`, `DAILY_READINGS_QUERY_KEY`, `fetchDailyReadings`, `readingsDay`, `localDateKey`, `readingVerses` and `type ReadingsDay`.
  - `src/lib/report-error.ts` (the spec puts this in `query-client.ts`; its own file lets the domain import it without pulling in React Query's setup): `reportError(context: string, error: unknown): void`, which calls `console.warn(\`[${context}]\`, message)` with a `// TODO: send to the error logger (Sentry), never anything about the reader.`
  - `src/lib/query-client.ts`:
    - `queryClient`, a `new QueryClient` whose `QueryCache` `onError` calls `reportError("query", error)`;
    - `useQueryFocusAndOnline(): void`, which connects `focusManager` to `AppState` (per the TanStack React Native docs) and sets `onlineManager.setEventListener` with `expo-network`'s `addNetworkStateListener`, `setOnline(state.isConnected !== false)`.

- [ ] **Step 1:** Run `npx expo install @tanstack/react-query expo-network`. Expected: both added to `package.json`, with `expo-network` at `~58.0.6`.
- [ ] **Step 2: Write the failing repository tests** with a fake `fetch` (`async () => new Response(body, { status })`), `now: () => new Date("2026-12-03T10:00:00Z")`, the `names` and `chapters` fakes from Task 1, and the real-feed fixture moved in Task 1:

```ts
test("returns today's readings from the feed", async () => { /* body FEED → data.date === "2026-12-03", readings[0].reference === "Isaïe 26, 1-6", gospel.reference === "Matthieu 7, 21.24-27" (use a names fake with ISA/MAT and chapters({"ISA.26":21,"MAT.7":29})) */ });
test("an HTTP error rejects", async () => { /* status 503 → rejects /HTTP 503/ */ });
test("an HTML page rejects", async () => { /* body "<html><body>502</body></html>" → rejects /not an RSS feed/ */ });
test("an empty channel rejects", async () => { /* "<rss><channel></channel></rss>" → rejects /no dated item/ */ });
test("readings older than yesterday reject", async () => { /* FEED with now 2026-12-06T10:00:00Z → rejects /stale readings 2026-12-03/ */ });
test("a slow response is aborted", async () => { /* fetch that resolves only when its signal aborts, with the repository built using a 50 ms timeout override → rejects */ });
```

Write each test in full with the assertion in its comment. For the last one, add an optional `timeoutMs` to the deps, defaulting to `DAILY_READINGS_TIMEOUT_MS`.

- [ ] **Step 3:** Run `npm test`. Expected: FAIL (the module is missing).
- [ ] **Step 4: Implement `repository.ts`, `store.ts`, `index.ts` and the two `lib/` files.** Wire `_layout.tsx` and delete the proof-of-concept hook. `repository.test.ts` imports only `./repository.ts` and `type`s.
- [ ] **Step 5:** Run `npm test && npx tsc --noEmit && npx expo lint`. Expected: all pass.
- [ ] **Step 6: Rebuild the development build** (`expo-network` is native): `npx expo run:ios`. Expected: the app launches.
- [ ] **Step 7:** Commit: `feat(daily-readings): fetch the feed with React Query, report failures`.

---

### Task 4: The readings card on Aujourd'hui

**Files:**
- Create: `src/features/today/components/daily-readings-card.tsx`, `src/features/today/hooks/use-refresh-on-focus.ts`
- Modify: `src/features/today/utils.ts`, `src/features/today/utils.test.ts`, `src/features/today/components/today-view.tsx`

**Interfaces:**
- Consumes: `useDailyReadings`, `DAILY_READINGS_QUERY_KEY`, `readingsDay`, `localDateKey`, `type DailyReadings`, `type ReadingsDay` from `@/domains/daily-readings`.
- Produces (`features/today/utils.ts`, pure):
  - `readingsCardCopy(date: string, day: ReadingsDay): { leafWeekday: string; leafDay: string; eyebrow: string; caption: string | null; isToday: boolean } | null`. Returns null for `stale`.
  - `readingRows(data: DailyReadings): { part: ReadingPart; label: string; reference: string; openable: boolean }[]`, where `type ReadingPart = "reading-1" | "reading-2" | "gospel"` (at most these three, in that order; `openable` = `complete`).
  - `formatHour(date: Date): string`: "9 h", or "13 h 30" when the minutes aren't zero (device local time).
- Produces (`hooks/use-refresh-on-focus.ts`): `useRefreshOnFocus(onFocus: () => void): void`, the TanStack React Native pattern with `useFocusEffect` from `expo-router`, skipping the first focus.

- [ ] **Step 1: Write the failing copy tests.** The exact strings are fixed here:

```ts
test("today's readings", () => {
  assert.deepEqual(readingsCardCopy("2026-12-03", { kind: "today" }), {
    leafWeekday: "JEU", leafDay: "3", eyebrow: "Lectures du jour", caption: "Jeudi 3 décembre", isToday: true,
  });
});
test("yesterday's readings before the change-over", () => {
  const copy = readingsCardCopy("2026-12-02", { kind: "yesterday", nextAt: new Date(2026, 11, 3, 9, 0) });
  assert.equal(copy?.eyebrow, "Lectures de mercredi 2 décembre");
  assert.equal(copy?.caption, "Celles d’aujourd’hui arrivent vers 9 h");
  assert.equal(copy?.isToday, false);
});
test("yesterday after the change-over and tomorrow have no caption", () => { /* nextAt null → caption null; { kind: "tomorrow" } → caption null, isToday false */ });
test("stale readings have no card", () => { assert.equal(readingsCardCopy("2026-11-20", { kind: "stale" }), null); });
test("an hour with minutes", () => { assert.equal(formatHour(new Date(2026, 11, 3, 13, 30)), "13 h 30"); });
test("rows: first reading, second reading, Gospel; incomplete ones can't open", () => {
  /* readings [complete "Isaïe 26, 1-6", incomplete "Sagesse 3, 1-9"], gospel complete "Matthieu 7, 21" →
     [{ part: "reading-1", label: "1re lecture", openable: true }, { part: "reading-2", label: "2e lecture", openable: false }, { part: "gospel", label: "Évangile", openable: true }] */
});
test("a third reading is left off the card", () => { /* 3 readings, no gospel → parts ["reading-1", "reading-2"] */ });
```

Weekday and month names are in French, lower case in sentences, and the leaf weekday is 3 upper-case letters (`DIM LUN MAR MER JEU VEN SAM`). The eyebrow is written in sentence case; `labelEyebrow` upper-cases it on screen. Use the typographic apostrophe (’) in the copy.

- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3: Implement the pure helpers.** Compute the weekday from the key with `new Date(Date.UTC(y, m - 1, d)).getUTCDay()`. Don't use `Intl`.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5: Implement `DailyReadingsCard`** (no props). The card renders nothing unless the query has data and `readingsCardCopy` isn't null, and there is at least one row.
  - **`now` is state** (`useState(() => new Date())`), updated by `useRefreshOnFocus` and after a pull-to-refresh. React Compiler would otherwise memoise `new Date()`.
  - **Wrapper:** `Animated.View` with `entering={FadeIn.duration(duration.reveal).easing(easing.out)}`.
  - **Inside `Card`:**
    - A row holding the leaf, 44 pt wide, `radius.sm`. Today: filled with `accent.primary`, text in `text.onAccent`. Otherwise: a `border.hairline` outline, 1.5 pt, text in `text.secondary`. Weekday in `uiCaption`, day number in `displayM`.
    - Beside the leaf, a column with the eyebrow (`labelEyebrow`, `text.tertiary`) and the caption (`uiCallout`, `text.secondary`).
  - **One row per reading,** a `Pressable` when openable (`accessibilityRole="link"`, `router.push({ pathname: "/today/readings", params: { part } })`), a plain `View` otherwise:
    - a 3 pt bar on the left (`accent.primary` when openable, `border.hairline` when not);
    - the label in `uiCallout`, `text.secondary`;
    - the reference in `uiBody`, `text.primary` when openable, `text.tertiary` when not;
    - a "›" in `text.tertiary` when openable.
  - **Accessibility label** per row: `"{label}, {reference}"`, plus `", texte non disponible"` when not openable.
- [ ] **Step 6: Update `TodayView`.**
  - Remove the « Bientôt ici » `Card`.
  - Render `<DailyReadingsCard />` after the « autres plans » link.
  - Render « Reprendre la lecture » only when `latest` is undefined, as the `primary` variant, inside an `Animated.View layout={LinearTransition.duration(duration.reveal).easing(easing.out)}`.
  - Add a `RefreshControl` to the `ScrollView`. While it's refreshing, call `queryClient.refetchQueries({ queryKey: DAILY_READINGS_QUERY_KEY })`, and show the spinner only for a pull the reader started (local `refreshing` state).
  - Call `useRefreshOnFocus(() => queryClient.refetchQueries({ queryKey: DAILY_READINGS_QUERY_KEY, stale: true, type: "active" }))`.
- [ ] **Step 7:** Run `npm test && npx tsc --noEmit && npx expo lint`. Expected: all pass.
- [ ] **Step 8: Simulator check.** `npx expo start`, iOS, Aujourd'hui.
  - Expected: the card fades in with today's (or yesterday's) readings.
  - Pull down: the spinner shows and the card stays.
  - Turn the Mac's Wi-Fi off and relaunch: no card, no error, and « Reprendre la lecture » shows when no plan is active.
  - Turn Reduce Motion on (Settings › Accessibility): the card appears without a fade.
- [ ] **Step 9:** Commit: `feat(today): daily readings card with date leaf, pull-to-refresh and focus refresh`.

---

### Task 5: The readings page

**Files:**
- Create: `src/app/(tabs)/today/readings.tsx`, `src/features/today/components/readings-view.tsx`
- Modify: `src/app/(tabs)/today/_layout.tsx` (add `<Stack.Screen name="readings" options={{ title: "", headerLargeTitle: false, headerBackTitle: "Aujourd’hui" }} />`), `src/features/today/utils.ts`, `src/features/today/utils.test.ts`

**Interfaces:**
- Consumes: `useDailyReadings`, `readingVerses`, `type DailyReadings` from `@/domains/daily-readings`; `getChapter` from `@/domains/books`; `readingsCardCopy`'s date names (reuse its internal French tables).
- Produces (`features/today/utils.ts`, pure):
  - `readingParts(data: DailyReadings): { part: string; label: string; reading: Reading }[]`. Every reading, then the Gospel. Parts are `reading-1`, `reading-2`, `reading-3`… and `gospel`. Labels are `1re lecture`, `2e lecture`, `3e lecture`… and `Évangile`.
  - `partIndex(parts: { part: string }[], part: string | undefined): number`. The index of `part`, or 0.
  - `longDate(date: string): string`, e.g. "Jeudi 3 décembre".
- Produces: `ReadingsView({ part }: { part?: string })`.

- [ ] **Step 1: Write the failing tests.**

```ts
test("every reading then the Gospel, with French labels", () => { /* 3 readings + gospel → parts ["reading-1","reading-2","reading-3","gospel"], labels ["1re lecture","2e lecture","3e lecture","Évangile"] */ });
test("an unknown or missing part opens at the top", () => {
  const parts = [{ part: "reading-1" }, { part: "gospel" }];
  assert.equal(partIndex(parts, "gospel"), 1);
  assert.equal(partIndex(parts, "reading-2"), 0);
  assert.equal(partIndex(parts, undefined), 0);
});
test("long date", () => { assert.equal(longDate("2026-12-03"), "Jeudi 3 décembre"); });
```

- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3: Implement the helpers.**
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5: Implement the route and `ReadingsView`.**
  - **The route** reads `const { part } = useLocalSearchParams<{ part?: string }>()` and renders `<ReadingsView part={part} />`.
  - **`ReadingsView`:** a `ScrollView` on `bg.app`, padding `layout.screenMargin`.
    - The date heading `longDate(data.date)` in `labelEyebrow`, `text.tertiary`.
    - Then, per part, a section `View` whose `onLayout` records its y. The section has a heading `"{label} · {reference}"` in `uiTitle`.
    - If the reading is complete, each block from `readingVerses(reading, (ref) => getChapter("jnd", ref))` shows as one `ThemedText variant="scriptureCard"` paragraph, each verse preceded by its label as a nested superscript-style `Text` (`uiCaption`, `text.tertiary`). Between blocks, a centred « · · · » in `text.tertiary`.
    - If the reading is incomplete, one line « Ce texte n’est pas dans la traduction Darby. » in `uiBody`, `text.secondary`.
    - **Scroll to the part:** once every section has reported its layout, `scrollTo({ y, animated: false })` the section at `partIndex`, one time only.
  - **States:**
    - While loading, nothing.
    - If the query has no data and has failed, show the date heading of `localDateKey(new Date())` and « Les lectures ne sont pas disponibles pour le moment. » (`uiBody`, `text.secondary`).
  - **No side effects:** the page imports nothing from `@/domains/books` besides `getChapter`. No `bookStore`, likes or progress.
- [ ] **Step 6:** Run `npm test && npx tsc --noEmit && npx expo lint`. Expected: all pass.
- [ ] **Step 7: Simulator check.**
  - Tap « Évangile »: the page opens at the Gospel, verse numbers are visible, and « · · · » sits between 7, 21 and 7, 24 on a Matthew 7, 21.24-27 day.
  - Back returns to Aujourd'hui.
  - A day with Wisdom (search the feed's 28 days, or a temporary fixture) shows the muted row and the note on the page.
- [ ] **Step 8:** Commit: `feat(today): readings page with the day's readings in JND`.

---

### Task 6: Docs and final check

**Files:**
- Modify: `docs/product/features.md`, `docs/engineering/architecture.md`, `docs/research/online-content-and-rss.md`, `docs/README.md`, `docs/superpowers/specs/2026-12-03-daily-readings-design.md` (status: `built <date>`)

- [ ] **Step 1: `features.md` F2.**
  - Replace the proof-of-concept paragraph with the card and page behaviour: the states table from the spec, pull-to-refresh, and the « Reprendre la lecture » rule.
  - Delete the acceptance criterion "The whole screen fits without scrolling on iPhone SE (3rd gen) at default text size." and add: "Aujourd'hui stays short and calm; it may scroll a little on small phones."
  - Add criteria: "The readings card never shows readings older than yesterday." and "Offline, no card and no error show."
- [ ] **Step 2: `features.md` F15.** The feed is fetched in production builds (the reader's IP address reaches catholic.org; no identifiers are sent); React Query in memory, nothing saved.
- [ ] **Step 3: `architecture.md`.**
  - Add `daily-readings/` under `domains/`: Catholic Online daily readings, fetched with React Query, nothing saved.
  - Add `lib/`: `query-client.ts` and `report-error.ts`, which may be imported from features and domains.
  - Remove `today/` `hooks/`'s proof-of-concept note and list `hooks/use-refresh-on-focus.ts`.
  - Under "Words", add: **daily readings** is the domain for the Church's readings of the day; "reading" alone stays a product word.
  - Add the rule: "Remote data goes through React Query (`useQuery` in the domain's `store.ts`)."
- [ ] **Step 4: Research doc and README.** Set `online-content-and-rss.md`'s status to "built 2026-12-0x (daily readings card)". In `docs/README.md`, add rows for the spec and this plan, and update the research row.
- [ ] **Step 5: Final check.** Run `npm test && npx tsc --noEmit && npx expo lint`, then go through the Simulator checks of Tasks 4 and 5 once more on a light and a dark appearance. Expected: all pass, and both themes read well.
- [ ] **Step 6:** Commit: `docs(daily-readings): F2, F15, architecture and research updates`.
