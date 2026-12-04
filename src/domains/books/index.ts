// Public API of the books domain. Import from "@/domains/books"; files inside this folder import each other directly.

export {
  BOOK_CODES,
  DEFAULT_VERSION,
  VERSION_IDS,
  type BookCode,
  type BookSummary,
  type Chapter,
  type ChapterRef,
  type ReadingPassage,
  type Verse,
  type VerseKey,
  type VerseRef,
  type Testament,
  type VersionId,
} from "./types";
// Pure code (anything `npm test` loads) imports these from "@/domains/books/keys" instead: this index loads the store.
export {
  chapterRef,
  formatReference,
  isBookCode,
  parseChapterRef,
  parseVerseKey,
  passageChapter,
  passageContains,
  passageKey,
  selectPassage,
  resumeChapter,
  verseIndex,
  verseKey,
  verseNumber,
} from "./keys";
export { bibleChapters, bookList, bookName, getChapter, registerBibleDatabase, type BibleDb } from "./repository";
export type { BookProgress, BookState, ReadingProgress } from "./progress";
export { bookStore, useBookName, useBookProgress, useBookStore, useChapterJumps, useReadingProgress } from "./store";
export { BIBLE_DATABASE, initBibleDatabase } from "./bible-db";
