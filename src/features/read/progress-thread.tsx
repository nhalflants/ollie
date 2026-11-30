import { useState } from "react";
import { View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, { useAnimatedReaction, useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import * as Haptics from "expo-haptics";

import { GlassSurface } from "@/components/glass-surface";
import { ThemedText } from "@/components/themed-text";
import { colors, layout, radius, spacing } from "@/theme";

type ProgressThreadProps = {
  /** Verse texts of the current chapter (used for the scrub preview). */
  verses: string[];
  /** Current verse number, 1-based. */
  verse: number;
  accentColor: string;
  tone: "dark" | "light";
  textColor: string;
  /** Called when the finger lifts on a verse number. */
  onScrubEnd: (verse: number) => void;
};

const PREVIEW_WORDS = 6;

/**
 * Left-edge progress thread (design-system §7.4): fill shows the position in the chapter.
 * Drag along it to scrub: a glass bubble previews the verse, a selection haptic ticks per
 * verse, and releasing jumps there. Verses passed while scrubbing are not counted as read.
 */
export function ProgressThread({ verses, verse, accentColor, tone, textColor, onScrubEnd }: ProgressThreadProps) {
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
    <View style={{ flex: 1 }}>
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
          style={{ flex: 1, width: layout.threadTouchWidth, alignItems: "center" }}
        >
          <View style={{ flex: 1, width: layout.threadWidth, borderRadius: radius.pill, backgroundColor: colors.threadTrack }}>
            {/* Absolute and childless, so animating its height doesn't re-lay-out anything else. */}
            <Animated.View
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                height: trackHeight * fill,
                borderRadius: radius.pill,
                backgroundColor: accentColor,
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
          style={[{ position: "absolute", top: 0, left: layout.threadTouchWidth + spacing.xs, right: -260 }, bubbleStyle]}
        >
          <GlassSurface tone={tone} style={{ borderRadius: radius.m, borderCurve: "continuous", padding: spacing.s12, maxWidth: 260 }}>
            <ThemedText variant="uiCallout" color={textColor} numberOfLines={2}>
              <ThemedText variant="uiCallout" color={textColor} style={{ fontWeight: "700", fontVariant: ["tabular-nums"] }}>
                {`v. ${scrubVerse}  `}
              </ThemedText>
              {`${preview}…`}
            </ThemedText>
          </GlassSurface>
        </Animated.View>
      ) : null}
    </View>
  );
}
