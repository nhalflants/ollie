import { useEffect } from "react";
import { View } from "react-native";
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
import { colors, duration, easing, layout, radius, scenes, spacing, type SceneName } from "@/theme";

type SelahSlideProps = {
  bookName: string;
  chapter: number;
  scene: SceneName;
  height: number;
  topInset: number;
  bottomInset: number;
  active: boolean;
  versesRead: number;
  verseCount: number;
  finished: boolean;
  minutes: number;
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
  const { bookName, chapter, height, topInset, bottomInset, active, finished } = props;
  const scene = scenes[props.scene];
  const reduceMotion = useReducedMotion();
  const nextLabel = `${bookName} ${chapter + 1}`;

  // §8.2 Selah choreography: ring → check → text and cards fade in with a 60 ms stagger.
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

  const stats = finished
    ? `${bookName} ${chapter} terminé · ${props.verseCount} versets · ${props.minutes} min`
    : `${bookName} ${chapter} · ${props.versesRead} versets lus sur ${props.verseCount} · ${props.minutes} min`;

  return (
    <View
      style={{
        height,
        paddingTop: topInset + spacing.xxl,
        paddingBottom: bottomInset + layout.tabBarClearance,
        paddingHorizontal: layout.screenMargin,
        justifyContent: "center",
        gap: spacing.lg,
      }}
    >
      <View style={{ alignItems: "center", gap: spacing.s12 }}>
        <Animated.View
          style={[
            {
              width: 54,
              height: 54,
              borderRadius: 27,
              borderWidth: 3,
              borderColor: finished ? scene.accent : colors.threadTrack,
              alignItems: "center",
              justifyContent: "center",
            },
            ringStyle,
          ]}
        >
          {finished ? (
            <Animated.View style={checkStyle}>
              <SymbolView name="checkmark" size={22} weight="semibold" tintColor={scene.accent} />
            </Animated.View>
          ) : null}
        </Animated.View>
        <Animated.View style={[{ alignItems: "center", gap: spacing.s6 }, contentStyle]}>
          <ThemedText variant="displayL" color={scene.text} accessibilityRole="header">
            Selah
          </ThemedText>
          <ThemedText variant="uiCallout" color={scene.textSecondary} style={{ textAlign: "center" }}>
            {stats}
          </ThemedText>
        </Animated.View>
      </View>

      <Animated.View style={[{ gap: spacing.s12 }, contentStyle]}>
        <GlassSurface tone={scene.tone} style={cardStyle}>
          <ThemedText variant="scriptureCard" color={scene.text}>
            Prends le temps de respirer. Qu’est-ce qui t’a marqué dans ce chapitre ?
          </ThemedText>
        </GlassSurface>
        <GlassSurface tone={scene.tone} style={cardStyle}>
          <ThemedText variant="labelEyebrow" color={scene.accent}>
            {`À suivre · ${nextLabel}`}
          </ThemedText>
          <ThemedText variant="scriptureCard" color={scene.text} numberOfLines={3}>
            {props.nextPreview}
          </ThemedText>
        </GlassSurface>
      </Animated.View>

      {/* §7.8 / F6: both buttons have identical size and hit area; neither is pre-selected. */}
      <Animated.View style={[{ gap: spacing.s12 }, contentStyle]}>
        <Button title={`Continuer vers ${nextLabel}`} onPress={props.onContinue} />
        <Button title="J’ai fini pour aujourd’hui" variant="secondary" tone={scene.tone} onPress={props.onDone} />
      </Animated.View>
    </View>
  );
}

const cardStyle = {
  borderRadius: radius.l,
  borderCurve: "continuous",
  padding: spacing.md,
  gap: spacing.s6,
} as const;
