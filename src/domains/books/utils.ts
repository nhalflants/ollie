// Books domain: pure helpers for verse addresses and reading progress. No React, no storage.

import { BOOK_CODES, type BookCode, type VerseRef } from "./types";

export const refKey = ({ book, chapter, verse }: VerseRef) => `${book}.${chapter}.${verse}`;
export const chapterKey = (book: BookCode, chapter: number) => `${book}.${chapter}`;

const isBookCode = (code: string): code is BookCode => (BOOK_CODES as readonly string[]).includes(code);

export function parseRefKey(key: string): VerseRef | null {
  const [book, chapter, verse] = key.split(".");
  if (!isBookCode(book) || !chapter || !verse) return null;
  return { book, chapter: Number(chapter), verse: Number(verse) };
}

/** "GENÈSE 1:3" — the reference label under a verse (design-system §4.3). */
export function formatReference(bookName: string, chapter: number, verse: number) {
  return `${bookName.toLocaleUpperCase("fr")} ${chapter}:${verse}`;
}

/** Number of verses read in a chapter. */
export function countRead(mask: string | undefined): number {
  let n = 0;
  for (const c of mask ?? "") if (c === "1") n++;
  return n;
}

/**
 * A chapter is finished when every verse with text has been read
 * (product decision 2026-11-30; replaces the earlier "80% read + chapter end reached" rule).
 */
export function isChapterFinished(mask: string | undefined, verses: string[]): boolean {
  return verses.every((text, i) => text === "" || mask?.[i] === "1");
}
