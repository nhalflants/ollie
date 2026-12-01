import { router } from "expo-router";
import { ScrollView } from "react-native";

import { Button } from "@/components/button";
import { Card } from "@/components/card";
import { ThemedText } from "@/components/themed-text";
import { getPlan, runningPlans, usePlanStore } from "@/domains/plans";
import { layout, spacing, useColors } from "@/theme";
import { ActivePlanCard } from "./active-plan-card";

/** Today (F2): the plan in progress (item 5) above the placeholder for the rest of the screen. */
export function TodayView() {
  const colors = useColors();
  const progress = usePlanStore((s) => s.progress);
  const running = runningPlans(progress, getPlan);
  const active = running[0];

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: colors.bg.app }}
      contentContainerStyle={{ padding: layout.screenMargin, gap: spacing.lg }}
    >
      {active ? <ActivePlanCard plan={active.plan} progress={active.progress} others={running.length - 1} /> : null}
      <Card>
        <ThemedText variant="displayM">Bientôt ici</ThemedText>
        <ThemedText color={colors.text.secondary}>
          Le verset du jour, ta lecture en cours et ta semaine dans la Parole.
        </ThemedText>
      </Card>
      {/* One primary button per screen (design-system §7.9): the plan card's « Continuer » takes it. */}
      <Button title="Reprendre la lecture" variant={active ? "secondary" : "primary"} onPress={() => router.navigate("/")} />
    </ScrollView>
  );
}
