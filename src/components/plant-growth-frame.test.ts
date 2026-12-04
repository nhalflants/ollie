/// <reference types="node" />

import assert from "node:assert/strict";
import { test } from "node:test";

import { TREE_BOUNDS, TREE_FILL, treeFrame } from "./plant-growth-frame.ts";

const close = (a: number, b: number) => Math.abs(a - b) < 1e-6;

for (const stage of [1, 2, 3, 4, 5] as const) {
  test(`stage ${stage}: the drawing is centred in the box`, () => {
    const size = 48;
    const f = treeFrame(stage, size);
    const b = TREE_BOUNDS[stage];
    const left = f.left + b.x * f.canvas;
    const top = f.top + b.y * f.canvas;
    const right = left + b.width * f.canvas;
    const bottom = top + b.height * f.canvas;
    assert.ok(close(left, size - right), `horizontal: ${left} vs ${size - right}`);
    assert.ok(close(top, size - bottom), `vertical: ${top} vs ${size - bottom}`);
  });

  test(`stage ${stage}: the drawing's longer side fills its share of the box`, () => {
    const size = 48;
    const f = treeFrame(stage, size);
    const b = TREE_BOUNDS[stage];
    assert.ok(close(Math.max(b.width, b.height) * f.canvas, size * TREE_FILL[stage]));
  });
}

test("the seed looks smaller than the grown plant, so growth still shows", () => {
  assert.ok(TREE_FILL[1] < TREE_FILL[5]);
  assert.equal(TREE_FILL[5], 1);
});
