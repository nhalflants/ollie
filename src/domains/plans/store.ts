// Plans domain store: on-device reading-plan progress (features F16, F15 offline-first). Same pattern as
// domains/books/store.ts: persisted with the expo-sqlite localStorage polyfill, read with `usePlanStore`.
//
// Progress is its own record, never a view of the Bible read masks: only this plan's reading moves it
// (a day completes when its day-complete page is reached), and Lire never does. Keyed by assignment (whole chapter or exact range),
// so progress stays valid if a content update rearranges a plan's days.

import "expo-sqlite/localStorage/install";
import { useSyncExternalStore } from "react";

import { getPlan } from "./repository";
import type { PlanProgress } from "./types";
import { activePlans, completeDay } from "./utils";

const STORAGE_KEY = "oliva.plans.v1";

export type PlanState = {
  /** Plans the reader has started, by plan id. Several can run at once. */
  progress: Record<string, PlanProgress>;
};

const DEFAULT_STATE: PlanState = { progress: {} };

function load(): PlanState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    return { ...DEFAULT_STATE, ...(JSON.parse(raw) as Partial<PlanState>) };
  } catch {
    return DEFAULT_STATE;
  }
}

let state = load();
const listeners = new Set<() => void>();

function update(next: PlanState) {
  state = next;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Subscribe to a slice of the plans state. The selector must return a primitive or a stable reference. */
export function usePlanStore<T>(selector: (s: PlanState) => T): T {
  return useSyncExternalStore(subscribe, () => selector(state));
}

let active: { for: PlanState; value: ReturnType<typeof activePlans> } | null = null;

/** Active plans, most recently updated first (Aujourd'hui, Découvrir). The same array until the plans state changes. */
export function useActivePlans() {
  return useSyncExternalStore(subscribe, () => {
    if (active?.for !== state) active = { for: state, value: activePlans(state.progress, getPlan) };
    return active.value;
  });
}

export const planStore = {
  get: () => state,

  /** Starts a plan. Starting a plan again, finished or not, restarts it from day 1. */
  start(planId: string) {
    if (!getPlan(planId)) return;
    const now = new Date().toISOString();
    const fresh: PlanProgress = { startedAt: now, done: {}, finishedAt: null, updatedAt: now, resume: null };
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
   * The reader arrived on day `day`'s day-complete page in this plan's reading: the day's assignments are done.
   * Only this plan moves; reading in Lire never calls this (spec 2026-12-01-plan-reading).
   */
  completeDay(planId: string, day: number) {
    const plan = getPlan(planId);
    const entry = state.progress[planId];
    if (!plan || !entry) return;
    const next = completeDay(plan, entry, day, new Date().toISOString());
    if (next !== entry) update({ ...state, progress: { ...state.progress, [planId]: next } });
  },

  /** The plan's own resume point. Doesn't touch updatedAt: settling on a verse isn't progress. */
  setResume(planId: string, verseKey: string) {
    const entry = state.progress[planId];
    if (!entry || entry.resume === verseKey) return;
    update({ ...state, progress: { ...state.progress, [planId]: { ...entry, resume: verseKey } } });
  },
};
