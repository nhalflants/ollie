import { useState } from "react";
import { View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, { useAnimatedReaction, useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import * as Haptics from "expo-haptics";

import { GlassSurface } from "@/components/glass-surface";
import { ThemedText } from "@/components/themed-text";
import { radius, spacing, useColors } from "@/theme";

// §7.4 / §5.2: a 3 pt track centered 9 pt from the left edge, with a 24 pt wide touch area.
const THREAD_X = 9;
const THREAD_WIDTH = 3;
const TOUCH_WIDTH = 24;
const PREVIEW_WORDS = 6;
const BUBBLE_MAX_WIDTH = 260;

type ProgressThreadProps = {
  /** Verse texts of the current chapter, in order (used for the scrub preview). */
  verses: string[];
  /** Verse labels shown in the scrub bubble ("17a", "3-4"), one per verse. */
  labels: string[];
  /** Current verse position in the chapter, 1-based. */
  verse: number;
  /** Called when the finger lifts on a verse position. */
  onScrubEnd: (verse: number) => void;
};

/**
 * Left-edge progress thread (design-system §7.4): the fill shows the position in the chapter.
 * Drag along it to scrub: a glass bubble previews the verse, a selection haptic ticks per
 * verse, and releasing jumps there. Verses passed while scrubbing are not counted as read.
 * Place it in a container that spans the screen's left edge vertically; it positions itself horizontally.
 */
export function ProgressThread({ verses, labels, verse, onScrubEnd }: ProgressThreadProps) {
  const colors = useColors();
  const count = verses.length;
  const [trackHeight, setTrackHeight] = useState(0);
  const [scrubVerse, setScrubVerse] = useState<number | null>(null);

  const height = useSharedValue(0);
  const fingerY = useSharedValue(0);
  const scrubIndex = useSharedValue(-1); // 0-based, -1 when not scrubbing

  const onScrubChange = (index: number) => {
    setScrubVerse(index + 1);
    Haptics.selectionAsync();
  };
  const finishScrub = (index: number) => {
    setScrubVerse(null);
    onScrubEnd(index + 1);
  };

  const pan = usePanGesture({
    activeOffsetY: [-4, 4],
    onActivate: (e) => {
      "worklet";
      fingerY.set(e.y);
    },
    onUpdate: (e) => {
      "worklet";
      const h = height.get();
      if (h <= 0) return;
      const y = Math.min(Math.max(e.y, 0), h);
      fingerY.set(y);
      scrubIndex.set(Math.min(count - 1, Math.floor((y / h) * count)));
    },
    onDeactivate: () => {
      "worklet";
      const index = scrubIndex.get();
      scrubIndex.set(-1);
      if (index >= 0) scheduleOnRN(finishScrub, index);
    },
  });

  // Cross to the RN runtime only when the verse under the finger changes, never per frame.
  useAnimatedReaction(
    () => scrubIndex.get(),
    (current, previous) => {
      if (current >= 0 && current !== previous) scheduleOnRN(onScrubChange, current);
    },
  );

  const bubbleStyle = useAnimatedStyle(() => ({ transform: [{ translateY: fingerY.get() - 22 }] }));

  const shownVerse = scrubVerse ?? verse;
  const fill = count > 0 ? shownVerse / count : 0;
  const preview = scrubVerse ? verses[scrubVerse - 1]?.split(/\s+/).slice(0, PREVIEW_WORDS).join(" ") : "";

  return (
    <View style={{ flex: 1, marginLeft: THREAD_X + THREAD_WIDTH / 2 - TOUCH_WIDTH / 2 }}>
      <GestureDetector gesture={pan}>
        <View
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel="Progression dans le chapitre"
          accessibilityValue={{ min: 1, max: count, now: verse }}
          onLayout={(e) => {
            const h = e.nativeEvent.layout.height;
            height.set(h);
            setTrackHeight(h);
          }}
          style={{ flex: 1, width: TOUCH_WIDTH, alignItems: "center" }}
        >
          <View style={{ flex: 1, width: THREAD_WIDTH, borderRadius: radius.pill, backgroundColor: colors.thread.track }}>
            {/* Absolute and childless, so animating its height doesn't re-lay-out anything else. */}
            <Animated.View
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                height: trackHeight * fill,
                borderRadius: radius.pill,
                backgroundColor: colors.accent.primary,
                transitionProperty: "height",
                transitionDuration: 200,
              }}
            />
          </View>
        </View>
      </GestureDetector>

      {scrubVerse ? (
        <Animated.View
          pointerEvents="none"
          style={[{ position: "absolute", top: 0, left: TOUCH_WIDTH + spacing.xs, width: BUBBLE_MAX_WIDTH }, bubbleStyle]}
        >
          <GlassSurface style={{ alignSelf: "flex-start", borderRadius: radius.md, borderCurve: "continuous", padding: spacing.md }}>
            <ThemedText variant="uiCallout" numberOfLines={2} maxFontSizeMultiplier={1.4}>
              <ThemedText variant="uiCallout" style={{ fontWeight: "700", fontVariant: ["tabular-nums"] }}>
                {`v. ${labels[scrubVerse - 1] ?? scrubVerse}  `}
              </ThemedText>
              {`${preview}…`}
            </ThemedText>
          </GlassSurface>
        </Animated.View>
      ) : null}
    </View>
  );
}
