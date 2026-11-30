// Feed composition (features F3): [v1][v2] … [vN][Selah] per chapter.
// Not built yet: context cards (F4), the Selah after a book's last chapter and the book intro slide.

import { chapterKey, refKey, type Book } from "@/features/bible/book";

export type VerseItem = {
  type: "verse";
  key: string; // "GEN.1.3"
  chapter: number;
  verse: number;
  text: string;
};

export type SelahItem = {
  type: "selah";
  key: string; // "GEN.1.selah"
  chapter: number;
};

export type FeedItem = VerseItem | SelahItem;

export type Feed = {
  items: FeedItem[];
  /** Feed index of each verse, keyed "GEN.1.3". */
  indexByRef: Map<string, number>;
};

export function buildFeed(book: Book): Feed {
  const items: FeedItem[] = [];
  const indexByRef = new Map<string, number>();
  const lastChapter = book.chapters.length;

  book.chapters.forEach((verses, c) => {
    const chapter = c + 1;
    verses.forEach((text, v) => {
      // Empty verse in the source (some versifications): skip the slide, keep numbering.
      if (text === "") return;
      const verse = v + 1;
      const key = refKey({ book: book.code, chapter, verse });
      indexByRef.set(key, items.length);
      items.push({ type: "verse", key, chapter, verse, text });
    });
    if (chapter < lastChapter) {
      items.push({ type: "selah", key: `${chapterKey(book.code, chapter)}.selah`, chapter });
    }
  });

  return { items, indexByRef };
}
