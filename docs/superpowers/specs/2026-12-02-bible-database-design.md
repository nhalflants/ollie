---
title: Bible text in SQLite, verse keys shared across versions (design)
status: approved 2026-12-02
updated: 2026-12-02
read-when: Before changing how Bible text is stored or loaded, adding a Bible version, or changing verse keys, likes or reading progress.
related:
  - docs/superpowers/plans/2026-12-02-bible-database.md # the implementation plan
  - docs/product/features.md # F3 reading progress, F11 translations, F15 data, F16 validation
  - docs/engineering/architecture.md
---

# Bible text in SQLite, verse keys shared across versions

From the 2026-12-02 discussion. Replaces the per-book JSON files in `src/data/bible/`.

## Why

- **Memory.** `bibleChapters()` loads every bundled book just to list chapters, and the cache keeps them all. With the 66 JND books that is about 4.4 MB of text parsed when Lire opens; with AELF, 5 MB more per version.
- **Bundle and OTA size.** `require()`d JSON becomes JavaScript: a full Bible adds about 9 MB to the JS bundle, about 18 MB with two versions, shipped again with every `eas update`.
- **Versions differ.** AELF has 8 more books, Esther chapter 0, Daniel 13–14, lettered verses (`17a`), one range (`3-4`), a verse 0, and lacks 80 JND verses. `chapters[c - 1][v - 1]` can't hold that.

## Decisions

1. **One read-only `assets/bible/bible.db`** holds every version, built by `scripts/build-bible-db.mjs` from `data/*.json` and committed (it changes only when the text does). The app opens it with `expo-sqlite`'s `SQLiteProvider` (`assetSource`) and queries one chapter at a time with the sync API.
2. **The copied file's name carries a content hash** (`bible-<hash>.db`): `SQLiteProvider` keeps an existing copy unless `forceOverwrite`, so a new name is how an app update gets new text. The previous copy is deleted.
3. **A verse key is shared by every version:** `BOOK.CHAPTER.VERSE` plus an optional lowercase letter, e.g. `GEN.1.1`, `EST.4.17a`. Likes, read progress and resume points use it, with no version. A version that lacks a verse just doesn't show it; the saved like or progress stays.
4. **The key is the row's own address,** with one exception: JND's Daniel 3:24–33 are keyed `DAN.3.91`–`DAN.3.100` (AELF's numbering, which includes the Greek additions 3:24–90), and keep "24"…"33" as their display label. No AELF text is changed or removed.
5. **Display label:** `label` when set (`"3-4"`, `"24"`), otherwise verse + suffix (`"17a"`). The only range, `TOB.9.3-4`, is keyed `TOB.9.3`.
6. **Reading progress per chapter is the set of verse ids read** (`"EST.4" → ["1", "2", "17a"]`), not a bitset: lettered verses don't fit a mask indexed by number. A chapter is finished in a version when every verse that version has is read.
7. **The current version lives in `bookStore`** (`version`, default `"jnd"`). Switching keeps the resume verse when the new version has it, else the nearest verse after it in the same chapter, else the same book's first chapter, else the start of the Bible. No picker UI yet (Settings, F13).
8. **Plans may only use chapters every version has** (`validate:plans` checks every source).
9. **A versification snapshot** (`scripts/bible-db/versification-diff.json`) lists every key one version has and another lacks. The build fails when it changes, so a rebuilt or new version can't shift numbering silently.

## Schema

```sql
CREATE TABLE versions (id TEXT PRIMARY KEY, title TEXT NOT NULL, copyright TEXT NOT NULL);
CREATE TABLE books (
  version TEXT NOT NULL REFERENCES versions(id), code TEXT NOT NULL, position INTEGER NOT NULL,
  name TEXT NOT NULL, testament TEXT NOT NULL CHECK (testament IN ('old', 'new')),
  PRIMARY KEY (version, code)) WITHOUT ROWID;
CREATE TABLE chapters (
  version TEXT NOT NULL, book TEXT NOT NULL, chapter INTEGER NOT NULL, verse_count INTEGER NOT NULL,
  PRIMARY KEY (version, book, chapter),
  FOREIGN KEY (version, book) REFERENCES books(version, code)) WITHOUT ROWID;
CREATE TABLE verses (
  version TEXT NOT NULL, book TEXT NOT NULL, chapter INTEGER NOT NULL, verse INTEGER NOT NULL,
  suffix TEXT NOT NULL DEFAULT '', label TEXT, text TEXT NOT NULL,
  PRIMARY KEY (version, book, chapter, verse, suffix),
  FOREIGN KEY (version, book, chapter) REFERENCES chapters(version, book, chapter)) WITHOUT ROWID;
```

Chapter order is `ORDER BY verse, suffix` (suffixes are single letters). User data has no foreign key: it lives in on-device stores, outside a file every update replaces.

## Examples

| Row | Key | Shown as |
|---|---|---|
| JND / AELF Genèse 1:1 | `GEN.1.1` | 1 |
| JND Daniel 3:24 | `DAN.3.91` | 24 |
| AELF Daniel 3:91 | `DAN.3.91` | 91 |
| AELF Daniel 3:24 (Greek addition) | `DAN.3.24` | 24 (no JND row) |
| AELF Esther 4:17a | `EST.4.17a` | 17a |
| AELF Tobie 9:3-4 | `TOB.9.3` | 3-4 |
| JND Psaume 3:1 (heading) | `PSA.3.1` | 1 (no AELF row) |

## Out of scope

The translation picker (F11/F13), search (FTS5 is enabled by default in `expo-sqlite`, unused for now), web support for the Bible text, downloading versions on demand, and a full versification mapping for a version numbered differently (add key remaps in the build when one comes).

## Licensing

AELF text is © AELF and needs permission before shipping. It is in `bible.db` for development; remove it from `scripts/bible-db/sources.mjs` and rebuild before any TestFlight or App Store build until permission is granted.
