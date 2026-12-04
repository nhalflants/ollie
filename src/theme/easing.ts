// Easing curves from docs/brand/design-system.md §8, as Reanimated easings. Apart from motion.ts, whose
// plain numbers pure code imports without loading Reanimated.

import { Easing } from "react-native-reanimated";

export const easing = {
  /** Entering / exiting: verse reveal, chrome, press. */
  out: Easing.bezier(0.23, 1, 0.32, 1),
} as const;
