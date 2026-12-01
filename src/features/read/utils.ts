// Read feature helpers: pure functions, no React.

import { chapterKey, parseRefKey, refKey, type Book } from "@/domains/books";
import { chapterMotion } from "@/theme";

// Feed composition (features F3): the feed holds one chapter at a time, [v1][v2] … [vN][end].
// Changing chapter swaps the whole feed behind a title card (design-system §8.2).
// Not built yet: context cards (F4) and the book intro slide.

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

// Pure rules for moving between chapters (features F3, design-system §8.2): when a pull at
// either end of the feed changes chapter, and how long each phase of the title card lasts.

export type Direction = "forward" | "back";

export type Timeline = {
  out: number;
  cardIn: number;
  hold: number;
  cardOut: number;
  in: number;
  /** When the chapter swaps: everything is hidden behind the card. */
  swapAt: number;
  total: number;
};

/** Phase lengths for one transition. Reduce Motion halves every phase except the hold. */
export function transitionTimeline(direction: Direction, reduceMotion: boolean): Timeline {
  const phases = chapterMotion[direction];
  const k = reduceMotion ? 0.5 : 1;
  const out = phases.out * k;
  const cardIn = phases.cardIn * k;
  const hold = phases.hold;
  const cardOut = phases.cardOut * k;
  const fadeIn = phases.in * k;
  const swapAt = out + cardIn + hold;
  return { out, cardIn, hold, cardOut, in: fadeIn, swapAt, total: swapAt + cardOut + fadeIn };
}

export type ReleaseInput = {
  /** FlatList contentOffset.y when the finger lifts. */
  offsetY: number;
  /** The offset of the last page: (items − 1) × page height. */
  maxOffsetY: number;
  hasPrev: boolean;
  hasNext: boolean;
  /** A transition is already running. */
  busy: boolean;
};

/** A deliberate pull past either end changes chapter; a light pull or a flick only bounces. */
export function releaseIntent({ offsetY, maxOffsetY, hasPrev, hasNext, busy }: ReleaseInput): Direction | null {
  if (busy) return null;
  if (hasPrev && offsetY <= -chapterMotion.pull.back) return "back";
  if (hasNext && offsetY - maxOffsetY >= chapterMotion.pull.continue) return "forward";
  return null;
}
