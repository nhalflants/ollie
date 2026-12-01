// Pure rules for moving between chapters (features F3, design-system §8.2): when a pull at
// either end of the feed changes chapter, and how long each phase of the title card lasts.

import { chapterMotion } from "@/theme";

export type Direction = "forward" | "back";

export type Timeline = {
  out: number;
  cardIn: number;
  hold: number;
  cardOut: number;
  in: number;
  /** When the chapter swaps: everything is hidden behind the card. */
  swapAt: number;
  total: number;
};

/** Phase lengths for one transition. Reduce Motion halves every phase except the hold. */
export function transitionTimeline(direction: Direction, reduceMotion: boolean): Timeline {
  const phases = chapterMotion[direction];
  const k = reduceMotion ? 0.5 : 1;
  const out = phases.out * k;
  const cardIn = phases.cardIn * k;
  const hold = phases.hold;
  const cardOut = phases.cardOut * k;
  const fadeIn = phases.in * k;
  const swapAt = out + cardIn + hold;
  return { out, cardIn, hold, cardOut, in: fadeIn, swapAt, total: swapAt + cardOut + fadeIn };
}

export type ReleaseInput = {
  /** FlatList contentOffset.y when the finger lifts. */
  offsetY: number;
  /** The offset of the last page: (items − 1) × page height. */
  maxOffsetY: number;
  hasPrev: boolean;
  hasNext: boolean;
  /** A transition is already running. */
  busy: boolean;
};

/** A deliberate pull past either end changes chapter; a light pull or a flick only bounces. */
export function releaseIntent({ offsetY, maxOffsetY, hasPrev, hasNext, busy }: ReleaseInput): Direction | null {
  if (busy) return null;
  if (hasPrev && offsetY <= -chapterMotion.pull.back) return "back";
  if (hasNext && offsetY - maxOffsetY >= chapterMotion.pull.continue) return "forward";
  return null;
}
