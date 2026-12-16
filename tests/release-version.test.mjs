import test from "node:test";
import assert from "node:assert/strict";

import { calculateNextVersion } from "../.github/scripts/calculate-version.mjs";

test("starts a beta with a fixed suffix from a stable version", () => {
  assert.equal(calculateNextVersion("0.2.0", "patch", true), "0.2.1-beta");
});

test("advances the numeric version for each additional beta release", () => {
  assert.equal(calculateNextVersion("0.2.1-beta", "patch", true), "0.2.2-beta");
});

test("promotes the current beta to stable without skipping its version", () => {
  assert.equal(calculateNextVersion("0.2.2-beta", "patch", false), "0.2.2");
});

test("migrates an older numbered beta suffix to the fixed suffix", () => {
  assert.equal(calculateNextVersion("0.2.1-beta.3", "patch", true), "0.2.2-beta");
  assert.equal(calculateNextVersion("0.2.1-beta.3", "patch", false), "0.2.1");
});

test("supports minor and major beta lines", () => {
  assert.equal(calculateNextVersion("0.2.2-beta", "minor", true), "0.3.0-beta");
  assert.equal(calculateNextVersion("0.2.2-beta", "major", true), "1.0.0-beta");
});

test("creates ordinary stable versions without a beta suffix", () => {
  assert.equal(calculateNextVersion("0.2.2", "patch", false), "0.2.3");
});

test("rejects unknown bumps and unsupported version suffixes", () => {
  assert.throws(() => calculateNextVersion("0.2.2", "other", true), /Unknown bump/);
  assert.throws(() => calculateNextVersion("0.2.2-rc.1", "patch", true), /Invalid semantic version/);
});
