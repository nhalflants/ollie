// Books domain: pure helpers for verse addresses and reading progress. No React, no storage.

import { BOOK_CODES, type BookCode, type ChapterRef, type VerseRef } from "./types.ts";

export const refKey = ({ book, chapter, verse }: VerseRef) => `${book}.${chapter}.${verse}`;
export const chapterKey = (book: BookCode, chapter: number) => `${book}.${chapter}`;

const isBookCode = (code: string): code is BookCode => (BOOK_CODES as readonly string[]).includes(code);

/** "JHN.3" → { book: "JHN", chapter: 3 }, or null for an unknown book or a malformed ref. */
export function parseChapterRef(ref: string): { book: BookCode; chapter: number } | null {
  const [book, chapter, ...rest] = ref.split(".");
  const n = Number(chapter);
  if (rest.length > 0 || !isBookCode(book) || !Number.isInteger(n) || n < 1) return null;
  return { book, chapter: n };
}

/** The chapter's ref, typed. */
export const chapterRef = (book: BookCode, chapter: number) => `${book}.${chapter}` as ChapterRef;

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

/** A read mask with every verse that has text marked read: "1" per verse with text, "0" for an empty verse. */
export function fullMask(verses: string[]): string {
  return verses.map((text) => (text === "" ? "0" : "1")).join("");
}
