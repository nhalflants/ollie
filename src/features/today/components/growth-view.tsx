import { router, Stack } from "expo-router"
import { useState } from "react"
import {
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native"

import { PlantGrowth } from "@/components/plant-growth"
import { ThemedText } from "@/components/themed-text"
import { useReadingProgress } from "@/domains/books"
import {
  growthStage,
  shiftDay,
  summarizeStreak,
  useStreakState,
} from "@/domains/streak"
import { layout, radius, spacing, useColors } from "@/theme"
import { useReadingClock } from "../hooks/use-reading-clock"

const WEEKDAYS = ["L", "M", "M", "J", "V", "S", "D"]

function close() {
  if (router.canGoBack()) router.back()
  else router.replace("/today")
}

function MonthCalendar({
  today,
  qualifiedDays,
}: {
  today: string
  qualifiedDays: ReadonlySet<string>
}) {
  const colors = useColors()
  const [selected, setSelected] = useState(() => today.slice(0, 7))
  const currentMonth = today.slice(0, 7)
  const month = selected > currentMonth ? currentMonth : selected
  const [year, monthNumber] = month.split("-").map(Number)
  const first = `${month}-01`
  const firstWeekday = new Date(Date.UTC(year, monthNumber - 1, 1)).getUTCDay()
  const offset = (firstWeekday + 6) % 7
  const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate()
  const cells = Math.ceil((offset + daysInMonth) / 7) * 7
  const title = new Intl.DateTimeFormat("fr-BE", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, monthNumber - 1, 1)))
  const move = (delta: number) => {
    const date = new Date(Date.UTC(year, monthNumber - 1 + delta, 1))
    setSelected(
      `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`,
    )
  }
  return (
    <View
      style={[
        styles.calendar,
        {
          backgroundColor: colors.bg.surface,
          borderColor: colors.border.hairline,
        },
      ]}
    >
      <View style={styles.monthHeader}>
        <Pressable
          onPress={() => move(-1)}
          accessibilityRole="button"
          accessibilityLabel="Mois précédent"
          style={styles.monthControl}
        >
          <ThemedText variant="uiTitle">‹</ThemedText>
        </Pressable>
        <ThemedText variant="uiTitle" style={styles.monthTitle}>
          {title.charAt(0).toUpperCase() + title.slice(1)}
        </ThemedText>
        <Pressable
          onPress={() => move(1)}
          disabled={month >= currentMonth}
          accessibilityRole="button"
          accessibilityLabel="Mois suivant"
          style={styles.monthControl}
        >
          <ThemedText
            variant="uiTitle"
            color={
              month >= currentMonth ? colors.text.tertiary : colors.text.primary
            }
          >
            ›
          </ThemedText>
        </Pressable>
      </View>
      <View style={styles.calendarGrid}>
        {WEEKDAYS.map((day, index) => (
          <View key={index} style={styles.calendarCell}>
            <ThemedText variant="uiCaption" color={colors.text.tertiary}>
              {day}
            </ThemedText>
          </View>
        ))}
        {Array.from({ length: cells }, (_, index) => {
          const date = shiftDay(first, index - offset)
          const inMonth = date.startsWith(month)
          const done = qualifiedDays.has(date)
          const isToday = date === today
          return (
            <View
              key={date}
              style={styles.calendarCell}
              accessible={inMonth}
              accessibilityLabel={
                inMonth
                  ? `${Number(date.slice(-2))} ${title}, ${done ? "jour de lecture" : isToday ? "aujourd’hui" : "sans lecture enregistrée"}`
                  : undefined
              }
            >
              {inMonth ? (
                <View
                  style={[
                    styles.calendarDay,
                    {
                      backgroundColor: done
                        ? colors.accent.primary
                        : "transparent",
                      borderColor:
                        isToday && !done
                          ? colors.accent.primary
                          : "transparent",
                    },
                  ]}
                >
                  <ThemedText
                    variant="uiBody"
                    color={
                      done
                        ? colors.text.onAccent
                        : date > today
                          ? colors.text.tertiary
                          : colors.text.primary
                    }
                  >
                    {Number(date.slice(-2))}
                  </ThemedText>
                </View>
              ) : null}
            </View>
          )
        })}
      </View>
    </View>
  )
}

