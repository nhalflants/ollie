// Public API of the books domain. Import from "@/domains/books"; files inside this folder import each other directly.

export { BOOK_CODES, type Book, type BookCode, type ChapterRef, type VerseRef } from "./types";
export { bibleChapters, getBook } from "./repository";
export { bookStore, useBookStore, type BookState } from "./store";
export {
  chapterKey,
  chapterRef,
  countRead,
  formatReference,
  fullMask,
  isChapterFinished,
  parseChapterRef,
  parseRefKey,
  refKey,
} from "./utils";
