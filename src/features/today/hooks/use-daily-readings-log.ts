// Proof of concept for online content (docs/research/online-content-and-rss.md): each time Today gains
// focus, fetch the daily-readings feed, log the newest day's readings and Gospel, and look each one up in JND.
// Development builds only; nothing renders, and a failure is a log line, never an error on screen (offline-first,
// features F15).

import { useFocusEffect } from "expo-router";
import { useCallback } from "react";

import { getChapter } from "@/domains/books";

import { DAILY_READINGS_TIMEOUT_MS, DAILY_READINGS_URL, DAILY_READINGS_VERSION } from "../constants";
import { dailyReadings, latestDailyReadings, parseDailyReadingsFeed, passageVerses } from "../utils";

const TAG = "[daily-readings]";

async function logDailyReadings(signal: AbortSignal) {
  const response = await fetch(DAILY_READINGS_URL, {
    signal,
    headers: { Accept: "application/rss+xml, application/xml, text/xml" },
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);

  const latest = latestDailyReadings(parseDailyReadingsFeed(await response.text()));
  if (!latest) {
    console.warn(TAG, "no dated item in the feed");
    return;
  }

  // TODO: report parse failures to an error logger (Sentry?) once the app has one, so a feed change is noticed.
  const day = dailyReadings(latest, (ref) => console.warn(TAG, "reference not understood:", ref));
  console.log(TAG, day);

  // Proof that the references resolve: each passage's verses, read from bible.db.
  for (const passage of [...day.reading, ...day.gospel]) {
    const { verses, complete } = passageVerses(passage, (ref) => getChapter(DAILY_READINGS_VERSION, ref));
    const summary = `${passage.reference} → ${verses.length} verses (${DAILY_READINGS_VERSION})`;
    if (complete) console.log(TAG, summary, verses.map((v) => `${v.label} ${v.text}`).join(" "));
    else console.warn(TAG, `${summary}, incomplete: the version lacks the book or some verses`);
  }
}

export function useDailyReadingsLog() {
  useFocusEffect(
    useCallback(() => {
      // Production builds never contact the feed until the feature is decided (foundations §4).
      if (!__DEV__) return;

      const controller = new AbortController();
      let timedOut = false;
      const timeout = setTimeout(() => {
        timedOut = true;
        controller.abort();
      }, DAILY_READINGS_TIMEOUT_MS);

      logDailyReadings(controller.signal)
        .catch((error: unknown) => {
          // Leaving the tab aborts the request on purpose: not a failure.
          if (controller.signal.aborted && !timedOut) return;
          const message = timedOut
            ? `timed out after ${DAILY_READINGS_TIMEOUT_MS} ms`
            : error instanceof Error
              ? error.message
              : String(error);
          console.warn(TAG, "fetch failed:", message);
        })
        .finally(() => clearTimeout(timeout));

      return () => {
        clearTimeout(timeout);
        controller.abort();
      };
    }, []),
  );
}
