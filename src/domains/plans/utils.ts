// Derived plan progress (features F16). Plans are self-paced: "today's reading" is the first
// day with an unfinished chapter, never a calendar day, so nothing falls behind.
// Pure functions, so they also run in plain Node: verse keys come from the books domain's pure entry.

import { chapterRef, parseChapterRef, parseVerseKey, type BookCode } from "@/domains/books/keys";

import type { ChapterRef, PlanProgress, ReadingPlan } from "./types";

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

/**
 * Arriving on day `day`'s day-complete page (F6): every chapter of that day counts as done, read verse by verse or not.
 * Returns the same object when nothing changes (day out of range, plan finished, day already done), so callers can skip the write.
 */
export function completeDay(plan: ReadingPlan, entry: PlanProgress, day: number, now: string): PlanProgress {
  const refs = plan.days[day - 1];
  if (!refs || entry.finishedAt) return entry;
  const missing = refs.filter((ref) => !(ref in entry.done));
  if (missing.length === 0) return entry;

  const done = { ...entry.done };
  for (const ref of missing) done[ref] = now;
  const next: PlanProgress = { ...entry, done, updatedAt: now };
  if (isPlanComplete(plan, next)) next.finishedAt = now;
  return next;
}

/**
 * Where a plan day's reading opens: `chapter` is an index into plan.days[day - 1], `verse` a verse id.
 * The plan's own resume point when it is in that day, otherwise the day's first unfinished chapter on its first verse (null).
 */
export function planDayStart(
  plan: ReadingPlan,
  progress: PlanProgress,
  day: number,
): { chapter: number; verse: string | null } {
  const refs = plan.days[day - 1] ?? [];
  const resume = progress.resume ? parseVerseKey(progress.resume) : null;
  if (resume) {
    const index = refs.indexOf(chapterRef(resume.book, resume.chapter));
    if (index !== -1) return { chapter: index, verse: resume.id };
  }
  const unfinished = refs.findIndex((ref) => !(ref in progress.done));
  return { chapter: Math.max(0, unfinished), verse: null };
}

/** True when every chapter of the plan is done. */
export function isPlanComplete(plan: ReadingPlan, progress: Done): boolean {
  return currentDay(plan, progress) === null;
}

/** Where the reader is with a plan. Derived, never stored. */
export type PlanStatus = "not-started" | "active" | "finished";

/** The plan tree's growth: 1 seed · 2 sprout · 3 seedling · 4 flourishing · 5 grown. */
export type TreeStage = 1 | 2 | 3 | 4 | 5;

/**
 * Finished when `finishedAt` is set or every day is done: a content update can shorten a plan
 * the reader had already read to the end, and it must never show "Jour null".
 */
export function planStatus(plan: ReadingPlan, progress: PlanProgress | undefined): PlanStatus {
  if (!progress) return "not-started";
  return progress.finishedAt || isPlanComplete(plan, progress) ? "finished" : "active";
}

/** Grows with the share of days done; "grown" only once the plan is finished. */
export function treeStage(plan: ReadingPlan, progress: PlanProgress): TreeStage {
  if (planStatus(plan, progress) === "finished") return 5;
  return (1 + Math.min(3, Math.floor((completedDays(plan, progress) / plan.duration) * 4))) as TreeStage;
}

/**
 * Active plans (started, not finished), most recently updated first (ties by plan id, so the order is stable).
 * Entries whose plan left the catalogue are skipped.
 */
export function activePlans(
  progress: Record<string, PlanProgress>,
  lookup: (id: string) => ReadingPlan | undefined,
): { plan: ReadingPlan; progress: PlanProgress }[] {
  const active: { plan: ReadingPlan; progress: PlanProgress }[] = [];
  for (const [id, entry] of Object.entries(progress)) {
    const plan = lookup(id);
    if (plan && planStatus(plan, entry) === "active") active.push({ plan, progress: entry });
  }
  return active.sort(
    (a, b) =>
      b.progress.updatedAt.localeCompare(a.progress.updatedAt) || (a.plan.id < b.plan.id ? -1 : a.plan.id > b.plan.id ? 1 : 0),
  );
}

/** « 21 jours ». */
export function formatPlanDuration(plan: ReadingPlan): string {
  return `${plan.duration} ${plan.duration === 1 ? "jour" : "jours"}`;
}

/** « 5 min par jour ». */
export function formatPlanCommitment(plan: ReadingPlan): string {
  return `${plan.commitment} min par jour`;
}

/** « 21 jours · 5 min par jour ». */
export function formatPlanLength(plan: ReadingPlan): string {
  return `${formatPlanDuration(plan)} · ${formatPlanCommitment(plan)}`;
}

/** A day's chapters for display: « Jean 5, Jean 6 ». `bookName` maps a book code to its name. */
export function dayChapters(refs: ChapterRef[], bookName: (code: BookCode) => string): string {
  return refs
    .map((ref) => {
      // The catalogue validator rejects malformed refs, so a skipped one can't happen in practice.
      const parsed = parseChapterRef(ref);
      return parsed ? `${bookName(parsed.book)} ${parsed.chapter}` : null;
    })
    .filter((label) => label !== null)
    .join(", ");
}

/** VoiceOver label for a plan card: « Commencer par Jean, 21 jours, 5 minutes par jour ». */
export function planAccessibilityLabel(plan: ReadingPlan): string {
  const days = `${plan.duration} ${plan.duration === 1 ? "jour" : "jours"}`;
  const minutes = `${plan.commitment} ${plan.commitment === 1 ? "minute" : "minutes"}`;
  return `${plan.title}, ${days}, ${minutes} par jour`;
}
