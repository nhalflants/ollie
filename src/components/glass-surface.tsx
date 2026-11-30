import type { ReactNode } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";
import { GlassView, isLiquidGlassAvailable } from "expo-glass-effect";

import { useColors } from "@/theme";

const liquidGlass = isLiquidGlassAvailable();

/**
 * The `glass` elevation level (design-system §5.4): Liquid Glass on iOS 26+ (it follows the
 * system light/dark mode by itself), a translucent fill with a hairline stroke elsewhere.
 */
export function GlassSurface({ children, style }: { children?: ReactNode; style?: StyleProp<ViewStyle> }) {
  const colors = useColors();
  if (liquidGlass) {
    return (
      <GlassView glassEffectStyle="regular" style={[{ overflow: "hidden" }, style]}>
        {children}
      </GlassView>
    );
  }
  return (
    <View
      style={[
        { backgroundColor: colors.glass.fill, borderColor: colors.glass.stroke, borderWidth: 1, overflow: "hidden" },
        style,
      ]}
    >
      {children}
    </View>
  );
}
