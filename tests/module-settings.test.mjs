import test from "node:test";
import assert from "node:assert/strict";
import {
  FEATURE_CATEGORIES,
  FEATURE_CHANGED_HOOK,
  FEATURE_SETTINGS,
  featureSettingsContext,
  areFeatureDependenciesActive,
  isFeatureAvailable,
  isFeatureSettingEnabled,
  isFeatureEnabled,
  registerParanormalTweaksSettings,
} from "../scripts/tweaks/module-settings.mjs";

const MODULE_ID = "paranormal-tweaks";

function installFoundryMocks({
  settingsValues = {},
  activeModules = ["dice-so-nice", "token-action-hud-core", "glimpse-map-notes", "sephrals-roll-requests"],
  inactiveModules = [],
} = {}) {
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
    modules: {
      get: (id) => activeModules.includes(id)
        ? { active: true }
        : inactiveModules.includes(id) ? { active: false } : undefined,
    },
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

test("the settings screen groups every module feature into four requested tabs", () => {
  const ids = FEATURE_CATEGORIES.flatMap((category) => category.features.flatMap((feature) => [feature.id, ...(feature.children ?? []).map((child) => child.id)]));
  assert.deepEqual(FEATURE_CATEGORIES.map((category) => category.label), [
    "Efeitos Visuais",
    "Efeitos Sonoros",
    "Integrações",
    "Tweaks",
  ]);
  assert.deepEqual(new Set(ids), new Set(Object.keys(FEATURE_SETTINGS)));
  assert.equal(ids.length, Object.keys(FEATURE_SETTINGS).length);
});

test("optional integration settings stay hidden when the module is not installed", () => {
  const mock = installFoundryMocks({ activeModules: [] });
  try {
    assert.equal(isFeatureAvailable("tokenActionHud"), false);
    assert.equal(isFeatureAvailable("glimpsePoiDescription"), false);
    assert.equal(isFeatureAvailable("sephralsRollRequests"), false);
    assert.equal(isFeatureAvailable("sephralsRollRequestsTheme"), false);
    assert.equal(isFeatureAvailable("blindFallTableRolls"), true);
    assert.equal(isFeatureAvailable("blindFallTableResultBlind"), true);
    assert.equal(isFeatureAvailable("readinessVisualClarity"), true);
    assert.equal(isFeatureAvailable("hideoutDiceFix"), false);
    assert.equal(isFeatureEnabled("tokenActionHud"), false);
    assert.equal(isFeatureEnabled("glimpsePoiDescription"), false);
    assert.equal(isFeatureEnabled("sephralsRollRequests"), false);
    assert.equal(isFeatureEnabled("sephralsRollRequestsTheme"), false);
    assert.equal(isFeatureEnabled("blindFallTableRolls"), true);
    assert.equal(isFeatureSettingEnabled("blindFallTableResultBlind"), false);
    assert.equal(isFeatureEnabled("blindFallTableResultBlind"), false);

    const context = featureSettingsContext("integrations");
    assert.deepEqual(context.categories.map((category) => category.id), ["visual", "tweaks"]);
    const visual = context.categories.find((category) => category.id === "visual");
    assert.equal(visual.features.find((feature) => feature.id === "blindFallTableRolls").name, "Blind Roll (sem Ghost Dice)");
    assert.equal(visual.features.find((feature) => feature.id === "blindFallTableRolls").children[0].id, "blindFallTableResultBlind");
    assert.equal(visual.features.find((feature) => feature.id === "blindFallTableRolls").children[0].disabled, false);
    assert.equal(visual.features.some((feature) => feature.id === "hideoutDiceFix"), false);
    assert.equal(visual.features.some((feature) => feature.id === "readinessVisualClarity"), true);
    assert.equal(context.categories[0].active, true);
  } finally {
    mock.restore();
  }
});

test("installed-but-inactive optional modules expose settings without activating the integration", () => {
  const mock = installFoundryMocks({
    activeModules: [],
    inactiveModules: ["glimpse-map-notes", "sephrals-roll-requests"],
  });
  try {
    assert.equal(isFeatureAvailable("glimpsePoiDescription"), true);
    assert.equal(areFeatureDependenciesActive("glimpsePoiDescription"), false);
    assert.equal(isFeatureEnabled("glimpsePoiDescription"), false);
    assert.equal(isFeatureSettingEnabled("glimpsePoiDescription"), true);
    assert.equal(isFeatureAvailable("sephralsRollRequests"), true);
    assert.equal(areFeatureDependenciesActive("sephralsRollRequests"), false);
    assert.equal(isFeatureEnabled("sephralsRollRequests"), false);
    assert.equal(isFeatureSettingEnabled("sephralsRollRequests"), true);
    assert.equal(isFeatureAvailable("sephralsRollRequestsTheme"), true);
    assert.equal(areFeatureDependenciesActive("sephralsRollRequestsTheme"), false);
    assert.equal(isFeatureEnabled("sephralsRollRequestsTheme"), false);
    assert.equal(isFeatureSettingEnabled("sephralsRollRequestsTheme"), true);

    const context = featureSettingsContext("integrations");
    const integrations = context.categories.find((category) => category.id === "integrations");
    assert.deepEqual(integrations.features.map((feature) => feature.id), ["glimpsePoiDescription", "sephralsRollRequests", "sephralsRollRequestsTheme"]);
    assert.equal(integrations.features[0].enabled, true, "keep the saved switch selected while Glimpse is inactive");
    assert.match(integrations.features[0].hint, /ative: Glimpse: Map Note Preview/);
    const rollRequests = integrations.features.find((feature) => feature.id === "sephralsRollRequests");
    assert.ok(rollRequests);
    assert.equal(rollRequests.enabled, true);
    assert.match(rollRequests.hint, /ative: Sephral's Roll Requests/);
    const rollTheme = integrations.features.find((feature) => feature.id === "sephralsRollRequestsTheme");
    assert.ok(rollTheme);
    assert.equal(rollTheme.enabled, true);
    assert.match(rollTheme.hint, /modo Moderno ou Vigília/);
  } finally {
    mock.restore();
  }
});

test("each optional integration becomes available independently when its own module is active", () => {
  const mock = installFoundryMocks({ activeModules: ["glimpse-map-notes"] });
  try {
    assert.equal(isFeatureAvailable("glimpsePoiDescription"), true);
    assert.equal(isFeatureAvailable("sephralsRollRequestsTheme"), false);
    assert.equal(isFeatureAvailable("tokenActionHud"), false);
    assert.equal(isFeatureAvailable("deferredCriticalSounds"), false);
    const context = featureSettingsContext("integrations");
    const integrations = context.categories.find((category) => category.id === "integrations");
    assert.deepEqual(integrations.features.map((feature) => feature.id), ["glimpsePoiDescription"]);
  } finally {
    mock.restore();
  }
});

test("registers every feature as an individual world setting hidden from the default settings list", () => {
  const mock = installFoundryMocks();
  try {
    registerParanormalTweaksSettings();

    for (const category of FEATURE_CATEGORIES) {
      for (const parentFeature of category.features) {
        for (const feature of [parentFeature, ...(parentFeature.children ?? [])]) {
        const key = FEATURE_SETTINGS[feature.id];
        const setting = mock.registered.get(MODULE_ID + "." + key);
        assert.ok(setting, "missing setting for " + feature.id);
        assert.equal(setting.type, Boolean);
        assert.equal(setting.scope, "world");
        assert.equal(setting.config, false);
        assert.equal(setting.default, feature.default);
        }
      }
    }

    const blindResult = mock.registered.get(MODULE_ID + ".blindFallTableResultBlind");
    assert.ok(blindResult);
    assert.equal(blindResult.default, false, "the nested Blind Roll option is opt-in");

    const unifiedChat = mock.registered.get(MODULE_ID + ".unifiedChatAesthetics");
    assert.ok(unifiedChat);
    assert.equal(unifiedChat.default, true, "chat unification is enabled for new worlds by default");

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

    const featureIds = FEATURE_CATEGORIES.flatMap((category) => category.features.flatMap((feature) => [feature.id, ...(feature.children ?? []).map((child) => child.id)]));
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
      blindFallTableResultBlind: true,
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
      sephralsRollRequests: false,
      sephralsRollRequestsTheme: false,
      unifiedChatAesthetics: false,
    },
  });
  try {
    assert.equal(isFeatureEnabled("blindFallTableRolls"), false);
    assert.equal(isFeatureSettingEnabled("blindFallTableResultBlind"), true);
    assert.equal(isFeatureEnabled("blindFallTableResultBlind"), false,
      "the child option cannot operate while its Blind Roll parent is disabled");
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
    assert.equal(isFeatureEnabled("sephralsRollRequests"), false);
    assert.equal(isFeatureEnabled("sephralsRollRequestsTheme"), false);
    assert.equal(isFeatureEnabled("unifiedChatAesthetics"), false);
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
    const visual = context.categories.find((category) => category.id === "visual");
    const unified = visual.features.find((feature) => feature.id === "unifiedChatAesthetics");
    assert.ok(unified);
    assert.equal(unified.enabled, true);
    assert.match(unified.hint, /todas as mensagens do chat/);
  } finally {
    mock.restore();
  }
});

