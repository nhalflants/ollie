import { useLocalSearchParams } from "expo-router";

import { PlanReadingView } from "@/features/plan/components/plan-reading-view";

/** Reading a plan day (F16): full screen over the tabs, opened from the plan sheet or the plan card. */
export default function PlanReadRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <PlanReadingView id={id} />;
}
