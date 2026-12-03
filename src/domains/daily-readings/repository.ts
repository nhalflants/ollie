// Daily readings: the only file that knows where the readings come from (Catholic Online's RSS feed).
// Dependencies are injected so the fetch can be tested without a network or a database
// (spec: docs/superpowers/specs/2026-12-03-daily-readings-design.md).

import type { BookCode, Chapter, ChapterRef } from "@/domains/books";

import type { DailyReadings } from "./types.ts";
import { buildDailyReadings, latestDailyReadings, localDateKey, parseDailyReadingsFeed, readingsDay } from "./utils.ts";

/** Catholic Online's daily Mass readings: RSS 2.0, references only, dates in US Pacific time. */
export const DAILY_READINGS_URL = "https://www.catholic.org/xml/rss_dailyreadings.php";

/** Give up on the feed after this long; Aujourd'hui never waits for it. */
export const DAILY_READINGS_TIMEOUT_MS = 10_000;

export type DailyReadingsDeps = {
  fetch: typeof fetch;
  now: () => Date;
  /** French book names (AELF's). */
  bookName: (code: BookCode) => string;
  /** The version the readings are read in (JND). */
  getChapter: (ref: ChapterRef) => Chapter | null;
  /** A reading that can't be fully shown: an unreadable reference or a passage not fully in JND. */
  onProblem: (problem: string) => void;
  timeoutMs?: number;
};

export function createDailyReadingsRepository(deps: DailyReadingsDeps) {
  return {
    /**
     * The newest day of the feed as `DailyReadings`. Rejects on a network or HTTP error, a document that isn't the
     * feed, a feed without dated items, readings older than yesterday, or a day with no reading and no Gospel.
     */
    async fetchDailyReadings(signal?: AbortSignal): Promise<DailyReadings> {
      const timeoutMs = deps.timeoutMs ?? DAILY_READINGS_TIMEOUT_MS;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(new Error(`timed out after ${timeoutMs} ms`)), timeoutMs);
      const forward = () => controller.abort(signal?.reason);
      if (signal?.aborted) forward();
      signal?.addEventListener("abort", forward);

      try {
        const response = await deps.fetch(DAILY_READINGS_URL, {
          signal: controller.signal,
          headers: { Accept: "application/rss+xml, application/xml, text/xml" },
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const latest = latestDailyReadings(parseDailyReadingsFeed(await response.text()));
        if (!latest) throw new Error("no dated item");

        const now = deps.now();
        if (readingsDay(latest.date, localDateKey(now), now).kind === "stale") {
          throw new Error(`stale readings ${latest.date}`);
        }

        const day = buildDailyReadings(latest, deps);
        if (day.readings.length === 0 && !day.gospel) throw new Error("no readings");
        return day;
      } finally {
        clearTimeout(timeout);
        signal?.removeEventListener("abort", forward);
      }
    },
  };
}
