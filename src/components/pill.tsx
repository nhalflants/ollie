import type { ReactNode } from "react";
import { View } from "react-native";

import { layout, radius, spacing } from "@/theme";
import { GlassSurface } from "./glass-surface";
import { PressableScale } from "./pressable-scale";

type PillProps = {
  children: ReactNode;
  tone?: "dark" | "light";
  onPress?: () => void;
  accessibilityLabel?: string;
  accessibilityHint?: string;
};

/** Glass pill, 28 pt high (design-system §7.10). Tappable when `onPress` is given. */
export function Pill({ children, tone = "dark", onPress, accessibilityLabel, accessibilityHint }: PillProps) {
  const body = (
    <GlassSurface
      tone={tone}
      style={{
        height: layout.pillHeight,
        borderRadius: radius.pill,
        paddingHorizontal: spacing.s12,
        justifyContent: "center",
      }}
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
