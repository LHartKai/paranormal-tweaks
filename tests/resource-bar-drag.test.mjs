import test from "node:test";
import assert from "node:assert/strict";

import {
  RESOURCE_DRAG_HIT_RADIUS,
  RESOURCE_DRAG_THRESHOLD,
  resourceValueAtPosition,
} from "../scripts/tweaks/resource-bar-drag.mjs";

const barRect = { left: 10, top: 10, right: 110, bottom: 30 };
const pips = [
  { value: 1, left: 12, right: 20, top: 16, bottom: 24 },
  { value: 2, left: 24, right: 32, top: 16, bottom: 24 },
  { value: 3, left: 36, right: 44, top: 16, bottom: 24 },
  { value: 4, left: 48, right: 56, top: 16, bottom: 24 },
];

test("resource drag uses the closest pip value", () => {
  assert.equal(resourceValueAtPosition({ pips, barRect, x: 28, y: 20 }), 2);
  assert.equal(resourceValueAtPosition({ pips, barRect, x: 51, y: 20 }), 4);
});

test("dragging to the left of the first pip sets the resource to zero", () => {
  assert.equal(resourceValueAtPosition({ pips, barRect, x: 10, y: 20 }), 0);
});

test("pointer positions outside the bar hit area are ignored", () => {
  assert.equal(resourceValueAtPosition({ pips, barRect, x: 250, y: 20 }), null);
  assert.equal(resourceValueAtPosition({ pips: [], barRect, x: 20, y: 20 }), null);
});

test("drag gesture thresholds and hit radius are positive", () => {
  assert.ok(RESOURCE_DRAG_THRESHOLD > 0);
  assert.ok(RESOURCE_DRAG_HIT_RADIUS > RESOURCE_DRAG_THRESHOLD);
});
