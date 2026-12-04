// Books domain: verse keys and chapter refs, the addresses every version shares ("EST.4.17a", "EST.4"): parsing and
// building them, where reading opens for one, and the reference shown under a verse.
// The domain's second public entry, `@/domains/books/keys`: pure, no storage, no database, so pure files and
// `npm test` can import it at runtime. App code gets the same functions from `@/domains/books`.

import { BOOK_CODES, type BookCode, type Chapter, type ChapterRef, type ReadingPassage, type Verse, type VerseKey, type VerseRef } from "./types.ts";

export { BOOK_CODES, type BookCode, type ChapterRef, type ReadingPassage, type VerseKey, type VerseRef };

export const passageChapter = (passage: ReadingPassage): ChapterRef => typeof passage === "string" ? passage : passage.chapter;

/** Whole chapters retain their saved completion keys. Ranges never complete other ranges in that chapter. */
export const passageKey = (passage: ReadingPassage): string => typeof passage === "string"
  ? passage
  : `${passage.chapter}:${passage.from}-${passage.to}`;

/** Canonical ID order, including 17 before 17a before 17b, and 9 before 10. */
function compareVerseIds(a: string, b: string): number {
  return parseInt(a, 10) - parseInt(b, 10) || a.localeCompare(b, "en");
}

export function passageContains(passage: ReadingPassage, key: string): boolean {
  const verse = parseVerseKey(key);
  if (!verse || chapterRef(verse.book, verse.chapter) !== passageChapter(passage)) return false;
  return typeof passage === "string" ||
    (compareVerseIds(verse.id, passage.from) >= 0 && compareVerseIds(verse.id, passage.to) <= 0);
}

/** Select in repository order; invalid bounds must never silently open a whole chapter. */
export function selectPassage(chapter: Chapter, passage: ReadingPassage): Chapter {
  if (chapter.ref !== passageChapter(passage)) throw new Error("Passage chapter mismatch");
  if (typeof passage === "string") return chapter;
  const from = chapter.verses.findIndex((v) => v.id === passage.from);
  const to = chapter.verses.findIndex((v) => v.id === passage.to);
  if (from < 0 || to < from) throw new Error(`Invalid passage ${passageKey(passage)}`);
  return { ...chapter, verses: chapter.verses.slice(from, to + 1) };
}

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

/** "ESTHER 4:17a" — the reference label under a verse (design-system §4.3). */
export function formatReference(bookName: string, chapter: number, label: string) {
  return `${bookName.toLocaleUpperCase("fr")} ${chapter}:${label}`;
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
