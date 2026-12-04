// Books domain store: the app's reading progress (progress.ts), saved with the expo-sqlite localStorage polyfill
// and reading the registered bible.db, plus the hooks components subscribe with. App-side only: tests use progress.ts.

import "expo-sqlite/localStorage/install";
import { useCallback, useSyncExternalStore } from "react";

import type { BookProgress, BookState, ReadingProgress } from "./progress";
import { createReadingProgress } from "./progress";
import { bookList, bookName, verseIds } from "./repository";
import type { BookCode } from "./types";

/** The reader's progress. The repository is only queried after launch, once bible.db is registered. */
const storage = typeof localStorage === "undefined"
  ? { getItem: () => null, setItem: () => {} }
  : localStorage;
export const bookStore = createReadingProgress({ storage, repository: { bookList, verseIds } });

/** Subscribe to a slice of the books state. The selector must return a primitive or a stable reference. */
export function useBookStore<T>(selector: (s: BookState) => T): T {
  return useSyncExternalStore(bookStore.subscribe, () => selector(bookStore.get()));
}

/** Counts chapters opened from the book picker; Lire keys its feed on it to reopen at the resume point. */
export function useChapterJumps(): number {
  return useSyncExternalStore(bookStore.subscribe, bookStore.jumps);
}

/** Finished books and the current book, in the version being read (book picker, F7). */
export function useReadingProgress(): ReadingProgress {
  return useSyncExternalStore(bookStore.subscribe, bookStore.readingProgress);
}

/** One book's finished chapters and current chapter, or null for a code the version being read lacks (chapter page, F7). */
export function useBookProgress(code: string): BookProgress | null {
  return useSyncExternalStore(bookStore.subscribe, () => bookStore.bookProgress(code));
}

/** A book's name in the version being read (« Genèse »), or its code when the version lacks it. */
export function useBookName(): (code: BookCode) => string {
  const version = useBookStore((s) => s.version);
  return useCallback((code: BookCode) => bookName(version, code) ?? code, [version]);
}
