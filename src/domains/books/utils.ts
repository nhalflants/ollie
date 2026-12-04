// Books domain: pure helpers for verse keys and reading progress. No React, no storage.

import { BOOK_CODES, type BookCode, type BookSummary, type ChapterRef, type Verse, type VerseKey, type VerseRef } from "./types.ts";

const CHAPTER_REF = /^([A-Z0-9]{3})\.(\d+)$/;
const VERSE_KEY = /^([A-Z0-9]{3})\.(\d+)\.(\d+[a-z]?)$/;

const isBookCode = (code: string): code is BookCode => (BOOK_CODES as readonly string[]).includes(code);

/** The chapter's ref, typed. */
export const chapterRef = (book: BookCode, chapter: number) => `${book}.${chapter}` as ChapterRef;

/** "JHN.3" → { book: "JHN", chapter: 3 }, or null for an unknown book or a malformed ref. */
export function parseChapterRef(ref: string): { book: BookCode; chapter: number } | null {
  const match = CHAPTER_REF.exec(ref);
  if (!match || !isBookCode(match[1])) return null;
  return { book: match[1], chapter: Number(match[2]) };
}

/** ("EST.4", "17a") → "EST.4.17a". */
export const verseKey = (ref: ChapterRef, id: string) => `${ref}.${id}` as VerseKey;

/** "EST.4.17a" → { book: "EST", chapter: 4, id: "17a" }, or null. */
export function parseVerseKey(key: string): VerseRef | null {
  const match = VERSE_KEY.exec(key);
  if (!match || !isBookCode(match[1])) return null;
  return { book: match[1], chapter: Number(match[2]), id: match[3] };
}

/** The verse number of an id: "17a" → 17. */
export const verseNumber = (id: string) => parseInt(id, 10);

/** "ESTHER 4:17a" — the reference label under a verse (design-system §4.3). */
export function formatReference(bookName: string, chapter: number, label: string) {
  return `${bookName.toLocaleUpperCase("fr")} ${chapter}:${label}`;
}

/** Number of verses read in a chapter. */
export const countRead = (read: string[] | undefined) => read?.length ?? 0;

/** The chapter's read verse ids with `id` added; the same array when it is already there. */
export function withVerseRead(read: string[] | undefined, id: string): string[] {
  if (read?.includes(id)) return read;
  return [...(read ?? []), id];
}

/**
 * A chapter is finished in a version when every verse that version has is read
 * (product decision 2026-11-30). Verses read in another version only don't count against it.
 */
export function isChapterFinished(read: string[] | undefined, ids: string[]): boolean {
  const done = new Set(read);
  return ids.every((id) => done.has(id));
}

type ReadMap = Record<string, string[]>;
type VerseIdsOf = (ref: ChapterRef) => string[];

/**
 * Whether one chapter of a book is finished in a version. A read list shorter than the verse count can't be
 * complete, so `verseIdsOf` (a query) only runs for chapters that pass that test.
 */
function chapterIsFinished(code: BookCode, chapter: BookSummary["chapters"][number], read: ReadMap, verseIdsOf: VerseIdsOf) {
  const ref = chapterRef(code, chapter.chapter);
  const ids = read[ref];
  return (ids?.length ?? 0) >= chapter.verseCount && isChapterFinished(ids, verseIdsOf(ref));
}

/** A book is finished in a version when every chapter that version has is finished (book picker, F7). */
export function isBookFinished(book: BookSummary, read: ReadMap, verseIdsOf: VerseIdsOf): boolean {
  return book.chapters.every((c) => chapterIsFinished(book.code, c, read, verseIdsOf));
}

/** The numbers of the book's chapters finished in this version (chapter page, F7). */
export function finishedChapters(book: BookSummary, read: ReadMap, verseIdsOf: VerseIdsOf): Set<number> {
  return new Set(book.chapters.filter((c) => chapterIsFinished(book.code, c, read, verseIdsOf)).map((c) => c.chapter));
}

/** The read lists without one chapter (mark as unread); the same object when it has none. */
export function withoutChapter(read: ReadMap, ref: ChapterRef): ReadMap {
  if (!(ref in read)) return read;
  const { [ref]: _removed, ...rest } = read;
  return rest;
}

/**
 * Where a chapter opens for verse `id`: that verse, else the first verse after it (a version may lack it,
 * e.g. a Psalm heading), else the last verse. Null opens on the first verse.
 */
export function verseIndex(verses: Verse[], id: string | null): number {
  if (id === null) return 0;
  const exact = verses.findIndex((v) => v.id === id);
  if (exact !== -1) return exact;
  const n = verseNumber(id);
  const after = verses.findIndex((v) => verseNumber(v.id) >= n);
  return after !== -1 ? after : Math.max(0, verses.length - 1);
}

/**
 * Where a session over `chapters` opens for the resume key: its chapter and verse id; when the version lacks that
 * chapter, the same book's first chapter; otherwise the first chapter.
 */
export function resumeChapter(chapters: ChapterRef[], resume: string | null): { chapter: number; verse: string | null } {
  const ref = resume ? parseVerseKey(resume) : null;
  if (!ref) return { chapter: 0, verse: null };
  const exact = chapters.indexOf(chapterRef(ref.book, ref.chapter));
  if (exact !== -1) return { chapter: exact, verse: ref.id };
  const sameBook = chapters.findIndex((c) => c.startsWith(`${ref.book}.`));
  return { chapter: Math.max(0, sameBook), verse: null };
}
