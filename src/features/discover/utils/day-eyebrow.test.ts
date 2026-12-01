/// <reference types="node" />

import assert from "node:assert/strict";
import { test } from "node:test";

import { dayEyebrow } from "./day-eyebrow.ts";

test("the eyebrow names the day", () => {
  assert.equal(dayEyebrow(5, 21), "JOUR 5 SUR 21");
});
