// Books domain: pure helpers for references and where reading opens. No React, no storage.
// Verse keys and chapter refs are parsed and built in keys.ts; reading progress lives in progress.ts.

import { chapterRef, parseVerseKey, verseNumber } from "./keys.ts";
import type { ChapterRef, Verse } from "./types.ts";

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
