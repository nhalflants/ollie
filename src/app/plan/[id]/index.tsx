import { useLocalSearchParams } from "expo-router";

import { PlanView } from "@/features/plan/components/plan-view";

/** A reading plan's sheet (F16). In the root stack so Découvrir and Aujourd’hui can both open it. */
export default function PlanRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <PlanView id={id} />;
}
