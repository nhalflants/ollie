/// <reference types="node" />

import assert from "node:assert/strict";
import { test } from "node:test";

import type { Chapter, ChapterRef } from "@/domains/books";

import type { DailyReadingsItem } from "./types.ts";
import {
  buildDailyReadings,
  feedDayStart,
  formatReadingReference,
  latestDailyReadings,
  localDateKey,
  parseBibleReference,
  parseDailyReadingsFeed,
  parseReadingList,
  passageVerses,
  readingsDay,
  readingVerses,
} from "./utils.ts";

// Daily readings feed (POC, docs/research/online-content-and-rss.md). Trimmed from the live
// catholic.org feed of 2026-12-03: newest item first, pubDate as "YYYY-MM-DD HH:MM:SS".
const FEED = `<rss version="2.0">
	<channel>
		<title>Catholic Online > Daily Readings</title>
		<lastBuildDate>Thu, 03 Dec 2026 00:48:36 PST</lastBuildDate>
		<item>
			<title>Daily Readings for Thursday, December 03, 2026</title>
			<link>https://www.catholic.org/bible/daily_reading/?select_date=2026-12-03</link>
			<description>Reading 1: Isaiah 26:1-6, Responsorial Psalm: Psalms 118:25-27, Responsorial Psalm: Psalms 118:19-21, Gospel: Matthew 7:24-27</description>
			<author>New Jerusalem Bible</author>
			<pubDate>2026-12-03 00:00:00</pubDate>
			<guid isPermaLink="false">https://www.catholic.org/bible/daily_reading/?select_date=2026-12-03</guid>
		</item>
		<item>
			<title>Daily Readings for Wednesday, December 02, 2026</title>
			<link>https://www.catholic.org/bible/daily_reading/?select_date=2026-12-02</link>
			<description>Reading 1: Isaiah 25:6-10, Responsorial Psalm: Psalms 23:1-6, Gospel: Matthew 15:29-37</description>
			<author>New Jerusalem Bible</author>
			<pubDate>2026-12-02 00:00:00</pubDate>
			<guid isPermaLink="false">https://www.catholic.org/bible/daily_reading/?select_date=2026-12-02</guid>
		</item>
		<item>
			<title>Daily Readings for Sunday, November 29, 2026</title>
			<link>https://www.catholic.org/bible/daily_reading/?select_date=2026-11-29&amp;lang=en</link>
			<description>Reading 1: Isaiah 64:2-7, Gospel: Mark 13:33-37, Reading 2: 1 Corinthians 1:3-9</description>
			<author>New Jerusalem Bible</author>
			<pubDate>Sun, 29 Nov 2026</pubDate>
			<guid isPermaLink="false">https://www.catholic.org/bible/daily_reading/?select_date=2026-11-29</guid>
		</item>
	</channel>
</rss>`;

test("parses every item of the feed, in feed order", () => {
  const items = parseDailyReadingsFeed(FEED);
  assert.deepEqual(
    items.map((i) => i.date),
    ["2026-12-03", "2026-12-02", "2026-11-29"],
  );
  assert.deepEqual(items[0], {
    date: "2026-12-03",
    title: "Daily Readings for Thursday, December 03, 2026",
    link: "https://www.catholic.org/bible/daily_reading/?select_date=2026-12-03",
    source: "New Jerusalem Bible",
    readings: [
      { label: "Reading 1", reference: "Isaiah 26:1-6" },
      { label: "Responsorial Psalm", reference: "Psalms 118:25-27" },
      { label: "Responsorial Psalm", reference: "Psalms 118:19-21" },
      { label: "Gospel", reference: "Matthew 7:24-27" },
    ],
  });
});

test("takes the date from the guid when pubDate has another format", () => {
  assert.equal(parseDailyReadingsFeed(FEED)[2].date, "2026-11-29");
});

test("decodes XML entities", () => {
  assert.equal(
    parseDailyReadingsFeed(FEED)[2].link,
    "https://www.catholic.org/bible/daily_reading/?select_date=2026-11-29&lang=en",
  );
});

test("a single item is still a list", () => {
  const single = FEED.replace(/<item>[\s\S]*<\/item>/, (all) => all.slice(0, all.indexOf("</item>") + 7));
  assert.equal(parseDailyReadingsFeed(single).length, 1);
});

test("an empty channel has no items", () => {
  assert.deepEqual(parseDailyReadingsFeed("<rss><channel><title>x</title></channel></rss>"), []);
});

test("skips items without a date", () => {
  const xml = "<rss><channel><item><title>No date</title></item></channel></rss>";
  assert.deepEqual(parseDailyReadingsFeed(xml), []);
});

