import { ScrollView, StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import type { PlanProgress, ReadingPlan } from "@/domains/plans";
import { layout, spacing, useColors } from "@/theme";
import { PlanCard } from "./plan-card";

/** One shelf: an optional eyebrow, a heading, then a row of plan cards. */
export function PlanShelf({
  label,
  title,
  plans,
  progress,
}: {
  label?: string;
  title: string;
  plans: ReadingPlan[];
  progress: Record<string, PlanProgress>;
}) {
  const colors = useColors();
  return (
    <View style={styles.shelf}>
      <View style={styles.heading}>
        {label ? (
          <ThemedText variant="labelEyebrow" color={colors.text.tertiary}>
            {label}
          </ThemedText>
        ) : null}
        <ThemedText variant="displayM" accessibilityRole="header">
          {title}
        </ThemedText>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {plans.map((plan) => (
          <PlanCard key={plan.id} plan={plan} progress={progress[plan.id]} />
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  shelf: { gap: spacing.md },
  heading: { gap: spacing.xs, paddingHorizontal: layout.screenMargin },
  row: { gap: spacing.md, paddingHorizontal: layout.screenMargin },
});
