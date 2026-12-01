import { router } from "expo-router";
import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";

import { Button } from "@/components/button";
import { PlanTree } from "@/components/plan-tree";
import { PressableScale } from "@/components/pressable-scale";
import { ProgressBar } from "@/components/progress-bar";
import { ThemedText } from "@/components/themed-text";
import { getBook, type BookCode } from "@/domains/books";
import {
  completedDays,
  currentDay,
  dayChapters,
  nextChapter,
  treeStage,
  type PlanProgress,
  type ReadingPlan,
} from "@/domains/plans";
import { radius, spacing, useColors } from "@/theme";
import { dayEyebrow, otherPlansLabel } from "../utils/plan-card-labels";

const TREE_SIZE = 64;
/** Above this Dynamic Type scale the tree moves under the text, so the title keeps the full width. */
const STACK_FONT_SCALE = 1.5;
const bookName = (code: string) => getBook(code as BookCode).name;

const openPlan = (id: string) => router.push({ pathname: "/plan/[id]", params: { id } });

/**
 * The plan the reader touched most recently (Waking Up pattern): the day, the next chapter,
 * progress and the plan's tree. `others` is how many other plans are running.
 */
export function ActivePlanCard({ plan, progress, others }: { plan: ReadingPlan; progress: PlanProgress; others: number }) {
  const colors = useColors();
  const day = currentDay(plan, progress) ?? plan.duration;
  const next = nextChapter(plan, progress);
  const dayLabel = `Jour ${day} sur ${plan.duration}`;
  const othersLabel = otherPlansLabel(others);
  const stacked = useWindowDimensions().fontScale > STACK_FONT_SCALE;

  return (
    <View style={styles.wrapper}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`${plan.title}, ${dayLabel}`}
        onPress={() => openPlan(plan.id)}
        style={[styles.card, { backgroundColor: colors.bg.surface }]}
      >
        <View style={stacked ? styles.topStacked : styles.top}>
          <View style={styles.text}>
            <ThemedText variant="labelEyebrow" color={colors.text.tertiary}>
              {dayEyebrow(day, plan.duration)}
            </ThemedText>
            <ThemedText variant="uiTitle">{plan.title}</ThemedText>
            {next ? (
              <ThemedText color={colors.text.secondary}>
                {dayChapters([next], bookName)} · {plan.commitment} min
              </ThemedText>
            ) : null}
          </View>
          <PlanTree stage={treeStage(plan, progress)} size={TREE_SIZE} />
        </View>
        <ProgressBar value={completedDays(plan, progress) / plan.duration} accessibilityLabel={dayLabel} />
        <Button title="Continuer" onPress={() => openPlan(plan.id)} />
      </PressableScale>

      {othersLabel ? (
        <Pressable
          accessibilityRole="link"
          onPress={() => router.navigate("/discover")}
          hitSlop={spacing.md}
          style={styles.others}
        >
          <ThemedText variant="uiCallout" color={colors.text.secondary}>
            {othersLabel} ›
          </ThemedText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.sm },
  card: { padding: spacing.lg, gap: spacing.md, borderRadius: radius.md, borderCurve: "continuous" },
  top: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  topStacked: { gap: spacing.md },
  text: { flexShrink: 1, flexGrow: 1, gap: spacing.xs },
  others: { alignSelf: "flex-start", paddingHorizontal: spacing.xs },
});
