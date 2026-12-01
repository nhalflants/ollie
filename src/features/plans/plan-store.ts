// On-device reading-plan progress (features F16, F15 offline-first). Same pattern as
// reading-store.ts: persisted with the expo-sqlite localStorage polyfill, read with `usePlans`.
//
// Progress is its own record rather than a view of the read masks: masks have no dates and
// include reading done before the plan started. Keyed by chapter, so progress stays valid
// if a content update rearranges a plan's days.

import "expo-sqlite/localStorage/install";
import { useSyncExternalStore } from "react";

import { getPlan, planChapters } from "@/features/plans/catalog";
import { isPlanComplete } from "@/features/plans/plan-progress";

const STORAGE_KEY = "oliva.plans.v1";

export type PlanProgress = {
  /** ISO timestamp. */
  startedAt: string;
  /** Chapters of this plan finished since it started: "JHN.1" → ISO timestamp. */
  done: Record<string, string>;
  /** ISO timestamp, set when the last chapter is done. */
  finishedAt: string | null;
  /** Last start or progress. Orders "my plans" and picks the plan shown in Today. */
  touchedAt: string;
};

export type PlansState = {
  /** Plans the reader has started, by plan id. Several can run at once. */
  progress: Record<string, PlanProgress>;
};

const DEFAULT_STATE: PlansState = { progress: {} };

function load(): PlansState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    return { ...DEFAULT_STATE, ...(JSON.parse(raw) as Partial<PlansState>) };
  } catch {
    return DEFAULT_STATE;
  }
}

let state = load();
const listeners = new Set<() => void>();

function update(next: PlansState) {
  state = next;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Subscribe to a slice of the plans state. The selector must return a primitive or a stable reference. */
export function usePlans<T>(selector: (s: PlansState) => T): T {
  return useSyncExternalStore(subscribe, () => selector(state));
}

export const planStore = {
  get: () => state,

  /** Starts a plan. Starting a plan again, finished or not, restarts it from day 1. */
  start(planId: string) {
    if (!getPlan(planId)) return;
    const now = new Date().toISOString();
    const fresh: PlanProgress = { startedAt: now, done: {}, finishedAt: null, touchedAt: now };
    update({ ...state, progress: { ...state.progress, [planId]: fresh } });
  },

  /** Leaves a plan. Its progress is dropped; there is no "abandoned" state. */
  leave(planId: string) {
    if (!(planId in state.progress)) return;
    const progress = { ...state.progress };
    delete progress[planId];
    update({ ...state, progress });
  },

  /**
   * Counts a finished chapter ("JHN.1") for every started, unfinished plan that contains it.
   * Called when the reader arrives on a finished chapter's end page, so re-reads count too.
   */
  recordChapterFinished(chapterKey: string) {
    const now = new Date().toISOString();
    let changed = false;
    const progress = { ...state.progress };

    for (const [planId, entry] of Object.entries(progress)) {
      const plan = getPlan(planId);
      if (!plan || entry.finishedAt || chapterKey in entry.done) continue;
      if (!planChapters(plan).some((ref) => ref === chapterKey)) continue;

      const next: PlanProgress = { ...entry, done: { ...entry.done, [chapterKey]: now }, touchedAt: now };
      if (isPlanComplete(plan, next)) next.finishedAt = now;
      progress[planId] = next;
      changed = true;
    }

    if (changed) update({ ...state, progress });
  },
};
