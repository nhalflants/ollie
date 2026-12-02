// Read feature helpers: pure functions, no React.

import { verseIndex, type Chapter, type VerseKey } from "@/domains/books";
import { chapterMotion } from "@/theme";

// Feed composition (features F3): the feed holds one chapter at a time, [v1][v2] … [vN], plus an end page
// on the last chapter of a reading session that has one (a plan day's day-complete page, F6; Lire has none).
// Changing chapter swaps the whole feed behind a title card (design-system §8.2).
// Not built yet: context cards (F4) and the book intro slide.

export type VerseItem = {
  type: "verse";
  /** Shared verse key, "EST.4.17a". */
  key: VerseKey;
  chapter: number;
  /** Verse id, "17a". */
  id: string;
  /** What the reference shows: "17a", "3-4", "24". */
  label: string;
  /** 1-based position in the chapter: drives the position pill and the progress thread. */
  position: number;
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
};

/** One chapter's slides: its verses, then the end page when `withEnd`. */
export function buildChapterFeed(chapter: Chapter, withEnd: boolean): ChapterFeed {
  const items: FeedItem[] = chapter.verses.map((v, i) => ({
    type: "verse",
    key: v.key,
    chapter: chapter.chapter,
    id: v.id,
    label: v.label,
    position: i + 1,
    text: v.text,
  }));
  if (withEnd) items.push({ type: "end", key: `${chapter.ref}.end`, chapter: chapter.chapter });
  return { chapter: chapter.chapter, items };
}

/** The slide a chapter opens on for verse `id`: that verse, the next one this version has, or the last verse. */
export function startPosition(feed: ChapterFeed, id: string | null): number {
  const verses = feed.items.filter((item): item is VerseItem => item.type === "verse");
  return verseIndex(verses, id);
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
