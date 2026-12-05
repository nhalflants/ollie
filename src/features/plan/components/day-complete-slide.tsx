import * as Haptics from "expo-haptics"
import { Image } from "expo-image"
import { useEffect, useEffectEvent } from "react"
import { ScrollView, View } from "react-native"
import Animated, {
  cancelAnimation,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from "react-native-reanimated"

import { Button } from "@/components/button"
import { PlantGrowth } from "@/components/plant-growth"
import { ThemedText } from "@/components/themed-text"
import type { EndSlideProps } from "@/features/read/components/verse-feed"
import { duration, easing, layout, spacing, useColors } from "@/theme"
import { FINISHED_TREE_SIZE, OLIVA_SIZE, TITLE_MAX_SCALE } from "../constants"

const OLIVA_HAPPY = require("@/assets/images/oliva/oliva-happy-2.png")

/** Content rises this far as it fades in (§8.2). */
const RISE = 8

// Reduce Motion is handled here (opacity only, no rise), so the fades must still run:
// Reanimated would otherwise skip them and pop everything in at once.
const KEEP = ReduceMotion.Never

export type DayCompleteSlideProps = EndSlideProps & {
  planTitle: string
  /** The plan's last day is done: « Plan terminé », the grown Oliva, no read-ahead. */
  finished: boolean
  /** « Jour 2 : Jean 2 », the day after this one; null on the last day. */
  next: string | null
  /** Every arrival on the page (completes the day: idempotent). */
  onArrive: () => void
  onDone: () => void
  onReadAhead: () => void
  /** Already shown once this session: show the final state, no animation, no haptic. */
  played: boolean
  onPlayed: () => void
}

/**
 * Day complete (features F6, design-system §7.8): the last slide of a plan day's reading.
 * Oliva and the title are already in place as the page slides in; on arrival the success haptic
 * plays and the prompt, teaser and actions fade in. The two full-width actions sit at the bottom.
 */
export function DayCompleteSlide(props: DayCompleteSlideProps) {
  const { planTitle, finished, height, active, next } = props
  const colors = useColors()
  const reduceMotion = useReducedMotion()

  // A slide mounted for a day whose page has already been shown starts in its final state.
  const start = props.played ? 1 : 0
  const prompt = useSharedValue(start)
  const teaser = useSharedValue(start)
  const actions = useSharedValue(start)

  /** Reads the latest props at arrival, without making them reasons to re-run the effect. */
  const arrive = useEffectEvent(() => {
    // Arriving completes the day, every time (completeDay is idempotent), before the played check.
    props.onArrive()
    const replay = !props.played
    if (replay) {
      Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Success,
      ).catch(() => {})
      props.onPlayed()
    }
    return replay
  })

  useEffect(() => {
    if (!active) return
    const values = [prompt, teaser, actions]
    if (!arrive()) {
      values.forEach((v) => v.set(1))
      return
    }
    values.forEach((v, i) => {
      cancelAnimation(v)
      v.set(0)
      v.set(
        withDelay(
          i * duration.revealStagger,
          withTiming(1, {
            duration: duration.reveal,
            easing: easing.out,
            reduceMotion: KEEP,
          }),
          KEEP,
        ),
      )
    })
    // Shared values are stable; arrive is an effect event.
  }, [active, prompt, teaser, actions])

  const promptStyle = useRise(prompt, reduceMotion)
  const teaserStyle = useRise(teaser, reduceMotion)
  const actionsStyle = useRise(actions, reduceMotion)

  return (
    <View
      style={{
        height,
        paddingTop: props.readingTop,
        paddingBottom: props.readingBottom,
      }}
    >
      {/* Scrolls only when everything doesn't fit (large text sizes). */}
      <ScrollView
        bounces={false}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: layout.screenMargin + spacing.sm,
          paddingVertical: spacing.lg,
          gap: spacing.xl,
        }}
      >
        <View
          style={{
            flexGrow: 1,
            alignItems: "center",
            justifyContent: "center",
            gap: spacing.xl,
          }}
        >
          {/* Decorative: the title below says what happened. */}
          <Image
            source={OLIVA_HAPPY}
            style={{ width: OLIVA_SIZE, height: OLIVA_SIZE }}
            contentFit="contain"
            transition={null}
            accessible={false}
          />

          <View style={{ alignItems: "center", gap: spacing.xs }}>
            <ThemedText
              variant="displayL"
              accessibilityRole="header"
              maxFontSizeMultiplier={TITLE_MAX_SCALE}
              style={{ textAlign: "center" }}
            >
              {planTitle}
            </ThemedText>
            <ThemedText
              variant="uiTitle"
              style={{ textAlign: "center", marginTop: spacing.sm }}
            >
              {finished ? "Plan terminé" : "La lecture du jour est terminée"}
            </ThemedText>
            {finished ? (
              <PlantGrowth stage={5} size={FINISHED_TREE_SIZE} />
            ) : null}
          </View>
          <Animated.View style={promptStyle}>
            <ThemedText
              variant="uiBody"
              style={{ textAlign: "center", marginTop: spacing.sm }}
            >
              Qu’est-ce qui t’a marqué dans cette lecture ?
            </ThemedText>
          </Animated.View>
        </View>

        <View style={{ alignSelf: "stretch", gap: spacing.md }}>
          {next ? (
            <Animated.View style={teaserStyle}>
              <ThemedText
                variant="uiBody"
                color={colors.text.secondary}
                numberOfLines={1}
                style={{ textAlign: "center" }}
              >
                {`À suivre · ${next}`}
              </ThemedText>
            </Animated.View>
          ) : null}
          <Animated.View style={[{ gap: spacing.md }, actionsStyle]}>
            <Button
              title="Terminé"
              onPress={props.onDone}
              style={{ alignSelf: "stretch" }}
            />
            {!finished ? (
              <Button
                title="Continuer la lecture"
                variant="secondary"
                onPress={props.onReadAhead}
                style={{ alignSelf: "stretch" }}
              />
            ) : null}
          </Animated.View>
        </View>
      </ScrollView>
    </View>
  )
}

/** Fade in and rise 8 pt (opacity only with Reduce Motion). */
function useRise(progress: SharedValue<number>, reduceMotion: boolean) {
  const rise = reduceMotion ? 0 : RISE
  return useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: [{ translateY: (1 - progress.get()) * rise }],
  }))
}
