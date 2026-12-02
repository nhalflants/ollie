---
title: Bible text in SQLite (implementation plan)
status: planned 2026-12-02
updated: 2026-12-02
read-when: Before building or reviewing the move of Bible text to bible.db, verse keys, likes or reading progress across versions.
related:
  - docs/superpowers/specs/2026-12-02-bible-database-design.md # the spec
  - docs/product/features.md # F3, F11, F15, F16
  - docs/engineering/architecture.md
---

# Bible text in SQLite Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Serve the JND and AELF texts from one prebuilt, read-only `bible.db`, one chapter at a time, with verse keys (`GEN.1.1`, `EST.4.17a`) shared by every version so likes, progress and resume points survive a version switch.

**Architecture:** A Node build script (`node:sqlite`) turns `data/*.json` into `assets/bible/bible.db` and a manifest holding its hashed file name. The app copies it with `SQLiteProvider` (`assetSource`) and registers the database with the books repository, which queries it with the sync API (`getAllSync`) behind a small cache. The books domain gains verse-key helpers and a `version` field; the feed and plans switch from verse numbers to verse ids (`"17a"`).

**Tech Stack:** Expo SDK 58, `expo-sqlite` ~58.0.18 (already installed and in `app.json` plugins), Node 22 `node:sqlite` for the build and tests, TypeScript, `node --test --experimental-strip-types`.

**Spec:** `docs/superpowers/specs/2026-12-02-bible-database-design.md`

## Global Constraints

