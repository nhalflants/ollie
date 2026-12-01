// The bundled plan catalogue (features F16). Works offline (F15); the JSON can later be
// refreshed from the static content CDN without code changes.

import type { PlanGroup, ReadingPlan } from "./types";

/** Every shelf, in display order. Validated by `npm run validate:plans`. */
export const planGroups: PlanGroup[] = require("@/data/plans/plan-groups.json");

const planById = new Map<string, ReadingPlan>(
  planGroups.flatMap((group) => group.plans.map((plan) => [plan.id, plan] as const)),
);

export function getPlan(id: string): ReadingPlan | undefined {
  return planById.get(id);
}
