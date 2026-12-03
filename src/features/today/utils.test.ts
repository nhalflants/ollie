/// <reference types="node" />

import assert from "node:assert/strict";
import { test } from "node:test";

import {
  latestDailyReadings,
  otherPlansLabel,
  parseDailyReadingsFeed,
  parseReadingList,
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
