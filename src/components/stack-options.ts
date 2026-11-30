import type { ComponentProps } from "react";
import type { Stack } from "expo-router/stack";

import { colors, fonts } from "@/theme";

type StackScreenOptions = NonNullable<ComponentProps<typeof Stack>["screenOptions"]>;

/** Shared header style for tab stacks (Today, Discover): transparent large title in Fraunces. */
export const largeTitleStackOptions: StackScreenOptions = {
  headerTransparent: true,
  headerShadowVisible: false,
  headerLargeTitleShadowVisible: false,
  headerLargeStyle: { backgroundColor: "transparent" },
  headerLargeTitleEnabled: true,
  headerTitleStyle: { color: colors.textPrimary },
  headerLargeTitleStyle: { color: colors.textPrimary, fontFamily: fonts.display },
  headerBackButtonDisplayMode: "minimal",
  contentStyle: { backgroundColor: colors.bgApp },
};
