// Public API of the books domain. Import from "@/domains/books"; files inside this folder import each other directly.

export {
  BOOK_CODES,
  DEFAULT_VERSION,
  VERSION_IDS,
  type BookCode,
  type Chapter,
  type ChapterRef,
  type Verse,
  type VerseKey,
  type VerseRef,
  type VersionId,
} from "./types";
export { bibleChapters, bookName, getChapter, registerBibleDatabase, type BibleDb } from "./repository";
export { bookStore, useBookStore, type BookState } from "./store";
export {
  chapterRef,
  countRead,
  formatReference,
  isChapterFinished,
  parseChapterRef,
  parseVerseKey,
  resumeChapter,
  verseIndex,
  verseKey,
  verseNumber,
  withVerseRead,
} from "./utils";
export { BIBLE_DATABASE, initBibleDatabase } from "./bible-db";
