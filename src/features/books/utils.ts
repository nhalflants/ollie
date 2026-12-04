// Book picker helpers (F7): pure functions, no React. Search, testament sections and copy for the book list
// and the chapter page (specs: docs/superpowers/specs/2026-12-03-book-picker-design.md, 2026-12-04-chapter-picker-design.md).

import type { BookCode, BookSummary, Testament } from "@/domains/books";

export type BookSection = { testament: Testament; title: string; data: BookSummary[] };

const SECTION_TITLES: Record<Testament, string> = {
  old: "Ancien Testament",
  new: "Nouveau Testament",
};

/** Case-, accent- and space-insensitive form of a book name or query: "1 Corinthiens" → "1corinthiens". */
export function normalizeBookQuery(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLocaleLowerCase("fr")
    .replace(/\s+/g, "");
}

/** The books matching `query`, Old Testament then New, keeping their order. Empty sections are left out. */
export function bookSections(books: BookSummary[], query: string): BookSection[] {
  const q = normalizeBookQuery(query);
  const matches = q ? books.filter((b) => normalizeBookQuery(b.name).includes(q)) : books;
  return (["old", "new"] as const)
    .map((testament) => ({
      testament,
      title: SECTION_TITLES[testament],
      data: matches.filter((b) => b.testament === testament),
    }))
    .filter((section) => section.data.length > 0);
}

/** « 1 chapitre », « 50 chapitres ». */
export const chapterCountLabel = (count: number) => (count === 1 ? "1 chapitre" : `${count} chapitres`);

/** Shown when the search matches no book. */
export const noMatchMessage = (query: string) => `Aucun livre ne correspond à « ${query.trim()} ».`;

/** « 12 / 50 chapitres lus »: the book's progress on the chapter page. */
export const chapterProgressLabel = (done: number, total: number) => `${done} / ${total} chapitres lus`;

/** VoiceOver label of a chapter tile: « Chapitre 3, lu, en cours de lecture ». */
export function chapterTileLabel(chapter: number, finished: boolean, current: boolean): string {
  return [`Chapitre ${chapter}`, finished ? "lu" : null, current ? "en cours de lecture" : null].filter(Boolean).join(", ");
}

/** The long-press menu action: the opposite of the chapter's state. */
export const markActionLabel = (finished: boolean) => (finished ? "Marquer comme non lu" : "Marquer comme lu");

/**
 * The chapter Lire is on, when the resume verse ("GEN.5.3", "EST.0.1a") is in this book; otherwise null.
 * Parsed here rather than with the books domain, whose index loads the store.
 */
export function currentChapterIn(code: BookCode, resume: string | null): number | null {
  const [book, chapter] = resume?.split(".") ?? [];
  return book === code && chapter !== undefined ? Number(chapter) : null;
}
