import { useCallback, useEffect, useRef, useState } from "react";
import {
  cancelAnimation,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import { easing } from "@/theme";
import { transitionTimeline, type Direction } from "../utils/chapter-transition";

/**
 * Runs a chapter transition (design-system §8.2): the feed and its chrome fade out, the title card
 * fades in and holds, the chapter swaps while everything is hidden, the card fades out, then the
 * feed fades back in. One at a time: `run` is ignored while a transition is playing.
 */
export function useChapterTransition() {
  const reduceMotion = useReducedMotion();
  const stage = useSharedValue(1);
  const progress = useSharedValue(0);
  const direction = useSharedValue(1);
  /** The whole transition is playing: input is ignored. */
  const [busy, setBusy] = useState(false);
  /** The card hasn't left yet: slides must not start their arrival (verse reveal, end page). */
  const [holding, setHolding] = useState(false);
  const busyRef = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
      cancelAnimation(stage);
      cancelAnimation(progress);
    },
    [stage, progress],
  );

  const run = useCallback(
    (to: Direction, swap: () => void) => {
      if (busyRef.current) return;
      busyRef.current = true;
      setBusy(true);
      setHolding(true);

      const t = transitionTimeline(to, reduceMotion);
      // Reduce Motion is handled by transitionTimeline and the card (no drift, shorter phases): the
      // fades themselves must still run, so Reanimated must not skip them.
      const keep = ReduceMotion.Never;
      const timing = (value: number, ms: number) =>
        withTiming(value, { duration: ms, easing: easing.out, reduceMotion: keep });
      direction.set(to === "forward" ? 1 : -1);
      progress.set(0);
      stage.set(timing(0, t.out));
      progress.set(
        withSequence(keep, withDelay(t.out, timing(1, t.cardIn), keep), withDelay(t.hold, timing(2, t.cardOut), keep)),
      );

      const cardGone = t.swapAt + t.cardOut;
      timers.current = [
        setTimeout(swap, t.swapAt),
        setTimeout(() => {
          setHolding(false);
          stage.set(timing(1, t.in));
        }, cardGone),
        setTimeout(() => {
          progress.set(0);
          busyRef.current = false;
          setBusy(false);
        }, t.total),
      ];
    },
    [reduceMotion, stage, progress, direction],
  );

  const stageStyle = useAnimatedStyle(() => ({ opacity: stage.get() }));

  return { busy, holding, stageStyle, card: { progress, direction }, run };
}
