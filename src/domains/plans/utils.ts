// Derived plan progress (features F16). Plans are self-paced: "today's reading" is the first
// day with an unfinished chapter, never a calendar day, so nothing falls behind.
// Pure functions with type-only imports, so they also run in plain Node.

import type { ChapterRef, ReadingPlan } from "./types";

/** Every chapter in the plan, in reading order, each listed once. */
export function planChapters(plan: ReadingPlan): ChapterRef[] {
  return [...new Set(plan.days.flat())];
}

/** The part of a plan's stored progress these functions need: chapters done since the start. */
type Done = { done: Record<string, string> };

const isDayDone = (day: ChapterRef[], progress: Done) => day.every((ref) => ref in progress.done);

/** The 1-based day to read next, or null when every day is done. */
export function currentDay(plan: ReadingPlan, progress: Done): number | null {
  const index = plan.days.findIndex((day) => !isDayDone(day, progress));
  return index === -1 ? null : index + 1;
}

/** Days whose chapters are all done. Reading ahead counts. */
export function completedDays(plan: ReadingPlan, progress: Done): number {
  return plan.days.filter((day) => isDayDone(day, progress)).length;
}

/** The first unfinished chapter of the current day: where "Lire" opens. Null when finished. */
export function nextChapter(plan: ReadingPlan, progress: Done): ChapterRef | null {
  const day = currentDay(plan, progress);
  if (day === null) return null;
  return plan.days[day - 1].find((ref) => !(ref in progress.done)) ?? null;
}

/** True when every chapter of the plan is done. */
export function isPlanComplete(plan: ReadingPlan, progress: Done): boolean {
  return currentDay(plan, progress) === null;
}
