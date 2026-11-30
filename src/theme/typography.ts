// Type scale from docs/brand/design-system.md §4.
// Bundled fonts are loaded once in src/app/_layout.tsx (see `fontAssets`).
// With static font files, weight comes from the fontFamily name — never set fontWeight on them.

import type { TextStyle } from "react-native";
import { EBGaramond_400Regular } from "@expo-google-fonts/eb-garamond/400Regular";
import { EBGaramond_400Regular_Italic } from "@expo-google-fonts/eb-garamond/400Regular_Italic";
import { EBGaramond_500Medium } from "@expo-google-fonts/eb-garamond/500Medium";
import { Fraunces_500Medium } from "@expo-google-fonts/fraunces/500Medium";
import { Fraunces_600SemiBold } from "@expo-google-fonts/fraunces/600SemiBold";

export const fonts = {
  scripture: "EBGaramond_400Regular",
  scriptureItalic: "EBGaramond_400Regular_Italic",
  scriptureMedium: "EBGaramond_500Medium",
  display: "Fraunces_500Medium",
  /** The spec asks for 650; 600 is the closest bundled static weight. */
  displayBold: "Fraunces_600SemiBold",
} as const;

export const fontAssets = {
  [fonts.scripture]: EBGaramond_400Regular,
  [fonts.scriptureItalic]: EBGaramond_400Regular_Italic,
  [fonts.scriptureMedium]: EBGaramond_500Medium,
  [fonts.display]: Fraunces_500Medium,
  [fonts.displayBold]: Fraunces_600SemiBold,
};

// SF Mono (labels/references) and SF Pro (UI) are system fonts: "ui-monospace" maps to SF Mono
// on iOS, and styles without a fontFamily use SF Pro.
const MONO = "ui-monospace";

/** §4.2 Type scale. Colors are applied by components (they depend on the scene). */
export const type = {
  verseXl: { fontFamily: fonts.scripture, fontSize: 28, lineHeight: 38 },
  verseL: { fontFamily: fonts.scripture, fontSize: 24, lineHeight: 33 },
  verseM: { fontFamily: fonts.scripture, fontSize: 21, lineHeight: 29 },
  verseS: { fontFamily: fonts.scripture, fontSize: 18, lineHeight: 25 },
  displayXl: { fontFamily: fonts.displayBold, fontSize: 44, lineHeight: 46, letterSpacing: -0.5 },
  displayL: { fontFamily: fonts.display, fontSize: 30, lineHeight: 34, letterSpacing: -0.2 },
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
} as const satisfies Record<string, TextStyle>;

export type TypeVariant = keyof typeof type;

/** §4.2: verse size is chosen from the character count of the verse in the current translation. */
export function verseVariant(text: string): TypeVariant {
  const length = text.length;
  if (length <= 60) return "verseXl";
  if (length <= 140) return "verseL";
  if (length <= 260) return "verseM";
  return "verseS";
}
