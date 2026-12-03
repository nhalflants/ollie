# Study Database Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a read-only `assets/study/study.db` from the verse studies in `data/studies/`, with one row per verse (section content and confidence) and one row per cross-reference.

**Architecture:** Pure row-building code in `scripts/study-db/rows.mjs` (tested with `node:test`) turns each study JSON into table rows. A build script, `scripts/build-study-db.mjs`, validates every study with the existing `validateStudy`, writes the SQLite file with `node:sqlite`, and writes the hashed copy name to `src/data/study/study-db.json`. It mirrors `scripts/build-bible-db.mjs` and `scripts/bible-db/`.

**Tech Stack:** Node (`node:sqlite`, `node:test`), plain ES modules (`.mjs`), no new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-03-study-database-design.md`

## Global Constraints

- Tables `verse_studies` and `verse_study_cross_refs`, exactly as in the spec's Schema section (column names, `CHECK`s, primary keys, foreign key, `WITHOUT ROWID`).
- The seven section columns, in this order: `biblical_meaning`, `historical_context`, `original_language`, `life_in_biblical_times`, `did_you_know`, `theological_significance`, `application`, each followed by `<name>_confidence`.
- Not stored: `status`, `source_ids`, `sources`, `original_language.terms`, `verse_text`, `display_reference`, `translation`, `generated`.
- A section whose status is not `ok` has `NULL` content and `NULL` confidence.
- `suffix` is `''` for every current study; `language` comes from the study's `language` field.
- A single-verse cross-reference has `to_verse_end = to_verse_start`. There is no position column and no quoted text.
- A study with a `validateStudy` error fails the build. Warnings are printed and don't.
- The copy name is `study-<12 hex chars>.db`, a sha256 of the schema plus the rows, and is the same for the same input whatever order the files are read in.
- The app doesn't open `study.db` yet (out of scope).

## Review Focus

1. **Two study files for the same verse** (for example a copy left in the wrong folder): the build should stop and name the verse key, not fail with a raw `UNIQUE constraint failed`. Pinned in Task 1 (`studyDbRows` throws).
2. **A study citing the same passage twice in `cross_references`**: the build should stop and name both the verse and the target. Pinned in Task 1.
3. **A section that isn't `ok` but still has a confidence** (the JSON schema allows it): both columns are stored as `NULL`. Pinned in Task 1.
4. **Files read in a different order** (another machine, another filesystem): the same copy name, so the app doesn't copy the file again for nothing. Pinned in Task 1.
5. **A range cross-reference** (`JHN.1.1-3`, 53 of the 288 today) stores 1 and 3. A single verse stores the same number twice. Pinned in Task 1.

---

### Task 1: Schema and row building

**Files:**
- Create: `scripts/study-db/schema.sql`
- Create: `scripts/study-db/rows.mjs`
- Test: `scripts/study-db/rows.test.mjs`

**Interfaces:**
- Consumes: `parseKey(key) → { book, chapter, from, to }` from `scripts/study/bible.mjs` (throws on a bad key).
- Produces:
  - `STUDY_SECTIONS: string[]`, the seven section names in column order.
  - `studyRows(study) → { study: StudyRow, crossRefs: CrossRefRow[] }`
  - `studyDbRows(studies: object[]) → { studies: StudyRow[], crossRefs: CrossRefRow[] }`. It sorts by `(language, book, chapter, verse, suffix)` and throws on a duplicate verse or a duplicate cross-reference target.
  - `studyDbName(rows, schema = "") → "study-<hash>.db"`
  - `StudyRow = { language, book, chapter, verse, suffix, <section>, <section>_confidence ×7 }`, with keys in schema column order.
  - `CrossRefRow = { language, book, chapter, verse, suffix, to_book, to_chapter, to_verse_start, to_verse_end, relationship }`

- [ ] **Step 1: Write `schema.sql`**

Copy the two `CREATE TABLE` statements from the spec's Schema section. Add a header comment naming the spec and saying the file is read-only in the app, in the style of `scripts/bible-db/schema.sql`.

- [ ] **Step 2: Write the failing tests** in `scripts/study-db/rows.test.mjs`

Build a minimal study fixture: `reference: "GEN.3.15"`, `language: "fr"`, `biblical_meaning` ok with content `"Sens."` and confidence 0.8, `historical_context` with status `insufficient_evidence` but confidence 0.5, `original_language` ok with `terms: [{…}]`, the rest ok, and `cross_references` `[{ reference: "HEB.2.14", … relationship: "Écho." }, { reference: "JHN.1.1-3", … }]`.

```js
test("a study becomes one row keyed by language and verse", () => {
  const { study } = studyRows(fixture());
  assert.deepEqual(
    Object.keys(study).slice(0, 7),
    ["language", "book", "chapter", "verse", "suffix", "biblical_meaning", "biblical_meaning_confidence"],
  );
  assert.equal(Object.keys(study).length, 5 + 2 * 7);
  assert.deepEqual(
    [study.language, study.book, study.chapter, study.verse, study.suffix],
    ["fr", "GEN", 3, 15, ""],
  );
  assert.equal(study.biblical_meaning, "Sens.");
  assert.equal(study.biblical_meaning_confidence, 0.8);
});

