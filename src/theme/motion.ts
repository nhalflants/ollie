// Motion tokens from docs/brand/design-system.md §8, translated to Reanimated 4.
// SwiftUI springs (response, dampingFraction) map to Reanimated's (duration, dampingRatio).

import { Easing } from "react-native-reanimated";

export const spring = {
  /** Amen icon only. */
  pop: { duration: 280, dampingRatio: 0.6 },
} as const;

export const duration = {
  press: 120,
  chrome: 200,
  reveal: 320,
  revealStagger: 80,
  ring: 900,
  amenGlow: 1200,
} as const;

export const easing = {
  /** Entering / exiting: verse reveal, chrome, press. */
  out: Easing.bezier(0.23, 1, 0.32, 1),
} as const;

/** A verse counts as read after its slide has been settled on screen this long (features F3). */
export const READ_DWELL_MS = 1500;
