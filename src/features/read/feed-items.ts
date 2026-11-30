// Feed composition (features F3): [v1][v2] … [vN][Selah] per chapter.
// Not built yet: context cards (F4), the Selah after a book's last chapter and the book intro slide.

import type { SceneName } from "@/theme";
import { chapterKey, refKey, type Book } from "@/features/bible/book";
import { resolveChapterScene, resolveScene } from "@/features/bible/scenes";

export type VerseItem = {
  type: "verse";
  key: string; // "GEN.1.3"
  chapter: number;
  verse: number;
  text: string;
  scene: SceneName;
};

export type SelahItem = {
  type: "selah";
  key: string; // "GEN.1.selah"
  chapter: number;
  scene: SceneName;
};

export type FeedItem = VerseItem | SelahItem;

export type Feed = {
  items: FeedItem[];
  /** Feed index of each verse, keyed "GEN.1.3". */
  indexByRef: Map<string, number>;
  /** Feed index of verse 1 (or the first verse with text) of each chapter. */
  chapterStart: number[];
};

export function buildFeed(book: Book): Feed {
  const items: FeedItem[] = [];
  const indexByRef = new Map<string, number>();
  const chapterStart: number[] = [];
  const lastChapter = book.chapters.length;

  book.chapters.forEach((verses, c) => {
    const chapter = c + 1;
    chapterStart[chapter] = items.length;
    verses.forEach((text, v) => {
      // Empty verse in the source (some versifications): skip the slide, keep numbering.
      if (text === "") return;
      const verse = v + 1;
      const key = refKey({ book: book.code, chapter, verse });
      indexByRef.set(key, items.length);
      items.push({ type: "verse", key, chapter, verse, text, scene: resolveScene(book.code, chapter, verse) });
    });
    if (chapter < lastChapter) {
      items.push({
        type: "selah",
        key: `${chapterKey(book.code, chapter)}.selah`,
        chapter,
        scene: resolveChapterScene(book.code, chapter),
      });
    }
  });

  return { items, indexByRef, chapterStart };
}
