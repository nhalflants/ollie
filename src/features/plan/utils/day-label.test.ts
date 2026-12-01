/// <reference types="node" />

import assert from "node:assert/strict";
import { test } from "node:test";

import { dayAccessibilityLabel } from "./day-label.ts";

test("a done day says it was read", () => {
  assert.equal(dayAccessibilityLabel(3, "Jean 3", "done"), "Jour 3, Jean 3, lu");
});

test("the current day says it is today's reading", () => {
  assert.equal(dayAccessibilityLabel(3, "Jean 3", "current"), "Jour 3, Jean 3, à lire aujourd'hui");
});

test("a later day has no state", () => {
  assert.equal(dayAccessibilityLabel(3, "Jean 3", "later"), "Jour 3, Jean 3");
});
