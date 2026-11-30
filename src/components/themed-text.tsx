import { Text, type TextProps } from "react-native";

import { type, useColors, type TypeVariant } from "@/theme";

type ThemedTextProps = TextProps & {
  variant?: TypeVariant;
  /** Text color. Defaults to `text.primary` of the current color mode. */
  color?: string;
};

/** The only place screens get text styles from: pick a `variant` from the type scale. */
export function ThemedText({ variant = "uiBody", color, style, ...props }: ThemedTextProps) {
  const colors = useColors();
  return <Text style={[type[variant], { color: color ?? colors.text.primary }, style]} {...props} />;
}