test("a section that is not ok stores null content and null confidence", () => {
  const { study } = studyRows(fixture());
  assert.equal(study.historical_context, null);
  assert.equal(study.historical_context_confidence, null);
});

test("terms, statuses and sources are not stored", () => {
  const { study } = studyRows(fixture());
  assert.ok(!JSON.stringify(study).includes("terms"));
  assert.ok(!Object.keys(study).some((k) => /status|source|terms|verse_text/.test(k)));
});

test("cross-references keep the target and relationship only", () => {
  const { crossRefs } = studyRows(fixture());
  assert.deepEqual(crossRefs[0], {
    language: "fr", book: "GEN", chapter: 3, verse: 15, suffix: "",
    to_book: "HEB", to_chapter: 2, to_verse_start: 14, to_verse_end: 14, relationship: "Écho.",
  });
  assert.deepEqual([crossRefs[1].to_verse_start, crossRefs[1].to_verse_end], [1, 3]);
});

test("two studies of the same verse throw, naming the key", () => {
  assert.throws(() => studyDbRows([fixture(), fixture()]), /fr GEN\.3\.15/);
});

test("the same cross-reference twice in one study throws", () => {
  const s = fixture();
  s.cross_references.push({ ...s.cross_references[0] });
  assert.throws(() => studyDbRows([s]), /GEN\.3\.15.*HEB\.2\.14/);
});

test("the name does not depend on file order", () => {
  const a = fixture();
  const b = { ...fixture(), reference: "GEN.3.16" };
  assert.equal(studyDbName(studyDbRows([a, b])), studyDbName(studyDbRows([b, a])));
  assert.match(studyDbName(studyDbRows([a])), /^study-[0-9a-f]{12}\.db$/);
});