test("Blind Roll child option inherits the parent state and keeps its own saved value", () => {
  const mock = installFoundryMocks({
    settingsValues: {
      blindFallTableRolls: true,
      blindFallTableResultBlind: true,
    },
  });
  try {
    assert.equal(isFeatureEnabled("blindFallTableResultBlind"), true);
    const context = featureSettingsContext("visual");
    const parent = context.categories.find((category) => category.id === "visual")
      .features.find((feature) => feature.id === "blindFallTableRolls");
    assert.equal(parent.children[0].enabled, true);
    assert.equal(parent.children[0].disabled, false);
  } finally {
    mock.restore();
  }

  const disabledParent = installFoundryMocks({
    settingsValues: {
      blindFallTableRolls: false,
      blindFallTableResultBlind: true,
    },
  });
  try {
    assert.equal(isFeatureEnabled("blindFallTableResultBlind"), false);
    const context = featureSettingsContext("visual");
    const parent = context.categories.find((category) => category.id === "visual")
      .features.find((feature) => feature.id === "blindFallTableRolls");
    assert.equal(parent.children[0].enabled, true,
      "turning off the parent should preserve the child's saved preference");
    assert.equal(parent.children[0].disabled, true,
      "the child input is disabled while the parent is off");
  } finally {
    disabledParent.restore();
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
