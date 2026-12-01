// Public API of the books domain. Import from "@/domains/books"; files inside this folder import each other directly.

export { BOOK_CODES, type Book, type BookCode, type VerseRef } from "./types";
export { getBook } from "./repository";
export { bookStore, useBookStore, type BookState } from "./store";
export { chapterKey, countRead, formatReference, isChapterFinished, parseRefKey, refKey } from "./utils";
