// Public API of the plans domain. Import from "@/domains/plans"; files inside this folder import each other directly.

export type { ChapterRef, PlanGroup, PlanProgress, ReadingPlan } from "./types";
export { getPlan, planGroups } from "./repository";
export { planStore, usePlanStore, type PlanState } from "./store";
export {
  activePlans,
  completeDay,
  completedDays,
  currentDay,
  dayChapters,
  formatPlanCommitment,
  formatPlanDuration,
  formatPlanLength,
  isPlanComplete,
  nextChapter,
  planAccessibilityLabel,
  planChapters,
  planDayStart,
  planStatus,
  treeStage,
  type PlanStatus,
  type TreeStage,
} from "./utils";
