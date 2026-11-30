import { useEffect, useRef } from "react";
import { StyleSheet, View } from "react-native";
import { GestureDetector, useExclusiveGestures, useTapGesture } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import { ThemedText } from "@/components/themed-text";
import { formatReference } from "@/features/bible/book";
import { duration, easing, layout, scenes, spacing, verseVariant } from "@/theme";
import type { VerseItem } from "./feed-items";

type VerseSlideProps = {
  item: VerseItem;
  bookName: string;
  height: number;
  /** The slide is at least 50% on screen. */
  active: boolean;
  /** The verse has already been revealed once: show it without animation. */
  revealed: boolean;
  amened: boolean;
  onRevealed: (key: string) => void;
  onAmen: (key: string) => void;
  onToggleChrome: () => void;
};

/**
 * One verse, one screen (design-system §7.1). The scene is drawn behind the whole feed,
 * so the slide itself is transparent: verse text, reference and the Amen glow.
 */
export function VerseSlide({
  item,
  bookName,
  height,
  active,
  revealed,
  amened,
  onRevealed,
  onAmen,
  onToggleChrome,
}: VerseSlideProps) {
  const scene = scenes[item.scene];
  const reduceMotion = useReducedMotion();
  const reference = formatReference(bookName, item.chapter, item.verse);

  // §8.2 Verse reveal: fade 0 → 1 and rise 8 pt on first arrival; reference follows 80 ms later.
  const verseIn = useSharedValue(revealed ? 1 : 0);
  const refIn = useSharedValue(revealed ? 1 : 0);
  useEffect(() => {
    if (!active || revealed) return;
    const config = { duration: reduceMotion ? 200 : duration.reveal, easing: easing.out };
    verseIn.set(withTiming(1, config));
    refIn.set(withDelay(duration.revealStagger, withTiming(1, config)));
    onRevealed(item.key);
  }, [active, revealed, reduceMotion, item.key, onRevealed, verseIn, refIn]);

  const rise = reduceMotion ? 0 : 8;
  const verseStyle = useAnimatedStyle(() => ({
    opacity: verseIn.get(),
    transform: [{ translateY: (1 - verseIn.get()) * rise }],
  }));
  const refStyle = useAnimatedStyle(() => ({
    opacity: refIn.get(),
    transform: [{ translateY: (1 - refIn.get()) * rise }],
  }));

  // §8.2 Amen: a soft gold glow blooms behind the verse (0 → 0.35 → 0 over 1.2 s).
  const glow = useSharedValue(0);
  const wasAmened = useRef(amened);
  useEffect(() => {
    if (amened && !wasAmened.current && active) {
      glow.set(withSequence(withTiming(0.35, { duration: 400 }), withTiming(0, { duration: duration.amenGlow - 400 })));
    }
    wasAmened.current = amened;
  }, [amened, active, glow]);
  const glowStyle = useAnimatedStyle(() => ({ opacity: glow.get() }));

  const doubleTap = useTapGesture({ numberOfTaps: 2, runOnJS: true, onActivate: () => onAmen(item.key) });
  const singleTap = useTapGesture({ runOnJS: true, onActivate: onToggleChrome });
  const taps = useExclusiveGestures(doubleTap, singleTap);

  return (
    <GestureDetector gesture={taps}>
      <View
        style={{ height }}
        accessible
        accessibilityLabel={`${item.text}. ${bookName} chapitre ${item.chapter}, verset ${item.verse}.`}
        accessibilityState={{ selected: amened }}
        accessibilityActions={[{ name: "activate", label: amened ? "Retirer Amen" : "Amen" }]}
        onAccessibilityAction={() => onAmen(item.key)}
      >
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { backgroundImage: `radial-gradient(circle at 50% ${layout.verseAnchor * 100}%, ${scene.accent} 0%, transparent 55%)` },
            glowStyle,
          ]}
        />
        <View
          style={{
            position: "absolute",
            left: layout.feedMarginLeft,
            right: layout.feedMarginRight,
            top: height * layout.verseAnchor,
            transform: [{ translateY: "-50%" }],
            alignItems: "center",
            gap: spacing.s12,
          }}
        >
          <Animated.View style={verseStyle}>
            <ThemedText
              variant={verseVariant(item.text)}
              color={scene.text}
              maxFontSizeMultiplier={1.6}
              style={{ textAlign: "center" }}
            >
              {item.text}
            </ThemedText>
          </Animated.View>
          <Animated.View style={refStyle}>
            <ThemedText variant="labelRef" color={scene.textSecondary} maxFontSizeMultiplier={1.4}>
              {reference}
            </ThemedText>
          </Animated.View>
        </View>
      </View>
    </GestureDetector>
  );
}
