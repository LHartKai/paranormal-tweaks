import test from "node:test";
import assert from "node:assert/strict";
import {
  FEATURE_CHANGED_HOOK,
  FEATURE_SETTINGS,
  isFeatureEnabled,
  registerParanormalTweaksSettings,
} from "../scripts/tweaks/module-settings.mjs";

test("registers DT, HUD and blind fall-table switches as enabled world settings", () => {
  const registered = new Map();
  const previousGame = globalThis.game;
  const previousHooks = globalThis.Hooks;

  globalThis.game = {
    system: { id: "ordem-paranormal-2e" },
    settings: {
      register: (moduleId, key, config) => registered.set(moduleId + "." + key, config),
    },
  };
  globalThis.Hooks = {
    callAll: (...args) => calls.push(args),
  };
  const calls = [];

  try {
    registerParanormalTweaksSettings();
    const dt = registered.get("paranormal-tweaks." + FEATURE_SETTINGS.dtZero);
    const hud = registered.get("paranormal-tweaks." + FEATURE_SETTINGS.tokenActionHud);
    const blind = registered.get("paranormal-tweaks." + FEATURE_SETTINGS.blindFallTableRolls);
    assert.equal(dt.type, Boolean);
    assert.equal(dt.scope, "world");
    assert.equal(dt.config, true);
    assert.equal(dt.default, true);
    assert.equal(hud.type, Boolean);
    assert.equal(hud.scope, "world");
    assert.equal(hud.config, true);
    assert.equal(hud.default, true);
    assert.equal(blind.type, Boolean);
    assert.equal(blind.scope, "world");
    assert.equal(blind.config, true);
    assert.equal(blind.default, true);

    dt.onChange(false);
    hud.onChange(false);
    assert.deepEqual(calls, [
      [FEATURE_CHANGED_HOOK, "dtZero", false],
      [FEATURE_CHANGED_HOOK, "tokenActionHud", false],
    ]);
  } finally {
    if (previousGame === undefined) delete globalThis.game;
    else globalThis.game = previousGame;
    if (previousHooks === undefined) delete globalThis.Hooks;
    else globalThis.Hooks = previousHooks;
  }
});

test("missing feature settings preserve enabled behavior for older worlds", () => {
  const previousGame = globalThis.game;
  globalThis.game = { settings: { get: () => undefined } };
  try {
    assert.equal(isFeatureEnabled("dtZero"), true);
    assert.equal(isFeatureEnabled("tokenActionHud"), true);
  } finally {
    if (previousGame === undefined) delete globalThis.game;
    else globalThis.game = previousGame;
  }
});

test("an explicitly disabled feature setting is respected", () => {
  const previousGame = globalThis.game;
  globalThis.game = { settings: { get: (_module, key) => key === "enableDtZero" ? false : true } };
  try {
    assert.equal(isFeatureEnabled("dtZero"), false);
    assert.equal(isFeatureEnabled("tokenActionHud"), true);
  } finally {
    if (previousGame === undefined) delete globalThis.game;
    else globalThis.game = previousGame;
  }
});
