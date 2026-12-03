import { useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, RefreshControl, ScrollView, StyleSheet } from "react-native";
import Animated, { LinearTransition } from "react-native-reanimated";

import { Button } from "@/components/button";
import { ThemedText } from "@/components/themed-text";
import { DAILY_READINGS_QUERY_KEY } from "@/domains/daily-readings";
import { activePlans, getPlan, usePlanStore } from "@/domains/plans";
import { ActivePlanCard } from "@/features/discover/components/active-plan-card";
import { duration, easing, layout, spacing, useColors } from "@/theme";
import { useRefreshOnFocus } from "../hooks/use-refresh-on-focus";
import { DailyReadingsCard } from "./daily-readings-card";
import { otherPlansLabel } from "../utils";

/**
 * Today (F2): the most recent active plan (item 5), then the day's readings when the feed works
 * (spec 2026-12-03-daily-readings-design). Pull down to fetch the readings again.
 */
export function TodayView() {
  const colors = useColors();
  const queryClient = useQueryClient();
  const progress = usePlanStore((s) => s.progress);
  const active = activePlans(progress, getPlan);
  const latest = active[0];
  const othersLabel = otherPlansLabel(active.length - 1);

  // In state, not `new Date()` in render: React Compiler would keep the first render's time. Refreshed on focus
  // and on pull, so the readings' date leaf stays true after midnight.
  const [now, setNow] = useState(() => new Date());
  const [refreshing, setRefreshing] = useState(false);

  useRefreshOnFocus(
    useCallback(() => {
      setNow(new Date());
      queryClient.refetchQueries({ queryKey: DAILY_READINGS_QUERY_KEY, stale: true, type: "active" });
    }, [queryClient]),
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    setNow(new Date());
    await queryClient.refetchQueries({ queryKey: DAILY_READINGS_QUERY_KEY });
    setRefreshing(false);
  }, [queryClient]);

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: colors.bg.app }}
      contentContainerStyle={{ padding: layout.screenMargin, gap: spacing.lg }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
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
      <DailyReadingsCard now={now} />
      {/* Until the verse of the day ships, this keeps Aujourd'hui from being empty when no plan is active and the
          readings are unavailable. With a plan, the plan card's « Continuer » leads into reading. */}
      {latest ? null : (
        <Animated.View layout={LinearTransition.duration(duration.reveal).easing(easing.out)}>
          <Button title="Reprendre la lecture" onPress={() => router.navigate("/")} />
        </Animated.View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // Sits close under the plan card it belongs to (the screen gap is spacing.lg).
  others: { alignSelf: "flex-start", paddingHorizontal: spacing.xs, marginTop: -spacing.sm },
});
