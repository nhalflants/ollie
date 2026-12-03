// Daily readings state: React Query's in-memory cache, nothing saved on the device.
// The app's repository instance lives here (not in repository.ts) so the repository tests never load the app's
// database or reporting code.

import { useQuery } from "@tanstack/react-query";

import { bookName, getChapter } from "@/domains/books";
import { reportError } from "@/lib/report-error";

import { createDailyReadingsRepository } from "./repository";

const repository = createDailyReadingsRepository({
  fetch: (input, init) => fetch(input, init),
  now: () => new Date(),
  // Liturgical book names are AELF's (« Isaïe »); the text is read in JND.
  bookName: (code) => bookName("aelf", code) ?? code,
  getChapter: (ref) => getChapter("jnd", ref),
  onProblem: (problem) => reportError("daily-readings", problem),
});

/** Fetches the newest readings from the feed. Usable outside React (a future notification task). */
export const fetchDailyReadings = (signal?: AbortSignal) => repository.fetchDailyReadings(signal);

/** Not keyed by date: the feed decides which day the readings are for. */
export const DAILY_READINGS_QUERY_KEY = ["daily-readings"] as const;

/** The day's readings. Refetched after 30 minutes when used again; 2 retries on failure. */
export function useDailyReadings() {
  return useQuery({
    queryKey: DAILY_READINGS_QUERY_KEY,
    queryFn: ({ signal }) => fetchDailyReadings(signal),
    staleTime: 30 * 60_000,
    retry: 2,
  });
}
