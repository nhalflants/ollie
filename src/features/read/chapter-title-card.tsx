import { StyleSheet } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, type SharedValue } from "react-native-reanimated";

import { ThemedText } from "@/components/themed-text";
import { chapterMotion, layout, spacing, useColors } from "@/theme";
import { TITLE_MAX_SCALE } from "./chapter-end-slide";
import { VERSE_ANCHOR } from "./feed-layout";

type ChapterTitleCardProps = {
  eyebrow: string; // "On continue avec" / "Retour à"
  title: string; // "Genèse 2"
  /** 0 hidden (before) → 1 shown → 2 hidden (after). */
  progress: SharedValue<number>;
  /** 1 going forward (rises in), -1 going back (drifts down). */
  direction: SharedValue<number>;
  /** Feed height, to center the card at the verse anchor. */
  height: number;
  /** A transition is playing; otherwise the (invisible) card is hidden from assistive tech. */
  shown: boolean;
};

/** The title card shown between chapters (design-system §8.2): a small label over a big title. */
export function ChapterTitleCard({ eyebrow, title, progress, direction, height, shown }: ChapterTitleCardProps) {
  const colors = useColors();
  const reduceMotion = useReducedMotion();
  const drift = reduceMotion ? 0 : chapterMotion.drift.card;

  const style = useAnimatedStyle(() => {
    const p = progress.get();
    const shown = p <= 1 ? p : 2 - p;
    const y = p <= 1 ? (1 - p) * drift * direction.get() : -(p - 1) * (drift / 2) * direction.get();
    return { opacity: shown, transform: [{ translateY: y }] };
  });

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden={!shown}
      importantForAccessibility={shown ? "auto" : "no-hide-descendants"}
      style={[
        StyleSheet.absoluteFill,
        {
          alignItems: "center",
          justifyContent: "center",
          gap: spacing.sm,
          paddingHorizontal: layout.screenMargin,
          // Flex-centering puts the card at 50%; this lifts it to the verse anchor.
          paddingBottom: Math.max(0, 2 * (0.5 - VERSE_ANCHOR) * height),
        },
        style,
      ]}
    >
      <ThemedText variant="labelEyebrow" color={colors.text.secondary} maxFontSizeMultiplier={1.4}>
        {eyebrow}
      </ThemedText>
      <ThemedText variant="displayL" accessibilityRole="header" maxFontSizeMultiplier={TITLE_MAX_SCALE}>
        {title}
      </ThemedText>
    </Animated.View>
  );
}
