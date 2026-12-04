import { useMemo, useState } from "react";

import { bookStore, getChapter, passageChapter, selectPassage, verseKey, type ChapterRef } from "@/domains/books";
import { streakStore } from "@/domains/streak";
import { currentDay, getPlan, planDayStart, planStatus, planStore, usePlanStore, type ReadingPlan } from "@/domains/plans";
import type { ReadingSession } from "@/features/read/components/verse-feed";

export type PlanDaySession = {
  plan: ReadingPlan;
  day: number;
  session: Omit<ReadingSession, "end">;
  /** The reader is on the day-complete page: the day is done for this plan, and its selected verses in the Bible record. */
  arrive(): void;
  /** « Lire le jour suivant »: move on to the plan's current day (the one after the day just completed). */
  readAhead(): void;
};

/**
 * A plan day's reading session (F16, spec 2026-12-01-plan-reading): day d's passages, from the plan's own resume point.
 * Only this plan's progress moves, never another plan's or Lire's resume point. Null when the plan is missing or not active.
 */
export function usePlanDaySession(planId: string): PlanDaySession | null {
  const plan = getPlan(planId);
  const progress = usePlanStore((s) => s.progress[planId]);
  const active = plan !== undefined && progress !== undefined && planStatus(plan, progress) === "active";
  // Held from the open: completing the day moves currentDay on, but the page must keep showing this one.
  const [day, setDay] = useState(() => (active ? (currentDay(plan, progress) ?? 1) : 1));
  // Opened on an active plan: stays usable while the last day's page shows, after it finishes the plan.
  const [openedActive] = useState(active);

  // Where the day opens: read when the day changes, not on every progress change.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const start = useMemo(() => (plan && progress ? planDayStart(plan, progress, day) : { chapter: 0, verse: null }), [plan, day]);

  const session = useMemo<Omit<ReadingSession, "end">>(
    () => ({
      passages: plan?.days[day - 1] ?? [],
      start,
      onSettle: (key: string) => planStore.setResume(planId, key),
      onVerseRead: (ref: ChapterRef, id: string) => {
        bookStore.markVerseRead(ref, id);
        streakStore.recordEncounter(verseKey(ref, id));
      },
    }),
    [plan, day, start, planId],
  );

  if (!plan || !progress || !openedActive) return null;

  return {
    plan,
    day,
    session,
    arrive: () => {
      planStore.completeDay(planId, day);
      // Marked with the verses of the version being read; verse keys are shared, so another version sees them too.
      const version = bookStore.get().version;
      for (const passage of plan.days[day - 1]) {
        const ref = passageChapter(passage);
        const chapter = getChapter(version, ref);
        if (!chapter) throw new Error(`Unknown chapter ${ref}`);
        const selected = selectPassage(chapter, passage);
        bookStore.markVersesRead(ref, selected.verses.map((verse) => verse.id));
      }
    },
    readAhead: () => {
      const entry = planStore.get().progress[planId];
      const next = entry ? currentDay(plan, entry) : null;
      if (next !== null) setDay(next);
    },
  };
}
