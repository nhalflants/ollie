// Today feature helpers: pure functions, no React. Copy for the link under the plan card (spec:
// docs/superpowers/specs/2026-12-01-reading-plan-screens-design.md) and for the daily readings card and page
// (spec: docs/superpowers/specs/2026-12-03-daily-readings-design.md).

import type { DailyReadings, Reading, ReadingsDay } from "@/domains/daily-readings";

/** The link under the card to the other active plans, or null when there are none. */
export function otherPlansLabel(count: number): string | null {
  if (count <= 0) return null;
  return count === 1 ? "1 autre plan" : `${count} autres plans`;
}

const WEEKDAYS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
const MONTHS = [
  "janvier", "février", "mars", "avril", "mai", "juin",
  "juillet", "août", "septembre", "octobre", "novembre", "décembre",
];

/** A `YYYY-MM-DD` key's French parts, computed in UTC so no time zone can shift the day. */
function frenchDate(dateKey: string) {
  const [y, m, d] = dateKey.split("-").map(Number);
  const weekday = WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return { weekday, day: d, dayText: d === 1 ? "1er" : String(d), month: MONTHS[m - 1] };
}

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** "Jeudi 3 décembre", "Dimanche 1er novembre". */
export function longDate(dateKey: string): string {
  const { weekday, dayText, month } = frenchDate(dateKey);
  return `${capitalize(weekday)} ${dayText} ${month}`;
}

/** "9 h", "13 h 30" in the device's time zone. */
export function formatHour(date: Date): string {
  const minutes = date.getMinutes();
  return minutes === 0 ? `${date.getHours()} h` : `${date.getHours()} h ${String(minutes).padStart(2, "0")}`;
}

export type ReadingsCardCopy = {
  /** "JEU" */
  leafWeekday: string;
  /** "3" */
  leafDay: string;
  /** Sentence case; `labelEyebrow` upper-cases it on screen. */
  eyebrow: string;
  caption: string | null;
  /** Filled leaf when true, outlined otherwise. */
  isToday: boolean;
};

/** The card's date leaf and header for readings of `date`, or null when they are too old to show. */
export function readingsCardCopy(date: string, day: ReadingsDay): ReadingsCardCopy | null {
  if (day.kind === "stale") return null;
  const { weekday, day: dayNumber, dayText, month } = frenchDate(date);
  const leaf = { leafWeekday: weekday.slice(0, 3).toUpperCase(), leafDay: String(dayNumber) };
  if (day.kind === "today") {
    return { ...leaf, eyebrow: "Lectures du jour", caption: longDate(date), isToday: true };
  }
  const caption = day.kind === "yesterday" && day.nextAt ? `Celles d’aujourd’hui arrivent vers ${formatHour(day.nextAt)}` : null;
  return { ...leaf, eyebrow: `Lectures de ${weekday} ${dayText} ${month}`, caption, isToday: false };
}

export type ReadingPart = "reading-1" | "reading-2" | "gospel";

/** "1re lecture", "2e lecture", "3e lecture"… */
export const readingLabel = (index: number) => (index === 0 ? "1re lecture" : `${index + 1}e lecture`);

/** The card's rows: the first reading, the second reading (when there is one) and the Gospel. */
export function readingRows(data: DailyReadings): { part: ReadingPart; label: string; reference: string; openable: boolean }[] {
  const rows = data.readings.slice(0, 2).map((reading, index) => ({
    part: `reading-${index + 1}` as ReadingPart,
    label: readingLabel(index),
    reference: reading.reference,
    openable: reading.complete,
  }));
  if (data.gospel) {
    rows.push({ part: "gospel", label: "Évangile", reference: data.gospel.reference, openable: data.gospel.complete });
  }
  return rows;
}

/** The readings page's sections: every reading the feed gives, then the Gospel. */
export function readingParts(data: DailyReadings): { part: string; label: string; reading: Reading }[] {
  const parts = data.readings.map((reading, index) => ({ part: `reading-${index + 1}`, label: readingLabel(index), reading }));
  if (data.gospel) parts.push({ part: "gospel", label: "Évangile", reading: data.gospel });
  return parts;
}

/** The section to open at: the one named `part`, or the first. */
export function partIndex(parts: { part: string }[], part: string | undefined): number {
  return Math.max(0, parts.findIndex((p) => p.part === part));
}
