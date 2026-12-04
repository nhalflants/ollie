import type { Stack } from "expo-router/stack"
import type { ComponentProps } from "react"

import { fonts, useColors } from "@/theme"

type StackScreenOptions = NonNullable<
  ComponentProps<typeof Stack>["screenOptions"]
>

/** Shared header style for tab stacks (Today, Discover): transparent large title in Gilda. */
export function useLargeTitleStackOptions(): StackScreenOptions {
  const colors = useColors()
  return {
    headerTransparent: true,
    headerShadowVisible: false,
    headerLargeTitleShadowVisible: false,
    headerLargeStyle: { backgroundColor: "transparent" },
    headerLargeTitleEnabled: true,
    headerTitleStyle: { color: colors.text.primary },
    headerLargeTitleStyle: {
      color: colors.text.primary,
      fontFamily: fonts.display,
    },
    headerBackButtonDisplayMode: "minimal",
    contentStyle: { backgroundColor: colors.bg.app },
  }
}
