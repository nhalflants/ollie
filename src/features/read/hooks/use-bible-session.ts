import { useMemo, useState } from "react";

import { bibleChapters, bookStore, resumeChapter, type ChapterRef, type VersionId } from "@/domains/books";
import { verseKey } from "@/domains/books";
import { streakStore } from "@/domains/streak";
import type { ReadingSession } from "../components/verse-feed";

/**
 * Lire's reading session (F3): every chapter of the version, in order, from the resume point, with no end page.
 * The resume key is shared by every version: when this version lacks that verse or chapter, Lire opens on the
 * next verse, or the book's first chapter (resumeChapter, verseIndex).
 * Reading here moves the Bible record and Lire's resume point only, never a plan (F16).
 */
export function useBibleSession(version: VersionId): ReadingSession {
  const chapters = useMemo(() => bibleChapters(version), [version]);
  // Read once: the feed only uses `start` when it mounts (BibleFeedView remounts it on a version change).
  const [start] = useState(() => resumeChapter(chapters, bookStore.get().resume));
  return useMemo(
    () => ({
      passages: chapters,
      start,
      onSettle: (key: string) => bookStore.setResume(key),
      onVerseRead: (ref: ChapterRef, id: string) => {
        bookStore.markVerseRead(ref, id);
        streakStore.recordEncounter(verseKey(ref, id));
      },
    }),
    [chapters, start],
  );
}
