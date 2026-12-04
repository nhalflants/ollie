import { useEffect, useRef, useState } from "react";
import { Pressable, ScrollView, View } from "react-native";
import Animated, {
  cancelAnimation,
  ReduceMotion,
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";
import * as Haptics from "expo-haptics";
import type { ImageRef } from "expo-image";

import { Button } from "@/components/button";
import { GlassSurface } from "@/components/glass-surface";
import { PlantGrowth } from "@/components/plant-growth";
import { ThemedText } from "@/components/themed-text";
import { CELEBRATION_ATLAS, CELEBRATION_IMAGE, CELEBRATION_MS } from "@/components/oliva/celebration";
import { SpriteSheet } from "@/components/sprite-sheet";
import type { EndSlideProps } from "@/features/read/components/verse-feed";
import { chapterMotion, duration, easing, layout, radius, spacing, useColors } from "@/theme";
import { FINISHED_TREE_SIZE, OLIVA_SIZE, TITLE_MAX_SCALE } from "../constants";

// §7.8: a 136 pt ring with a 3 pt stroke; Oliva's celebration plays inside it at 120 pt.
const ENDING_RING_SIZE = 136;
const RING_STROKE = 3;
const RING_RADIUS = (ENDING_RING_SIZE - RING_STROKE) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
/** Content rises this far as it fades in (§8.2). */
const RISE = 8;
const EYEBROW_MAX_SCALE = 1.4;

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
// Reduce Motion is handled here (opacity only, no drift, no sprite playback), so the fades
// must still run: Reanimated would otherwise skip them and pop everything in at once.
const KEEP = ReduceMotion.Never;

export type DayCompleteSlideProps = EndSlideProps & {
  planTitle: string;
  day: number;
  /** The plan's last day is done: « Plan terminé », the grown Oliva, no read-ahead. */
  finished: boolean;
  /** « Jour 2 : Jean 2 », the day after this one; null on the last day. */
  next: string | null;
  /** Every arrival on the page (completes the day: idempotent). */
  onArrive: () => void;
  onDone: () => void;
  onReadAhead: () => void;
  /** Already played once this session: show the final state, no animation, no haptic. */
  played: boolean;
  onPlayed: () => void;
  /** Oliva's sheet, decoded ahead by useCelebrationSheet (null until ready: the bundled asset is used). */
  sheet: ImageRef | null;
};

/**
 * Day complete (features F6, design-system §7.8): the last slide of a plan day's reading. The page arrives nearly
 * empty: the ring draws, Oliva celebrates once while the title appears, then the prompt, the teaser and the way out
 * follow. « Terminé » is the one primary action; reading ahead is a quiet link.
 */
export function DayCompleteSlide(props: DayCompleteSlideProps) {
  const { planTitle, day, finished, height, active, next } = props;
  const colors = useColors();
  const reduceMotion = useReducedMotion();

  // A slide mounted for a chapter whose end has already played starts in its final state.
  const start = props.played ? 1 : 0;
  const ring = useSharedValue(start);
  const oliva = useSharedValue(start);
  const title = useSharedValue(start);
  const card = useSharedValue(start);
  const teaser = useSharedValue(start);
  const button = useSharedValue(start);
  const [celebrating, setCelebrating] = useState(false);
  const [cardGlass, setCardGlass] = useState(props.played);
  // The button can't be pressed before it starts to appear (no accidental Continue on an invisible button).
  const [buttonLive, setButtonLive] = useState(props.played);
  /** Oliva has appeared on this arrival: from here the page counts as played. */
  const celebratedRef = useRef(false);

  // Read at arrival only: `played` turns true during the choreography and must not cut it short.
  const playedRef = useRef(props.played);
  playedRef.current = props.played;
  const onPlayedRef = useRef(props.onPlayed);
  onPlayedRef.current = props.onPlayed;
  const onArriveRef = useRef(props.onArrive);
  onArriveRef.current = props.onArrive;

  useEffect(() => {
    const values = [ring, oliva, title, card, teaser, button];
    if (!active) return;
    // Arriving completes the day, every time (completeDay is idempotent), before the played check.
    onArriveRef.current();
    if (playedRef.current) {
      values.forEach((v) => v.set(1));
      setCardGlass(true);
      setButtonLive(true);
      return;
    }
    celebratedRef.current = false;

    values.forEach((v) => {
      cancelAnimation(v);
      v.set(0);
    });
    const ringMs = reduceMotion ? chapterMotion.end.olivaReduced : chapterMotion.end.ring;
    const olivaMs = reduceMotion ? chapterMotion.end.olivaReduced : CELEBRATION_MS;
    const fade = (delay: number) =>
      withDelay(delay, withTiming(1, { duration: duration.reveal, easing: easing.out, reduceMotion: KEEP }), KEEP);

    ring.set(withTiming(1, { duration: ringMs, easing: easing.out, reduceMotion: KEEP }));
    title.set(fade(ringMs));
    const restAt = ringMs + olivaMs + chapterMotion.end.pause;
    card.set(fade(restAt));
    teaser.set(fade(restAt + chapterMotion.end.stagger));
    button.set(fade(restAt + 2 * chapterMotion.end.stagger));

    setCardGlass(false);
    setButtonLive(false);
    const glassTimer = setTimeout(() => setCardGlass(true), restAt);
    const buttonTimer = setTimeout(() => setButtonLive(true), restAt + 2 * chapterMotion.end.stagger);

    // When the ring closes: Oliva celebrates (or, with Reduce Motion, fades in on her last frame).
    const timer = setTimeout(() => {
      if (reduceMotion) {
        oliva.set(withTiming(1, { duration: chapterMotion.end.olivaReduced, reduceMotion: KEEP }));
        celebrate();
      } else {
        setCelebrating(true); // SpriteSheet calls onStart → celebrate()
      }
    }, ringMs);
    return () => {
      clearTimeout(timer);
      clearTimeout(glassTimer);
      clearTimeout(buttonTimer);
      setCelebrating(false);
      // Left before Oliva appeared: put the page back to empty, so the next arrival doesn't show
      // the off-screen fades finished and then blank them to replay.
      if (!celebratedRef.current) {
        values.forEach((v) => {
          cancelAnimation(v);
          v.set(0);
        });
      }
    };
    // celebrate is stable in behaviour (reads refs); shared values are stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, reduceMotion]);

  /** The moment Oliva appears: success haptic (§9), once per arrival. */
  function celebrate() {
    celebratedRef.current = true;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onPlayedRef.current();
  }

  const onSpriteStart = () => {
    oliva.set(withTiming(1, { duration: 120, reduceMotion: KEEP }));
    celebrate();
  };

  // Reduce Motion: the ring fades in already full instead of drawing.
  const ringProps = useAnimatedProps(() => ({
    strokeDashoffset: reduceMotion ? 0 : RING_CIRCUMFERENCE * (1 - ring.get()),
  }));
  const ringStyle = useAnimatedStyle(() => ({ opacity: reduceMotion ? ring.get() : 1 }));
  const olivaStyle = useAnimatedStyle(() => ({ opacity: oliva.get() }));
  const titleStyle = useRise(title, reduceMotion);
  const cardStyle = useRise(card, reduceMotion);
  const teaserStyle = useRise(teaser, reduceMotion);
  const buttonStyle = useRise(button, reduceMotion);

  return (
    <View style={{ height, paddingTop: props.readingTop, paddingBottom: props.readingBottom }}>
      {/* Scrolls only when everything doesn't fit (large text sizes). */}
      <ScrollView
        bounces={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: "center",
          alignItems: "center",
          paddingHorizontal: layout.screenMargin + spacing.sm,
          paddingVertical: spacing.lg,
          gap: spacing.xl,
        }}
      >
        <View style={{ alignItems: "center", gap: spacing.md }}>
          <Animated.View style={[{ width: ENDING_RING_SIZE, height: ENDING_RING_SIZE }, ringStyle]}>
            <Svg width={ENDING_RING_SIZE} height={ENDING_RING_SIZE}>
              <Circle
                cx={ENDING_RING_SIZE / 2}
                cy={ENDING_RING_SIZE / 2}
                r={RING_RADIUS}
                stroke={colors.thread.track}
                strokeWidth={RING_STROKE}
                fill="none"
              />
              <AnimatedCircle
                cx={ENDING_RING_SIZE / 2}
                cy={ENDING_RING_SIZE / 2}
                r={RING_RADIUS}
                stroke={colors.accent.primary}
                strokeWidth={RING_STROKE}
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                fill="none"
                transform={`rotate(-90 ${ENDING_RING_SIZE / 2} ${ENDING_RING_SIZE / 2})`}
                animatedProps={ringProps}
              />
            </Svg>
            <Animated.View
              style={[
                { position: "absolute", left: (ENDING_RING_SIZE - OLIVA_SIZE) / 2, top: (ENDING_RING_SIZE - OLIVA_SIZE) / 2 },
                olivaStyle,
              ]}
            >
              <SpriteSheet
                image={props.sheet ?? CELEBRATION_IMAGE}
                atlas={CELEBRATION_ATLAS}
                size={OLIVA_SIZE}
                play={celebrating}
                onStart={onSpriteStart}
                accessibilityLabel="Oliva se réjouit"
              />
            </Animated.View>
          </Animated.View>

          <Animated.View style={[{ alignItems: "center", gap: spacing.xs }, titleStyle]}>
            <ThemedText variant="labelEyebrow" color={colors.accent.primary} maxFontSizeMultiplier={EYEBROW_MAX_SCALE}>
              {finished ? "Plan terminé" : `Jour ${day} terminé`}
            </ThemedText>
            <ThemedText
              variant="displayL"
              accessibilityRole="header"
              maxFontSizeMultiplier={TITLE_MAX_SCALE}
              style={{ textAlign: "center" }}
            >
              {planTitle}
            </ThemedText>
            {finished ? <PlantGrowth stage={5} size={FINISHED_TREE_SIZE} /> : null}
          </Animated.View>
        </View>

        <Animated.View style={[{ alignSelf: "stretch" }, cardStyle]}>
          <GlassSurface
            glassVisible={cardGlass}
            style={{ borderRadius: radius.lg, borderCurve: "continuous", padding: spacing.lg, gap: spacing.xs }}
          >
            <ThemedText variant="uiCallout" color={colors.text.secondary}>
              Prends le temps de respirer.
            </ThemedText>
            <ThemedText variant="scriptureCard">Qu’est-ce qui t’a marqué dans cette lecture ?</ThemedText>
          </GlassSurface>
        </Animated.View>

        <View style={{ alignSelf: "stretch", gap: spacing.md }}>
          {next ? (
            <Animated.View style={teaserStyle}>
              <ThemedText
                variant="uiCallout"
                color={colors.text.tertiary}
                numberOfLines={1}
                style={{ textAlign: "center" }}
              >
                {`À suivre · ${next}`}
              </ThemedText>
            </Animated.View>
          ) : null}
          <Animated.View style={[{ gap: spacing.md, alignItems: "center" }, buttonStyle]} pointerEvents={buttonLive ? "auto" : "none"}>
            <Button title="Terminé" onPress={props.onDone} style={{ alignSelf: "stretch" }} />
            {!finished ? (
              <Pressable accessibilityRole="link" onPress={props.onReadAhead} hitSlop={spacing.md}>
                <ThemedText variant="uiCallout" color={colors.text.secondary}>
                  Lire le jour suivant
                </ThemedText>
              </Pressable>
            ) : null}
          </Animated.View>
        </View>
      </ScrollView>
    </View>
  );
}

/** Fade in and rise 8 pt (opacity only with Reduce Motion). */
function useRise(progress: SharedValue<number>, reduceMotion: boolean) {
  const rise = reduceMotion ? 0 : RISE;
  return useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: [{ translateY: (1 - progress.get()) * rise }],
  }));
}
