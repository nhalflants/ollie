---
title: Verse studies in SQLite (design)
status: approved 2026-12-03 · built 2026-12-03
updated: 2026-12-03
read-when: Before changing how verse studies are stored, built or loaded by the app.
related:
  - prompts/verse_study.schema.json # the agent's output, the source of this database
  - docs/superpowers/specs/2026-12-02-bible-database-design.md # verse keys, the bible.db build this one follows
  - docs/product/features.md # F5 Study sheet
  - docs/superpowers/plans/2026-12-03-study-database.md # the implementation plan
---

# Verse studies in SQLite

From the 2026-12-03 discussion.

## Why

The biblical-researcher agent writes one JSON study per verse (`data/studies/<BOOK>/<KEY>.json`). The app needs that content in a form it can load a chapter at a time, so a reader gets deeper notes on each verse as they scroll. The agent's JSON is a working format: it carries review material (statuses, sources, review notes) that the app doesn't need.

## Decisions

1. **A separate read-only `assets/study/study.db`**, not tables in `bible.db`. Studies change far more often than Bible text. Keeping them separate means a new batch of studies doesn't force the 11 MB Bible file to be copied again. It also leaves room to download studies by book later (F5, F15).
2. **Built by `scripts/build-study-db.mjs`** (`npm run build:study`) from every `data/studies/**/*.json`, and committed, like `bible.db`. The copied file's name carries a content hash (`study-<hash>.db`, written to `src/data/study/study-db.json`) for the same reason as `bible.db`: `SQLiteProvider` keeps an existing copy.
3. **A study that fails `validate-study.mjs` fails the build.** Warnings don't.
4. **Stored for each verse:** the content of the seven sections (`biblical_meaning`, `historical_context`, `original_language`, `life_in_biblical_times`, `did_you_know`, `theological_significance`, `application`), each with its confidence. Confidence is kept so the app can hide weak sections and so we can find the sections worth regenerating.
5. **Not stored:** `status`, `source_ids`, `sources`, `original_language.terms`, `verse_text`, `display_reference`, `translation` and `generated`. A section with no content (any status other than `ok`) has `NULL` content and `NULL` confidence.
6. **The key is the verse key split into columns** (`book, chapter, verse, suffix`), as in `bible.db`'s `verses`, so a chapter's studies take one indexed query. The key stays shared across Bible versions, so one study serves JND and AELF.
7. **`language` is its own column, first in the primary key**, not folded into the verse key. It is the language of the explanations (`fr`), not a Bible version. An English study of the same verse would be a second row.
8. **Cross-references store only the target and the relationship sentence**, not the quoted text. The app reads the quote from `bible.db` in the reader's current version. A single verse has `to_verse_end = to_verse_start`. If the reader's version lacks a target verse (such as a JND psalm heading in AELF), the app shows the reference without a quote.
9. **No display position for cross-references.** Order doesn't matter, so the app sorts them in Bible order (book position from `bible.db`, then chapter, then verse). A verse can't point to the same passage twice, so the target is part of the primary key.

## Schema

```sql
CREATE TABLE verse_studies (
  language TEXT    NOT NULL,              -- BCP 47 of the explanations: 'fr'
  book     TEXT    NOT NULL,              -- GEN
  chapter  INTEGER NOT NULL,
  verse    INTEGER NOT NULL,
  suffix   TEXT    NOT NULL DEFAULT '',   -- 'a' for EST.4.17a
  biblical_meaning                    TEXT,
  biblical_meaning_confidence         REAL CHECK (biblical_meaning_confidence BETWEEN 0 AND 1),
  historical_context                  TEXT,
  historical_context_confidence       REAL CHECK (historical_context_confidence BETWEEN 0 AND 1),
  original_language                   TEXT,
  original_language_confidence        REAL CHECK (original_language_confidence BETWEEN 0 AND 1),
  life_in_biblical_times              TEXT,
  life_in_biblical_times_confidence   REAL CHECK (life_in_biblical_times_confidence BETWEEN 0 AND 1),
  did_you_know                        TEXT,
  did_you_know_confidence             REAL CHECK (did_you_know_confidence BETWEEN 0 AND 1),
  theological_significance            TEXT,
  theological_significance_confidence REAL CHECK (theological_significance_confidence BETWEEN 0 AND 1),
  application                         TEXT,
  application_confidence              REAL CHECK (application_confidence BETWEEN 0 AND 1),
  PRIMARY KEY (language, book, chapter, verse, suffix)
) WITHOUT ROWID;

CREATE TABLE verse_study_cross_refs (
  language       TEXT    NOT NULL,
  book           TEXT    NOT NULL,
  chapter        INTEGER NOT NULL,
  verse          INTEGER NOT NULL,
  suffix         TEXT    NOT NULL DEFAULT '',
  to_book        TEXT    NOT NULL,
  to_chapter     INTEGER NOT NULL,
  to_verse_start INTEGER NOT NULL,
  to_verse_end   INTEGER NOT NULL CHECK (to_verse_end >= to_verse_start),
  relationship   TEXT    NOT NULL,
  PRIMARY KEY (language, book, chapter, verse, suffix, to_book, to_chapter, to_verse_start, to_verse_end),
  FOREIGN KEY (language, book, chapter, verse, suffix)
    REFERENCES verse_studies (language, book, chapter, verse, suffix)
) WITHOUT ROWID;
```

Example: `GEN.3.15` → one `verse_studies` row `('fr', 'GEN', 3, 15, '', …)` and six cross-reference rows, one of them `('fr', 'GEN', 3, 15, '', 'HEB', 2, 14, 14, 'Le Christ prend part…')`.

## Approaches

- **A. One row per verse, one column per section (chosen).** A verse's study is one row and the table reads plainly. Adding or renaming a section means changing the schema, and a confidence threshold has to be applied per column in the app.
- **B. One row per section** (`section, content, confidence`). One confidence filter for everything and new sections without schema changes, at seven rows per verse. Not chosen.
- **C. One JSON blob per verse.** Dropped: it hides confidence from queries.

## Out of scope

- Opening `study.db` in the app, its queries and the study sheet UI (F5).
- Downloading studies from a server.
- Any language other than French.
- A "verses that point here" lookup. If it's wanted later, add an index on `(to_book, to_chapter, to_verse_start)`.

## Left to the builder

- How the build reuses `validate-study.mjs`'s checks (export a function, or run it on each file).
- Where the shared key parsing lives (`scripts/study/bible.mjs` already has `parseKey`).
- Tests next to the row-building code, in the style of `scripts/bible-db/rows.test.mjs`.
- Doc updates: a row in `docs/README.md`, F5's "Content & data" line, and F15's storage line.
