import test from "node:test";
import assert from "node:assert/strict";
import {
  FEATURE_CATEGORIES,
  FEATURE_CHANGED_HOOK,
  FEATURE_SETTINGS,
  featureSettingsContext,
  isFeatureEnabled,
  registerParanormalTweaksSettings,
} from "../scripts/tweaks/module-settings.mjs";

const MODULE_ID = "paranormal-tweaks";

function installFoundryMocks({ settingsValues = {} } = {}) {
  const registered = new Map();
  const menus = new Map();
  const calls = [];
  const previous = {
    game: globalThis.game,
    Hooks: globalThis.Hooks,
    foundry: globalThis.foundry,
  };

  globalThis.game = {
    system: { id: "ordem-paranormal-2e" },
    settings: {
      register: (moduleId, key, config) => registered.set(moduleId + "." + key, config),
      registerMenu: (moduleId, key, config) => menus.set(moduleId + "." + key, config),
      get: (_moduleId, key) => settingsValues[key],
      async set() {},
    },
  };
  globalThis.Hooks = { callAll: (...args) => calls.push(args) };
  globalThis.foundry = {
    applications: {
      api: {
        ApplicationV2: class {},
        HandlebarsApplicationMixin: (Base) => class extends Base {},
      },
    },
  };

  return {
    registered,
    menus,
    calls,
    restore() {
      for (const [key, value] of Object.entries(previous)) {
        if (value === undefined) delete globalThis[key];
        else globalThis[key] = value;
      }
    },
  };
}

test("the settings screen groups every module feature into the three requested tabs", () => {
  const ids = FEATURE_CATEGORIES.flatMap((category) => category.features.map((feature) => feature.id));
  assert.deepEqual(FEATURE_CATEGORIES.map((category) => category.label), [
    "Efeitos Visuais",
    "Efeitos Sonoros",
    "Integrações",
    "Tweaks",
  ]);
  assert.deepEqual(new Set(ids), new Set(Object.keys(FEATURE_SETTINGS)));
  assert.equal(ids.length, Object.keys(FEATURE_SETTINGS).length);
});

test("registers every feature as an individual world setting hidden from the default settings list", () => {
  const mock = installFoundryMocks();
  try {
    registerParanormalTweaksSettings();

    for (const category of FEATURE_CATEGORIES) {
      for (const feature of category.features) {
        const key = FEATURE_SETTINGS[feature.id];
        const setting = mock.registered.get(MODULE_ID + "." + key);
        assert.ok(setting, "missing setting for " + feature.id);
        assert.equal(setting.type, Boolean);
        assert.equal(setting.scope, "world");
        assert.equal(setting.config, false);
        assert.equal(setting.default, feature.default);
      }
    }

    const menu = mock.menus.get(MODULE_ID + ".featureSettings");
    assert.ok(menu);
    assert.equal(menu.restricted, true);
    assert.equal(menu.label, "Configurar funcionalidades");
    assert.equal(typeof menu.type, "function");
  } finally {
    mock.restore();
  }
});

test("feature setting changes notify only the matching feature and its new state", () => {
  const mock = installFoundryMocks();
  try {
    registerParanormalTweaksSettings();

    const featureIds = FEATURE_CATEGORIES.flatMap((category) => category.features.map((feature) => feature.id));
    for (const featureId of featureIds) {
      mock.registered.get(MODULE_ID + "." + FEATURE_SETTINGS[featureId]).onChange(false);
    }

    assert.equal(mock.calls.length, featureIds.length);
    assert.deepEqual(
      mock.calls.map((args) => args.slice(0, 3)),
      featureIds.map((featureId) => [FEATURE_CHANGED_HOOK, featureId, false]),
    );
  } finally {
    mock.restore();
  }
});

test("feature lookup preserves existing defaults and respects each explicit world value", () => {
  const mock = installFoundryMocks({
    settingsValues: {
      blindFallTableRolls: false,
      hideoutDiceFix: true,
      readinessVisualClarity: false,
      deferredCriticalSounds: false,
      op2FormLayout: true,
      resourceBarDrag: false,
      resourceValueAdjustment: false,
      actionSceneOriginalNames: true,
      enableTokenActionHud: false,
      masterControlledDt: true,
      glimpsePoiDescription: false,
    },
  });
  try {
    assert.equal(isFeatureEnabled("blindFallTableRolls"), false);
    assert.equal(isFeatureEnabled("hideoutDiceFix"), true);
    assert.equal(isFeatureEnabled("readinessVisualClarity"), false);
    assert.equal(isFeatureEnabled("deferredCriticalSounds"), false);
    assert.equal(isFeatureEnabled("op2FormLayout"), true);
    assert.equal(isFeatureEnabled("resourceBarDrag"), false);
    assert.equal(isFeatureEnabled("resourceValueAdjustment"), false);
    assert.equal(isFeatureEnabled("actionSceneOriginalNames"), true);
    assert.equal(isFeatureEnabled("tokenActionHud"), false);
    assert.equal(isFeatureEnabled("masterControlledDt"), true);
    assert.equal(isFeatureEnabled("glimpsePoiDescription"), false);
    assert.equal(isFeatureEnabled("unknownFeature"), true);
  } finally {
    mock.restore();
  }
});

test("the settings context exposes the selected tab and current toggle states", () => {
  const mock = installFoundryMocks({ settingsValues: { deferredCriticalSounds: false } });
  try {
    const context = featureSettingsContext("audio");
    assert.equal(context.categories.find((category) => category.id === "audio").active, true);
    assert.equal(context.categories.find((category) => category.id === "visual").active, false);
    assert.equal(
      context.categories.find((category) => category.id === "audio").features[0].enabled,
      false,
    );
  } finally {
    mock.restore();
  }
});

test("condition and State Effect mapping is configured only through mapping windows, not a feature toggle", () => {
  const ids = FEATURE_CATEGORIES.flatMap((category) => category.features.map((feature) => feature.id));
  assert.equal(FEATURE_SETTINGS.conditionStatusSync, undefined);
  assert.equal(ids.includes("conditionStatusSync"), false);
  // Unknown feature IDs are treated as enabled; mapping content determines whether
  // any status can synchronize, so an empty mapping remains a no-op.
  const mock = installFoundryMocks({ settingsValues: {} });
  try {
    assert.equal(isFeatureEnabled("conditionStatusSync"), true);
  } finally {
    mock.restore();
  }
});
