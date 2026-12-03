import { router } from "expo-router";
import { Pressable, ScrollView, StyleSheet } from "react-native";

import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { ThemedText } from "@/components/themed-text";
import { activePlans, getPlan, usePlanStore } from "@/domains/plans";
import { ActivePlanCard } from "@/features/discover/components/active-plan-card";
import { layout, spacing, useColors } from "@/theme";
import { useDailyReadingsLog } from "../hooks/use-daily-readings-log";
import { otherPlansLabel } from "../utils";

/** Today (F2): the most recent active plan (item 5) above the placeholder for the rest of the screen. */
export function TodayView() {
  useDailyReadingsLog();
  const colors = useColors();
  const progress = usePlanStore((s) => s.progress);
  const active = activePlans(progress, getPlan);
  const latest = active[0];
  const othersLabel = otherPlansLabel(active.length - 1);

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: colors.bg.app }}
      contentContainerStyle={{ padding: layout.screenMargin, gap: spacing.lg }}
    >
      {latest ? <ActivePlanCard plan={latest.plan} progress={latest.progress} /> : null}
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
      <Card>
        <ThemedText variant="displayM">Bientôt ici</ThemedText>
        <ThemedText color={colors.text.secondary}>
          Le verset du jour, ta lecture en cours et ta semaine dans la Parole.
        </ThemedText>
      </Card>
      {/* One primary button per screen (design-system §7.9): the plan card's « Continuer » takes it. */}
      <Button title="Reprendre la lecture" variant={latest ? "secondary" : "primary"} onPress={() => router.navigate("/")} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // Sits close under the plan card it belongs to (the screen gap is spacing.lg).
  others: { alignSelf: "flex-start", paddingHorizontal: spacing.xs, marginTop: -spacing.sm },
});
