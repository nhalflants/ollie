import { View } from "react-native";

import { radius, useColors } from "@/theme";

const BAR_HEIGHT = 4;

/** A thin progress bar: `value` from 0 to 1, gold fill on the thread track. */
export function ProgressBar({ value, accessibilityLabel }: { value: number; accessibilityLabel: string }) {
  const colors = useColors();
  const share = Math.min(1, Math.max(0, value));
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(share * 100) }}
      style={{ height: BAR_HEIGHT, borderRadius: radius.pill, backgroundColor: colors.thread.track, overflow: "hidden" }}
    >
      <View style={{ width: `${share * 100}%`, height: "100%", borderRadius: radius.pill, backgroundColor: colors.accent.primary }} />
    </View>
  );
}
