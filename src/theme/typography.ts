// Type scale from docs/brand/design-system.md §4.
// Bundled fonts are loaded once in src/app/_layout.tsx (see `fontAssets`).
// With static font files, weight comes from the fontFamily name — never set fontWeight on them.

import { EBGaramond_400Regular } from "@expo-google-fonts/eb-garamond/400Regular"
import { Fraunces_500Medium } from "@expo-google-fonts/fraunces/500Medium"
import { Fraunces_600SemiBold } from "@expo-google-fonts/fraunces/600SemiBold"
import type { TextStyle } from "react-native"

export const fonts = {
  scripture: "EBGaramond_400Regular",
  display: "Fraunces_500Medium",
  /** The spec asks for 650; 600 is the closest bundled static weight. */
  displayBold: "Fraunces_600SemiBold",
} as const

export const fontAssets = {
  [fonts.scripture]: EBGaramond_400Regular,
  [fonts.display]: Fraunces_500Medium,
  [fonts.displayBold]: Fraunces_600SemiBold,
}

// SF Mono (labels/references) and SF Pro (UI) are system fonts: "ui-monospace" maps to SF Mono
// on iOS, and styles without a fontFamily use SF Pro.
const MONO = "ui-monospace"

/** §4.2 Type scale. Colors come from `useColors()` in components. All styles scale with Dynamic Type. */
export const type = {
  /**
   * Scripture in the feed: one fixed size for every verse, so reading feels steady.
   * Readers choose their size with iOS Dynamic Type (Settings → Accessibility → Larger Text);
   * never cap it with maxFontSizeMultiplier.
   */
  verse: { fontFamily: fonts.scripture, fontSize: 24, lineHeight: 33 },
  displayXl: {
    fontFamily: fonts.displayBold,
    fontSize: 44,
    lineHeight: 46,
    letterSpacing: -0.5,
  },
  displayL: {
    fontFamily: fonts.display,
    fontSize: 30,
    lineHeight: 34,
    letterSpacing: -0.2,
  },
  displayM: { fontFamily: fonts.display, fontSize: 22, lineHeight: 27 },
  uiTitle: { fontSize: 17, lineHeight: 22, fontWeight: "600" },
  uiBody: { fontSize: 15, lineHeight: 21, fontWeight: "400" },
  uiCallout: { fontSize: 13, lineHeight: 18, fontWeight: "500" },
  uiCaption: { fontSize: 11, lineHeight: 14, fontWeight: "600" },
  labelRef: {
    fontFamily: MONO,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "500",
    letterSpacing: 1.5,
    textTransform: "uppercase",
  },
  labelEyebrow: {
    fontFamily: MONO,
    fontSize: 10,
    lineHeight: 13,
    fontWeight: "500",
    letterSpacing: 1.4,
    textTransform: "uppercase",
  },
  /** EB Garamond 17 — reflection prompts and verse previews on cards. */
  scriptureCard: { fontFamily: fonts.scripture, fontSize: 17, lineHeight: 24 },
  /** EB Garamond 20 — passages read in full as running text (the day's readings page). */
  scriptureReading: { fontFamily: fonts.scripture, fontSize: 20, lineHeight: 30 },
  /**
   * Verse number inside running Scripture. No line height on purpose: iOS takes a paragraph's line spacing from
   * its first character, which is this number, so it must inherit the paragraph's line height.
   */
  verseNumber: { fontSize: 12, fontWeight: "600" },
} as const satisfies Record<string, TextStyle>

export type TypeVariant = keyof typeof type
