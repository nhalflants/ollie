import { useEffect } from "react";
import { ScrollView, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { SymbolView } from "expo-symbols";

import { Button } from "@/components/button";
import { GlassSurface } from "@/components/glass-surface";
import { ThemedText } from "@/components/themed-text";
import { duration, easing, layout, radius, spacing, useColors } from "@/theme";

// §7.8: completion ring 54 pt with a 3 pt stroke.
const RING_SIZE = 54;
const RING_STROKE = 3;

type SelahSlideProps = {
  bookName: string;
  chapter: number;
  height: number;
  /** Space taken by the top chrome and the tab bar. */
  readingTop: number;
  readingBottom: number;
  active: boolean;
  versesRead: number;
  verseCount: number;
  finished: boolean;
  /** First verse of the next chapter, the "Up next" fallback teaser (F6). */
  nextPreview: string;
  onContinue: () => void;
  onDone: () => void;
};

/**
 * Selah — chapter end (features F6, design-system §7.8). Basic version: ring, stats,
 * reflection prompt (no text field yet), up next, and two equal-weight buttons.
 */
export function SelahSlide(props: SelahSlideProps) {
  const { bookName, chapter, height, active, finished } = props;
  const colors = useColors();
  const reduceMotion = useReducedMotion();
  const nextLabel = `${bookName} ${chapter + 1}`;

  // §8.2 Selah choreography: ring → check → text and cards fade in.
  const ring = useSharedValue(0);
  const check = useSharedValue(0);
  const content = useSharedValue(0);
  useEffect(() => {
    if (!active) return;
    ring.set(0);
    check.set(0);
    content.set(0);
    const ringMs = reduceMotion ? 200 : duration.ring;
    ring.set(withTiming(1, { duration: ringMs, easing: easing.out }));
    check.set(withDelay(ringMs, withTiming(1, { duration: 200 })));
    content.set(withDelay(ringMs + 200, withTiming(1, { duration: duration.reveal, easing: easing.out })));
  }, [active, reduceMotion, ring, check, content]);

  const ringStyle = useAnimatedStyle(() => ({
    opacity: ring.get(),
    transform: [{ scale: reduceMotion ? 1 : 0.9 + ring.get() * 0.1 }],
  }));
  const checkStyle = useAnimatedStyle(() => ({ opacity: check.get() }));
  const contentStyle = useAnimatedStyle(() => ({ opacity: content.get() }));

  // The chapter is finished only when every verse has been read; otherwise say how many were.
  const stats = finished
    ? `${bookName} ${chapter} terminé · ${props.verseCount} versets`
    : `${bookName} ${chapter} · ${props.versesRead} versets lus sur ${props.verseCount}`;

  const cardStyle = { borderRadius: radius.lg, borderCurve: "continuous", padding: spacing.lg, gap: spacing.sm } as const;

  return (
    <View style={{ height, paddingTop: props.readingTop, paddingBottom: props.readingBottom }}>
      {/* Scrolls only when everything doesn't fit (large text sizes). */}
      <ScrollView
        bounces={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: "center",
          paddingHorizontal: layout.screenMargin,
          paddingVertical: spacing.lg,
          gap: spacing.xl,
        }}
      >
        <View style={{ alignItems: "center", gap: spacing.md }}>
          <Animated.View
            style={[
              {
                width: RING_SIZE,
                height: RING_SIZE,
                borderRadius: RING_SIZE / 2,
                borderWidth: RING_STROKE,
                borderColor: finished ? colors.accent.primary : colors.thread.track,
                alignItems: "center",
                justifyContent: "center",
              },
              ringStyle,
            ]}
          >
            {finished ? (
              <Animated.View style={checkStyle}>
                <SymbolView name="checkmark" size={22} weight="semibold" tintColor={colors.accent.primary} />
              </Animated.View>
            ) : null}
          </Animated.View>
          <Animated.View style={[{ alignItems: "center", gap: spacing.sm }, contentStyle]}>
            <ThemedText variant="displayL" accessibilityRole="header">
              Selah
            </ThemedText>
            <ThemedText variant="uiCallout" color={colors.text.secondary} style={{ textAlign: "center" }}>
              {stats}
            </ThemedText>
          </Animated.View>
        </View>

        <Animated.View style={[{ gap: spacing.md }, contentStyle]}>
          <GlassSurface style={cardStyle}>
            <ThemedText variant="scriptureCard">
              Prends le temps de respirer. Qu’est-ce qui t’a marqué dans ce chapitre ?
            </ThemedText>
          </GlassSurface>
          <GlassSurface style={cardStyle}>
            <ThemedText variant="labelEyebrow" color={colors.accent.primary}>
              {`À suivre · ${nextLabel}`}
            </ThemedText>
            <ThemedText variant="scriptureCard" numberOfLines={3}>
              {props.nextPreview}
            </ThemedText>
          </GlassSurface>
        </Animated.View>

        {/* §7.8 / F6: both buttons have identical size and hit area; neither is pre-selected. */}
        <Animated.View style={[{ gap: spacing.md }, contentStyle]}>
          <Button title={`Continuer vers ${nextLabel}`} onPress={props.onContinue} />
          <Button title="J’ai fini pour aujourd’hui" variant="secondary" onPress={props.onDone} />
        </Animated.View>
      </ScrollView>
    </View>
  );
}
