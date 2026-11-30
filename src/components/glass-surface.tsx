import type { ReactNode } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";
import { GlassView, isLiquidGlassAvailable } from "expo-glass-effect";

import { colors } from "@/theme";

const liquidGlass = isLiquidGlassAvailable();

type GlassSurfaceProps = {
  children?: ReactNode;
  /** Tone of the scene behind the glass: dark scenes get light glass text, light scenes the reverse. */
  tone?: "dark" | "light";
  style?: StyleProp<ViewStyle>;
};

/**
 * The `glass` elevation level (design-system §5.4): Liquid Glass on iOS 26+,
 * a translucent fill with a hairline stroke elsewhere.
 */
export function GlassSurface({ children, tone = "dark", style }: GlassSurfaceProps) {
  if (liquidGlass) {
    return (
      // Keyed by tone: the native glass doesn't always re-render when colorScheme changes in place.
      <GlassView key={tone} glassEffectStyle="regular" colorScheme={tone} style={[{ overflow: "hidden" }, style]}>
        {children}
      </GlassView>
    );
  }
  return (
    <View
      style={[
        {
          backgroundColor: tone === "dark" ? colors.glassFill : colors.glassFillOnLight,
          borderColor: tone === "dark" ? colors.glassStroke : colors.glassStrokeOnLight,
          borderWidth: 1,
          overflow: "hidden",
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