test("the name changes when the content changes", () => {
  const a = fixture();
  const b = fixture();
  b.sections.biblical_meaning.content = "Autre sens.";
  assert.notEqual(studyDbName(studyDbRows([a])), studyDbName(studyDbRows([b])));
});
```

- [ ] **Step 3: Run the tests to check they fail**

Run: `node --test scripts/study-db/rows.test.mjs`
Expected: FAIL, because `./rows.mjs` can't be found.

- [ ] **Step 4: Implement `rows.mjs`**

Read the sections from `study.sections[name]`, except `application`, which is read from `study.application`. Keep the content and confidence only when `status === "ok"`. Get the key with `parseKey(study.reference).from`, and each target's start and end with `parseKey(ref.reference)`. `studyDbName` hashes like `bibleDbName` in `scripts/bible-db/rows.mjs` (sha256 of the schema, then `JSON.stringify(rows)`, first 12 hex characters).

- [ ] **Step 5: Run the tests to check they pass**

Run: `node --test scripts/study-db/rows.test.mjs`
Expected: all 8 tests pass.

- [ ] **Step 6: Commit**

```bash
git add scripts/study-db/
git commit -m "feat(study-db): schema and row building for verse studies"
```

---

### Task 2: Build script, the database and docs

**Files:**
- Create: `scripts/build-study-db.mjs`
- Create (generated): `assets/study/study.db`, `src/data/study/study-db.json`
- Modify: `package.json` (`scripts`), `docs/README.md` (map), `docs/product/features.md` (F5 "Content & data", F15 "Storage"), `AGENTS.md` ("Data"), the spec's front matter (`status: approved 2026-12-03 · built 2026-12-03`)

**Interfaces:**
- Consumes: `STUDY_SECTIONS`, `studyDbRows`, `studyDbName` (Task 1); `validateStudy(study) → { errors: string[], warnings: string[] }` from `scripts/validate-study.mjs`.
- Produces: `npm run build:study`; `assets/study/study.db`; `src/data/study/study-db.json` = `{ "name": "study-<hash>.db" }`.

- [ ] **Step 1: Write `scripts/build-study-db.mjs`**

Start with a header comment in the style of `build-bible-db.mjs`: usage, input, output, and why the name is hashed. Then, in order:

1. Read every `data/studies/<BOOK>/*.json`. A file that isn't valid JSON fails the build and names the file.
2. Run `validateStudy` on each. Print warnings with the file name. If any study has errors, print them all and exit with code 1 before touching the database.
3. `studyDbRows(studies)`.
4. Delete and recreate `assets/study/study.db`, run `schema.sql`, insert the rows in one transaction, run `PRAGMA foreign_key_check` (exit 1 on any violation), then `VACUUM`.
5. Write `src/data/study/study-db.json` with `studyDbName(rows, schema)`.
6. Print `<n> studies, <m> cross-references`.

Add `"build:study": "node scripts/build-study-db.mjs"` to `package.json`, next to `build:bible`.

- [ ] **Step 2: Run the build**

Run: `npm run build:study`
Expected: `50 studies, 288 cross-references`, then the copy name. Exit code 0.

- [ ] **Step 3: Check the database**

Run:
```bash
sqlite3 assets/study/study.db "SELECT count(*) FROM verse_studies; SELECT count(*) FROM verse_study_cross_refs; SELECT count(*) FROM verse_study_cross_refs WHERE to_verse_end > to_verse_start; SELECT sum((biblical_meaning IS NULL) + (historical_context IS NULL) + (original_language IS NULL) + (life_in_biblical_times IS NULL) + (did_you_know IS NULL) + (theological_significance IS NULL) + (application IS NULL)) FROM verse_studies; SELECT to_book, to_chapter, to_verse_start, to_verse_end FROM verse_study_cross_refs WHERE book='GEN' AND chapter=3 AND verse=15 ORDER BY to_book;"
```
Expected, line by line:
- `50`, `288` and `53`: the studies, the cross-references, and the cross-references that cover a range.
- `13`: the empty sections (11 `insufficient_evidence` + 2 `not_applicable`).
- The six GEN.3.15 targets: `1JN|3|8|8`, `GAL|4|4|4`, `GEN|3|14|14`, `HEB|2|14|14`, `REV|12|9|9`, `ROM|16|20|20`.

- [ ] **Step 4: Check that the build is deterministic and that it stops on a bad study**

Run `npm run build:study` again. Expected: the same name in `src/data/study/study-db.json` (`git diff --stat src/data/study` is empty).

Then copy a study to a scratch name in the same folder, for example `cp data/studies/GEN/GEN.3.15.json data/studies/GEN/dup.json`, and run the build. Expected: exit 1 with a message naming `fr GEN.3.15`. Delete the copy and rebuild.

- [ ] **Step 5: Update the docs**

- **`docs/README.md`:** a map row for `assets/study/study.db` · `scripts/build-study-db.mjs` · `scripts/study-db/`, pointing at the spec, with when to read it. Also a row for this plan and one for the spec.
- **F5 "Content & data":** studies are bundled in `assets/study/study.db` (built by `npm run build:study` from `data/studies/`). Cross-reference quotes come from `bible.db` in the reader's version.
- **F15 "Storage":** study notes are in a separate read-only `assets/study/study.db`.
- **`AGENTS.md` "Data":** one bullet. The app reads studies from `assets/study/study.db`, never from `data/studies/`. Rebuild with `npm run build:study` after adding or changing studies.
- **The spec's front matter:** `status` and `updated`.

- [ ] **Step 6: Run the full checks**

Run: `npm test && npx tsc --noEmit && npx expo lint`
Expected: everything passes. There's no app code change, so typecheck and lint should be unchanged.

- [ ] **Step 7: Commit**

```bash
git add scripts/build-study-db.mjs package.json assets/study/study.db src/data/study/study-db.json docs/ AGENTS.md
git commit -m "feat(study-db): build assets/study/study.db from verse studies"
```
