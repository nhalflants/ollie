// Daily readings domain helpers: pure functions, no React. Feed parsing, references, verse lookup
// (spec: docs/superpowers/specs/2026-12-03-daily-readings-design.md).

import { XMLParser } from "fast-xml-parser";

import type { BookCode, Chapter, ChapterRef, Verse } from "@/domains/books";

import type { BiblePassage, DailyReadings, DailyReadingsItem, Reading, ReadingRef } from "./types.ts";

/**
 * English book names as the daily-readings feed writes them (New Jerusalem Bible style), lower case, without a
 * leading "The" ("The Proverbs"), mapped to our book codes. Numbered books use a digit ("1 corinthians"); roman
 * numerals ("I Corinthians") are turned into digits before the lookup. Includes the deuterocanonical books,
 * which only the AELF version has.
 */
export const FEED_BOOK_CODES: Readonly<Record<string, BookCode>> = {
  genesis: "GEN", exodus: "EXO", leviticus: "LEV", numbers: "NUM", deuteronomy: "DEU",
  joshua: "JOS", judges: "JDG", ruth: "RUT", "1 samuel": "1SA", "2 samuel": "2SA",
  "1 kings": "1KI", "2 kings": "2KI", "1 chronicles": "1CH", "2 chronicles": "2CH",
  ezra: "EZR", nehemiah: "NEH", tobit: "TOB", judith: "JDT", esther: "EST",
  "1 maccabees": "1MA", "2 maccabees": "2MA", job: "JOB", psalms: "PSA", psalm: "PSA",
  proverbs: "PRO", ecclesiastes: "ECC", qoheleth: "ECC",
  "song of songs": "SNG", "song of solomon": "SNG", "canticle of canticles": "SNG",
  wisdom: "WIS", "wisdom of solomon": "WIS", sirach: "SIR", ecclesiasticus: "SIR", "ben sira": "SIR",
  isaiah: "ISA", jeremiah: "JER", lamentations: "LAM", baruch: "BAR", "letter of jeremiah": "LJE",
  ezekiel: "EZK", daniel: "DAN", hosea: "HOS", joel: "JOL", amos: "AMO", obadiah: "OBA",
  jonah: "JON", micah: "MIC", nahum: "NAM", habakkuk: "HAB", zephaniah: "ZEP", haggai: "HAG",
  zechariah: "ZEC", malachi: "MAL",
  matthew: "MAT", mark: "MRK", luke: "LUK", john: "JHN", acts: "ACT", "acts of the apostles": "ACT",
  romans: "ROM", "1 corinthians": "1CO", "2 corinthians": "2CO", galatians: "GAL", ephesians: "EPH",
  philippians: "PHP", colossians: "COL", "1 thessalonians": "1TH", "2 thessalonians": "2TH",
  "1 timothy": "1TI", "2 timothy": "2TI", titus: "TIT", philemon: "PHM", hebrews: "HEB",
  james: "JAS", "1 peter": "1PE", "2 peter": "2PE", "1 john": "1JN", "2 john": "2JN", "3 john": "3JN",
  jude: "JUD", revelation: "REV", apocalypse: "REV",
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

const byPosition = (a: BiblePassage, b: BiblePassage) =>
  a.from.chapter - b.from.chapter || a.from.verse - b.from.verse;

/** Sorts passages by book in feed order, then by position. The feed lists a reading's pieces backwards. */
function inReadingOrder<T extends { passage: BiblePassage }>(pieces: T[]): T[] {
  const books = [...new Set(pieces.map((p) => p.passage.book))];
  return [...pieces].sort(
    (a, b) => books.indexOf(a.passage.book) - books.indexOf(b.passage.book) || byPosition(a.passage, b.passage),
  );
}

/** "16-17", "19". */
const verseRange = ({ from, to }: BiblePassage) => (from.verse === to.verse ? `${from.verse}` : `${from.verse}-${to.verse}`);

/**
 * A French liturgical reference: « Matthieu 7, 21.24-27 », « Isaïe 63, 16-17.19 ; 64, 2-7 », « Isaïe 63, 16 – 64, 7 ».
 * Passages are taken in the order given; consecutive passages of one book share its name.
 */
export function formatReadingReference(passages: BiblePassage[], bookName: (code: BookCode) => string): string {
  const books: string[] = [];
  let i = 0;
  while (i < passages.length) {
    const book = passages[i].book;
    // One entry per chapter segment: a chapter with its verse ranges, or a range across chapters.
    const segments: { chapter: number; ranges: string[] }[] = [];
    for (; i < passages.length && passages[i].book === book; i++) {
      const passage = passages[i];
      const last = segments.at(-1);
      if (passage.from.chapter !== passage.to.chapter) {
        segments.push({ chapter: -1, ranges: [`${passage.from.chapter}, ${passage.from.verse} – ${passage.to.chapter}, ${passage.to.verse}`] });
      } else if (last?.chapter === passage.from.chapter) {
        last.ranges.push(verseRange(passage));
      } else {
        segments.push({ chapter: passage.from.chapter, ranges: [verseRange(passage)] });
      }
    }
    const text = segments.map((s) => (s.chapter === -1 ? s.ranges[0] : `${s.chapter}, ${s.ranges.join(".")}`));
    books.push(`${bookName(book)} ${text.join(" ; ")}`);
  }
  return books.join(" ; ");
}

/** Where a feed label goes: a reading (with its order) or the Gospel. Psalms and other parts give null. */
function labelSlot(label: string, unnumbered: Map<string, number>): { gospel: true } | { order: number } | null {
  if (/^gospel\b/i.test(label)) return { gospel: true };
  if (!/^reading\b/i.test(label)) return null;
  const number = /\d+/.exec(label);
  if (number) return { order: Number(number[0]) };
  // Labels without a number come after the numbered ones, in order of first appearance.
  if (!unnumbered.has(label)) unnumbered.set(label, 1000 + unnumbered.size);
  return { order: unnumbered.get(label)! };
}

/**
 * The day's readings ("Reading 1", "Reading 2"…) and Gospel from a feed item. Each reading's pieces are parsed,
 * put in reading order and formatted as one French reference. A reading is incomplete when a piece can't be read
 * or isn't fully in JND (`getChapter`); every such piece is passed to `onProblem`. A reading with no readable
 * piece is dropped. Psalms and other parts are left out.
 */
export function buildDailyReadings(
  item: DailyReadingsItem,
  deps: {
    bookName: (code: BookCode) => string;
    getChapter: (ref: ChapterRef) => Chapter | null;
    onProblem: (problem: string) => void;
  },
): DailyReadings {
  const unnumbered = new Map<string, number>();
  const readingRefs = new Map<number, ReadingRef[]>();
  const gospelRefs: ReadingRef[] = [];

  for (const ref of item.readings) {
    const slot = labelSlot(ref.label, unnumbered);
    if (!slot) continue;
    if ("gospel" in slot) gospelRefs.push(ref);
    else readingRefs.set(slot.order, [...(readingRefs.get(slot.order) ?? []), ref]);
  }

  const toReading = (refs: ReadingRef[]): Reading | null => {
    let complete = true;
    const pieces: { ref: ReadingRef; passage: BiblePassage }[] = [];
    for (const ref of refs) {
      const passage = parseBibleReference(ref.reference);
      if (passage) pieces.push({ ref, passage });
      else {
        complete = false;
        deps.onProblem(`unreadable reference: ${ref.label} · ${ref.reference}`);
      }
    }
    if (pieces.length === 0) return null;

    for (const { ref, passage } of pieces) {
      if (!passageVerses(passage, deps.getChapter).complete) {
        complete = false;
        deps.onProblem(`not fully in JND: ${ref.reference}`);
      }
    }
    const passages = inReadingOrder(pieces).map((p) => p.passage);
    return { reference: formatReadingReference(passages, deps.bookName), passages, complete };
  };

  const readings = [...readingRefs.entries()]
    .sort(([a], [b]) => a - b)
    .map(([, refs]) => toReading(refs))
    .filter((reading): reading is Reading => reading !== null);

  return { date: item.date, readings, gospel: gospelRefs.length > 0 ? toReading(gospelRefs) : null };
}

/**
 * A reading's verses from one Bible version, in blocks: a new block starts where a passage doesn't continue the
 * previous one (the reading skips verses), so the page can mark the gap.
 */
export function readingVerses(reading: Reading, getChapter: (ref: ChapterRef) => Chapter | null): Verse[][] {
  const blocks: Verse[][] = [];
  let previous: BiblePassage | null = null;
  for (const passage of reading.passages) {
    const { verses } = passageVerses(passage, getChapter);
    const continues =
      previous !== null && previous.to.chapter === passage.from.chapter && passage.from.verse === previous.to.verse + 1;
    if (continues && blocks.length > 0) blocks[blocks.length - 1].push(...verses);
    else if (verses.length > 0) blocks.push([...verses]);
    previous = passage;
  }
  return blocks;
}

/** `YYYY-MM-DD` in the device's time zone. */
export function localDateKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** A date key as UTC midnight, for calendar arithmetic that no time zone can shift. */
function keyToUtc(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function shiftKey(key: string, days: number): string {
  const date = keyToUtc(key);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** The day of the month of the `nth` Sunday of a month (month 0-based). */
function nthSunday(year: number, month: number, nth: number): number {
  const firstWeekday = new Date(Date.UTC(year, month, 1)).getUTCDay();
  return 1 + ((7 - firstWeekday) % 7) + 7 * (nth - 1);
}

/**
 * The instant the feed starts showing `dateKey`: midnight US Pacific on that date. Pacific summer time runs from
 * the second Sunday of March to the first Sunday of November, changing at 02:00, so midnight on both change days
 * belongs to the earlier period.
 */
export function feedDayStart(dateKey: string): Date {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dayOfYear = (month: number, day: number) => Date.UTC(y, month, day);
  const today = dayOfYear(m - 1, d);
  const summer = today > dayOfYear(2, nthSunday(y, 2, 2)) && today <= dayOfYear(10, nthSunday(y, 10, 1));
  return new Date(Date.UTC(y, m - 1, d, summer ? 7 : 8));
}

/** Which day the readings belong to, seen from the reader's `today` (`localDateKey`) at `now`. */
export type ReadingsDay =
  | { kind: "today" }
  /** `nextAt`: when today's readings arrive, while that is still ahead; null once it has passed (the feed is late). */
  | { kind: "yesterday"; nextAt: Date | null }
  | { kind: "tomorrow" }
  /** Older than yesterday: the feed has stopped updating. */
  | { kind: "stale" };

export function readingsDay(readingsDate: string, today: string, now: Date): ReadingsDay {
  if (readingsDate === today) return { kind: "today" };
  if (readingsDate === shiftKey(today, 1)) return { kind: "tomorrow" };
  if (readingsDate === shiftKey(today, -1)) {
    const nextAt = feedDayStart(today);
    return { kind: "yesterday", nextAt: now < nextAt ? nextAt : null };
  }
  return { kind: "stale" };
}
