import { Text, type TextProps } from "react-native";

import { colors, type, type TypeVariant } from "@/theme";

type ThemedTextProps = TextProps & {
  variant?: TypeVariant;
  /** Text color. Defaults to `colors.textPrimary`; on scenes pass the scene's text color. */
  color?: string;
};

/** The only place screens get text styles from: pick a `variant` from the type scale. */
export function ThemedText({ variant = "uiBody", color = colors.textPrimary, style, ...props }: ThemedTextProps) {
  return <Text style={[type[variant], { color }, style]} {...props} />;
}
