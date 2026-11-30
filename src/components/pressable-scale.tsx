import { useState, type ReactNode } from "react";
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import Animated from "react-native-reanimated";

import { duration } from "@/theme";

type PressableScaleProps = Omit<PressableProps, "style" | "children"> & {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

/** Press feedback for every custom tappable (design-system §7.9): scale 0.97 over 120 ms on press-in. */
export function PressableScale({ children, style, disabled, onPressIn, onPressOut, ...props }: PressableScaleProps) {
  const [pressed, setPressed] = useState(false);
  return (
    <Pressable
      disabled={disabled}
      onPressIn={(e) => {
        setPressed(true);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        setPressed(false);
        onPressOut?.(e);
      }}
      pressRetentionOffset={16}
      {...props}
    >
      <Animated.View
        style={[
          {
            transform: [{ scale: pressed ? 0.97 : 1 }],
            opacity: disabled ? 0.4 : 1,
            transitionProperty: "transform",
            transitionDuration: duration.press,
            transitionTimingFunction: "ease-out",
          },
          style,
        ]}
      >
        {children}
      </Animated.View>
    </Pressable>
  );
}
