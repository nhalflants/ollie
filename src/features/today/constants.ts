// Today feature constants.

import type { BookCode, VersionId } from "@/domains/books";

/**
 * Catholic Online's daily Mass readings (RSS 2.0, references only, US Pacific dates). Proof of concept:
 * fetched in development builds only and logged (docs/research/online-content-and-rss.md).
 */
export const DAILY_READINGS_URL = "https://www.catholic.org/xml/rss_dailyreadings.php";

/** Give up on the feed after this long; Today never waits for it. */
export const DAILY_READINGS_TIMEOUT_MS = 10_000;

/** The bible.db version the day's readings are read in. JND lacks the deuterocanonical books (Wisdom, Sirach…). */
export const DAILY_READINGS_VERSION: VersionId = "jnd";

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
