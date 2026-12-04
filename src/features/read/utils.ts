// Read feature helpers: pure functions, no React. They import only pure entries ("@/domains/books/keys",
// "@/theme/motion"), so `npm test` runs them.

import type { Chapter, VerseKey } from "@/domains/books";
import { verseIndex } from "@/domains/books/keys";
import { chapterMotion } from "@/theme/motion";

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
function buildChapterFeed(chapter: Chapter, withEnd: boolean): ChapterFeed {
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

/** What the feed reads chapters from: a reading session's chapters, in the version being read. */
export type FeedSource = {
  /** Chapters in the session. */
  count: number;
  /** The session ends on an end page, after the last verse of its last chapter. */
  hasEnd: boolean;
  chapterAt(index: number): Chapter;
};

/**
 * Where the feed is: the chapter on screen (an index into the session), its slides, the slide its list opens on
 * (changes only with a chapter turn) and the slide the pager last came to rest on.
 */
export type ChapterCursor = { chapter: number; feed: ChapterFeed; opening: number; settled: number };

export type Direction = "forward" | "back";

function cursorAt(source: FeedSource, chapter: number, opening: (feed: ChapterFeed) => number): ChapterCursor {
  const feed = buildChapterFeed(source.chapterAt(chapter), source.hasEnd && chapter === source.count - 1);
  const index = opening(feed);
  return { chapter, feed, opening: index, settled: index };
}

/**
 * The feed as it opens on the session's start: its chapter (clamped into the session), on its verse, or the next
 * verse this version has, or the chapter's last verse.
 */
export function openCursor(source: FeedSource, start: { chapter: number; verse: string | null }): ChapterCursor {
  const chapter = Math.min(Math.max(0, start.chapter), source.count - 1);
  return cursorAt(source, chapter, (feed) =>
    verseIndex(
      feed.items.filter((item): item is VerseItem => item.type === "verse"),
      start.verse,
    ),
  );
}

/**
 * The next or previous chapter, or null at either end of the session. Forward opens on verse 1 (it reveals);
 * back lands on the last verse (an earlier chapter never has the end page).
 */
export function turnCursor(source: FeedSource, cursor: ChapterCursor, to: Direction): ChapterCursor | null {
  const chapter = cursor.chapter + (to === "forward" ? 1 : -1);
  if (chapter < 0 || chapter >= source.count) return null;
  return cursorAt(source, chapter, (feed) => (to === "forward" ? 0 : feed.items.length - 1));
}

/**
 * Whether lifting the finger changes chapter: a deliberate pull above the chapter's first slide goes back, one past
 * its last verse goes forward; a light pull or a flick only bounces. The end page never pulls forward.
 * `offsetY` is the list's contentOffset.y at release, `pageHeight` one slide's height.
 */
export function releaseIntent(
  source: FeedSource,
  cursor: ChapterCursor,
  { offsetY, pageHeight, busy }: { offsetY: number; pageHeight: number; busy: boolean },
): Direction | null {
  if (busy) return null;
  const last = cursor.feed.items.length - 1;
  const canGoBack = cursor.settled === 0 && cursor.chapter > 0;
  const canGoForward =
    cursor.settled === last && cursor.feed.items[last]?.type === "verse" && cursor.chapter < source.count - 1;
  if (canGoBack && offsetY <= -chapterMotion.pull.back) return "back";
  if (canGoForward && offsetY - last * pageHeight >= chapterMotion.pull.continue) return "forward";
  return null;
}

// How long each phase of a chapter transition's title card lasts (design-system §8.2).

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
