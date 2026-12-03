// Today feature helpers: pure functions, no React. Copy for the link under the plan card (spec:
// docs/superpowers/specs/2026-12-01-reading-plan-screens-design.md).

/** The link under the card to the other active plans, or null when there are none. */
export function otherPlansLabel(count: number): string | null {
  if (count <= 0) return null;
  return count === 1 ? "1 autre plan" : `${count} autres plans`;
}
