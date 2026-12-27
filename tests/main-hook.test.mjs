import test from "node:test";
import assert from "node:assert/strict";

const SYSTEM_ID = "ordem-paranormal-2e";
const HIDEOUT_LABEL = "Teste de esconderijo";

test("Foundry hooks preserve hideout and Blind Roll features while registering modular controls", async () => {
  const onceHooks = new Map();
  const eventHooks = new Map();
  const registeredSettings = new Map();
  const settingValues = new Map();

  globalThis.Hooks = {
    once(name, callback) {
      const callbacks = onceHooks.get(name) ?? [];
      callbacks.push(callback);
      onceHooks.set(name, callbacks);
    },
    on(name, callback) {
      const callbacks = eventHooks.get(name) ?? [];
      callbacks.push(callback);
      eventHooks.set(name, callbacks);
    },
    callAll() {},
  };

  class MockApplicationV2 {}
  class MockFormApplication {
    static get defaultOptions() {
      return { classes: ["application"] };
    }
    activateListeners() {}
  }
  class MockOP2Roll {
    static paraComponentes(_components, options) {
      return { options: { ...options } };
    }

    async rerrolarDado() {
      return this;
    }
  }
  const mockRollClass = MockOP2Roll;
  class MockChatMessage {
    static async create(data) { return data; }
  }

  globalThis.ChatMessage = MockChatMessage;
  globalThis.foundry = {
    applications: {
      api: {
        ApplicationV2: MockApplicationV2,
        HandlebarsApplicationMixin: (Base) => class extends Base {},
      },
    },
    appv1: { api: { FormApplication: MockFormApplication } },
  };
  globalThis.CONFIG = { statusEffects: {} };
  globalThis.ui = { notifications: { info() {}, error() {} } };
  globalThis.game = {
    system: { id: SYSTEM_ID },
    modules: { get: (id) => (["dice-so-nice", "token-action-hud-core", "glimpse-map-notes", "sephrals-roll-requests"].includes(id) ? { active: true, version: "6.4.5" } : undefined) },
    settings: {
      register: (moduleId, key, config) => {
        registeredSettings.set(moduleId + "." + key, config);
        settingValues.set(key, config.default);
      },
      registerMenu() {},
      get: (_moduleId, key) => settingValues.get(key),
      async set(_moduleId, key, value) {
        settingValues.set(key, value);
      },
    },
    op2: {
      OP2Roll: mockRollClass,
      vigilia: { testeDeEsconderijo() {} },
    },
    i18n: {
      lang: "pt-BR",
      translations: { OP2: { Condicao: { caido: "Caído" } } },
      localize: (key) => (key === "OP2.Furtividade.Teste" ? HIDEOUT_LABEL : key),
    },
    user: { id: "user-1", isGM: true },
    users: [{ id: "user-1", isGM: true }],
    actors: [],
    dice3d: { showForRoll() {} },
  };

  try {
    await import(`../scripts/main.js?hook-test=${Date.now()}`);
    for (const callback of onceHooks.get("init") ?? []) callback();
    for (const callback of onceHooks.get("ready") ?? []) await callback();

    assert.equal(registeredSettings.has("paranormal-tweaks.masterControlledDt"), true);
    assert.equal(registeredSettings.has("paranormal-tweaks.enableTokenActionHud"), true);
    assert.equal(registeredSettings.has("paranormal-tweaks.hideoutDiceFix"), true);
    assert.equal(registeredSettings.has("paranormal-tweaks.op2InjuryTraumaDiceTiming"), true);
    assert.equal(registeredSettings.has("paranormal-tweaks.readinessVisualClarity"), true);
    assert.equal(registeredSettings.has("paranormal-tweaks.resourceValueAdjustment"), true);
    assert.equal(registeredSettings.has("paranormal-tweaks.glimpsePoiDescription"), true);
    assert.equal(registeredSettings.has("paranormal-tweaks.sephralsRollRequests"), true);
    assert.equal(registeredSettings.has("paranormal-tweaks.sephralsRollRequestsTheme"), true);
    assert.equal(registeredSettings.has("paranormal-tweaks.unifiedChatAesthetics"), true);
    assert.equal(eventHooks.has("getSceneControlButtons"), true);
    assert.ok((eventHooks.get("renderChatMessageHTML") ?? []).length >= 3,
      "SRR decoration, chat ordering, and unified chat aesthetics register on the supported chat hook");
    assert.equal(typeof eventHooks.get("getActorContextOptions")?.[0], "function");
    assert.equal(typeof eventHooks.get("renderTokenHUD")?.at(-1), "function");
    assert.equal(typeof eventHooks.get("createChatMessage")?.at(-1), "function");
    assert.equal(MockChatMessage[Symbol.for("paranormal-tweaks.op2-injury-trauma-dice-timing")], true);
    assert.equal(typeof eventHooks.get("renderChatLog")?.at(-1), "function");
    assert.equal(mockRollClass.prototype[Symbol.for("paranormal-tweaks.readiness-visual-clarity")], true);
    assert.equal(mockRollClass[Symbol.for("paranormal-tweaks.op2-attribute-roll-card-label")], true);
    assert.equal(registeredSettings.has("paranormal-tweaks.conditionStatusSync"), false);
    assert.equal(registeredSettings.has("paranormal-tweaks.conditionStatusMapping"), true);
    assert.equal(registeredSettings.has("paranormal-tweaks.stateStatusMapping"), true);
    assert.equal(typeof onceHooks.get("tokenActionHudCoreApiReady")?.[0], "function");
    assert.equal(typeof eventHooks.get("glimpseReady")?.[0], "function");
    assert.equal(typeof eventHooks.get("updateItem")?.[0], "function");

    const beforeCreateHooks = eventHooks.get("preCreateChatMessage") ?? [];
    assert.equal(beforeCreateHooks.length, 3);
    assert.equal(typeof eventHooks.get("updateActor")?.[0], "function");
    assert.equal(typeof eventHooks.get("createActiveEffect")?.[0], "function");
    assert.equal(typeof eventHooks.get("updateActiveEffect")?.[0], "function");
    assert.equal(typeof eventHooks.get("deleteActiveEffect")?.[0], "function");
    assert.equal(typeof eventHooks.get("preCreateActor")?.[0], "function");
    assert.equal(typeof eventHooks.get("preCreateToken")?.[0], "function");
    assert.equal(typeof eventHooks.get("renderActorSheetV2")?.[0], "function");
    assert.equal(typeof eventHooks.get("closeApplicationV1")?.[0], "function");
    assert.equal(typeof eventHooks.get("closeApplicationV2")?.[0], "function");

    const makeMessage = (type, label) => ({
      flags: { [SYSTEM_ID]: { tipo: type } },
      rolls: [{ options: { rotulo: label } }],
      updateSource(changes) {
        this.flags = { ...this.flags, ...changes.flags };
      },
    });

    const target = makeMessage("vigilia", HIDEOUT_LABEL);
    for (const callback of beforeCreateHooks) {
      callback(target, { flags: target.flags, rolls: target.rolls }, {}, "user-1");
    }
    assert.equal(target.flags["dice-so-nice"]?.skip, true);

    settingValues.set("hideoutDiceFix", false);
    const disabledFixTarget = makeMessage("vigilia", HIDEOUT_LABEL);
    for (const callback of beforeCreateHooks) {
      callback(disabledFixTarget, { flags: disabledFixTarget.flags, rolls: disabledFixTarget.rolls }, {}, "user-1");
    }
    assert.equal(disabledFixTarget.flags["dice-so-nice"], undefined);

    const unrelatedVigiliaRoll = makeMessage("vigilia", "Esconder-se");
    for (const callback of beforeCreateHooks) {
      callback(
        unrelatedVigiliaRoll,
        { flags: unrelatedVigiliaRoll.flags, rolls: unrelatedVigiliaRoll.rolls },
        {},
        "user-1",
      );
    }
    assert.equal(unrelatedVigiliaRoll.flags["dice-so-nice"], undefined);

    const unrelatedCard = makeMessage("teste", HIDEOUT_LABEL);
    for (const callback of beforeCreateHooks) {
      callback(unrelatedCard, { flags: unrelatedCard.flags, rolls: unrelatedCard.rolls }, {}, "user-1");
    }
    assert.equal(unrelatedCard.flags["dice-so-nice"], undefined);
  } finally {
    delete globalThis.Hooks;
    delete globalThis.game;
    delete globalThis.ChatMessage;
    delete globalThis.foundry;
    delete globalThis.CONFIG;
    delete globalThis.ui;
  }
});
