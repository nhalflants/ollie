import { router } from "expo-router"
import {
  StyleSheet,
  useWindowDimensions,
  View,
  type StyleProp,
  type ViewStyle,
} from "react-native"

import { Button } from "@/components/button"
import { PlantGrowth } from "@/components/plant-growth"
import { PressableScale } from "@/components/pressable-scale"
import { ProgressBar } from "@/components/progress-bar"
import { ThemedText } from "@/components/themed-text"
import { useBookName } from "@/domains/books"
import { planSummary, type PlanProgress, type ReadingPlan } from "@/domains/plans"
import { radius, spacing, useColors } from "@/theme"

const TREE_SIZE = 64
/** Above this Dynamic Type scale Oliva moves under the text, so the title keeps the full width. */
const STACK_FONT_SCALE = 1.5

const openPlan = (id: string) =>
  router.push({ pathname: "/plan/[id]", params: { id } })

/** « Continuer » goes straight into today's reading; the card itself opens the plan sheet. */
const readPlan = (id: string) =>
  router.push({ pathname: "/plan/[id]/read", params: { id } })

/**
 * An active plan (Waking Up pattern): the day, the next chapter, progress and the plan's Oliva.
 * Used on Découvrir's « En cours » shelf and, for the most recent plan, on Aujourd'hui.
 */
export function ActivePlanCard({
  plan,
  progress,
  style,
}: {
  plan: ReadingPlan
  progress: PlanProgress
  style?: StyleProp<ViewStyle>
}) {
  const colors = useColors()
  const bookName = useBookName()
  const summary = planSummary(plan, progress, bookName)
  // Only active plans get this card, so the day label is always set.
  const dayLabel = summary.dayLabel ?? ""
  const stacked = useWindowDimensions().fontScale > STACK_FONT_SCALE

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`${plan.title}, ${dayLabel}`}
      onPress={() => openPlan(plan.id)}
      style={[styles.card, { backgroundColor: colors.bg.surface }, style]}
    >
      <View style={stacked ? styles.topStacked : styles.top}>
        <View style={styles.text}>
          {/* labelEyebrow uppercases it: « JOUR 5 SUR 21 ». */}
          <ThemedText variant="labelEyebrow" color={colors.text.tertiary}>
            {dayLabel}
          </ThemedText>
          <ThemedText variant="uiTitle">{plan.title}</ThemedText>
          {summary.todayLabel ? (
            <ThemedText color={colors.text.secondary}>
              {summary.todayLabel}
            </ThemedText>
          ) : null}
        </View>
        <PlantGrowth stage={summary.stage ?? 1} size={TREE_SIZE} />
      </View>
      <ProgressBar
        value={summary.fraction}
        accessibilityLabel={dayLabel}
      />
      <Button title="Continuer" onPress={() => readPlan(plan.id)} />
    </PressableScale>
  )
}

const styles = StyleSheet.create({
  card: {
    padding: spacing.lg,
    gap: spacing.md,
    borderRadius: radius.md,
    borderCurve: "continuous",
  },
  top: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  topStacked: { gap: spacing.md },
  text: { flexShrink: 1, flexGrow: 1, gap: spacing.xs },
})
