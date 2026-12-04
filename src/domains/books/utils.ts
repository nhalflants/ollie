// Books domain: pure helpers for reading progress and references. No React, no storage.
// Verse keys and chapter refs are parsed and built in keys.ts.

import { chapterRef, parseVerseKey, verseNumber } from "./keys.ts";
import type { BookCode, BookSummary, ChapterRef, Verse } from "./types.ts";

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
