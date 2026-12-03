import { useLocalSearchParams } from "expo-router";

import { ReadingsView } from "@/features/today/components/readings-view";

/** The day's readings in full (spec 2026-12-03-daily-readings-design), opened at `part`: reading-1, reading-2… or gospel. */
export default function ReadingsScreen() {
  const { part } = useLocalSearchParams<{ part?: string }>();
  return <ReadingsView part={part} />;
}
