// Books domain: the shapes of Bible text and verse addresses
// (spec: docs/superpowers/specs/2026-12-02-bible-database-design.md).

/** Every book code of every version, in Catholic canonical order (data/testaments.json). A version may lack some. */
export const BOOK_CODES = [
  "GEN", "EXO", "LEV", "NUM", "DEU", "JOS", "JDG", "RUT", "1SA", "2SA", "1KI", "2KI", "1CH", "2CH", "EZR", "NEH",
  "TOB", "JDT", "EST", "1MA", "2MA", "JOB", "PSA", "PRO", "ECC", "SNG", "WIS", "SIR", "ISA", "JER", "LAM", "BAR",
  "LJE", "EZK", "DAN", "HOS", "JOL", "AMO", "OBA", "JON", "MIC", "NAM", "HAB", "ZEP", "HAG", "ZEC", "MAL",
  "MAT", "MRK", "LUK", "JHN", "ACT", "ROM", "1CO", "2CO", "GAL", "EPH", "PHP", "COL", "1TH", "2TH", "1TI", "2TI",
  "TIT", "PHM", "HEB", "JAS", "1PE", "2PE", "1JN", "2JN", "3JN", "JUD", "REV",
] as const;

export type BookCode = (typeof BOOK_CODES)[number];

/** The Bible versions in assets/bible/bible.db. */
export const VERSION_IDS = ["jnd", "aelf"] as const;
export type VersionId = (typeof VERSION_IDS)[number];
export const DEFAULT_VERSION: VersionId = "jnd";

/** A chapter address, written "JHN.1". Chapter 0 exists (Esther in AELF). */
export type ChapterRef = `${BookCode}.${number}`;

/** A whole chapter or an inclusive selection within it, in canonical verse IDs. */
export type ReadingPassage = ChapterRef | { chapter: ChapterRef; from: string; to: string };

/**
 * A verse key, shared by every version: "GEN.1.1", "EST.4.17a". Likes, read progress and resume points use it.
 * The part after the second dot is the verse id ("1", "17a").
 */
export type VerseKey = `${BookCode}.${number}.${string}`;

export type Verse = {
  key: VerseKey;
  /** "17a": the verse number and its optional letter. */
  id: string;
  /** What is shown: "17a", "3-4", or "24" for JND Daniel 3:24 (keyed 91). */
  label: string;
  text: string;
};

/** One chapter of one version, its verses in reading order. */
export type Chapter = {
  ref: ChapterRef;
  book: BookCode;
  /** The version's book name, e.g. "Genèse". */
  bookName: string;
  chapter: number;
  verses: Verse[];
};

export type Testament = "old" | "new";

/** A book of one version, for the book picker (F7): its name, testament and chapters, in reading order. */
export type BookSummary = {
  code: BookCode;
  /** The version's book name, e.g. "Genèse". */
  name: string;
  testament: Testament;
  /** Chapter 0 exists (Esther in AELF). `verseCount` is how many verses the version has in it. */
  chapters: { chapter: number; verseCount: number }[];
};

/** A parsed verse key. */
export type VerseRef = { book: BookCode; chapter: number; id: string };