function Stat({ value, label }: { value: number; label: string }) {
  const colors = useColors()
  return (
    <View style={styles.stat}>
      <ThemedText variant="displayM">{value}</ThemedText>
      <ThemedText variant="uiBody" color={colors.text.secondary}>
        {label}
      </ThemedText>
    </View>
  )
}

export function GrowthView() {
  const colors = useColors()
  const { fontScale, width } = useWindowDimensions()
  const now = useReadingClock()
  const summary = summarizeStreak(useStreakState(), now)
  const books = useReadingProgress()
  const milestones = [
    { label: "7 jours dans la Parole", reached: summary.totalDays >= 7 },
    { label: "30 jours dans la Parole", reached: summary.totalDays >= 30 },
    { label: "100 jours dans la Parole", reached: summary.totalDays >= 100 },
    { label: "365 jours dans la Parole", reached: summary.totalDays >= 365 },
    { label: "Un livre terminé", reached: books.finishedBooks.size >= 1 },
  ]
  return (
    <>
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button
          icon={
            process.env.EXPO_OS === "ios"
              ? "xmark"
              : require("expo-router/assets/react-navigation/elements/close-icon.png")
          }
          accessibilityLabel="Fermer"
          onPress={close}
        />
      </Stack.Toolbar>
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        style={{ backgroundColor: colors.bg.app }}
        contentContainerStyle={styles.content}
      >
        <View
          style={[
            styles.hero,
            (fontScale > 1.3 || width < 350) && styles.stackedHero,
          ]}
        >
          <View style={styles.heroCopy}>
            <ThemedText variant="displayXl">{summary.currentRun}</ThemedText>
            <ThemedText variant="displayM">
              {summary.currentRun === 1 ? "jour de suite" : "jours de suite"}
            </ThemedText>
          </View>
          <PlantGrowth stage={growthStage(summary.totalDays)} size={120} />
        </View>
        <MonthCalendar
          today={summary.today}
          qualifiedDays={summary.qualifiedDays}
        />
        <View style={styles.stats}>
          <Stat value={summary.totalDays} label="Jours dans la Parole" />
          <Stat value={books.finishedChapterCount} label="Chapitres terminés" />
          <Stat value={books.finishedBooks.size} label="Livres terminés" />
          <Stat value={summary.bestRun} label="Meilleure série" />
        </View>
        <View style={styles.milestones}>
          <ThemedText variant="displayM">Étapes</ThemedText>
          {milestones.map(({ label, reached }) => (
            <View
              key={label}
              style={[
                styles.milestone,
                { borderColor: colors.border.hairline },
              ]}
            >
              <View
                style={[
                  styles.milestoneMark,
                  {
                    backgroundColor: reached
                      ? colors.accent.primary
                      : colors.bg.inset,
                  },
                ]}
              />
              <ThemedText
                variant="uiBody"
                color={reached ? colors.text.primary : colors.text.secondary}
              >
                {label}
              </ThemedText>
            </View>
          ))}
        </View>
      </ScrollView>
    </>
  )
}

const styles = StyleSheet.create({
  content: {
    padding: layout.screenMargin,
    paddingBottom: spacing.xxxl,
    gap: spacing.xl,
  },
  hero: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  stackedHero: { flexDirection: "column", alignItems: "flex-start" },
  heroCopy: { flex: 1, gap: spacing.xs },
  calendar: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.md,
    borderCurve: "continuous",
    padding: spacing.md,
    gap: spacing.md,
  },
  monthHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  monthTitle: { flex: 1, textAlign: "center" },
  monthControl: {
    width: layout.hitTarget,
    height: layout.hitTarget,
    alignItems: "center",
    justifyContent: "center",
  },
  calendarGrid: { flexDirection: "row", flexWrap: "wrap", rowGap: spacing.xs },
  calendarCell: {
    width: "14.2857%",
    minHeight: 38,
    alignItems: "center",
    justifyContent: "center",
  },
  calendarDay: {
    width: 34,
    height: 34,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  stats: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  stat: { width: "48%", minHeight: 60 },
  milestones: { gap: spacing.md },
  milestone: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingBottom: spacing.md,
  },
  milestoneMark: { width: 12, height: 12, borderRadius: radius.pill },
})
