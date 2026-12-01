import { router } from "expo-router";
import { SymbolView, type SFSymbol } from "expo-symbols";
import { StyleSheet, useWindowDimensions, View } from "react-native";

import { PlanArtwork } from "@/components/plan-artwork";
import { PressableScale } from "@/components/pressable-scale";
import { ThemedText } from "@/components/themed-text";
import { formatPlanCommitment, formatPlanDuration, planAccessibilityLabel, type ReadingPlan } from "@/domains/plans";
import { layout, radius, spacing, useColors } from "@/theme";

const SHELF_CARD_WIDTH = 260;
const ARTWORK_HEIGHT = 150;

/**
 * A plan on a catalogue shelf (Bloom pattern): artwork, title, caption, then how long it lasts and
 * how much reading a day. Only facts about the plan: progress lives on the active plan card.
 */
export function ShelfCard({ plan }: { plan: ReadingPlan }) {
  const colors = useColors();
  // Grow with Dynamic Type so long words never break mid-word, up to the screen's width.
  const { width: screenWidth, fontScale } = useWindowDimensions();
  const width = Math.min(screenWidth - 2 * layout.screenMargin, SHELF_CARD_WIDTH * Math.max(1, fontScale));
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={planAccessibilityLabel(plan)}
      onPress={() => router.push({ pathname: "/plan/[id]", params: { id: plan.id } })}
      style={[styles.card, { width, backgroundColor: colors.bg.surface }]}
    >
      <PlanArtwork image={plan.image} height={ARTWORK_HEIGHT} />
      <View style={styles.text}>
        <ThemedText variant="uiTitle">{plan.title}</ThemedText>
        <ThemedText color={colors.text.secondary} numberOfLines={2}>
          {plan.caption}
        </ThemedText>
        <View style={styles.facts}>
          <Fact icon="calendar" label={formatPlanDuration(plan)} />
          <Fact icon="clock" label={formatPlanCommitment(plan)} />
        </View>
      </View>
    </PressableScale>
  );
}

/** One fact about the plan: a small icon and its text. */
function Fact({ icon, label }: { icon: SFSymbol; label: string }) {
  const colors = useColors();
  return (
    <View style={styles.fact}>
      <SymbolView name={icon} size={13} tintColor={colors.text.tertiary} />
      <ThemedText variant="uiCallout" color={colors.text.tertiary} style={styles.factLabel}>
        {label}
      </ThemedText>
    </View>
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
  facts: { flexDirection: "row", flexWrap: "wrap", columnGap: spacing.md, rowGap: spacing.xs, marginTop: spacing.xs },
  fact: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  factLabel: { flexShrink: 1 },
});
