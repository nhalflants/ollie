import { ScrollView, StyleSheet } from "react-native";

import { getPlan, planGroups, runningPlans, usePlanStore } from "@/domains/plans";
import { spacing, useColors } from "@/theme";
import { PlanShelf } from "./plan-shelf";

/** Découvrir (F9, F16): running plans first, then one shelf per plan group. */
export function DiscoverView() {
  const colors = useColors();
  const progress = usePlanStore((s) => s.progress);
  const running = runningPlans(progress, getPlan).map((r) => r.plan);

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: colors.bg.app }}
      contentContainerStyle={styles.content}
    >
      {running.length > 0 ? <PlanShelf title="En cours" plans={running} progress={progress} /> : null}
      {planGroups.map((group) => (
        <PlanShelf key={group.id} label={group.label} title={group.title} plans={group.plans} progress={progress} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingVertical: spacing.lg, gap: spacing.xxl },
});
