// Copy for the active plan card (spec: docs/superpowers/specs/2026-12-01-reading-plan-screens-design.md).

/** The card's eyebrow: « JOUR 5 SUR 21 ». */
export function dayEyebrow(day: number, duration: number): string {
  return `JOUR ${day} SUR ${duration}`;
}
