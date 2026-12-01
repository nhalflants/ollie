/// <reference types="node" />

import assert from "node:assert/strict";
import { test } from "node:test";

import { dayEyebrow, otherPlansLabel } from "./plan-card-labels.ts";

test("no other running plan means no link", () => {
  assert.equal(otherPlansLabel(0), null);
});

test("one other plan is singular", () => {
  assert.equal(otherPlansLabel(1), "1 autre plan");
});

test("several other plans are plural", () => {
  assert.equal(otherPlansLabel(2), "2 autres plans");
});

test("the eyebrow names the day", () => {
  assert.equal(dayEyebrow(5, 21), "JOUR 5 SUR 21");
});
