// Color tokens from docs/brand/design-system.md §2.
// Lamp is dark-first and the MVP ships dark only, so semantic tokens use the "Dark" column.
// Components import `colors` (semantic) — reach for `palette` only inside src/theme/.

/** §2.1 Brand palette (manuscript pigments). */
export const palette = {
  lapis900: "#0F1424",
  lapis800: "#18213A",
  lapis500: "#2B4C9B",
  lapis300: "#8EA9F2",
  gold400: "#F2C766",
  gold600: "#9A6F16",
  parchment100: "#F6F2E8",
  parchment200: "#F0EDE3",
  olive500: "#7E9152",
  olive700: "#4E5E2E",
  bark600: "#6B5434",
  rubric600: "#B3261E",
  rubric300: "#F2877D",
} as const;

/** §2.2 Semantic tokens (dark values). */
export const colors = {
  bgApp: "#0E1220",
  bgSurface: "#161B2C",
  bgSheet: "#1A2033",
  bgInset: "#222A40",
  textPrimary: "#F3F1EA",
  textSecondary: "#B4B9C8",
  textTertiary: "#7F879C",
  textOnAccent: "#1A1405",
  accentPrimary: palette.gold400,
  accentLink: palette.lapis300,
  borderHairline: "#FFFFFF1F",
  stateSuccess: "#71CF98",
  stateError: palette.rubric300,
  glassFill: "#FFFFFF24",
  glassStroke: "#FFFFFF29",
  /** Glass on light scenes (light, parchment, olive) uses the "Light" column of §2.2. */
  glassFillOnLight: "#FFFFFFD9",
  glassStrokeOnLight: "#00000014",
  /** §2.3 Text on dark and light scenes (warm white, never pure #FFFFFF). */
  textOnDarkScene: "#F3F1EA",
  textOnLightScene: "#231C10",
  /** §3.1 Stars on the cosmos scene (opacity is set per star). */
  star: "#FFFFFF",
  /** §7.4 ProgressThread track. */
  threadTrack: "#FFFFFF26",
  /** §7.3 Text shadow that keeps rail labels legible on any scene. */
  railShadow: "#00000059",
} as const;

export type ColorToken = keyof typeof colors;
