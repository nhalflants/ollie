// Today feature helpers: pure functions, no React. Copy for the link under the plan card (spec:
// docs/superpowers/specs/2026-12-01-reading-plan-screens-design.md), and the daily-readings feed parser
// (proof of concept: docs/research/online-content-and-rss.md).

import { XMLParser } from "fast-xml-parser";

import type { BookCode, Chapter, ChapterRef, Verse } from "@/domains/books";

import { FEED_BOOK_CODES } from "./constants.ts";

/** The link under the card to the other active plans, or null when there are none. */
export function otherPlansLabel(count: number): string | null {
  if (count <= 0) return null;
  return count === 1 ? "1 autre plan" : `${count} autres plans`;
}

/** One reading of the day as the feed names it: `{ label: "Gospel", reference: "Matthew 7:24-27" }`. */
export type ReadingRef = { label: string; reference: string };

/** One day of the daily-readings feed. */
export type DailyReadingsItem = {
  /** The liturgical day, `YYYY-MM-DD` (the feed's own date, US Pacific). */
  date: string;
  title: string;
  link: string;
  /** The translation the feed names (`<author>`), e.g. "New Jerusalem Bible". */
  source: string;
  /** In feed order; a label can repeat (a psalm given in several pieces). */
  readings: ReadingRef[];
};

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}/;

const feedParser = new XMLParser({
  ignoreAttributes: true,
  // Keep every value as text: no "2026" → 2026 conversion.
  parseTagValue: false,
  isArray: (_tagName, jPath) => jPath === "rss.channel.item",
});

/** Text of a parsed tag, or "" when it is missing or not text. */
function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

/** `YYYY-MM-DD` from the feed's `pubDate` ("2026-12-03 00:00:00"), else from the guid's `select_date`, else null. */
function itemDate(pubDate: string, guid: string): string | null {
  const fromPubDate = DATE_PATTERN.exec(pubDate);
  if (fromPubDate) return fromPubDate[0];
  const fromGuid = /[?&]select_date=(\d{4}-\d{2}-\d{2})/.exec(guid);
  return fromGuid ? fromGuid[1] : null;
}

/**
 * Splits a feed description ("Reading 1: Isaiah 26:1-6, Gospel: Matthew 7:24-27") into labelled references.
 * Splits only on commas followed by a new "Label:", so a reference keeps any comma of its own.
 */
export function parseReadingList(description: string): ReadingRef[] {
  return description
    .split(/,\s*(?=[^,:]+:\s)/)
    .map((part) => {
      const colon = part.indexOf(":");
      if (colon < 0) return null;
      const label = part.slice(0, colon).trim();
      const reference = part.slice(colon + 1).trim();
      return label && reference ? { label, reference } : null;
    })
    .filter((ref): ref is ReadingRef => ref !== null);
}

/**
 * Every dated item of the daily-readings RSS feed, in feed order. Throws on malformed XML or a document
 * that isn't an RSS feed (an HTML error page); items without a date are skipped.
 */
export function parseDailyReadingsFeed(xml: string): DailyReadingsItem[] {
  // `true` validates first, so malformed XML throws instead of parsing to something partial.
  const doc = feedParser.parse(xml, true) as { rss?: { channel?: { item?: unknown[] } | string } };
  const channel = doc.rss?.channel;
  if (channel === undefined) throw new Error("Daily readings: not an RSS feed (no rss > channel)");
  if (typeof channel !== "object" || !channel.item) return [];

  return channel.item.flatMap((raw): DailyReadingsItem[] => {
    if (typeof raw !== "object" || raw === null) return [];
    const item = raw as Record<string, unknown>;
    const date = itemDate(text(item.pubDate), text(item.guid));
    if (!date) return [];
    return [
      {
        date,
        title: text(item.title),
        link: text(item.link),
        source: text(item.author),
        readings: parseReadingList(text(item.description)),
      },
    ];
  });
}

/** The newest day in the feed (by date, not feed order), or null when it has none. */
export function latestDailyReadings(items: DailyReadingsItem[]): DailyReadingsItem | null {
  return items.reduce<DailyReadingsItem | null>(
    (latest, item) => (latest === null || item.date > latest.date ? item : latest),
    null,
  );
}

/** A verse position inside a book. */
export type VersePosition = { chapter: number; verse: number };

/** A passage in our book codes: `Isaiah 63:16-64:7` → ISA, 63:16 → 64:7 (both ends included). */
export type BiblePassage = { book: BookCode; from: VersePosition; to: VersePosition };

/** One reading of the day, ready to fetch from bible.db. `reference` is the feed's text ("Isaiah 26:1-6"). */
export type DailyPassage = { reference: string } & BiblePassage;