test("malformed XML throws", () => {
  assert.throws(() => parseDailyReadingsFeed("<rss><channel><item></channel></rss>"));
});

test("an HTML error page throws", () => {
  assert.throws(
    () => parseDailyReadingsFeed("<html><body><h1>502 Bad Gateway</h1></body></html>"),
    /not an RSS feed/,
  );
});

test("the newest item wins, whatever the feed order", () => {
  const items = parseDailyReadingsFeed(FEED);
  const shuffled: DailyReadingsItem[] = [items[2], items[0], items[1]];
  assert.equal(latestDailyReadings(shuffled)?.date, "2026-12-03");
});

test("no items means no latest readings", () => {
  assert.equal(latestDailyReadings([]), null);
});

test("splits a description into labelled references", () => {
  assert.deepEqual(parseReadingList("Reading 1: Isaiah 64:2-7, Reading 2: 1 Corinthians 1:3-9, Gospel: Mark 13:33-37"), [
    { label: "Reading 1", reference: "Isaiah 64:2-7" },
    { label: "Reading 2", reference: "1 Corinthians 1:3-9" },
    { label: "Gospel", reference: "Mark 13:33-37" },
  ]);
});

test("an empty description has no references", () => {
  assert.deepEqual(parseReadingList(""), []);
});

// Feed references → passages in our book codes (fetched from bible.db's JND version).

test("parses a verse range", () => {
  assert.deepEqual(parseBibleReference("Isaiah 26:1-6"), {
    book: "ISA",
    from: { chapter: 26, verse: 1 },
    to: { chapter: 26, verse: 6 },
  });
});

test("parses a single verse", () => {
  assert.deepEqual(parseBibleReference("Matthew 7:21"), {
    book: "MAT",
    from: { chapter: 7, verse: 21 },
    to: { chapter: 7, verse: 21 },
  });
});

test("parses numbered books, single-chapter books and a leading « The »", () => {
  assert.equal(parseBibleReference("1 Corinthians 1:3-9")?.book, "1CO");
  assert.equal(parseBibleReference("I Corinthians 1:3-9")?.book, "1CO");
  assert.equal(parseBibleReference("2 John 1:4-9")?.book, "2JN");
  assert.equal(parseBibleReference("Philemon 1:7-20")?.book, "PHM");
  assert.equal(parseBibleReference("The Proverbs 31:10-13")?.book, "PRO");
  assert.equal(parseBibleReference("Psalms 118:1")?.book, "PSA");
  assert.equal(parseBibleReference("Wisdom 3:1-9")?.book, "WIS");
});

test("parses a range across chapters and ignores verse letters", () => {
  assert.deepEqual(parseBibleReference("Isaiah 63:16b-64:7"), {
    book: "ISA",
    from: { chapter: 63, verse: 16 },
    to: { chapter: 64, verse: 7 },
  });
});

test("an unknown book or an unexpected shape is not a reference", () => {
  assert.equal(parseBibleReference("Hezekiah 1:1"), null);
  assert.equal(parseBibleReference("Matthew 7"), null);
  assert.equal(parseBibleReference("Matthew 7:21, 24-27"), null);
  assert.equal(parseBibleReference("Matthew 7:27-24"), null);
  assert.equal(parseBibleReference(""), null);
});

/** A getChapter over a few made-up chapters: verse text is just its key. */
function chapters(spec: Record<string, number>) {
  return (ref: ChapterRef): Chapter | null => {
    const count = spec[ref];
    if (count === undefined) return null;
    const [book, n] = ref.split(".");
    return {
      ref,
      book: book as Chapter["book"],
      bookName: book,
      chapter: Number(n),
      verses: Array.from({ length: count }, (_, i) => {
        const id = String(i + 1);
        return { key: `${ref}.${id}` as const, id, label: id, text: `${ref}.${id}` };
      }),
    };
  };
}

test("fetches a passage's verses", () => {
  const passage = parseBibleReference("Isaiah 26:1-3")!;
  const { verses, complete } = passageVerses(passage, chapters({ "ISA.26": 21 }));
  assert.deepEqual(verses.map((v) => v.key), ["ISA.26.1", "ISA.26.2", "ISA.26.3"]);
  assert.equal(complete, true);
});

test("fetches a passage across chapters", () => {
  const passage = parseBibleReference("Isaiah 63:18-64:2")!;
  const { verses, complete } = passageVerses(passage, chapters({ "ISA.63": 19, "ISA.64": 11 }));
  assert.deepEqual(verses.map((v) => v.key), ["ISA.63.18", "ISA.63.19", "ISA.64.1", "ISA.64.2"]);
  assert.equal(complete, true);
});

