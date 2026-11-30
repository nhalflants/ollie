import type { ReactNode } from "react";
import { View } from "react-native";

import { radius, spacing } from "@/theme";
import { GlassSurface } from "./glass-surface";
import { PressableScale } from "./pressable-scale";

/** §7.10: glass pills are 28 pt high. Exported so layouts can position things under a pill row. */
export const PILL_HEIGHT = 28;

type PillProps = {
  children: ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
  accessibilityHint?: string;
};

/** Glass pill (design-system §7.10). Tappable when `onPress` is given. */
export function Pill({ children, onPress, accessibilityLabel, accessibilityHint }: PillProps) {
  const body = (
    <GlassSurface
      style={{ height: PILL_HEIGHT, borderRadius: radius.pill, paddingHorizontal: spacing.md, justifyContent: "center" }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.xs }}>{children}</View>
    </GlassSurface>
  );

  if (!onPress) return body;
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      // The pill is 28 pt high; extend the hit area to 44 pt.
      hitSlop={{ top: 8, bottom: 8 }}
    >
      {body}
    </PressableScale>
  );
}
