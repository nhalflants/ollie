// Today feature helpers: pure functions, no React. Copy for the link under the plan card (spec:
// docs/superpowers/specs/2026-12-01-reading-plan-screens-design.md), and the daily-readings feed parser
// (proof of concept: docs/research/online-content-and-rss.md).

import { XMLParser } from "fast-xml-parser";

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
