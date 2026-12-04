// Bible text access. The text lives in assets/bible/bible.db, built by scripts/build-bible-db.mjs and copied at launch
// (bible-db.ts registers it). This is the only file that knows where the text comes from.
// Queries are synchronous and fetch one chapter at a time (spec: docs/superpowers/specs/2026-12-02-bible-database-design.md).

import { parseChapterRef, verseKey } from "./keys.ts";
import type { BookCode, BookSummary, Chapter, ChapterRef, Testament, VersionId } from "./types.ts";

/** The part of an expo-sqlite SQLiteDatabase the repository uses (node:sqlite in tests). */
export type BibleDb = { getAllSync<T>(source: string, params: (string | number)[]): T[] };

export type BibleRepository = {
  /** Every chapter of the version, in its book order: GEN.1 … REV.22. */
  bibleChapters(version: VersionId): ChapterRef[];
  /** The chapter's verses in reading order, or null when the version lacks it. */
  getChapter(version: VersionId, ref: ChapterRef): Chapter | null;
  /** The version's name for the book, or null when the version lacks it. */
  bookName(version: VersionId, code: BookCode): string | null;
  /** Every book of the version in its book order, with its chapters ascending. */
  bookList(version: VersionId): BookSummary[];
  /** The chapter's verse ids in reading order ("17", "17a"), or [] when the version lacks it. */
  verseIds(version: VersionId, ref: ChapterRef): string[];
};

/** Chapters kept in memory: the one on screen and its neighbours. */
const CHAPTER_CACHE_SIZE = 4;

type VerseRow = { verse: number; suffix: string; label: string | null; text: string };

export function createBibleRepository(db: BibleDb): BibleRepository {
  const chapters = new Map<string, Chapter | null>();
  const names = new Map<VersionId, Map<string, string>>();
  const books = new Map<VersionId, BookSummary[]>();
  // Verse ids per "version:ref": immutable and small, and the book picker asks for every finished chapter on open.
  const ids = new Map<string, string[]>();

  const bookNames = (version: VersionId) => {
    let map = names.get(version);
    if (!map) {
      const rows = db.getAllSync<{ code: string; name: string }>("SELECT code, name FROM books WHERE version = ?", [version]);
      map = new Map(rows.map((r) => [r.code, r.name]));
      names.set(version, map);
    }
    return map;
  };

  return {
    bibleChapters(version) {
      return db
        .getAllSync<{ book: string; chapter: number }>(
          `SELECT c.book, c.chapter FROM chapters c
           JOIN books b ON b.version = c.version AND b.code = c.book
           WHERE c.version = ? ORDER BY b.position, c.chapter`,
          [version],
        )
        .map((r) => `${r.book}.${r.chapter}` as ChapterRef);
    },

    getChapter(version, ref) {
      const id = `${version}:${ref}`;
      if (chapters.has(id)) return chapters.get(id) ?? null;

      const parsed = parseChapterRef(ref);
      const rows = parsed
        ? db.getAllSync<VerseRow>(
            "SELECT verse, suffix, label, text FROM verses WHERE version = ? AND book = ? AND chapter = ? ORDER BY verse, suffix",
            [version, parsed.book, parsed.chapter],
          )
        : [];
      const chapter: Chapter | null =
        !parsed || rows.length === 0
          ? null
          : {
              ref,
              book: parsed.book,
              bookName: bookNames(version).get(parsed.book) ?? parsed.book,
              chapter: parsed.chapter,
              verses: rows.map((r) => {
                const verseId = `${r.verse}${r.suffix}`;
                return { key: verseKey(ref, verseId), id: verseId, label: r.label ?? verseId, text: r.text };
              }),
            };

      chapters.set(id, chapter);
      if (chapters.size > CHAPTER_CACHE_SIZE) chapters.delete(chapters.keys().next().value as string);
      return chapter;
    },

    bookName(version, code) {
      return bookNames(version).get(code) ?? null;
    },

    bookList(version) {
      const cached = books.get(version);
      if (cached) return cached;
      const rows = db.getAllSync<{ code: string; name: string; testament: Testament; chapter: number; verse_count: number }>(
        `SELECT b.code, b.name, b.testament, c.chapter, c.verse_count FROM books b
         JOIN chapters c ON c.version = b.version AND c.book = b.code
         WHERE b.version = ? ORDER BY b.position, c.chapter`,
        [version],
      );
      const list: BookSummary[] = [];
      for (const r of rows) {
        let book = list.at(-1);
        if (book?.code !== r.code) {
          book = { code: r.code as BookCode, name: r.name, testament: r.testament, chapters: [] };
          list.push(book);
        }
        book.chapters.push({ chapter: r.chapter, verseCount: r.verse_count });
      }
      books.set(version, list);
      return list;
    },

    verseIds(version, ref) {
      const id = `${version}:${ref}`;
      const cached = ids.get(id);
      if (cached) return cached;
      const parsed = parseChapterRef(ref);
      const list = parsed
        ? db
            .getAllSync<{ verse: number; suffix: string }>(
              "SELECT verse, suffix FROM verses WHERE version = ? AND book = ? AND chapter = ? ORDER BY verse, suffix",
              [version, parsed.book, parsed.chapter],
            )
            .map((r) => `${r.verse}${r.suffix}`)
        : [];
      ids.set(id, list);
      return list;
    },
  };
}

let registered: BibleRepository | null = null;

/** Called once the app has copied and opened bible.db (bible-db.ts). */
export function registerBibleDatabase(db: BibleDb): void {
  registered = createBibleRepository(db);
}

function repository(): BibleRepository {
  if (!registered) throw new Error("Bible database not registered");
  return registered;
}

export const bibleChapters: BibleRepository["bibleChapters"] = (version) => repository().bibleChapters(version);
export const getChapter: BibleRepository["getChapter"] = (version, ref) => repository().getChapter(version, ref);
export const bookName: BibleRepository["bookName"] = (version, code) => repository().bookName(version, code);
export const bookList: BibleRepository["bookList"] = (version) => repository().bookList(version);
export const verseIds: BibleRepository["verseIds"] = (version, ref) => repository().verseIds(version, ref);
