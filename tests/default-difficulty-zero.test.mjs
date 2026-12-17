import test from "node:test";
import assert from "node:assert/strict";
import { allowZeroDefaultDifficulty, setDefaultDifficultyZeroEnabled } from "../scripts/tweaks/default-difficulty-zero.mjs";

const SETTING_ID = "ordem-paranormal-2e.dtPadrao";

test("allows zero while preserving the existing DT range maximum, step and default", () => {
  const setting = {
    namespace: "ordem-paranormal-2e",
    key: "dtPadrao",
    default: 7,
    range: { min: 2, max: 20, step: 1 },
  };
  const registry = new Map([[SETTING_ID, setting]]);

  assert.equal(allowZeroDefaultDifficulty(registry), true);
  assert.deepEqual(setting.range, { min: 0, max: 20, step: 1 });
  assert.equal(setting.default, 7);
});

test("finds the OP2 setting by its namespace/key if the registry key differs", () => {
  const setting = {
    namespace: "ordem-paranormal-2e",
    key: "dtPadrao",
    range: { min: 2, max: 20, step: 1 },
  };
  const unrelated = {
    namespace: "another-system",
    key: "dtPadrao",
    range: { min: 5, max: 50, step: 5 },
  };
  const registry = new Map([["other-key", unrelated], ["op2-setting", setting]]);

  assert.equal(allowZeroDefaultDifficulty(registry), true);
  assert.equal(setting.range.min, 0);
  assert.equal(unrelated.range.min, 5);
});

test("is safe when the target setting is missing or has no range", () => {
  assert.equal(allowZeroDefaultDifficulty(new Map()), false);
  assert.equal(allowZeroDefaultDifficulty(new Map([
    [SETTING_ID, { namespace: "ordem-paranormal-2e", key: "dtPadrao" }],
  ])), false);
  assert.equal(allowZeroDefaultDifficulty(null), false);
});

test("is idempotent when the range already permits zero", () => {
  const setting = {
    namespace: "ordem-paranormal-2e",
    key: "dtPadrao",
    range: { min: 0, max: 20, step: 1 },
  };

  assert.equal(allowZeroDefaultDifficulty(new Map([[SETTING_ID, setting]])), true);
  assert.equal(setting.range.min, 0);
});

test("registers the range adjustment for the active OP2 system on ready", async () => {
  const previousHooks = globalThis.Hooks;
  const previousGame = globalThis.game;
  const readyCallbacks = [];
  const setting = {
    namespace: "ordem-paranormal-2e",
    key: "dtPadrao",
    default: 7,
    range: { min: 2, max: 20, step: 1 },
  };

  globalThis.Hooks = {
    once(hook, callback) {
      if (hook === "ready") readyCallbacks.push(callback);
    },
  };
  globalThis.game = {
    system: { id: "ordem-paranormal-2e" },
    settings: { settings: new Map([[SETTING_ID, setting]]) },
  };

  try {
    const { registerDefaultDifficultyZero } = await import(
      `../scripts/tweaks/default-difficulty-zero.mjs?registration=${Date.now()}`
    );
    registerDefaultDifficultyZero();
    assert.equal(readyCallbacks.length, 1);
    readyCallbacks[0]();
    assert.equal(setting.range.min, 0);
    assert.equal(setting.default, 7);
  } finally {
    if (previousHooks === undefined) delete globalThis.Hooks;
    else globalThis.Hooks = previousHooks;
    if (previousGame === undefined) delete globalThis.game;
    else globalThis.game = previousGame;
  }
});


test("disabling DT 0 restores the original minimum and can be re-enabled", () => {
  const setting = {
    namespace: "ordem-paranormal-2e",
    key: "dtPadrao",
    default: 7,
    range: { min: 2, max: 20, step: 1 },
  };
  const registry = new Map([[SETTING_ID, setting]]);

  assert.equal(setDefaultDifficultyZeroEnabled(registry, true), true);
  assert.equal(setting.range.min, 0);
  assert.equal(setDefaultDifficultyZeroEnabled(registry, false), true);
  assert.equal(setting.range.min, 2);
  assert.equal(setDefaultDifficultyZeroEnabled(registry, true), true);
  assert.equal(setting.range.min, 0);
  assert.equal(setting.default, 7);
});
