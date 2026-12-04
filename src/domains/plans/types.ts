// Reading plans (features F16): the catalogue schema. Plans live in groups of similar plans
// ("shelves"), bundled in src/data/plans/plan-groups.json and checked by scripts/validate-plans.mjs.

import type { ChapterRef, ReadingPassage } from "@/domains/books";

/** Re-exported for plan code: the chapter address type lives in the books domain. */
export type { ChapterRef };

export type ReadingPlan = {
  /** Stable slug, e.g. "start-with-john". Used in storage and analytics: never rename it. */
  id: string;
  /**
   * Image key. "" for now: the UI shows a fallback scene. Later a key into a static
   * require() map, since Metro can't load images from dynamic paths.
   */
  image: string;
  /** "Commencer par Jean". */
  title: string;
  /** Short hook on the card: "Le point de départ n° 1". */
  caption: string;
  /** Body of the plan's detail page. */
  description: string;
  /** Number of days. Always equals days.length (checked by the validator). */
  duration: number;
  /** Expected minutes of reading per day. */
  commitment: number;
  /** days[d - 1] lists the passages to read on day d, in reading order. Never empty. */
  days: ReadingPassage[][];
};

export type PlanGroup = {
  /** Stable slug, e.g. "new-readers". */
  id: string;
  /** Small eyebrow above the shelf: "Pour les nouveaux lecteurs". */
  label: string;
  /** Shelf heading: "Recommandé pour débuter". */
  title: string;
  plans: ReadingPlan[];
};

/** The reader's progress through one started plan (stored in oliva.plans.v1, see store.ts). */
export type PlanProgress = {
  /** ISO timestamp. */
  startedAt: string;
  /** Assignments finished since this plan started: "JHN.1" or "JHN.11:7-36" → ISO timestamp. */
  done: Record<string, string>;
  /** ISO timestamp, set when the last assignment is done. */
  finishedAt: string | null;
  /** Last start or progress. Orders active plans and picks the plan shown in Today. */
  updatedAt: string;
  /** The plan's own last settled verse, "JHN.3.5". Never Lire's resume point. */
  resume: string | null;
};
