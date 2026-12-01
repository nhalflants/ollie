// Read feature helpers: pure functions, no React.

import { chapterKey, refKey, type Book } from "@/domains/books";
import { chapterMotion } from "@/theme";

// Feed composition (features F3): the feed holds one chapter at a time, [v1][v2] … [vN], plus an end page
// on the last chapter of a reading session that has one (a plan day's day-complete page, F6; Lire has none).
// Changing chapter swaps the whole feed behind a title card (design-system §8.2).
// Not built yet: context cards (F4) and the book intro slide.

export type VerseItem = {
  type: "verse";
  key: string; // "GEN.1.3"
  chapter: number;
  verse: number;
  text: string;
};

export type EndItem = {
  type: "end";
  key: string; // "JHN.1.end"
  chapter: number;
};

export type FeedItem = VerseItem | EndItem;

export type ChapterFeed = {
  chapter: number;
  items: FeedItem[];
  /** Feed index of each verse that has a slide, keyed by verse number. */
  indexByVerse: Map<number, number>;
};

/** One chapter's slides: its verses with text, then the end page when `withEnd`. */
export function buildChapterFeed(book: Book, chapter: number, withEnd: boolean): ChapterFeed {
  const items: FeedItem[] = [];
  const indexByVerse = new Map<number, number>();

  book.chapters[chapter - 1].forEach((text, v) => {
    // Empty verse in the source (some versifications): skip the slide, keep numbering.
    if (text === "") return;
    const verse = v + 1;
    indexByVerse.set(verse, items.length);
    items.push({ type: "verse", key: refKey({ book: book.code, chapter, verse }), chapter, verse, text });
  });
  if (withEnd) items.push({ type: "end", key: `${chapterKey(book.code, chapter)}.end`, chapter });

  return { chapter, items, indexByVerse };
}

/** The slide a chapter opens on for `verse`: that verse, the next one with text, or the last verse. */
export function startPosition(feed: ChapterFeed, verse: number): number {
  const last = Math.max(0, ...feed.indexByVerse.keys());
  for (let v = Math.max(1, verse); v <= last; v++) {
    const index = feed.indexByVerse.get(v);
    if (index !== undefined) return index;
  }
  return lastVerseIndex(feed);
}

/** Index of the chapter's last verse (the slide before the end page, when there is one). */
export function lastVerseIndex(feed: ChapterFeed): number {
  const end = feed.items[feed.items.length - 1]?.type === "end" ? 1 : 0;
  return Math.max(0, feed.items.length - 1 - end);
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

/**
 * A deliberate pull past either end changes chapter; a light pull or a flick only bounces.
 * `hasNext` is true on the chapter's last slide when it is a verse (an end page never pulls forward).
 */
export function releaseIntent({ offsetY, maxOffsetY, hasPrev, hasNext, busy }: ReleaseInput): Direction | null {
  if (busy) return null;
  if (hasPrev && offsetY <= -chapterMotion.pull.back) return "back";
  if (hasNext && offsetY - maxOffsetY >= chapterMotion.pull.continue) return "forward";
  return null;
}
