// Feed composition (features F3): the feed holds one chapter at a time, [v1][v2] … [vN][end].
// Changing chapter swaps the whole feed behind a title card (design-system §8.2).
// Not built yet: context cards (F4) and the book intro slide.

import { chapterKey, parseRefKey, refKey, type Book } from "@/features/bible/book";

export type VerseItem = {
  type: "verse";
  key: string; // "GEN.1.3"
  chapter: number;
  verse: number;
  text: string;
};

export type ChapterEndItem = {
  type: "chapterEnd";
  key: string; // "GEN.1.end"
  chapter: number;
};

export type FeedItem = VerseItem | ChapterEndItem;

export type ChapterFeed = {
  chapter: number;
  items: FeedItem[];
  /** Feed index of each verse that has a slide, keyed by verse number. */
  indexByVerse: Map<number, number>;
};

/** One chapter's slides: its verses with text, then its end page. */
export function buildChapterFeed(book: Book, chapter: number): ChapterFeed {
  const items: FeedItem[] = [];
  const indexByVerse = new Map<number, number>();

  book.chapters[chapter - 1].forEach((text, v) => {
    // Empty verse in the source (some versifications): skip the slide, keep numbering.
    if (text === "") return;
    const verse = v + 1;
    indexByVerse.set(verse, items.length);
    items.push({ type: "verse", key: refKey({ book: book.code, chapter, verse }), chapter, verse, text });
  });
  items.push({ type: "chapterEnd", key: `${chapterKey(book.code, chapter)}.end`, chapter });

  return { chapter, items, indexByVerse };
}

/** The chapter before or after, or null at either end of the book. */
export function neighborChapter(book: Book, chapter: number, direction: 1 | -1): number | null {
  const next = chapter + direction;
  return next >= 1 && next <= book.chapters.length ? next : null;
}

/**
 * Where the feed opens, from a resume key like "GEN.3.5". An unknown or missing key opens
 * on the first verse; a verse without text opens on the next verse that has one.
 */
export function startPosition(book: Book, resume: string | null): { chapter: number; index: number } {
  const ref = resume ? parseRefKey(resume) : null;
  const verses = ref && ref.book === book.code ? book.chapters[ref.chapter - 1] : undefined;
  if (!ref || !verses || ref.verse < 1 || ref.verse > verses.length) return { chapter: 1, index: 0 };

  const feed = buildChapterFeed(book, ref.chapter);
  for (let v = ref.verse; v <= verses.length; v++) {
    const index = feed.indexByVerse.get(v);
    if (index !== undefined) return { chapter: ref.chapter, index };
  }
  return { chapter: ref.chapter, index: lastVerseIndex(feed) };
}

/** Index of the chapter's last verse: the slide before the end page. */
export function lastVerseIndex(feed: ChapterFeed): number {
  return Math.max(0, feed.items.length - 2);
}
