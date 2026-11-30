import { View, type StyleProp, type ViewStyle } from "react-native";

import { colors, layout, radius, spacing } from "@/theme";
import { GlassSurface } from "./glass-surface";
import { PressableScale } from "./pressable-scale";
import { ThemedText } from "./themed-text";

type ButtonProps = {
  title: string;
  /** primary: gold, one per screen. secondary: glass, the equal-weight alternative (Selah). */
  variant?: "primary" | "secondary";
  /** Tone of the scene behind the button (affects the secondary glass). */
  tone?: "dark" | "light";
  disabled?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
};

/** Buttons from design-system §7.9. Both variants share the same height and hit area. */
export function Button({ title, variant = "primary", tone = "dark", disabled, onPress, style }: ButtonProps) {
  const shape: ViewStyle = {
    height: layout.buttonHeight,
    borderRadius: radius.m,
    borderCurve: "continuous",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: spacing.md,
  };
  const label = (
    <ThemedText
      variant="uiTitle"
      numberOfLines={1}
      color={
        variant === "primary"
          ? colors.textOnAccent
          : tone === "dark"
            ? colors.textOnDarkScene
            : colors.textOnLightScene
      }
    >
      {title}
    </ThemedText>
  );

  return (
    <PressableScale accessibilityRole="button" accessibilityLabel={title} disabled={disabled} onPress={onPress} style={style}>
      {variant === "primary" ? (
        <View style={[shape, { backgroundColor: colors.accentPrimary }]}>{label}</View>
      ) : (
        <GlassSurface tone={tone} style={shape}>
          {label}
        </GlassSurface>
      )}
    </PressableScale>
  );
}
