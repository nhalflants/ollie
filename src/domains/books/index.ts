// Public API of the books domain. Import from "@/domains/books"; files inside this folder import each other directly.

export {
  BOOK_CODES,
  DEFAULT_VERSION,
  VERSION_IDS,
  type BookCode,
  type BookSummary,
  type Chapter,
  type ChapterRef,
  type Verse,
  type VerseKey,
  type VerseRef,
  type Testament,
  type VersionId,
} from "./types";
export { bibleChapters, bookList, bookName, getChapter, registerBibleDatabase, verseIds, type BibleDb } from "./repository";
export { bookStore, useBookStore, useChapterJumps, type BookState } from "./store";
export {
  chapterRef,
  countRead,
  finishedChapters,
  formatReference,
  isBookFinished,
  isChapterFinished,
  parseChapterRef,
  parseVerseKey,
  resumeChapter,
  verseIndex,
  verseKey,
  verseNumber,
  withVerseRead,
  withoutChapter,
} from "./utils";
export { BIBLE_DATABASE, initBibleDatabase } from "./bible-db";
