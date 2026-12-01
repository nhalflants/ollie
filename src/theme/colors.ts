// Color tokens from docs/brand/design-system.md §2.2 (semantic tokens, light and dark).
// Names mirror the spec: `bg.app` in the doc is `colors.bg.app` in code.
// Components get the active set with `useColors()`; never hard-code a color outside src/theme/.

import { useColorScheme } from "react-native"

export type ColorTokens = {
  bg: { app: string; surface: string; sheet: string; inset: string }
  text: {
    primary: string
    secondary: string
    tertiary: string
    onAccent: string
  }
  /** `like` fills the heart on a liked verse (§3.2). */
  accent: { primary: string; link: string; like: string }
  border: { hairline: string }
  state: { success: string; error: string }
  glass: { fill: string; stroke: string }
  /** §7.4 ProgressThread track (the fill uses `accent.primary`). */
  thread: { track: string }
}

export const light: ColorTokens = {
  bg: {
    app: "#F7F5EF",
    surface: "#FFFFFF",
    sheet: "#FBFAF6",
    inset: "#F0EDE3",
  },
  text: {
    primary: "#1D1B16",
    secondary: "#6B6455",
    tertiary: "#8A8473",
    onAccent: "#1A1405",
  },
  accent: { primary: "#F2C766", link: "#2B4C9B", like: "#E5364B" }, // gold.600, lapis.500
  border: { hairline: "#0000001A" },
  state: { success: "#25734A", error: "#B3261E" },
  glass: { fill: "#FFFFFFD9", stroke: "#00000014" },
  thread: { track: "#0000001F" },
}

export const dark: ColorTokens = {
  bg: {
    app: "#0E1220",
    surface: "#161B2C",
    sheet: "#1A2033",
    inset: "#222A40",
  },
  text: {
    primary: "#F3F1EA",
    secondary: "#B4B9C8",
    tertiary: "#7F879C",
    onAccent: "#1A1405",
  },
  accent: { primary: "#F2C766", link: "#8EA9F2", like: "#FF5A6E" }, // gold.400, lapis.300
  border: { hairline: "#FFFFFF1F" },
  state: { success: "#71CF98", error: "#F2877D" },
  glass: { fill: "#FFFFFF24", stroke: "#FFFFFF29" },
  thread: { track: "#FFFFFF26" },
}

/** The token set for the current system appearance (light or dark). */
export function useColors(): ColorTokens {
  return useColorScheme() === "dark" ? dark : light
}