- **Verse key format:** `^([A-Z0-9]{3})\.(\d+)\.(\d+[a-z]?)$`. The verse id is the part after the second dot (`"1"`, `"17a"`, `"91"`).
- **Only one key remap:** JND `DAN.3.24`–`DAN.3.33` → verse 91–100, label `"24"`–`"33"`. No other row's key differs from its own address.
- **No AELF text is changed, split or removed.** Labels: `/^\d+[a-z]$/` → suffix, label `NULL`; `/^\d+-\d+$/` → suffix `''`, label kept.
- **Default version `"jnd"`.** Version ids: `"jnd" | "aelf"`.
- **expo-sqlite SDK 58 API** (from https://docs.expo.dev/versions/v58.0.0/sdk/sqlite/): `<SQLiteProvider databaseName assetSource={{ assetId: require(...) }} onInit>`; `SQLiteProvider` keeps an existing copy unless `forceOverwrite`; `db.getAllSync<T>(source, params): T[]`. Re-check the page before calling any other function (for example `deleteDatabaseAsync`).
- **No repository call at module load.** The database exists only after `SQLiteProvider`'s `onInit`; every `getChapter`/`bibleChapters`/`bookName` call happens in render or later.
- **No data migrations** (pre-release). Reshape `oliva.books.v1` directly; clear test-device data after Task 5.
- **Tests** run with `npm test` (Node's runner): pure files only, `.ts` imports with the extension, first line `/// <reference types="node" />`. Files that import `@/…` or `expo-*` are not loaded by tests.
- **Imports flow** `app → features → domains / components → theme`; outside a domain import `@/domains/books`, never its files.
- **Typecheck:** Tasks 3–5 change the books API; `npm run typecheck` is expected to fail from Task 3 until Task 8 makes the consumers match. `npm test` passes after every task.
- **AELF licensing:** AELF stays in `scripts/bible-db/sources.mjs` for development only. Remove it and rebuild before any TestFlight or App Store build until permission is granted.
- Run `npm run lint`, `npm run typecheck` and `npm test` before declaring the work done (AGENTS.md).

## Review Focus

1. **Switching to a version that lacks the resume verse** (resume `PSA.3.1`, then AELF): Lire opens Psaume 3 at 3:2, not Genèse 1. Pinned by `verseIndex` and `resumeChapter` tests in Task 3.
2. **An app update with new text:** the copied database must be the new one. The hashed name changes whenever any row changes. Pinned by the `bibleDbName` test in Task 1.
3. **First launch:** the asset copy happens before the first screen; the splash stays up and nothing calls the repository before registration. An unregistered call throws `Bible database not registered`, pinned in Task 4.
4. **A plan chapter that only one version has** (`EST.0`, `DAN.13`, `TOB.1`): `validate:plans` must reject it, or the plan breaks in JND. Pinned by the validator check in Task 8.
5. **Resume keys with a letter** (`EST.4.17a`) in plan progress: the plan reopens on that verse, not at the day start. Pinned by the `planDayStart` test in Task 8.

---

## File Structure

| File | Responsibility |
|---|---|
| `scripts/bible-db/sources.mjs` (new) | The versions to build, their source files, the key remaps. |
| `scripts/bible-db/rows.mjs` (new) | Pure: one source JSON → rows for the four tables; the versification diff; the db name hash. |
| `scripts/bible-db/rows.test.mjs` (new) | Tests for `rows.mjs`. |
| `scripts/bible-db/schema.sql` (new) | The schema from the spec. Read by the build and by repository tests. |
| `scripts/bible-db/versification-diff.json` (generated, committed) | Snapshot of keys one version has and another lacks. |
| `scripts/build-bible-db.mjs` (new, replaces `scripts/build-bible.mjs`) | Writes `assets/bible/bible.db` and `src/data/bible/bible-db.json`. |
| `assets/bible/bible.db` (generated, committed) | The read-only Bible database. |
| `src/data/bible/bible-db.json` (generated, committed) | `{ "name": "bible-<12 hex>.db" }`. |
| `metro.config.js` (new) | Adds the `db` asset extension. |
| `src/domains/books/types.ts` | 74 book codes, `VersionId`, `VerseKey`, `Verse`, `Chapter`, `VerseRef`. |
| `src/domains/books/utils.ts` | Key helpers, read helpers, `verseIndex`, `resumeChapter`. |
| `src/domains/books/repository.ts` | Pure: `createBibleRepository(db)`, registration, the exported queries. |
| `src/domains/books/repository.test.ts` (new) | Repository tests against an in-memory `node:sqlite` database. |
| `src/domains/books/bible-db.ts` (new) | App-side only: the asset, its name, `initBibleDatabase`. Not loaded by tests. |
| `src/domains/books/store.ts` | New state shape: `read` as verse ids, `version`. |
| `src/app/_layout.tsx` | `SQLiteProvider` around the stack; splash hidden once the database is ready. |
| `src/features/read/…` | Feed on `Chapter`/`Verse`: utils, `verse-feed.tsx`, `verse-slide.tsx`, `use-bible-session.ts`, `bible-feed-view.tsx`. |
| `src/domains/plans/utils.ts`, `src/features/plan/…`, `src/features/discover/components/active-plan-card.tsx` | Verse ids in plan resume, book names by version. |
| `scripts/validate-plans.mjs` | Chapters must exist in every source. |
| Deleted | `scripts/build-bible.mjs`, `src/data/bible/GEN.json`, `src/data/bible/JHN.json`. |

---

### Task 1: Source rows and the versification diff

**Files:**
- Create: `scripts/bible-db/sources.mjs`, `scripts/bible-db/rows.mjs`, `scripts/bible-db/schema.sql`
- Test: `scripts/bible-db/rows.test.mjs`
- Modify: `package.json` (`test` script)

**Interfaces:**
- Produces:
  - `SOURCES: { id: "jnd" | "aelf", file: string }[]` = `[{ id: "jnd", file: "data/jnd.json" }, { id: "aelf", file: "data/aelf.json" }]`
  - `KEY_REMAPS: Record<string, { book: string, chapter: number, first: number, last: number, offset: number }[]>` = `{ jnd: [{ book: "DAN", chapter: 3, first: 24, last: 33, offset: 67 }] }`
  - `versionRows(id: string, source: { meta, verses }, testaments: Record<string, "old" | "new">, remaps?: Remap[]) → { version: { id, title, copyright }, books: { code, position, name, testament }[], chapters: { book, chapter, verse_count }[], verses: { book, chapter, verse, suffix, label, text }[] }`
  - `verseKeyOf(row: { book, chapter, verse, suffix }) → string` (`"EST.4.17a"`)
  - `versificationDiff(all: ReturnType<typeof versionRows>[]) → Record<string, string[]>` keyed `"jnd→aelf"`: sorted keys the first version has and the second lacks; a whole missing book is listed once as its code.
  - `bibleDbName(all: ReturnType<typeof versionRows>[]) → string`: `bible-` + first 12 hex chars of SHA-256 of `JSON.stringify(all)` + `.db`.

- [ ] **Step 1: Write the failing tests** in `scripts/bible-db/rows.test.mjs` with tiny inline sources (`meta: { title, rights: { copyright } }`) and `testaments = { GEN: "old", DAN: "old", EST: "old", TOB: "old", PSA: "old" }`:
  - `"a lettered label becomes a suffix"`: AELF row `{ code: "EST", chapter: 4, verse: 17, label: "17a" }` → `{ verse: 17, suffix: "a", label: null }`.
  - `"a range keeps its label on the first verse"`: `{ code: "TOB", chapter: 9, verse: 3, label: "3-4" }` → `{ verse: 3, suffix: "", label: "3-4" }`.
  - `"JND Daniel 3:24–33 are keyed 91–100"`: with `KEY_REMAPS.jnd`, DAN 3:23 → `{ verse: 23, label: null }`, 3:24 → `{ verse: 91, label: "24" }`, 3:33 → `{ verse: 100, label: "33" }`.
  - `"chapter 0 and verse 0 are kept"`: rows `EST.0.1` and `LJE.1.0` (add `LJE` to testaments) produce chapters `{ book: "EST", chapter: 0 }` and a verse `{ verse: 0 }`.
  - `"text is trimmed and keeps line breaks"`: `" a\nb "` → `"a\nb"`.
  - `"books keep source order and count their verses"`: two GEN 1 rows then one TOB 1 row → books positions 1, 2; chapter `{ book: "GEN", chapter: 1, verse_count: 2 }`.
  - `"bad input throws"`: `assert.throws` for an unknown book code, empty text, a label `"x"`, and two rows with the same key.
  - `"versificationDiff lists keys and whole books"`: version A has `PSA.3.1`, `PSA.3.2`; B has `PSA.3.2`, `TOB.1.1` → `{ "a→b": ["PSA.3.1"], "b→a": ["TOB"] }`.
  - `"bibleDbName changes with any text"`: same rows → same name matching `/^bible-[0-9a-f]{12}\.db$/`; one changed text → a different name.

- [ ] **Step 2: Add the scripts folder to the test runner** in `package.json`: `"test": "node --test --experimental-strip-types \"src/**/*.test.ts\" \"scripts/**/*.test.mjs\""`. Run `npm test`. Expected: FAIL, `rows.mjs` not found.

- [ ] **Step 3: Write `scripts/bible-db/schema.sql`** with the four `CREATE TABLE` statements exactly as in the spec's Schema section, and `sources.mjs` with the two constants above.

- [ ] **Step 4: Implement `rows.mjs`.** Books in order of first appearance (`position` from 1), `name` from the row's `book`, `testament` from `testaments` (throw `Unknown book <code>` if absent). Apply remaps before the duplicate-key check. Throw with the offending `code.chapter.verse` in the message.

- [ ] **Step 5: Run `npm test`.** Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add scripts/bible-db package.json
git commit -m "feat(bible): source rows, key remaps and versification diff for bible.db"
```

### Task 2: Build bible.db

**Files:**
- Create: `scripts/build-bible-db.mjs`, `assets/bible/bible.db`, `src/data/bible/bible-db.json`, `scripts/bible-db/versification-diff.json`
- Modify: `package.json` (`build:bible`)

**Interfaces:**
- Consumes: everything Task 1 produces.
- Produces: `assets/bible/bible.db` (schema from the spec, both versions); `src/data/bible/bible-db.json` = `{ "name": string }`.

- [ ] **Step 1: Implement `scripts/build-bible-db.mjs`.** Header comment in the style of `build-aelf.mjs` (usage, output, the key rules). Steps: read `data/testaments.json` and each `SOURCES` file; `versionRows` with `KEY_REMAPS[id]`; compute `versificationDiff`; if `--update-diff` write it to `scripts/bible-db/versification-diff.json`, else fail with the changed entries when it differs from that file (and when the file is missing, tell the user to run with `--update-diff`); delete and recreate `assets/bible/bible.db` with `DatabaseSync` from `node:sqlite`; run `schema.sql`; insert in one transaction with prepared statements; fail if `PRAGMA foreign_key_check` returns any row; `VACUUM`; write `{ "name": bibleDbName(all) }` to `src/data/bible/bible-db.json`. Log per version: books, chapters, verses.

- [ ] **Step 2: Point the npm script at it:** `"build:bible": "node scripts/build-bible-db.mjs"`.

- [ ] **Step 3: Build the snapshot.** Run `npm run build:bible -- --update-diff`. Expected: `jnd: 66 books, 1189 chapters, 31167 verses` and `aelf: 74 books, 1329 chapters, 35468 verses`. Open `versification-diff.json`. Expected: `"jnd→aelf"` holds the 67 Psalm headings and the 13 New Testament verses (`MAT.17.21`, `MAT.18.11`, `MRK.7.16`, `MRK.9.44`, `MRK.9.46`, `MRK.11.26`, `MRK.15.28`, `LUK.17.36`, `LUK.23.17`, `JHN.5.4`, `ACT.24.7`, `ACT.28.29`, `ROM.16.24`) and nothing in DAN; `"aelf→jnd"` holds the 8 book codes, `DAN.3.24`–`DAN.3.90`, the `DAN.13`/`DAN.14` and `EST.0` keys and the Esther lettered keys.

- [ ] **Step 4: Check the build is stable.** Run `npm run build:bible` again (no flag). Expected: success and an unchanged `bible-db.json` name.

- [ ] **Step 5: Spot-check alignment** with `sqlite3 assets/bible/bible.db` (or a `node:sqlite` one-liner): for `GEN.1.1`, `PSA.23.1`, `DAN.3.91`, `MAT.17.20`, `MAT.17.22`, `JOL.3.1`, the JND and AELF texts are the same verse; JND `DAN.3.91` has label `24`. Note the file size in the commit message.

- [ ] **Step 6: Commit**

```bash
git add scripts/build-bible-db.mjs scripts/bible-db/versification-diff.json assets/bible/bible.db src/data/bible/bible-db.json package.json
git commit -m "feat(bible): build bible.db with JND and AELF"
```

### Task 3: Verse keys and book codes

**Files:**
- Modify: `src/domains/books/types.ts`, `src/domains/books/utils.ts`, `src/domains/books/index.ts`
- Test: `src/domains/books/utils.test.ts`

**Interfaces:**
- Produces (types.ts):
  - `BOOK_CODES`: the 74 codes in `data/testaments.json` order, `as const`; `BookCode`.
  - `VERSION_IDS = ["jnd", "aelf"] as const`; `VersionId`; `DEFAULT_VERSION: VersionId = "jnd"`.
  - `ChapterRef = \`${BookCode}.${number}\``; `VerseKey = \`${BookCode}.${number}.${string}\``.
  - `Verse = { key: VerseKey; id: string; label: string; text: string }` (`label` is what is shown: `"17a"`, `"3-4"`, `"24"`).
  - `Chapter = { ref: ChapterRef; book: BookCode; bookName: string; chapter: number; verses: Verse[] }`.
  - `VerseRef = { book: BookCode; chapter: number; id: string }`.
  - Removed: `Book`, the old `VerseRef`.
- Produces (utils.ts):
  - `chapterRef(book: BookCode, chapter: number): ChapterRef` (kept); `parseChapterRef(ref: string)` now accepts chapter 0.
  - `verseKey(ref: ChapterRef, id: string): VerseKey`; `parseVerseKey(key: string): VerseRef | null`.
  - `verseNumber(id: string): number` (leading integer of `"17a"` → 17).
  - `formatReference(bookName: string, chapter: number, label: string): string` → `"ESTHER 4:17a"`.
  - `countRead(read: string[] | undefined): number`; `withVerseRead(read: string[] | undefined, id: string): string[]` (same array when already there); `isChapterFinished(read: string[] | undefined, ids: string[]): boolean`.
  - `verseIndex(verses: Verse[], id: string | null): number`: index of `id`; else the first verse whose `verseNumber` is ≥ `verseNumber(id)`; else the last index; `null` → 0.
  - `resumeChapter(chapters: ChapterRef[], resume: string | null): { chapter: number; verse: string | null }`: the resume key's chapter and id; when that chapter isn't in `chapters`, the same book's first chapter with `verse: null`; else `{ chapter: 0, verse: null }`.
  - Removed: `chapterKey`, `refKey`, `parseRefKey`, `fullMask`.

- [ ] **Step 1: Replace the tests** in `utils.test.ts` (drop the `fullMask` ones):
  - `parseVerseKey("EST.4.17a")` → `{ book: "EST", chapter: 4, id: "17a" }`; `parseVerseKey("GEN.1.1")` → `{ book: "GEN", chapter: 1, id: "1" }`; `null` for `"GEN.1"`, `"XYZ.1.1"`, `"GEN.1.17ab"`, `"GEN.1.a"`.
  - `parseChapterRef("EST.0")` → `{ book: "EST", chapter: 0 }`; `null` for `"XYZ.1"`, `"JHN"`, `"JHN.-1"`, `"JHN.1.2"`.
  - `verseKey("EST.4", "17a") === "EST.4.17a"`; `formatReference("Esther", 4, "17a") === "ESTHER 4:17a"`.
  - `isChapterFinished(["1", "17a"], ["1", "17a"]) === true`; `isChapterFinished(["1"], ["1", "17a"]) === false`; `isChapterFinished(undefined, ["1"]) === false`; a verse read in another version only (`["1", "2", "3"]` against `["2", "3"]`) → `true`.
  - `withVerseRead(["1"], "1")` returns the same array; `withVerseRead(undefined, "17a")` → `["17a"]`.
  - `verseIndex`: verses with ids `["2", "3"]` (AELF Psalm 3): `"1"` → 0, `"3"` → 1, `"9"` → 1, `null` → 0. Ids `["17", "17a", "18"]`: `"17a"` → 1.
  - `resumeChapter(["PSA.3", "PSA.4"], "PSA.3.1")` → `{ chapter: 0, verse: "1" }`; `resumeChapter(["EST.1", "EST.2"], "EST.0.1a")` → `{ chapter: 0, verse: null }`; `resumeChapter(["GEN.1"], "TOB.1.1")` → `{ chapter: 0, verse: null }`; `resumeChapter(["GEN.1"], null)` → `{ chapter: 0, verse: null }`.
  - `BOOK_CODES` deep-equals `Object.keys(JSON.parse(readFileSync("data/testaments.json", "utf8")))`.

- [ ] **Step 2: Run `npm test`.** Expected: FAIL on the new helpers.

- [ ] **Step 3: Implement the types and helpers** listed above. `index.ts` exports exactly the new names.

- [ ] **Step 4: Run `npm test`.** Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/domains/books
git commit -m "feat(books): verse keys with letter suffixes, 74 book codes, read helpers by verse id"
```

### Task 4: Repository over bible.db

**Files:**
- Modify: `src/domains/books/repository.ts`, `src/domains/books/index.ts`
- Test: `src/domains/books/repository.test.ts`

**Interfaces:**
- Consumes: Task 3 types; `scripts/bible-db/schema.sql`.
- Produces:
  - `type BibleDb = { getAllSync<T>(source: string, params: (string | number)[]): T[] }` (an `expo-sqlite` `SQLiteDatabase` satisfies it).
  - `createBibleRepository(db: BibleDb): { bibleChapters(version: VersionId): ChapterRef[]; getChapter(version: VersionId, ref: ChapterRef): Chapter | null; bookName(version: VersionId, code: BookCode): string | null }`.
  - `registerBibleDatabase(db: BibleDb): void`, and module-level `bibleChapters`, `getChapter`, `bookName` with the same signatures, which throw `Error("Bible database not registered")` before registration.
  - Removed: `getBook`.

- [ ] **Step 1: Write the failing tests.** Imports are relative with the `.ts` extension. Build an in-memory `DatabaseSync` from `node:sqlite`, run `readFileSync("scripts/bible-db/schema.sql")`, insert fixtures with plain `INSERT`s, including the `versions`, `books` and `chapters` rows each verse needs (`node:sqlite` enforces foreign keys by default) (versions `jnd`, `aelf`; JND books GEN (1) and DAN (2); AELF books GEN, EST, DAN; EST 4 verses `17`, `17a`, `17b` inserted out of order; JND DAN 3 rows `(23, '', NULL)` and `(91, '', '24')`), and adapt it: `{ getAllSync: (sql, params) => db.prepare(sql).all(...params) as never }`.
  - `"bibleChapters lists chapters in book order"`: `["GEN.1", "DAN.3"]` for `jnd`.
  - `"getChapter orders verses and builds keys and labels"`: AELF `EST.4` ids `["17", "17a", "17b"]`, keys `"EST.4.17a"`, labels `"17a"`; JND `DAN.3` second verse `{ key: "DAN.3.91", id: "91", label: "24" }`; `bookName` filled from `books.name`.
  - `"getChapter returns null for a chapter the version lacks"`: JND `EST.4`.
  - `"getChapter returns the same object for the same chapter"`: two calls are `===`.
  - `"bookName"`: `bookName("aelf", "EST")` is the fixture name; `bookName("jnd", "EST") === null`.
  - `"queries throw before registration"`: `assert.throws(() => bibleChapters("jnd"), /Bible database not registered/)`.

- [ ] **Step 2: Run `npm test`.** Expected: FAIL.

- [ ] **Step 3: Implement.** `getChapter`: one query `SELECT verse, suffix, label, text FROM verses WHERE version = ? AND book = ? AND chapter = ? ORDER BY verse, suffix`; `id = verse + suffix`; `label = row.label ?? id`; null when there are no rows. Cache the last 4 chapters, keyed `"<version>:<ref>"` (drop the oldest). Load each version's books once into a `Map` for `bookName`. Keep the header comment: this is the only file that knows where the text comes from.

- [ ] **Step 4: Run `npm test`.** Expected: PASS (an `ExperimentalWarning` for SQLite is fine).

- [ ] **Step 5: Commit**

```bash
git add src/domains/books
git commit -m "feat(books): chapter queries over bible.db with a small cache"
```

### Task 5: Reading state by verse id, current version

**Files:**
- Modify: `src/domains/books/store.ts`

**Interfaces:**
- Consumes: `withVerseRead`, `isChapterFinished` (Task 3).
- Produces:
  - `BookState = { read: Record<string, string[]>; likes: Record<string, true>; resume: string | null; version: VersionId }`. `read` is keyed `"EST.4"` with verse ids; likes and resume hold verse keys. Default `version: DEFAULT_VERSION`; a saved version not in `VERSION_IDS` loads as the default.
  - `bookStore.markVerseRead(ref: ChapterRef, id: string)`, `bookStore.markChapterRead(ref: ChapterRef, ids: string[])`, `toggleLike(key: string): boolean`, `setResume(key: string)`, `setVersion(version: VersionId)`.

- [ ] **Step 1: Implement the new shape.** `markVerseRead` writes only when `withVerseRead` returns a new array; `markChapterRead` writes only when the chapter isn't already finished, and merges `ids` into what is read. Keep the key `oliva.books.v1` and update the file's header comment (verse ids, not a bitset; likes are shared across versions).

- [ ] **Step 2: Run `npm test`.** Expected: PASS (the store isn't loaded by tests; this checks nothing else broke).

- [ ] **Step 3: Commit**

```bash
git add src/domains/books/store.ts
git commit -m "feat(books): reading progress as verse ids, current Bible version"
```

Clear the app's data on test devices after this task.

### Task 6: Open bible.db in the app

**Files:**
- Create: `metro.config.js`, `src/domains/books/bible-db.ts`
- Modify: `src/app/_layout.tsx`, `src/domains/books/index.ts`

**Interfaces:**
- Consumes: `registerBibleDatabase` (Task 4); `src/data/bible/bible-db.json` (Task 2).
- Produces: `BIBLE_DATABASE: { name: string; assetSource: { assetId: number } }`; `initBibleDatabase(db: SQLiteDatabase): Promise<void>`. Both exported from `@/domains/books`.

- [ ] **Step 1: Add `metro.config.js`:** `getDefaultConfig(__dirname)` from `expo/metro-config`, then `config.resolver.assetExts.push("db")`.

- [ ] **Step 2: Implement `bible-db.ts`.** `BIBLE_DATABASE.name` from `bible-db.json`; `assetSource: { assetId: require("@/assets/bible/bible.db") }`. `initBibleDatabase` registers the database, then deletes the previous copy: it reads the last name from `localStorage` key `oliva.bibleDb.v1`, deletes that copy when it differs from the current name (confirm the delete function's exact name in the SDK 58 docs first), and saves the current name. The file comment says it is app-side only and never loaded by tests.

- [ ] **Step 3: Wrap the root stack** in `<SQLiteProvider databaseName={BIBLE_DATABASE.name} assetSource={BIBLE_DATABASE.assetSource} onInit={initBibleDatabase}>`, inside `GestureHandlerRootView`. Move `SplashScreen.hideAsync()` into a small `HideSplash` component rendered as the provider's first child, so the splash stays until fonts **and** the database are ready.

- [ ] **Step 4: Verify on the iOS Simulator** with a development build (`npx expo run:ios`): the app opens past the splash with no red screen; Metro logs show no `Unable to resolve "@/assets/bible/bible.db"`. The feed may still be broken until Task 7.

- [ ] **Step 5: Commit**

```bash
git add metro.config.js src/domains/books src/app/_layout.tsx
git commit -m "feat(books): copy and open bible.db at launch"
```

### Task 7: The verse feed on chapters and verse ids

**Files:**
- Modify: `src/features/read/utils.ts`, `src/features/read/components/verse-feed.tsx`, `src/features/read/components/verse-slide.tsx`, `src/features/read/hooks/use-bible-session.ts`, `src/features/read/components/bible-feed-view.tsx`

**Interfaces:**
- Consumes: `getChapter`, `bibleChapters`, `verseIndex`, `resumeChapter`, `formatReference`, `useBookStore` (Tasks 3–5).
- Produces:
  - `VerseItem = { type: "verse"; key: VerseKey; chapter: number; id: string; label: string; position: number; text: string }` (`position` is 1-based in the chapter).
  - `EndItem.key = \`${ref}.end\``; `ChapterFeed = { chapter: number; items: FeedItem[] }`.
  - `buildChapterFeed(chapter: Chapter, withEnd: boolean): ChapterFeed`; `startPosition(feed: ChapterFeed, id: string | null): number` (uses `verseIndex`).
  - `ReadingSession.start: { chapter: number; verse: string | null }`; `ReadingSession.onVerseRead(ref: ChapterRef, id: string)`.
  - `useBibleSession(version: VersionId): ReadingSession`.

- [ ] **Step 1: Update `read/utils.ts`** to the types above. Drop `indexByVerse` and the empty-verse skip (no source has empty text; the build rejects it).

- [ ] **Step 2: Update `VerseFeed`.** Read `version` with `useBookStore((s) => s.version)` and pass it to `sessionChapter`, which calls `getChapter` and throws `Unknown chapter <ref>` on null. Top bar position `${item.position} / ${verses.length}`. `ProgressThread` gets the chapter's texts (memoized) and `item.position`; `onScrubEnd(position)` jumps to index `position - 1`. Mark read with `settled.id`. Title card `${target.bookName} ${target.chapter}`.

- [ ] **Step 3: Update `VerseSlide`:** `formatReference(bookName, item.chapter, item.label)`.

- [ ] **Step 4: Update `useBibleSession(version)`:** `bibleChapters(version)`, start from `resumeChapter(chapters, bookStore.get().resume)`, `onVerseRead(ref, id)`. `BibleFeedView` reads the version from the store and renders `<VerseFeed key={version} …>`, so a version switch reopens the feed on the resume verse.

- [ ] **Step 5: Verify on the Simulator.** Lire opens on Genèse 1:1 (fresh data), the reference reads `GENÈSE 1:1`, the position pill reads `1 / 31`, swiping and the 1.5 s read rule work, a firm pull past Genèse 50:26 goes to Exode 1 (all 66 books are now in Lire). Then add a temporary `bookStore.setVersion("aelf")` call (not committed): Lire shows AELF Genèse 1:1, a like made in JND shows as liked, Psaume 3 opens on 3:2 when the resume was `PSA.3.1`, and Esther 4 shows `ESTHER 4:17a` after 4:17. Remove the temporary call.

- [ ] **Step 6: Commit**

```bash
git add src/features/read
git commit -m "feat(read): verse feed on bible.db chapters, keyed by shared verse ids"
```

### Task 8: Plans, book names and the catalogue validator

**Files:**
- Modify: `src/domains/plans/utils.ts`, `src/domains/plans/utils.test.ts`, `src/features/plan/hooks/use-plan-day-session.ts`, `src/features/plan/components/plan-reading-view.tsx`, `src/features/discover/components/active-plan-card.tsx`, `scripts/validate-plans.mjs`

**Interfaces:**
- Consumes: `getChapter`, `bookName`, `useBookStore`, `bookStore.markChapterRead(ref, ids)` (Tasks 4–5); `SOURCES` (Task 1).
- Produces: `planDayStart(plan, progress, day): { chapter: number; verse: string | null }`.

- [ ] **Step 1: Write the failing tests** in `plans/utils.test.ts` (update the existing `planDayStart` cases to expect string ids and `verse: null` for the day start):
  - `"planDayStart reopens on a lettered resume verse"`: day `["EST.4"]`, `resume: "EST.4.17a"` → `{ chapter: 0, verse: "17a" }`.
  - `"planDayStart ignores a malformed resume"`: `resume: "EST.4.x"` → the day's first unfinished chapter with `verse: null`.

- [ ] **Step 2: Run `npm test`.** Expected: FAIL.

- [ ] **Step 3: Implement `planDayStart`** with the id pattern `/^\d+[a-z]?$/`, keeping type-only imports.

- [ ] **Step 4: Run `npm test`.** Expected: PASS.

- [ ] **Step 5: Update the plan feature.** `usePlanDaySession`: `onVerseRead(ref, id)`; `arrive` marks each chapter with `getChapter(version, ref)?.verses.map((v) => v.id)` (skipping null), where `version` is `bookStore.get().version`. `PlanReadingView` and `ActivePlanCard`: `const version = useBookStore((s) => s.version)` and `bookName(version, code as BookCode) ?? code` passed to `dayChapters`.

- [ ] **Step 6: Update `validate-plans.mjs`.** Load every `SOURCES` file; a ref must exist in each, with the error `${ref} doesn't exist in <id> (<file>).`; drop the `src/data/bible` check; words still come from JND. Update the header comment.

- [ ] **Step 7: Check the validator.** Run `npm run validate:plans`. Expected: `OK: …`. Copy the catalogue to the scratchpad, change one ref to `EST.0`, and run `node scripts/validate-plans.mjs <copy>`. Expected: exit 1 with `EST.0 doesn't exist in jnd (data/jnd.json).`

- [ ] **Step 8: Run `npm run typecheck` and `npm run lint`.** Expected: no errors.

- [ ] **Step 9: Verify on the Simulator.** Start « Commencer par Jean », read a few verses, leave and reopen: it resumes on the same verse; reaching the day-complete page marks the day done; the card on Aujourd'hui shows « Jean 1 ».

- [ ] **Step 10: Commit**

```bash
git add src/domains/plans src/features/plan src/features/discover scripts/validate-plans.mjs
git commit -m "feat(plans): plan reading on bible.db, chapters checked against every version"
```

### Task 9: Remove the JSON books and update the docs

**Files:**
- Delete: `scripts/build-bible.mjs`, `src/data/bible/GEN.json`, `src/data/bible/JHN.json`
- Modify: `docs/README.md`, `docs/engineering/architecture.md`, `docs/product/features.md`, `AGENTS.md`

- [ ] **Step 1: Delete the files** and run `grep -rn "build-bible.mjs\|data/bible/GEN\|getBook\|refKey\|fullMask" src scripts docs AGENTS.md`. Expected: matches only in dated plan/spec history under `docs/superpowers/` (leave those as they are).

- [ ] **Step 2: Update the docs.**
  - `docs/README.md`: add the spec and this plan to the map; replace the `data/jnd.json` "split per book" wording with `bible.db` and `scripts/build-bible-db.mjs` (with `versification-diff.json`).
  - `architecture.md`: `domains/books/` lists `bible-db.ts` (app-side asset and copy) and says `repository.ts` queries `bible.db`; `data/` now holds `bible/bible-db.json` and `plans/`; mention `assets/bible/bible.db`.
  - `features.md`: F3 "Reading progress rules" (stored as verse ids per chapter, shared across versions; finished per version) and the implementation status (all books of the version in Lire); F11 versification (shared verse keys, the Daniel 3 remap, labels) and data format (`bible.db` built from the normalised JSON); F15 storage (Bible text in a read-only bundled SQLite file); F16 validation (chapters must exist in every version).
  - `AGENTS.md` Data section: one line on `assets/bible/bible.db` and `npm run build:bible`.

- [ ] **Step 3: Run everything.** `npm run lint`, `npm run typecheck`, `npm test`, `npm run validate:plans`, `npm run build:bible` (unchanged name), `npx expo-doctor`. Expected: all pass, no new doctor issues.

- [ ] **Step 4: Commit**

```bash
git add -A scripts src/data docs AGENTS.md
git commit -m "docs: Bible text in bible.db, shared verse keys; remove per-book JSON"
```
