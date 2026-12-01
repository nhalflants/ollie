// Bible text access. Books are pre-split from data/jnd.json by scripts/build-bible.mjs
// into src/data/bible/<CODE>.json, so the app only bundles what it reads.
// This is the only file that knows where the text comes from.

import { BOOK_CODES, type Book, type BookCode, type ChapterRef } from "./types";
import { chapterRef } from "./utils";

/** One loader per bundled book: TypeScript requires an entry for every code in BOOK_CODES. */
const BOOK_LOADERS: Record<BookCode, () => Book> = {
  GEN: () => require("@/data/bible/GEN.json"),
  JHN: () => require("@/data/bible/JHN.json"),
};

const cache = new Map<BookCode, Book>();

export function getBook(code: BookCode): Book {
  let book = cache.get(code);
  if (!book) {
    book = BOOK_LOADERS[code]();
    cache.set(code, book);
  }
  return book;
}

/** Every chapter of every bundled book, in Bible order: GEN.1 … GEN.50, JHN.1 … JHN.21. */
export function bibleChapters(): ChapterRef[] {
  return BOOK_CODES.flatMap((code) => getBook(code).chapters.map((_, i) => chapterRef(code, i + 1)));
}