test("a passage past the end of its chapter is incomplete", () => {
  // The live feed of 2026-12-03 has « Revelation 1:14-22 »; Revelation 1 has 20 verses.
  const passage = parseBibleReference("Revelation 1:14-22")!;
  const { verses, complete } = passageVerses(passage, chapters({ "REV.1": 20 }));
  assert.equal(verses.length, 7);
  assert.equal(complete, false);
});

test("a book the version lacks gives no verses", () => {
  // Wisdom is only in AELF, not JND.
  const { verses, complete } = passageVerses(parseBibleReference("Wisdom 3:1-9")!, chapters({}));
  assert.deepEqual(verses, []);
  assert.equal(complete, false);
});

// Readings of the day: grouping, French references, completeness, verse blocks.

const NAMES: Record<string, string> = { ISA: "Isaïe", MAT: "Matthieu", MRK: "Marc", WIS: "Sagesse", REV: "Apocalypse", "1CO": "1 Corinthiens" };
const names = (code: string) => NAMES[code] ?? code;
const p = (r: string) => parseBibleReference(r)!;

function day(description: string, getChapter: (ref: ChapterRef) => Chapter | null) {
  const problems: string[] = [];
  const item: DailyReadingsItem = { date: "2026-11-29", title: "", link: "", source: "", readings: parseReadingList(description) };
  return { result: buildDailyReadings(item, { bookName: names, getChapter, onProblem: (m) => problems.push(m) }), problems };
}

test("formats one range, a merged chapter and several chapters the French way", () => {
  assert.equal(formatReadingReference([p("Isaiah 26:1-6")], names), "Isaïe 26, 1-6");
  assert.equal(formatReadingReference([p("Matthew 7:21"), p("Matthew 7:24-27")], names), "Matthieu 7, 21.24-27");
  assert.equal(
    formatReadingReference([p("Isaiah 63:16-17"), p("Isaiah 63:19"), p("Isaiah 64:2-7")], names),
    "Isaïe 63, 16-17.19 ; 64, 2-7",
  );
  assert.equal(formatReadingReference([p("Isaiah 63:16-64:7")], names), "Isaïe 63, 16 – 64, 7");
});

test("groups the feed into numbered readings and one Gospel, in reading order, without the psalm", () => {
  const { result, problems } = day(
    "Reading 1: Isaiah 64:2-7, Reading 1: Isaiah 63:19, Reading 1: Isaiah 63:16-17, Responsorial Psalm: Psalms 80:2-3, " +
      "Gospel: Mark 13:33-37, Reading 2: 1 Corinthians 1:3-9",
    chapters({ "ISA.63": 19, "ISA.64": 11, "MRK.13": 37, "1CO.1": 31 }),
  );
  assert.equal(result.date, "2026-11-29");
  assert.deepEqual(result.readings.map((r) => r.reference), ["Isaïe 63, 16-17.19 ; 64, 2-7", "1 Corinthiens 1, 3-9"]);
  assert.equal(result.gospel?.reference, "Marc 13, 33-37");
  assert.ok(result.readings.every((r) => r.complete));
  assert.equal(result.gospel?.complete, true);
  assert.deepEqual(problems, []);
});

test("a reading with an unreadable piece is incomplete and reported", () => {
  const { result, problems } = day("Reading 1: Isaiah 26:1-6, Reading 1: Hezekiah 1:1", chapters({ "ISA.26": 21 }));
  assert.equal(result.readings[0].reference, "Isaïe 26, 1-6");
  assert.equal(result.readings[0].complete, false);
  assert.equal(problems.length, 1);
});

test("a book missing from JND makes the reading incomplete and is reported", () => {
  const { result, problems } = day("Reading 1: Wisdom 3:1-9", chapters({}));
  assert.equal(result.readings[0].reference, "Sagesse 3, 1-9");
  assert.equal(result.readings[0].complete, false);
  assert.equal(problems.length, 1);
});

test("verses past a chapter's end make the reading incomplete", () => {
  const { result } = day("Reading 1: Revelation 1:14-22", chapters({ "REV.1": 20 }));
  assert.equal(result.readings[0].complete, false);
});

test("a reading with no readable piece is dropped and reported", () => {
  const { result, problems } = day("Reading 1: Hezekiah 1:1, Gospel: Matthew 7:21", chapters({ "MAT.7": 29 }));
  assert.deepEqual(result.readings, []);
  assert.equal(problems.length, 1);
});

test("no Gospel gives gospel null", () => {
  const { result } = day("Reading 1: Isaiah 26:1-6", chapters({ "ISA.26": 21 }));
  assert.equal(result.gospel, null);
});

