import type { ReactNode } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";

import { duration } from "@/theme";

type ChromeFadeProps = {
  visible: boolean;
  /** Which way the element moves (6 pt) when it hides: away from the reading area. */
  edge: "top" | "left" | "right";
  style?: StyleProp<ViewStyle>;
  children: ReactNode;
};

/** §8.2 Chrome toggle: fade + move 6 pt outward over 200 ms (opacity only with Reduce Motion). */
export function ChromeFade({ visible, edge, style, children }: ChromeFadeProps) {
  const reduceMotion = useReducedMotion();
  const offset = visible || reduceMotion ? 0 : 6;
  const transform =
    edge === "top"
      ? [{ translateY: -offset }]
      : [{ translateX: edge === "left" ? -offset : offset }];

  return (
    <Animated.View
      pointerEvents={visible ? "box-none" : "none"}
      style={[
        style,
        {
          opacity: visible ? 1 : 0,
          transform,
          transitionProperty: ["opacity", "transform"],
          transitionDuration: duration.chrome,
          transitionTimingFunction: "ease-out",
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}
