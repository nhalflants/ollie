// Where to draw a plan tree painting so the plant itself, not its canvas, is centred and legible.
// The growth paintings share a square canvas with the soil near the bottom, so their relative
// sizes match (design-system §5). At small sizes that leaves the seed tiny and low; PlanTree
// crops each stage to its own drawing instead. Pure maths, tested in plan-tree-frame.test.ts.

export type TreeStage = 1 | 2 | 3 | 4 | 5;

/** Each painting's drawn area, as fractions of its square canvas (measured on the @3x PNGs). */
export const TREE_BOUNDS: Record<TreeStage, { x: number; y: number; width: number; height: number }> = {
  1: { x: 185 / 600, y: 410 / 600, width: 230 / 600, height: 160 / 600 },
  2: { x: 178 / 600, y: 324 / 600, width: 245 / 600, height: 246 / 600 },
  3: { x: 160 / 600, y: 212 / 600, width: 281 / 600, height: 358 / 600 },
  4: { x: 90 / 600, y: 30 / 600, width: 421 / 600, height: 539 / 600 },
  5: { x: 104 / 600, y: 30 / 600, width: 393 / 600, height: 540 / 600 },
};

/** How much of the box the drawing's longer side fills: still grows a little stage by stage. */
export const TREE_FILL: Record<TreeStage, number> = { 1: 0.6, 2: 0.7, 3: 0.8, 4: 0.9, 5: 1 };

/** The canvas size and offset (pt) that centre stage `stage`'s drawing in a `size` pt box. */
export function treeFrame(stage: TreeStage, size: number): { canvas: number; left: number; top: number } {
  const b = TREE_BOUNDS[stage];
  const canvas = (size * TREE_FILL[stage]) / Math.max(b.width, b.height);
  return {
    canvas,
    left: (size - b.width * canvas) / 2 - b.x * canvas,
    top: (size - b.height * canvas) / 2 - b.y * canvas,
  };
}
