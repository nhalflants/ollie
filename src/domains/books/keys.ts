// Books domain: verse keys and chapter refs, the addresses every version shares ("EST.4.17a", "EST.4").
// The domain's second public entry, `@/domains/books/keys`: pure, no storage, no database, so pure files and
// `npm test` can import it at runtime. App code gets the same functions from `@/domains/books`.

import { BOOK_CODES, type BookCode, type ChapterRef, type VerseKey, type VerseRef } from "./types.ts";

export { BOOK_CODES, type BookCode, type ChapterRef, type VerseKey, type VerseRef };

const CHAPTER_REF = /^([A-Z0-9]{3})\.(\d+)$/;
const VERSE_KEY = /^([A-Z0-9]{3})\.(\d+)\.(\d+[a-z]?)$/;

/** Whether `code` is a book code of some version ("GEN", "TOB"): narrows a route param or stored string. */
export const isBookCode = (code: string): code is BookCode => (BOOK_CODES as readonly string[]).includes(code);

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

/** "EST.4.17a" → { book: "EST", chapter: 4, id: "17a" }, or null for an unknown book or a malformed key. */
export function parseVerseKey(key: string): VerseRef | null {
  const match = VERSE_KEY.exec(key);
  if (!match || !isBookCode(match[1])) return null;
  return { book: match[1], chapter: Number(match[2]), id: match[3] };
}

/** The verse number of an id: "17a" → 17. */
export const verseNumber = (id: string) => parseInt(id, 10);
