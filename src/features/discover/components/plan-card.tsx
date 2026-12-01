import { router } from "expo-router";
import { StyleSheet, useWindowDimensions, View } from "react-native";

import { PlanArtwork } from "@/components/plan-artwork";
import { PressableScale } from "@/components/pressable-scale";
import { ThemedText } from "@/components/themed-text";
import { planAccessibilityLabel, planMeta, type PlanProgress, type ReadingPlan } from "@/domains/plans";
import { layout, radius, spacing, useColors } from "@/theme";

const PLAN_CARD_WIDTH = 260;
const ARTWORK_HEIGHT = 150;

/** A plan on a shelf (Bloom pattern): artwork, title, caption, then its length or the day reached. */
export function PlanCard({ plan, progress }: { plan: ReadingPlan; progress: PlanProgress | undefined }) {
  const colors = useColors();
  // Grow with Dynamic Type so long words never break mid-word, up to the screen's width.
  const { width: screenWidth, fontScale } = useWindowDimensions();
  const width = Math.min(screenWidth - 2 * layout.screenMargin, PLAN_CARD_WIDTH * Math.max(1, fontScale));
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={planAccessibilityLabel(plan)}
      accessibilityValue={progress ? { text: planMeta(plan, progress) } : undefined}
      onPress={() => router.push({ pathname: "/plan/[id]", params: { id: plan.id } })}
      style={[styles.card, { width, backgroundColor: colors.bg.surface }]}
    >
      <PlanArtwork image={plan.image} height={ARTWORK_HEIGHT} />
      <View style={styles.text}>
        <ThemedText variant="uiTitle">{plan.title}</ThemedText>
        <ThemedText color={colors.text.secondary} numberOfLines={2}>
          {plan.caption}
        </ThemedText>
        <ThemedText variant="uiCallout" color={colors.text.tertiary}>
          {planMeta(plan, progress)}
        </ThemedText>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: spacing.sm,
    gap: spacing.md,
    borderRadius: radius.lg,
    borderCurve: "continuous",
  },
  text: { gap: spacing.xs, paddingHorizontal: spacing.xs, paddingBottom: spacing.xs },
});
