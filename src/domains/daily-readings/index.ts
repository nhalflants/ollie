// Public API of the daily-readings domain. Import from "@/domains/daily-readings"; files inside this folder import
// each other directly.

export type { BiblePassage, DailyReadings, Reading, VersePosition } from "./types";
export { DAILY_READINGS_QUERY_KEY, fetchDailyReadings, useDailyReadings } from "./store";
export { localDateKey, readingsDay, readingVerses, type ReadingsDay } from "./utils";
