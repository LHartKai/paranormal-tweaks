import test from "node:test";
import assert from "node:assert/strict";

test("Token Action HUD adapter registers through the Core public hook", async () => {
  const onceHooks = new Map();
  const calls = [];
  const persistentHooks = new Map();
  globalThis.Hooks = {
    on(name, callback) {
      const callbacks = persistentHooks.get(name) ?? [];
      callbacks.push(callback);
      persistentHooks.set(name, callbacks);
    },
    once(name, callback) {
      const callbacks = onceHooks.get(name) ?? [];
      callbacks.push(callback);
      onceHooks.set(name, callbacks);
    },
    call(name, ...args) {
      calls.push({ name, args });
      return true;
    },
  };

  let hudEnabled = true;
  const prompts = [];
  class BaseSystemManager {}
  class BaseActionHandler {
    addActions(actions, group) {
      this.built ??= [];
      this.built.push({ actions, group });
    }
  }
  class BaseRollHandler {}
  globalThis.game = {
    system: { id: "ordem-paranormal-2e" },
    modules: new Map([["paranormal-tweaks", { id: "paranormal-tweaks" }]]),
    i18n: { localize: (_key) => _key },
    settings: { get: (namespace, key) => {
      if (namespace === "paranormal-tweaks" && key === "enableTokenActionHud") return hudEnabled;
      if (key === "modo") return "moderno";
      return false;
    } },
    op2: { rolarTeste() {}, usarHabilidadeOuItem() {}, atacar() {} },
  };
  globalThis.CONFIG = { OP2: { PERICIAS: { atletismo: { atributo: "fisico" } } } };
  globalThis.foundry = {
    applications: {
      api: {
        DialogV2: {
          prompt: async (options) => {
            prompts.push(options);
            return { dado: "d8", rotulo: "Furtividade 5" };
          },
        },
      },
    },
    utils: {
      escapeHTML: (value) => String(value).replaceAll("&", "&amp;").replaceAll('"', "&quot;"),
    },
  };

  try {
    const { registerTokenActionHud } = await import(
      `../scripts/tweaks/token-action-hud.mjs?registration-test=${Date.now()}`
    );
    registerTokenActionHud();
    for (const callback of onceHooks.get("init") ?? []) callback();

    const registerCore = onceHooks.get("tokenActionHudCoreApiReady")?.[0];
    assert.equal(typeof registerCore, "function");
    const coreModule = {
      api: {
        SystemManager: BaseSystemManager,
        ActionHandler: BaseActionHandler,
        RollHandler: BaseRollHandler,
      },
    };
    registerCore(coreModule);

    const module = game.modules.get("paranormal-tweaks");
    assert.equal(module.api.requiredCoreModuleVersion, "2.1");
    assert.equal(typeof module.api.SystemManager, "function");
    assert.equal(calls[0].name, "tokenActionHudSystemReady");

    const manager = new module.api.SystemManager();
    const defaults = await manager.registerDefaults();
    assert.deepEqual(defaults.layout.map((entry) => entry.id), [
      "general",
      "abilities",
      "inventory",
      "investigation",
      "combat",
      "stealth",
      "chase",
      "access-challenges",
      "relationships",
    ]);
    const general = defaults.layout.find((entry) => entry.id === "general");
    assert.ok(general.groups.some((entry) => entry.id === "utilities" && entry.name === "Utilidades"));
    const investigation = defaults.layout.find((entry) => entry.id === "investigation");
    assert.equal(investigation.groups.length, 1);
    assert.equal(investigation.groups[0].id, "investigation-actions");
    const accessChallenges = defaults.layout.find((entry) => entry.id === "access-challenges");
    assert.equal(accessChallenges.name, "Desafios de Acesso");
    assert.equal(accessChallenges.groups.length, 1);
    assert.equal(manager.getAvailableRollHandlers().core, "Ordem Paranormal 2");
    const actionHandler = manager.getActionHandler();
    assert.ok(actionHandler instanceof BaseActionHandler);
    const actor = {
      type: "personagem",
      system: {
        atributos: { fisico: {} },
        pericias: { atletismo: {} },
        aptidoes: {},
        estado: { bonus: [] },
      },
      items: [{ id: "item-1", type: "equipamento", name: "Lanterna" }],
      update: async function(changes) {
        this.system.estado.bonus = changes["system.estado.bonus"];
      },
    };
    actionHandler.actor = actor;
    await actionHandler.buildSystemActions();
    assert.ok(actionHandler.built.some((entry) => entry.group.id === "attributes"));
    assert.ok(actionHandler.built.some((entry) => entry.group.id === "skills"));
    assert.ok(actionHandler.built.some((entry) => entry.group.id === "equipment"));
    assert.ok(actionHandler.built.some((entry) => entry.group.id === "combat-general"));
    const utilityActions = actionHandler.built.find((entry) => entry.group.id === "utilities");
    assert.ok(utilityActions);
    assert.deepEqual(utilityActions.actions.map((entry) => entry.system.kind), ["store-die"]);
    assert.equal(actionHandler.built.some((entry) => entry.group.id === "abilities-use"), false);
    assert.equal(actionHandler.built.some((entry) => entry.group.id === "inventory-use"), false);
    assert.equal(actionHandler.built.some((entry) => entry.group.id === "investigation-use"), false);
    const investigationActions = actionHandler.built.find((entry) => entry.group.id === "investigation-actions");
    assert.ok(investigationActions);
    assert.deepEqual(
      investigationActions.actions.map((action) => action.system.kind),
      ["investigation-help", "investigation-recap", "investigation-share"],
    );
    assert.ok(manager.getRollHandler("core") instanceof BaseRollHandler);

    const rollHandler = manager.getRollHandler("core");
    rollHandler.actor = actor;
    rollHandler.action = { system: { kind: "store-die" } };
    await rollHandler.handleActionClick();
    assert.deepEqual(actor.system.estado.bonus, [{ dado: "d8", rotulo: "Furtividade 5" }]);
    assert.equal(prompts.length, 1);
    assert.match(prompts[0].content, /<select name="dado">/);
    assert.match(prompts[0].content, /placeholder="Rótulo"/);
    assert.equal(persistentHooks.get("renderChatMessageHTML")?.length, 1);

    hudEnabled = false;
    const disabledHandler = manager.getActionHandler();
    disabledHandler.actor = actor;
    await disabledHandler.buildSystemActions();
    assert.equal(disabledHandler.built, undefined);

    const disabledRollHandler = manager.getRollHandler("core");
    disabledRollHandler.actor = actor;
    disabledRollHandler.action = { system: { kind: "store-die" } };
    await disabledRollHandler.handleActionClick();
    assert.equal(prompts.length, 1, "the Action HUD feature must block the Guardar Dado handler");
  } finally {
    delete globalThis.Hooks;
    delete globalThis.game;
    delete globalThis.CONFIG;
    delete globalThis.foundry;
  }
});
