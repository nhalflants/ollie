// Copy for Today's plan card (spec: docs/superpowers/specs/2026-12-01-reading-plan-screens-design.md).

/** The link under the card to the other running plans, or null when there are none. */
export function otherPlansLabel(count: number): string | null {
  if (count <= 0) return null;
  return count === 1 ? "1 autre plan" : `${count} autres plans`;
}

/** The card's eyebrow: « JOUR 5 SUR 21 ». */
export function dayEyebrow(day: number, duration: number): string {
  return `JOUR ${day} SUR ${duration}`;
}
