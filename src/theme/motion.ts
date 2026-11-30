// Motion tokens from docs/brand/design-system.md §8, translated to Reanimated 4.
// SwiftUI springs (response, dampingFraction) map to Reanimated's (duration, dampingRatio).

import { Easing } from "react-native-reanimated";

export const spring = {
  /** Feed snap paging (the native pager handles this; kept for custom paging). */
  page: { duration: 420, dampingRatio: 0.86 },
  /** Sheets, cards, chips. */
  soft: { duration: 350, dampingRatio: 0.8 },
  /** Amen icon only. */
  pop: { duration: 280, dampingRatio: 0.6 },
} as const;

export const duration = {
  press: 120,
  chrome: 200,
  reveal: 320,
  revealStagger: 80,
  fade: 600,
  ring: 900,
  amenGlow: 1200,
  grow: 1200,
} as const;

export const easing = {
  /** Entering / exiting: verse reveal, chrome, press. */
  out: Easing.bezier(0.23, 1, 0.32, 1),
  /** On-screen changes: scene cross-fade. */
  inOut: Easing.bezier(0.77, 0, 0.175, 1),
} as const;

/** A verse counts as read after its slide has been settled on screen this long (features F3). */
export const READ_DWELL_MS = 1500;
