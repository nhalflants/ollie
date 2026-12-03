// Book picker helpers (F7): pure functions, no React. Search, testament sections and copy
// (spec: docs/superpowers/specs/2026-12-03-book-picker-design.md).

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

/** Where a book sits in the sections, or null when it isn't listed. */
export function bookLocation(
  sections: BookSection[],
  code: BookCode | null,
): { sectionIndex: number; itemIndex: number } | null {
  if (!code) return null;
  for (const [sectionIndex, section] of sections.entries()) {
    const itemIndex = section.data.findIndex((b) => b.code === code);
    if (itemIndex !== -1) return { sectionIndex, itemIndex };
  }
  return null;
}

/** « 1 chapitre », « 50 chapitres ». */
export const chapterCountLabel = (count: number) => (count === 1 ? "1 chapitre" : `${count} chapitres`);

/** Shown when the search matches no book. */
export const noMatchMessage = (query: string) => `Aucun livre ne correspond à « ${query.trim()} ».`;
