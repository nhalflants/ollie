// Proof of concept for online content (docs/research/online-content-and-rss.md): each time Today gains
// focus, fetch the daily-readings feed and log the newest day. Development builds only; nothing renders,
// and a failure is a log line, never an error on screen (offline-first, features F15).

import { useFocusEffect } from "expo-router";
import { useCallback } from "react";

import { DAILY_READINGS_TIMEOUT_MS, DAILY_READINGS_URL } from "../constants";
import { latestDailyReadings, parseDailyReadingsFeed } from "../utils";

const TAG = "[daily-readings]";

async function logDailyReadings(signal: AbortSignal) {
  const response = await fetch(DAILY_READINGS_URL, {
    signal,
    headers: { Accept: "application/rss+xml, application/xml, text/xml" },
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);

  const latest = latestDailyReadings(parseDailyReadingsFeed(await response.text()));
  if (latest) console.log(TAG, latest);
  else console.warn(TAG, "no dated item in the feed");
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
