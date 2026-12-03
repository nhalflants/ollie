import { router } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import { Card } from "@/components/card";
import { ThemedText } from "@/components/themed-text";
import { localDateKey, readingsDay, useDailyReadings } from "@/domains/daily-readings";
import { duration, easing, radius, spacing, useColors } from "@/theme";
import { readingRows, readingsCardCopy } from "../utils";

/** Width of the date leaf (pt). */
const LEAF_WIDTH = 44;
/** The thin bar in front of each reading. */
const BAR_WIDTH = 3;

/**
 * Today's readings and Gospel (F2, spec 2026-12-03-daily-readings-design). Shows only when the feed worked and the
 * readings are today's, yesterday's or tomorrow's; otherwise renders nothing, with no error or spinner. `now` comes
 * from the Today view, refreshed on focus, so the date leaf stays true after midnight.
 */
export function DailyReadingsCard({ now }: { now: Date }) {
  const colors = useColors();
  const { data } = useDailyReadings();
  if (!data) return null;

  const copy = readingsCardCopy(data.date, readingsDay(data.date, localDateKey(now), now));
  const rows = readingRows(data);
  if (!copy || rows.length === 0) return null;

  return (
    <Animated.View entering={FadeIn.duration(duration.reveal).easing(easing.out)}>
      <Card>
        <View style={styles.header}>
          <View
            style={[
              styles.leaf,
              copy.isToday
                ? { backgroundColor: colors.accent.primary }
                : { borderWidth: 1.5, borderColor: colors.border.hairline },
            ]}
          >
            <ThemedText variant="uiCaption" color={copy.isToday ? colors.text.onAccent : colors.text.secondary}>
              {copy.leafWeekday}
            </ThemedText>
            <ThemedText variant="displayM" color={copy.isToday ? colors.text.onAccent : colors.text.secondary}>
              {copy.leafDay}
            </ThemedText>
          </View>
          <View style={styles.headerText}>
            <ThemedText variant="labelEyebrow" color={colors.text.tertiary}>
              {copy.eyebrow}
            </ThemedText>
            {copy.caption ? (
              <ThemedText variant="uiCallout" color={colors.text.secondary}>
                {copy.caption}
              </ThemedText>
            ) : null}
          </View>
        </View>

        {rows.map((row) => {
          const content = (
            <>
              <View
                style={[styles.bar, { backgroundColor: row.openable ? colors.accent.primary : colors.border.hairline }]}
              />
              <View style={styles.rowText}>
                <ThemedText variant="uiCallout" color={colors.text.secondary}>
                  {row.label}
                </ThemedText>
                <ThemedText color={row.openable ? colors.text.primary : colors.text.tertiary}>{row.reference}</ThemedText>
              </View>
              {row.openable ? (
                <ThemedText variant="uiTitle" color={colors.text.tertiary}>
                  ›
                </ThemedText>
              ) : null}
            </>
          );
          const label = `${row.label}, ${row.reference}${row.openable ? "" : ", texte non disponible"}`;
          return row.openable ? (
            <Pressable
              key={row.part}
              accessibilityRole="link"
              accessibilityLabel={label}
              onPress={() => router.push({ pathname: "/today/readings", params: { part: row.part } })}
              style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}
            >
              {content}
            </Pressable>
          ) : (
            <View key={row.part} accessible accessibilityLabel={label} style={styles.row}>
              {content}
            </View>
          );
        })}
      </Card>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: spacing.md, marginBottom: spacing.xs },
  leaf: {
    width: LEAF_WIDTH,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
    borderCurve: "continuous",
    alignItems: "center",
  },
  headerText: { flex: 1, gap: 2 },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, minHeight: 44 },
  bar: { width: BAR_WIDTH, alignSelf: "stretch", borderRadius: BAR_WIDTH / 2 },
  rowText: { flex: 1, gap: 2 },
});
