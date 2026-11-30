import type { ReactNode } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";
import { GlassView, isLiquidGlassAvailable } from "expo-glass-effect";

import { useColors } from "@/theme";

const liquidGlass = isLiquidGlassAvailable();

type GlassSurfaceProps = {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /**
   * Liquid Glass doesn't render under a parent faded to a low opacity, and doesn't come back
   * when the fade ends. A surface that fades in passes `glassVisible={false}` until its fade
   * starts: the glass then animates in natively (expo-glass-effect "Opacity animation workaround").
   */
  glassVisible?: boolean;
};

/**
 * The `glass` elevation level (design-system §5.4): Liquid Glass on iOS 26+ (it follows the
 * system light/dark mode by itself), a translucent fill with a hairline stroke elsewhere.
 */
export function GlassSurface({ children, style, glassVisible = true }: GlassSurfaceProps) {
  const colors = useColors();
  if (liquidGlass) {
    return (
      <GlassView
        glassEffectStyle={{ style: glassVisible ? "regular" : "none", animate: true, animationDuration: 0.32 }}
        style={[{ overflow: "hidden" }, style]}
      >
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
