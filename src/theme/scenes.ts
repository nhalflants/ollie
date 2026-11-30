// Scenes (full-screen feed backgrounds) from docs/brand/design-system.md §3.1.
// Gradients use React Native's CSS `backgroundImage` (New Architecture).

import { colors, palette } from "./colors";

export type SceneName =
  | "ink"
  | "cosmos"
  | "dawn"
  | "dusk"
  | "water"
  | "stone"
  | "light"
  | "parchment"
  | "olive";

export type Scene = {
  /** Solid color painted under the gradient (also used while the gradient loads). */
  base: string;
  backgroundImage?: string;
  /** Light scenes need dark text and dark-tinted glass. */
  tone: "dark" | "light";
  text: string;
  textSecondary: string;
  accent: string;
  /** Draw the sparse star field (§3.1, cosmos only). */
  stars?: boolean;
};

const LIGHT_TEXT = colors.textOnDarkScene;
const LIGHT_TEXT_SECONDARY = `${colors.textOnDarkScene}BF`; // 75% — reference under the verse (§4.3)
const DARK_TEXT = colors.textOnLightScene;
const DARK_TEXT_SECONDARY = `${colors.textOnLightScene}BF`;

const onDark = {
  tone: "dark",
  text: LIGHT_TEXT,
  textSecondary: LIGHT_TEXT_SECONDARY,
  accent: palette.gold400,
} as const;

const onLight = {
  tone: "light",
  text: DARK_TEXT,
  textSecondary: DARK_TEXT_SECONDARY,
  accent: palette.gold600,
} as const;

export const scenes: Record<SceneName, Scene> = {
  ink: { ...onDark, base: palette.lapis900 },
  cosmos: {
    ...onDark,
    base: "#05060D",
    backgroundImage:
      "radial-gradient(circle at 50% 0%, #24305E 0%, #0B0F22 60%, #05060D 100%)",
    stars: true,
  },
  dawn: {
    ...onDark,
    base: "#141529",
    backgroundImage:
      "radial-gradient(ellipse at 50% 100%, #E7A35B 0%, #9D4E4A 35%, #2B2348 75%, #141529 100%)",
  },
  dusk: {
    ...onDark,
    base: "#2C2550",
    backgroundImage: "linear-gradient(to bottom, #2C2550 0%, #7A4C6E 55%, #D98E6A 100%)",
  },
  water: {
    ...onDark,
    base: "#0D1F33",
    backgroundImage: "linear-gradient(to bottom, #0D1F33 0%, #123B52 55%, #1F5A66 100%)",
  },
  stone: {
    ...onDark,
    base: "#2A2622",
    backgroundImage: "linear-gradient(to bottom, #2A2622 0%, #4A4038 55%, #6E6152 100%)",
  },
  light: {
    ...onLight,
    base: "#2B2015",
    backgroundImage:
      "radial-gradient(circle at 50% 42%, #FFF3D1 0%, #F0C56A 30%, #7E5A2D 70%, #2B2015 100%)",
  },
  parchment: { ...onLight, base: palette.parchment100 },
  olive: {
    ...onLight,
    base: "#F4F1E6",
    backgroundImage: "linear-gradient(to bottom, #F4F1E6 0%, #E5E8D8 100%)",
  },
};
