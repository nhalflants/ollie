import { ScrollView, StyleSheet, useWindowDimensions } from "react-native";

import { activePlans, getPlan, planGroups, usePlanStore } from "@/domains/plans";
import { layout, spacing, useColors } from "@/theme";
import { ActivePlanCard } from "./active-plan-card";
import { PlanShelf } from "./plan-shelf";
import { ShelfCard } from "./shelf-card";

/** With several active plans, each card leaves this much of the next one showing, so the row reads as scrollable. */
const NEXT_CARD_PEEK = 40;

/** Découvrir (F9, F16): active plans first (« En cours »), then one shelf per plan group. */
export function DiscoverView() {
  const colors = useColors();
  const progress = usePlanStore((s) => s.progress);
  const active = activePlans(progress, getPlan);
  const activeIds = new Set(active.map(({ plan }) => plan.id));
  const fullWidth = useWindowDimensions().width - 2 * layout.screenMargin;
  const activeWidth = active.length > 1 ? fullWidth - NEXT_CARD_PEEK : fullWidth;

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: colors.bg.app }}
      contentContainerStyle={styles.content}
    >
      {active.length > 0 ? (
        <PlanShelf title="En cours">
          {active.map(({ plan, progress: entry }) => (
            <ActivePlanCard key={plan.id} plan={plan} progress={entry} style={{ width: activeWidth }} />
          ))}
        </PlanShelf>
      ) : null}
      {planGroups.map((group) => (
        <PlanShelf key={group.id} label={group.label} title={group.title}>
          {group.plans.map((plan) => (
            <ShelfCard key={plan.id} plan={plan} active={activeIds.has(plan.id)} />
          ))}
        </PlanShelf>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingVertical: spacing.lg, gap: spacing.xxl },
});
