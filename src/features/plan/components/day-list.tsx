import { SymbolView } from "expo-symbols";
import { StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { getBook, type BookCode } from "@/domains/books";
import { dayChapters, type ReadingPlan } from "@/domains/plans";
import { spacing, useColors } from "@/theme";
import { dayAccessibilityLabel, type DayState } from "../utils/day-label";

const bookName = (code: string) => getBook(code as BookCode).name;

/** The plan's days, one row each. `currentDay` is null when the plan isn't running. */
export function DayList({
  plan,
  done,
  currentDay,
}: {
  plan: ReadingPlan;
  done: Record<string, string>;
  currentDay: number | null;
}) {
  const colors = useColors();
  return (
    <View style={styles.list}>
      {plan.days.map((refs, index) => {
        const day = index + 1;
        const chapters = dayChapters(refs, bookName);
        const state: DayState = refs.every((ref) => ref in done) ? "done" : day === currentDay ? "current" : "later";
        const textColor = state === "later" ? colors.text.tertiary : colors.text.primary;
        return (
          <View
            key={day}
            accessible
            accessibilityLabel={dayAccessibilityLabel(day, chapters, state)}
            style={[styles.row, { borderBottomColor: colors.border.hairline }]}
          >
            <View style={styles.marker}>
              {state === "done" ? (
                <SymbolView name="checkmark.circle.fill" size={18} tintColor={colors.state.success} />
              ) : state === "current" ? (
                <View style={[styles.dot, { backgroundColor: colors.accent.primary }]} />
              ) : null}
            </View>
            <View style={styles.text}>
              <ThemedText variant="uiCallout" color={state === "later" ? colors.text.tertiary : colors.text.secondary}>
                Jour {day}
              </ThemedText>
              <ThemedText
                variant="uiBody"
                color={textColor}
                style={state === "current" ? styles.current : undefined}
              >
                {chapters}
              </ThemedText>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 0 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  marker: { width: 20, alignItems: "center" },
  dot: { width: 8, height: 8, borderRadius: 4 },
  text: { flex: 1, gap: 2 },
  current: { fontWeight: "500" },
});
