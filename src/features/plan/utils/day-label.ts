// Labels for the plan page's days list (spec: docs/superpowers/specs/2026-12-01-reading-plan-screens-design.md).

/** Where a day stands in a plan. Later days are only quieter: never locked, never "late". */
export type DayState = "done" | "current" | "later";

/** VoiceOver label for a day row: « Jour 3, Jean 3, lu ». */
export function dayAccessibilityLabel(day: number, chapters: string, state: DayState): string {
  const base = `Jour ${day}, ${chapters}`;
  if (state === "done") return `${base}, lu`;
  if (state === "current") return `${base}, à lire aujourd'hui`;
  return base;
}
