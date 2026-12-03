// Daily readings domain: the shapes of the Church's readings of the day
// (spec: docs/superpowers/specs/2026-12-03-daily-readings-design.md).

import type { BookCode } from "@/domains/books";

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

/** A verse position inside a book. */
export type VersePosition = { chapter: number; verse: number };

/** A passage in our book codes: `Isaiah 63:16-64:7` → ISA, 63:16 → 64:7 (both ends included). */
export type BiblePassage = { book: BookCode; from: VersePosition; to: VersePosition };

/**
 * One reading of the day. `reference` is French ("Matthieu 7, 21.24-27"). `complete` is false when a piece
 * couldn't be read or isn't fully in JND: such a reading is shown but never opened.
 */
export type Reading = { reference: string; passages: BiblePassage[]; complete: boolean };

/** The day's readings: `readings[0]` is the first reading, `readings[1]` the second… */
export type DailyReadings = { date: string; readings: Reading[]; gospel: Reading | null };
