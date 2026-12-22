import test from "node:test";
import assert from "node:assert/strict";

import {
  calculateRelativeResourceValue,
  parseRelativeResourceInput,
  resourceKeyFromInputName,
} from "../scripts/tweaks/resource-value-adjustment.mjs";

test("parses positive PV/PD adjustments", () => {
  assert.deepEqual(parseRelativeResourceInput("+5"), { valid: true, delta: 5 });
  assert.deepEqual(parseRelativeResourceInput("+ 12"), { valid: true, delta: 12 });
  assert.deepEqual(parseRelativeResourceInput("+0"), { valid: true, delta: 0 });
});

test("parses negative PV/PD adjustments", () => {
  assert.deepEqual(parseRelativeResourceInput("-5"), { valid: true, delta: -5 });
  assert.deepEqual(parseRelativeResourceInput("- 12"), { valid: true, delta: -12 });
});

test("leaves unsigned values to the system's normal absolute-value handling", () => {
  assert.equal(parseRelativeResourceInput("5"), null);
  assert.equal(parseRelativeResourceInput(""), null);
  assert.equal(parseRelativeResourceInput(" 8 "), null);
});

test("rejects malformed or non-integer signed adjustments", () => {
  assert.deepEqual(parseRelativeResourceInput("+"), { valid: false });
  assert.deepEqual(parseRelativeResourceInput("-abc"), { valid: false });
  assert.deepEqual(parseRelativeResourceInput("+5.5"), { valid: false });
  assert.deepEqual(parseRelativeResourceInput("--5"), { valid: false });
  assert.deepEqual(parseRelativeResourceInput("+999999999999999999999"), { valid: false });
});

test("routes current PV and PD field names independently, excluding max fields", () => {
  assert.equal(resourceKeyFromInputName("system.recursos.pv.value"), "pv");
  assert.equal(resourceKeyFromInputName("system.recursos.pd.value"), "pd");
  assert.equal(resourceKeyFromInputName("system.recursos.pv.max"), null);
  assert.equal(resourceKeyFromInputName("system.recursos.pd.max"), null);
  assert.equal(resourceKeyFromInputName("system.recursos.pv.other"), null);
});

test("applies adjustments to the current resource value without imposing a floor", () => {
  assert.equal(calculateRelativeResourceValue(14, 5), 19);
  assert.equal(calculateRelativeResourceValue(14, -5), 9);
  assert.equal(calculateRelativeResourceValue(3, -5), -2);
});

test("rejects values outside the safe integer range", () => {
  assert.equal(calculateRelativeResourceValue(Number.MAX_SAFE_INTEGER, 1), null);
  assert.equal(calculateRelativeResourceValue(10, 1.5), null);
});
