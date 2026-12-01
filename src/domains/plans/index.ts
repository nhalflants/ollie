// Public API of the plans domain. Import from "@/domains/plans"; files inside this folder import each other directly.

export type { ChapterRef, PlanGroup, ReadingPlan } from "./types";
export { getPlan, planGroups } from "./repository";
export { planStore, usePlanStore, type PlanProgress, type PlanState } from "./store";
export { completedDays, currentDay, isPlanComplete, nextChapter, planChapters } from "./utils";
