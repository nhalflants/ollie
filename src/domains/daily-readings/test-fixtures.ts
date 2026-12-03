/// <reference types="node" />
// Shared test fixtures for the daily-readings domain (imported by *.test.ts only).

import type { Chapter, ChapterRef } from "@/domains/books";

// Daily readings feed (POC, docs/research/online-content-and-rss.md). Trimmed from the live
// catholic.org feed of 2026-12-03: newest item first, pubDate as "YYYY-MM-DD HH:MM:SS".
export const FEED = `<rss version="2.0">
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

/** A getChapter over a few made-up chapters: verse text is just its key. */
export function chapters(spec: Record<string, number>) {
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
