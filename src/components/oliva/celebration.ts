// Oliva's one-second celebration sprite (docs/brand/oliva-celebration.md), played with SpriteSheet.

import { PixelRatio } from "react-native";
import { useImage, type ImageRef } from "expo-image";

import { spriteDuration, type SpriteAtlas } from "@/components/sprite-sheet";

// 512 px frames: enough for 120 pt at @3x, half the memory of the 768 sheet (docs/brand/oliva-celebration.md).
export const CELEBRATION_IMAGE = require("@/assets/images/oliva/celebration/oliva-celebration-512.png");
export const CELEBRATION_ATLAS = require("@/assets/images/oliva/celebration/oliva-celebration-512.json") as SpriteAtlas;
export const CELEBRATION_MS = spriteDuration(CELEBRATION_ATLAS);
const CELEBRATION_COLUMNS = CELEBRATION_ATLAS.meta.size.w / Object.values(CELEBRATION_ATLAS.frames)[0].frame.w;

/**
 * Decodes Oliva's celebration sheet ahead of time, at the size it is shown (`size` in pt; at 120 pt
 * the sheet is 2160 px wide at @3x, about 12 MB). Call it once, above the screen that plays it:
 * decoding the sheet when that screen first mounts would freeze the transition onto it.
 */
export function useCelebrationSheet(size: number): ImageRef | null {
  return useImage(CELEBRATION_IMAGE, { maxWidth: Math.ceil(size * CELEBRATION_COLUMNS * PixelRatio.get()) });
}
