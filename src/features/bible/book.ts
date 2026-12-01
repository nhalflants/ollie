// Bible text access. Books are pre-split from data/jnd.json by scripts/build-bible.mjs
// into src/data/bible/<CODE>.json, so the app only bundles what it reads.

export type BookCode = "GEN" | "JHN";

export type Book = {
  code: BookCode;
  /** Localised book name from the translation, e.g. "Genèse". */
  name: string;
  /** chapters[c - 1][v - 1] is the text of verse c:v ("" when the source has no text). */
  chapters: string[][];
};

/** Books bundled in this build. Add a line here after running `npm run build:bible`. */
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

/** A verse address, written `GEN.1.3` in data and storage (AGENTS.md convention). */
export type VerseRef = { book: BookCode; chapter: number; verse: number };

export const refKey = ({ book, chapter, verse }: VerseRef) => `${book}.${chapter}.${verse}`;
export const chapterKey = (book: BookCode, chapter: number) => `${book}.${chapter}`;

export function parseRefKey(key: string): VerseRef | null {
  const [book, chapter, verse] = key.split(".");
  if (!(book in BOOK_LOADERS) || !chapter || !verse) return null;
  return { book: book as BookCode, chapter: Number(chapter), verse: Number(verse) };
}

/** "GENÈSE 1:3" — the reference label under a verse (design-system §4.3). */
export function formatReference(bookName: string, chapter: number, verse: number) {
  return `${bookName.toLocaleUpperCase("fr")} ${chapter}:${verse}`;
}
