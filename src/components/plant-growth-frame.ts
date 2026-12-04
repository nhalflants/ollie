// Where to draw a growth painting so the plant itself, not its canvas, is centred and legible.
// The growth paintings share a square canvas with the soil near the bottom, so their relative
// sizes match (design-system §5). At small sizes that leaves the seed tiny and low; PlantGrowth
// crops each painting to its own drawing instead. Pure maths, tested in plant-growth-frame.test.ts.

import type { GrowthStage } from "@/domains/streak"

/**
 * Each painting's drawn area, as fractions of its square canvas: the bounding box of pixels with
 * alpha > 16 on the @3x PNG. Measured per image, so re-measure whenever a stage's painting changes.
 */
export const TREE_BOUNDS: Record<
  GrowthStage,
  { x: number; y: number; width: number; height: number }
> = {
  1: { x: 185 / 600, y: 410 / 600, width: 230 / 600, height: 160 / 600 }, // oliva-growth-1-seed
  2: { x: 178 / 600, y: 324 / 600, width: 245 / 600, height: 246 / 600 }, // oliva-growth-2-sprout
  3: { x: 160 / 600, y: 212 / 600, width: 281 / 600, height: 358 / 600 }, // oliva-growth-3-seedling
  4: { x: 112 / 600, y: 116 / 600, width: 376 / 600, height: 454 / 600 }, // oliva-growth-4-flourishing
  5: { x: 74 / 600, y: 30 / 600, width: 451 / 600, height: 540 / 600 }, // oliva-growth-5-grown
}

/** How much of the box the drawing's longer side fills: the seed stays legible, and it still grows a little stage by stage. */
export const TREE_FILL: Record<GrowthStage, number> = {
  1: 0.6,
  2: 0.7,
  3: 0.8,
  4: 0.9,
  5: 1,
}

/** The canvas size and offset (pt) that centre stage `stage`'s drawing in a `size` pt box. */
export function treeFrame(
  stage: GrowthStage,
  size: number,
): { canvas: number; left: number; top: number } {
  const b = TREE_BOUNDS[stage]
  const canvas = (size * TREE_FILL[stage]) / Math.max(b.width, b.height)
  return {
    canvas,
    left: (size - b.width * canvas) / 2 - b.x * canvas,
    top: (size - b.height * canvas) / 2 - b.y * canvas,
  }
}
