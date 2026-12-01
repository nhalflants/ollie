// Books domain: the shapes of Bible text and verse addresses.

/** Books bundled in this build. Add a code here, and its loader in repository.ts, after running `npm run build:bible`. */
export const BOOK_CODES = ["GEN", "JHN"] as const;

export type BookCode = (typeof BOOK_CODES)[number];

/** A chapter address, written "JHN.1" (AGENTS.md convention, same as chapterKey()). */
export type ChapterRef = `${BookCode}.${number}`;

export type Book = {
  code: BookCode;
  /** Localised book name from the translation, e.g. "Genèse". */
  name: string;
  /** chapters[c - 1][v - 1] is the text of verse c:v ("" when the source has no text). */
  chapters: string[][];
};

/** A verse address, written `GEN.1.3` in data and storage (AGENTS.md convention). */
export type VerseRef = { book: BookCode; chapter: number; verse: number };