/** The day's first and second readings and its Gospel, each in reading order. */
export type DailyReadings = {
  date: string;
  /** "Reading 1", then "Reading 2" on Sundays and feasts. */
  reading: DailyPassage[];
  gospel: DailyPassage[];
};

/** "The Proverbs" → "proverbs", "I Corinthians" → "1 corinthians". */
function normalizeBookName(name: string): string {
  return name
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^the /, "")
    .replace(/^(i{1,3}) /, (_, roman: string) => `${roman.length} `);
}

const REFERENCE_PATTERN = /^(.+?)\s+(\d+):(\d+)[a-z]?(?:-(?:(\d+):)?(\d+)[a-z]?)?$/i;

/**
 * Reads a feed reference: "Isaiah 26:1-6", "Matthew 7:21", "Isaiah 63:16b-64:7". Verse letters are dropped
 * (the whole verse is read). Returns null for an unknown book or any other shape, such as a list ("7:21, 24-27").
 */
export function parseBibleReference(reference: string): BiblePassage | null {
  const match = REFERENCE_PATTERN.exec(reference.trim());
  if (!match) return null;
  const [, name, chapter, verse, toChapter, toVerse] = match;
  const book = FEED_BOOK_CODES[normalizeBookName(name)];
  if (!book) return null;

  const from = { chapter: Number(chapter), verse: Number(verse) };
  const to = { chapter: Number(toChapter ?? chapter), verse: Number(toVerse ?? verse) };
  const backwards = to.chapter < from.chapter || (to.chapter === from.chapter && to.verse < from.verse);
  return backwards ? null : { book, from, to };
}

const byPosition = (a: BiblePassage, b: BiblePassage) =>
  a.from.chapter - b.from.chapter || a.from.verse - b.from.verse;

type LabelledPassage = DailyPassage & { label: string };

/**
 * Sorts passages by label ("Reading 1" before "Reading 2"), then by book in feed order, then by position, and drops
 * the label. The feed lists a reading's pieces backwards.
 */
function inReadingOrder(passages: LabelledPassage[]): DailyPassage[] {
  const books = [...new Set(passages.map((p) => p.book))];
  return [...passages]
    .sort(
      (a, b) =>
        a.label.localeCompare(b.label, "en", { numeric: true }) ||
        books.indexOf(a.book) - books.indexOf(b.book) ||
        byPosition(a, b),
    )
    .map(({ label: _label, ...passage }) => passage);
}

/**
 * The day's readings ("Reading 1", "Reading 2") and Gospel, parsed into passages. Psalms and other parts are left
 * out. A reading or Gospel reference that can't be read is left out too, and passed to `onUnparsed` so the caller
 * can report it.
 */
export function dailyReadings(
  item: DailyReadingsItem,
  onUnparsed: (ref: ReadingRef) => void = () => {},
): DailyReadings {
  const reading: LabelledPassage[] = [];
  const gospel: LabelledPassage[] = [];

  for (const ref of item.readings) {
    const target = /^reading\b/i.test(ref.label) ? reading : /^gospel\b/i.test(ref.label) ? gospel : null;
    if (!target) continue;
    const passage = parseBibleReference(ref.reference);
    if (passage) target.push({ label: ref.label, reference: ref.reference, ...passage });
    else onUnparsed(ref);
  }

  return { date: item.date, reading: inReadingOrder(reading), gospel: inReadingOrder(gospel) };
}

/**
 * A passage's verses, in reading order, from one Bible version (`getChapter` is the books domain's, bound to a
 * version). `complete` is false when a chapter or a verse is missing: a book the version lacks (Wisdom in JND) or a
 * range past the end of a chapter.
 */
export function passageVerses(
  passage: BiblePassage,
  getChapter: (ref: ChapterRef) => Chapter | null,
): { verses: Verse[]; complete: boolean } {
  const verses: Verse[] = [];
  let complete = true;

  for (let chapter = passage.from.chapter; chapter <= passage.to.chapter; chapter++) {
    const content = getChapter(`${passage.book}.${chapter}`);
    if (!content) {
      complete = false;
      continue;
    }
    const first = chapter === passage.from.chapter ? passage.from.verse : 1;
    const last = chapter === passage.to.chapter ? passage.to.verse : Infinity;
    const inRange = content.verses.filter((v) => {
      const n = parseInt(v.id, 10);
      return n >= first && n <= last;
    });
    verses.push(...inRange);

    const found = new Set(inRange.map((v) => parseInt(v.id, 10)));
    const end = Number.isFinite(last) ? last : first;
    for (let n = first; n <= end; n++) if (!found.has(n)) complete = false;
  }

  return { verses, complete };
}
