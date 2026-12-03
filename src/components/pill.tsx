import type { ReactNode } from "react";
import { View, type AccessibilityActionEvent, type AccessibilityActionInfo } from "react-native";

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
  accessibilityActions?: AccessibilityActionInfo[];
  onAccessibilityAction?: (event: AccessibilityActionEvent) => void;
};

/** Glass pill (design-system §7.10). Tappable when `onPress` is given. */
export function Pill({
  children,
  onPress,
  accessibilityLabel,
  accessibilityHint,
  accessibilityActions,
  onAccessibilityAction,
}: PillProps) {
  const body = (
    <GlassSurface
      style={{ height: PILL_HEIGHT, borderRadius: radius.pill, paddingHorizontal: spacing.md, justifyContent: "center" }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.xs }}>{children}</View>
    </GlassSurface>
  );

  if (!onPress) {
    // Not tappable, but it may still carry a label and VoiceOver actions (the feed's «Chapitre précédent»).
    if (!accessibilityLabel && !accessibilityActions) return body;
    return (
      <View
        accessible
        accessibilityLabel={accessibilityLabel}
        accessibilityHint={accessibilityHint}
        accessibilityActions={accessibilityActions}
        onAccessibilityAction={onAccessibilityAction}
      >
        {body}
      </View>
    );
  }
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityActions={accessibilityActions}
      onAccessibilityAction={onAccessibilityAction}
      // The pill is 28 pt high; extend the hit area to 44 pt.
      hitSlop={{ top: 8, bottom: 8 }}
    >
      {body}
    </PressableScale>
  );
}
