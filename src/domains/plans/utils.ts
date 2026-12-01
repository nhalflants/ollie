// Derived plan progress (features F16). Plans are self-paced: "today's reading" is the first
// day with an unfinished chapter, never a calendar day, so nothing falls behind.
// Pure functions with type-only imports, so they also run in plain Node.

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

/** True when every chapter of the plan is done. */
export function isPlanComplete(plan: ReadingPlan, progress: Done): boolean {
  return currentDay(plan, progress) === null;
}

/** Where the reader is with a plan. Derived, never stored. */
export type PlanStatus = "not-started" | "running" | "finished";

/** The plan tree's growth: 1 seed · 2 sprout · 3 seedling · 4 flourishing · 5 grown. */
export type TreeStage = 1 | 2 | 3 | 4 | 5;

/**
 * Finished when `finishedAt` is set or every day is done: a content update can shorten a plan
 * the reader had already read to the end, and it must never show "Jour null".
 */
export function planStatus(plan: ReadingPlan, progress: PlanProgress | undefined): PlanStatus {
  if (!progress) return "not-started";
  return progress.finishedAt || isPlanComplete(plan, progress) ? "finished" : "running";
}

/** Grows with the share of days done; "grown" only once the plan is finished. */
export function treeStage(plan: ReadingPlan, progress: PlanProgress): TreeStage {
  if (planStatus(plan, progress) === "finished") return 5;
  return (1 + Math.min(3, Math.floor((completedDays(plan, progress) / plan.duration) * 4))) as TreeStage;
}

/**
 * Running plans, most recently updated first (ties by plan id, so the order is stable).
 * Entries whose plan left the catalogue are skipped.
 */
export function runningPlans(
  progress: Record<string, PlanProgress>,
  lookup: (id: string) => ReadingPlan | undefined,
): { plan: ReadingPlan; progress: PlanProgress }[] {
  const running: { plan: ReadingPlan; progress: PlanProgress }[] = [];
  for (const [id, entry] of Object.entries(progress)) {
    const plan = lookup(id);
    if (plan && planStatus(plan, entry) === "running") running.push({ plan, progress: entry });
  }
  return running.sort(
    (a, b) =>
      b.progress.updatedAt.localeCompare(a.progress.updatedAt) || (a.plan.id < b.plan.id ? -1 : a.plan.id > b.plan.id ? 1 : 0),
  );
}

/** « 21 jours · 5 min par jour ». */
export function formatPlanLength(plan: ReadingPlan): string {
  return `${plan.duration} ${plan.duration === 1 ? "jour" : "jours"} · ${plan.commitment} min par jour`;
}

/** A day's chapters for display: « Jean 5, Jean 6 ». `bookName` maps a book code to its name. */
export function dayChapters(refs: string[], bookName: (code: string) => string): string {
  return refs
    .map((ref) => {
      const [code, chapter] = ref.split(".");
      return `${bookName(code)} ${chapter}`;
    })
    .join(", ");
}

type StoredProgress = Omit<PlanProgress, "updatedAt"> & { updatedAt?: string; touchedAt?: string };

/** Reads a saved entry: `touchedAt` (before 2026-12-01) becomes `updatedAt`, else `startedAt`. */
export function migrateProgress(entry: StoredProgress): PlanProgress {
  const { touchedAt, updatedAt, ...rest } = entry;
  return { ...rest, updatedAt: updatedAt ?? touchedAt ?? rest.startedAt };
}

/** The status line on a plan card: its length, « Jour 5 sur 21 » while running, or « Terminé ». */
export function planMeta(plan: ReadingPlan, progress: PlanProgress | undefined): string {
  const status = planStatus(plan, progress);
  if (status === "finished") return "Terminé";
  if (status === "running" && progress) return `Jour ${currentDay(plan, progress)} sur ${plan.duration}`;
  return formatPlanLength(plan);
}

/** VoiceOver label for a plan card: « Commencer par Jean, 21 jours, 5 minutes par jour ». */
export function planAccessibilityLabel(plan: ReadingPlan): string {
  const days = `${plan.duration} ${plan.duration === 1 ? "jour" : "jours"}`;
  const minutes = `${plan.commitment} ${plan.commitment === 1 ? "minute" : "minutes"}`;
  return `${plan.title}, ${days}, ${minutes} par jour`;
}
