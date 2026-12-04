import { router } from "expo-router"
import { StyleSheet, useWindowDimensions, View } from "react-native"
import Animated, { FadeIn } from "react-native-reanimated"

import { Card } from "@/components/card"
import { PressableScale } from "@/components/pressable-scale"
import { ThemedText } from "@/components/themed-text"
import {
  localDateKey,
  readingsDay,
  useDailyReadings,
} from "@/domains/daily-readings"
import { duration, easing, spacing, useColors } from "@/theme"
import { readingRows, readingsCardCopy, readingsCardLabel } from "../utils"

/** Align the short reading labels; scale the column with Dynamic Type. */
const LABEL_WIDTH = 76
/** Match the Today plan card's accessibility layout breakpoint. */
const STACK_FONT_SCALE = 1.5

/**
 * Today's readings and Gospel (F2, spec 2026-12-03-daily-readings-design). Shows only when the feed worked and the
 * readings are today's, yesterday's or tomorrow's; otherwise renders nothing, with no error or spinner. `now` comes
 * from the Today view, refreshed on focus, so the displayed date stays true after midnight.
 *
 * The whole card is one button that opens the readings page at the top; the rows only say what is in it. When no
 * reading can be opened, the card isn't a button.
 */
export function DailyReadingsCard({ now }: { now: Date }) {
  const colors = useColors()
  const { fontScale } = useWindowDimensions()
  const stacked = fontScale > STACK_FONT_SCALE
  const { data } = useDailyReadings()
  if (!data) return null

  const copy = readingsCardCopy(
    data.date,
    readingsDay(data.date, localDateKey(now), now),
  )
  const rows = readingRows(data)
  if (!copy || rows.length === 0) return null
  const openable = rows.some((row) => row.openable)
  const label = readingsCardLabel(copy, rows)

  const card = (
    <Card>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <ThemedText variant="uiTitle">{copy.eyebrow}</ThemedText>
          {copy.caption ? (
            <ThemedText variant="uiCallout" color={colors.text.secondary}>
              {copy.caption}
            </ThemedText>
          ) : null}
        </View>
        {openable ? (
          <ThemedText
            accessible={false}
            variant="uiTitle"
            color={colors.text.tertiary}
          >
            ›
          </ThemedText>
        ) : null}
      </View>

      <View style={styles.readings}>
        {rows.map((row) => (
          <View
            key={row.label}
            style={stacked ? styles.rowStacked : styles.row}
          >
            <ThemedText
              variant="uiCallout"
              color={
                row.openable ? colors.text.secondary : colors.text.tertiary
              }
              style={
                stacked
                  ? undefined
                  : { width: LABEL_WIDTH * Math.max(1, fontScale) }
              }
            >
              {row.label}
            </ThemedText>
            <ThemedText
              color={row.openable ? colors.text.primary : colors.text.tertiary}
              style={stacked ? undefined : styles.reference}
            >
              {row.reference}
            </ThemedText>
          </View>
        ))}
      </View>
    </Card>
  )

  return (
    <Animated.View
      entering={FadeIn.duration(duration.reveal).easing(easing.out)}
    >
      {openable ? (
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={label}
          onPress={() => router.push("/today/readings")}
        >
          {card}
        </PressableScale>
      ) : (
        <View accessible accessibilityLabel={label}>
          {card}
        </View>
      )}
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
    marginBottom: spacing.xs,
  },
  headerText: { flex: 1, gap: spacing.xs },
  readings: { gap: spacing.sm },
  row: { flexDirection: "row", alignItems: "baseline", gap: spacing.md },
  rowStacked: { gap: spacing.xs },
  reference: { flex: 1 },
})
