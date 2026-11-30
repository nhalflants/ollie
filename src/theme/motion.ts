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

/**
 * Chapter end and chapter transitions (design-system §8.2), in ms and pt.
 * forward/back: feed fades out → title card in → hold → chapter swaps (hidden) → card out → feed fades in.
 */
export const chapterMotion = {
  /** in: the chrome fades back over the length of the verse reveal (§8.2), which brings verse 1 in. */
  forward: { out: 260, cardIn: 380, hold: 900, cardOut: 320, in: 320 },
  back: { out: 200, cardIn: 260, hold: 380, cardOut: 220, in: 240 },
  /** End page arrival. The Oliva sprite's own length comes from its atlas. */
  end: { ring: 900, pause: 200, stagger: 140, olivaReduced: 200 },
  drift: { card: 12 },
  /** Overscroll at release: past the end page to continue, above verse 1 to go back. */
  pull: { continue: 110, back: 90 },
} as const;