test("all Gospel pieces form one Gospel reading, in reading order", () => {
  const { result } = day("Gospel: Matthew 7:24-27, Gospel: Matthew 7:21", chapters({ "MAT.7": 29 }));
  assert.equal(result.gospel?.reference, "Matthieu 7, 21.24-27");
  assert.equal(result.gospel?.passages.length, 2);
});

test("readings without a number keep their feed order", () => {
  const { result } = day("Reading: Isaiah 26:1-6, Reading (short form): Wisdom 3:1-9", chapters({ "ISA.26": 21, "WIS.3": 19 }));
  assert.deepEqual(result.readings.map((r) => r.reference), ["Isaïe 26, 1-6", "Sagesse 3, 1-9"]);
});

test("reading verses split into blocks at gaps", () => {
  const reading = { reference: "", complete: true, passages: [p("Matthew 7:21"), p("Matthew 7:24-25")] };
  const blocks = readingVerses(reading, chapters({ "MAT.7": 29 }));
  assert.deepEqual(blocks.map((b) => b.map((v) => v.key)), [["MAT.7.21"], ["MAT.7.24", "MAT.7.25"]]);
});

test("contiguous passages stay in one block", () => {
  const reading = { reference: "", complete: true, passages: [p("Matthew 7:21"), p("Matthew 7:22-23")] };
  const blocks = readingVerses(reading, chapters({ "MAT.7": 29 }));
  assert.equal(blocks.length, 1);
  assert.equal(blocks[0].length, 3);
});

// Which day the readings belong to. The feed's day starts at midnight US Pacific.

test("the local date key ignores the time zone of the instant", () => {
  assert.equal(localDateKey(new Date(2026, 11, 3, 23, 59)), "2026-12-03");
  assert.equal(localDateKey(new Date(2026, 0, 1, 0, 0)), "2026-01-01");
});

test("the feed's day starts at midnight US Pacific, winter and summer", () => {
  assert.equal(feedDayStart("2026-12-03").toISOString(), "2026-12-03T08:00:00.000Z");
  assert.equal(feedDayStart("2026-07-01").toISOString(), "2026-07-01T07:00:00.000Z");
});

test("daylight-saving edges: midnight on the change day keeps the earlier offset", () => {
  assert.equal(feedDayStart("2026-03-08").toISOString(), "2026-03-08T08:00:00.000Z");
  assert.equal(feedDayStart("2026-03-09").toISOString(), "2026-03-09T07:00:00.000Z");
  assert.equal(feedDayStart("2026-11-01").toISOString(), "2026-11-01T07:00:00.000Z");
  assert.equal(feedDayStart("2026-11-02").toISOString(), "2026-11-02T08:00:00.000Z");
});

test("today's readings", () => {
  assert.deepEqual(readingsDay("2026-12-03", "2026-12-03", new Date("2026-12-03T10:00:00Z")), { kind: "today" });
});

test("yesterday's readings before the change-over give the hour, after it give none", () => {
  assert.deepEqual(readingsDay("2026-12-02", "2026-12-03", new Date("2026-12-03T07:30:00Z")), {
    kind: "yesterday",
    nextAt: new Date("2026-12-03T08:00:00Z"),
  });
  assert.deepEqual(readingsDay("2026-12-02", "2026-12-03", new Date("2026-12-03T08:30:00Z")), { kind: "yesterday", nextAt: null });
});

test("a Tokyo morning: yesterday's readings, today's arrive at 08:00 UTC", () => {
  // 2026-12-03 10:00 in Tokyo is 2026-12-03T01:00Z; the feed is still on 2026-12-02.
  assert.deepEqual(readingsDay("2026-12-02", "2026-12-03", new Date("2026-12-03T01:00:00Z")), {
    kind: "yesterday",
    nextAt: new Date("2026-12-03T08:00:00Z"),
  });
});

test("tomorrow's and older readings", () => {
  assert.deepEqual(readingsDay("2026-12-04", "2026-12-03", new Date("2026-12-03T10:00:00Z")), { kind: "tomorrow" });
  assert.deepEqual(readingsDay("2026-12-01", "2026-12-03", new Date("2026-12-03T10:00:00Z")), { kind: "stale" });
  assert.deepEqual(readingsDay("2026-11-30", "2026-12-01", new Date("2026-12-01T10:00:00Z")).kind, "yesterday");
  assert.deepEqual(readingsDay("2026-11-29", "2026-12-01", new Date("2026-12-01T10:00:00Z")), { kind: "stale" });
});

test("yesterday across a month and a year", () => {
  assert.equal(readingsDay("2026-11-30", "2026-12-01", new Date("2026-12-01T07:00:00Z")).kind, "yesterday");
  assert.equal(readingsDay("2026-12-31", "2027-01-01", new Date("2027-01-01T07:00:00Z")).kind, "yesterday");
});
