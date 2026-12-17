import test from "node:test";
import assert from "node:assert/strict";
import {
  FEATURE_CHANGED_HOOK,
  FEATURE_SETTINGS,
  isFeatureEnabled,
  registerParanormalTweaksSettings,
} from "../scripts/tweaks/module-settings.mjs";

test("registers the Blind Roll, Token Action HUD and Master Controlled DT settings as world options", () => {
  const registered = new Map();
  const previousGame = globalThis.game;
  const previousHooks = globalThis.Hooks;
  const calls = [];

  globalThis.game = {
    system: { id: "ordem-paranormal-2e" },
    settings: {
      register: (moduleId, key, config) => registered.set(moduleId + "." + key, config),
    },
  };
  globalThis.Hooks = { callAll: (...args) => calls.push(args) };

  try {
    registerParanormalTweaksSettings();
    const blind = registered.get("paranormal-tweaks." + FEATURE_SETTINGS.blindFallTableRolls);
    const hud = registered.get("paranormal-tweaks." + FEATURE_SETTINGS.tokenActionHud);
    const master = registered.get("paranormal-tweaks." + FEATURE_SETTINGS.masterControlledDt);

    assert.equal(blind.type, Boolean);
    assert.equal(blind.scope, "world");
    assert.equal(blind.config, true);
    assert.equal(blind.default, true);

    assert.equal(hud.type, Boolean);
    assert.equal(hud.scope, "world");
    assert.equal(hud.config, true);
    assert.equal(hud.default, true);

    assert.equal(master.type, Boolean);
    assert.equal(master.scope, "world");
    assert.equal(master.config, true);
    assert.equal(master.default, false);

    hud.onChange(false);
    master.onChange(true);
    assert.deepEqual(calls, [
      [FEATURE_CHANGED_HOOK, "tokenActionHud", false],
      [FEATURE_CHANGED_HOOK, "masterControlledDt", true],
    ]);
  } finally {
    if (previousGame === undefined) delete globalThis.game;
    else globalThis.game = previousGame;
    if (previousHooks === undefined) delete globalThis.Hooks;
    else globalThis.Hooks = previousHooks;
  }
});

test("Master Controlled DT defaults off; Blind Roll keeps its legacy enabled default", () => {
  const previousGame = globalThis.game;
  globalThis.game = { settings: { get: () => undefined } };
  try {
    assert.equal(isFeatureEnabled("masterControlledDt"), false);
    assert.equal(isFeatureEnabled("blindFallTableRolls"), true);
    assert.equal(isFeatureEnabled("tokenActionHud"), true);
  } finally {
    if (previousGame === undefined) delete globalThis.game;
    else globalThis.game = previousGame;
  }
});

test("explicit setting values are respected independently", () => {
  const previousGame = globalThis.game;
  globalThis.game = {
    settings: {
      get: (_module, key) => key === "masterControlledDt" ? true : key === "enableTokenActionHud" ? false : false,
    },
  };
  try {
    assert.equal(isFeatureEnabled("masterControlledDt"), true);
    assert.equal(isFeatureEnabled("blindFallTableRolls"), false);
    assert.equal(isFeatureEnabled("tokenActionHud"), false);
  } finally {
    if (previousGame === undefined) delete globalThis.game;
    else globalThis.game = previousGame;
  }
});
