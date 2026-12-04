import { router } from "expo-router"
import { SymbolView } from "expo-symbols"
import { StyleSheet, useWindowDimensions, View } from "react-native"

import { PlantGrowth } from "@/components/plant-growth"
import { PressableScale } from "@/components/pressable-scale"
import { ThemedText } from "@/components/themed-text"
import {
  growthStage,
  summarizeStreak,
  useStreakState,
  VERSES_PER_DAY,
} from "@/domains/streak"
import { radius, spacing, useColors } from "@/theme"
import { useReadingClock } from "../hooks/use-reading-clock"

const WEEKDAYS = ["L", "M", "M", "J", "V", "S", "D"]

export function StreakCard() {
  const colors = useColors()
  const { fontScale, width } = useWindowDimensions()
  const now = useReadingClock()
  const summary = summarizeStreak(useStreakState(), now)
  const completed = summary.todayCount === VERSES_PER_DAY
  const progress = completed
    ? "Un moment dans la Parole aujourd’hui"
    : `Aujourd’hui · ${summary.todayCount} ${summary.todayCount === 1 ? "verset sur 5 lu" : "versets sur 5 lus"}`
  const streak = `${summary.currentRun} ${summary.currentRun === 1 ? "jour" : "jours"} de suite`
  return (
    <PressableScale
      onPress={() => router.push("/growth")}
      accessibilityRole="button"
      accessibilityLabel={`${streak}. ${progress}. Voir ta croissance`}
      style={[
        styles.card,
        {
          backgroundColor: colors.bg.surface,
          borderColor: colors.border.hairline,
        },
      ]}
    >
      <View
        style={[
          styles.hero,
          (fontScale > 1.3 || width < 350) && styles.stackedHero,
        ]}
        accessible={false}
      >
        <View style={styles.heroText}>
          <ThemedText variant="uiTitle" style={styles.title}>
            {streak}
          </ThemedText>

          <ThemedText color={colors.text.secondary}>{progress}</ThemedText>
        </View>
        <PlantGrowth stage={growthStage(summary.totalDays)} size={72} />
      </View>
      <View style={styles.marks} accessible={false}>
        {Array.from({ length: VERSES_PER_DAY }, (_, index) => (
          <View
            key={index}
            style={[
              styles.mark,
              {
                backgroundColor:
                  index < summary.todayCount
                    ? colors.accent.primary
                    : colors.bg.inset,
              },
            ]}
          />
        ))}
      </View>
      <View style={styles.week} accessible={false}>
        {summary.week.map((key, index) => {
          const done = summary.qualifiedDays.has(key)
          const today = key === summary.today
          return (
            <View
              key={key}
              style={[
                styles.day,
                {
                  backgroundColor: done
                    ? colors.accent.primary
                    : colors.bg.inset,
                  borderColor:
                    today && !done ? colors.accent.primary : "transparent",
                  borderWidth: today && !done ? 3 : 0,
                },
              ]}
            >
              {done ? (
                <SymbolView
                  name={{ ios: "checkmark", android: "check", web: "check" }}
                  size={15}
                  tintColor={colors.text.onAccent}
                />
              ) : (
                <ThemedText color={colors.text.secondary}>
                  {WEEKDAYS[index]}
                </ThemedText>
              )}
            </View>
          )
        })}
      </View>
    </PressableScale>
  )
}

const styles = StyleSheet.create({
  card: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    borderCurve: "continuous",
    padding: spacing.lg,
    gap: spacing.lg,
  },
  hero: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  stackedHero: { flexDirection: "column", alignItems: "flex-start" },
  heroText: { flex: 1, gap: spacing.xs },
  title: { flexShrink: 1 },
  progress: { gap: spacing.sm },
  marks: { flexDirection: "row", gap: spacing.sm },
  mark: { height: 5, flex: 1, borderRadius: radius.pill },
  week: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: spacing.xs,
  },
  day: {
    width: 35,
    height: 35,
    borderWidth: 1.5,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
})
