/// <reference types="node" />

import assert from "node:assert/strict";
import { test } from "node:test";

import type { Chapter, ChapterRef } from "@/domains/books";

import {
  dailyReadings,
  latestDailyReadings,
  otherPlansLabel,
  parseBibleReference,
  parseDailyReadingsFeed,
  parseReadingList,
  passageVerses,
  type DailyReadingsItem,
} from "./utils.ts";

test("no other active plan means no link", () => {
  assert.equal(otherPlansLabel(0), null);
});

test("one other plan is singular", () => {
  assert.equal(otherPlansLabel(1), "1 autre plan");
});

test("several other plans are plural", () => {
  assert.equal(otherPlansLabel(2), "2 autres plans");
});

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

test("splits a day into readings and gospel, in reading order, without the psalm", () => {
  const item: DailyReadingsItem = {
    date: "2026-11-29",
    title: "Daily Readings for Sunday, November 29, 2026",
    link: "",
    source: "New Jerusalem Bible",
    readings: parseReadingList(
      "Reading 1: Isaiah 64:2-7, Reading 1: Isaiah 63:19, Reading 1: Isaiah 63:16-17, " +
        "Responsorial Psalm: Psalms 80:18-19, Gospel: Mark 13:37, Gospel: Mark 13:33-36, Reading 2: 1 Corinthians 1:3-9",
    ),
  };
  const day = dailyReadings(item);
  assert.equal(day.date, "2026-11-29");
  assert.deepEqual(
    day.reading.map((p) => p.reference),
    ["Isaiah 63:16-17", "Isaiah 63:19", "Isaiah 64:2-7", "1 Corinthians 1:3-9"],
  );
  assert.deepEqual(day.reading[0], {
    reference: "Isaiah 63:16-17",
    book: "ISA",
    from: { chapter: 63, verse: 16 },
    to: { chapter: 63, verse: 17 },
  });
  assert.deepEqual(
    day.gospel.map((p) => p.reference),
    ["Mark 13:33-36", "Mark 13:37"],
  );
  assert.deepEqual(Object.keys(day), ["date", "reading", "gospel"]);
});

test("reports references it can't read instead of dropping them silently", () => {
  const item: DailyReadingsItem = {
    date: "2026-12-03",
    title: "",
    link: "",
    source: "",
    readings: [
      { label: "Reading 1", reference: "Hezekiah 1:1" },
      { label: "Gospel", reference: "Matthew 7:21" },
    ],
  };
  const unparsed: { label: string; reference: string }[] = [];
  const day = dailyReadings(item, (ref) => unparsed.push(ref));
  assert.deepEqual(unparsed, [{ label: "Reading 1", reference: "Hezekiah 1:1" }]);
  assert.equal(day.reading.length, 0);
  assert.equal(day.gospel.length, 1);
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
