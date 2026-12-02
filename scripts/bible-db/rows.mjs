// Pure helpers for scripts/build-bible-db.mjs: one normalised source → the rows of bible.db's four tables,
// the versification diff between versions, and the hashed database file name.
// Rules (spec: docs/superpowers/specs/2026-12-02-bible-database-design.md):
// - label "17a" → verse 17, suffix "a", label NULL (shown as "17a");
// - label "3-4" → verse 3, suffix "", label "3-4";
// - KEY_REMAPS move a row's key (JND Daniel 3:24–33 → 91–100) and keep its own number as label;
// - empty text, unknown books, unreadable labels and duplicate keys fail the build.

import { createHash } from "node:crypto";

const LETTERED = /^(\d+)([a-z])$/;
const RANGE = /^\d+-\d+$/;

/** "EST.4.17a": the verse key shared by every version. */
export const verseKeyOf = ({ book, chapter, verse, suffix }) => `${book}.${chapter}.${verse}${suffix}`;

/** Rows for one version. `testaments` maps every known book code to "old" or "new". */
export function versionRows(id, source, testaments, remaps = []) {
  const version = { id, title: source.meta.title, copyright: source.meta.rights.copyright };
  const books = [];
  const chapters = new Map();
  const verses = [];
  const keys = new Set();

  for (const v of source.verses) {
    const at = `${id} ${v.code}.${v.chapter}.${v.verse}${v.label === undefined ? "" : ` (label ${v.label})`}`;
    if (!(v.code in testaments)) throw new Error(`Unknown book ${v.code} (${at})`);
    if (!books.some((b) => b.code === v.code)) {
      books.push({ code: v.code, position: books.length + 1, name: v.book, testament: testaments[v.code] });
    }

    const text = (v.text ?? "").trim();
    if (text === "") throw new Error(`Empty text at ${at}`);

    let verse = v.verse;
    let suffix = "";
    let label = null;
    if (v.label !== undefined) {
      const lettered = LETTERED.exec(v.label);
      if (lettered) suffix = lettered[2];
      else if (RANGE.test(v.label)) label = v.label;
      else throw new Error(`Unreadable label "${v.label}" at ${at}`);
    }
    const remap = remaps.find((r) => r.book === v.code && r.chapter === v.chapter && verse >= r.first && verse <= r.last);
    if (remap) {
      label = String(verse);
      verse += remap.offset;
    }

    const row = { book: v.code, chapter: v.chapter, verse, suffix, label, text };
    const key = verseKeyOf(row);
    if (keys.has(key)) throw new Error(`Duplicate key ${key} at ${at}`);
    keys.add(key);
    verses.push(row);

    const chapterId = `${v.code}.${v.chapter}`;
    const chapter = chapters.get(chapterId) ?? { book: v.code, chapter: v.chapter, verse_count: 0 };
    chapter.verse_count++;
    chapters.set(chapterId, chapter);
  }

  return { version, books, chapters: [...chapters.values()], verses };
}

/**
 * For each ordered pair of versions "a→b": the keys a has and b lacks, sorted, in the books both have,
 * plus the code of each book b lacks entirely.
 */
export function versificationDiff(all) {
  const diff = {};
  for (const a of all) {
    for (const b of all) {
      if (a === b) continue;
      const bBooks = new Set(b.books.map((book) => book.code));
      const bKeys = new Set(b.verses.map(verseKeyOf));
      const missing = a.books.filter((book) => !bBooks.has(book.code)).map((book) => book.code);
      for (const row of a.verses) {
        if (bBooks.has(row.book) && !bKeys.has(verseKeyOf(row))) missing.push(verseKeyOf(row));
      }
      diff[`${a.version.id}→${b.version.id}`] = missing.sort();
    }
  }
  return diff;
}

/**
 * "bible-<12 hex>.db": changes whenever any row or the schema changes, so an app update copies the new file
 * (SQLiteProvider keeps an existing copy under the same name).
 */
export function bibleDbName(all, schema = "") {
  return `bible-${createHash("sha256").update(schema).update(JSON.stringify(all)).digest("hex").slice(0, 12)}.db`;
}
