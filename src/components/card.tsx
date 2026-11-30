import type { ReactNode } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";

import { radius, spacing, useColors } from "@/theme";

/** The `card` elevation level (design-system §5.4): surface fill, no shadow. Content goes in `children`. */
export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const colors = useColors();
  return (
    <View
      style={[
        {
          backgroundColor: colors.bg.surface,
          borderRadius: radius.md,
          borderCurve: "continuous",
          padding: spacing.lg,
          gap: spacing.sm,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
