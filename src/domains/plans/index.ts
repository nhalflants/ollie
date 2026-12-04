// Public API of the plans domain. Import from "@/domains/plans"; files inside this folder import each other directly.
// Screens read planSummary (where the reader is) and planFacts (what the plan is); the plan-reading session also
// uses currentDay, planStatus and planDayStart.

export type { ChapterRef, PlanGroup, PlanProgress, ReadingPlan } from "./types";
export { getPlan, planGroups } from "./repository";
export { planStore, useActivePlans, usePlanStore, type PlanState } from "./store";
export {
  currentDay,
  planDayStart,
  planFacts,
  planStatus,
  planSummary,
  type PlanStatus,
  type PlanSummary,
  type TreeStage,
} from "./utils";
