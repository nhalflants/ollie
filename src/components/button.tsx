import { View, type StyleProp, type ViewStyle } from "react-native";

import { radius, spacing, useColors } from "@/theme";
import { GlassSurface } from "./glass-surface";
import { PressableScale } from "./pressable-scale";
import { ThemedText } from "./themed-text";

/** §7.9: every button variant is 48 pt high, so paired buttons have identical hit areas. */
const BUTTON_HEIGHT = 48;

type ButtonProps = {
  title: string;
  /** primary: gold, one per screen. secondary: glass, the equal-weight alternative (Selah). */
  variant?: "primary" | "secondary";
  disabled?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

/** Buttons from design-system §7.9. */
export function Button({ title, variant = "primary", disabled, onPress, style }: ButtonProps) {
  const colors = useColors();
  const shape: ViewStyle = {
    height: BUTTON_HEIGHT,
    borderRadius: radius.md,
    borderCurve: "continuous",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
  };
  const label = (
    <ThemedText
      variant="uiTitle"
      numberOfLines={1}
      color={variant === "primary" ? colors.text.onAccent : colors.text.primary}
    >
      {title}
    </ThemedText>
  );

  return (
    <PressableScale accessibilityRole="button" accessibilityLabel={title} disabled={disabled} onPress={onPress} style={style}>
      {variant === "primary" ? (
        <View style={[shape, { backgroundColor: colors.accent.primary }]}>{label}</View>
      ) : (
        <GlassSurface style={shape}>{label}</GlassSurface>
      )}
    </PressableScale>
  );
}
