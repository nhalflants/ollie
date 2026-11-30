import { useEffect, useRef, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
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
import { duration, easing, spacing, useColors } from "@/theme";
import type { VerseItem } from "./chapter-feed";
import { FEED_MARGIN_LEFT, FEED_MARGIN_RIGHT, FEED_MARGIN_RIGHT_BESIDE_RAIL, VERSE_ANCHOR } from "./feed-layout";

const FADE_HEIGHT = 32;

type VerseSlideProps = {
  item: VerseItem;
  bookName: string;
  height: number;
  /** Space taken by the top chrome and the tab bar: the verse stays between them. */
  readingTop: number;
  readingBottom: number;
  /** The pager has come to rest on this slide. */
  active: boolean;
  /** The verse has already been revealed once: show it without animation. */
  revealed: boolean;
  amened: boolean;
  onRevealed: (key: string) => void;
  onAmen: (key: string) => void;
  onToggleChrome: () => void;
};

/**
 * One verse, one screen (design-system §7.1). One scripture size for every verse that follows
 * iOS Dynamic Type; when a verse doesn't fit (large text sizes), it scrolls inside the slide
 * with a soft fade at the top and bottom.
 */
export function VerseSlide({
  item,
  bookName,
  height,
  readingTop,
  readingBottom,
  active,
  revealed,
  amened,
  onRevealed,
  onAmen,
  onToggleChrome,
}: VerseSlideProps) {
  const colors = useColors();
  const reduceMotion = useReducedMotion();
  const reference = formatReference(bookName, item.chapter, item.verse);

  // ── Layout: center at 46% of the screen when it fits, scroll when it doesn't ────────
  const areaHeight = height - readingTop - readingBottom;
  const [contentHeight, setContentHeight] = useState(0);
  const overflows = contentHeight > areaHeight;
  // Flex-centering puts the verse in the middle of the reading area; this bottom padding
  // lifts it to the 46% anchor of the whole screen.
  const anchorLift = Math.max(0, 2 * (readingTop + areaHeight / 2 - height * VERSE_ANCHOR));

  // ── §8.2 Verse reveal: fade 0 → 1 and rise 8 pt on first arrival; reference 80 ms later ──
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

  // ── §8.2 Amen: a soft gold glow blooms behind the verse (0 → 0.35 → 0 over 1.2 s) ─────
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

  const fade = (direction: "to bottom" | "to top") =>
    `linear-gradient(${direction}, ${colors.bg.app} 0%, ${colors.bg.app}00 100%)`;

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
            {
              backgroundImage: `radial-gradient(circle at 50% ${VERSE_ANCHOR * 100}%, ${colors.accent.primary} 0%, transparent 55%)`,
            },
            glowStyle,
          ]}
        />
        <View style={{ position: "absolute", top: readingTop, bottom: readingBottom, left: 0, right: 0 }}>
          <ScrollView
            scrollEnabled={overflows}
            bounces={false}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              flexGrow: 1,
              justifyContent: "center",
              paddingLeft: FEED_MARGIN_LEFT,
              paddingRight: overflows ? FEED_MARGIN_RIGHT_BESIDE_RAIL : FEED_MARGIN_RIGHT,
              paddingTop: overflows ? FADE_HEIGHT : 0,
              paddingBottom: overflows ? FADE_HEIGHT : anchorLift,
            }}
          >
            <View
              style={{ alignItems: "center", gap: spacing.md }}
              onLayout={(e) => setContentHeight(e.nativeEvent.layout.height)}
            >
              <Animated.View style={verseStyle}>
                <ThemedText variant="verse" style={{ textAlign: "center" }}>
                  {item.text}
                </ThemedText>
              </Animated.View>
              <Animated.View style={refStyle}>
                <ThemedText variant="labelRef" color={colors.text.secondary}>
                  {reference}
                </ThemedText>
              </Animated.View>
            </View>
          </ScrollView>
          {overflows ? (
            <>
              <View pointerEvents="none" style={[styles.fade, { top: 0, backgroundImage: fade("to bottom") }]} />
              <View pointerEvents="none" style={[styles.fade, { bottom: 0, backgroundImage: fade("to top") }]} />
            </>
          ) : null}
        </View>
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  fade: { position: "absolute", left: 0, right: 0, height: FADE_HEIGHT },
});
