import { useMemo, useState } from "react";

import { bibleChapters, bookStore, chapterKey, parseRefKey, type ChapterRef } from "@/domains/books";
import type { ReadingSession } from "../components/verse-feed";

/** Where Lire opens: the resume point's chapter and verse, or the first verse of the Bible. */
function resumeStart(chapters: ChapterRef[]): ReadingSession["start"] {
  const ref = parseRefKey(bookStore.get().resume ?? "");
  const chapter = ref ? chapters.indexOf(chapterKey(ref.book, ref.chapter) as ChapterRef) : -1;
  return ref && chapter !== -1 ? { chapter, verse: ref.verse } : { chapter: 0, verse: 1 };
}

/**
 * Lire's reading session (F3): the whole bundled Bible in order, from the resume point, with no end page.
 * Reading here moves the Bible record and Lire's resume point only, never a plan (F16).
 */
export function useBibleSession(): ReadingSession {
  const chapters = useMemo(() => bibleChapters(), []);
  // Read once: the feed only uses `start` when it mounts.
  const [start] = useState(() => resumeStart(chapters));
  return useMemo(
    () => ({
      chapters,
      start,
      onSettle: (key: string) => bookStore.setResume(key),
      onVerseRead: (ref: ChapterRef, verse: number) => bookStore.markVerseRead(ref, verse),
    }),
    [chapters, start],
  );
}
