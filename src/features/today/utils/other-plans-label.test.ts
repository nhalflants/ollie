/// <reference types="node" />

import assert from "node:assert/strict";
import { test } from "node:test";

import { otherPlansLabel } from "./other-plans-label.ts";

test("no other active plan means no link", () => {
  assert.equal(otherPlansLabel(0), null);
});

test("one other plan is singular", () => {
  assert.equal(otherPlansLabel(1), "1 autre plan");
});

test("several other plans are plural", () => {
  assert.equal(otherPlansLabel(2), "2 autres plans");
});
