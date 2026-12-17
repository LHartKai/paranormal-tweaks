import test from "node:test";
import assert from "node:assert/strict";

test("Token Action HUD adapter registers through the Core public hook", async () => {
  const onceHooks = new Map();
  const calls = [];
  globalThis.Hooks = {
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
    settings: { get: (_system, key) => key === "modo" ? "moderno" : false },
    op2: { rolarTeste() {}, usarHabilidadeOuItem() {}, atacar() {} },
  };
  globalThis.CONFIG = { OP2: { PERICIAS: { atletismo: { atributo: "fisico" } } } };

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
    assert.ok(defaults.layout.some((entry) => entry.id === "general"));
    assert.ok(defaults.layout.some((entry) => entry.id === "abilities"));
    assert.ok(defaults.layout.some((entry) => entry.id === "relationships"));
    assert.ok(defaults.layout.some((entry) => entry.id === "combat"));
    assert.equal(manager.getAvailableRollHandlers().core, "Ordem Paranormal 2");
    const actionHandler = manager.getActionHandler();
    assert.ok(actionHandler instanceof BaseActionHandler);
    const actor = {
      type: "personagem",
      system: {
        atributos: { fisico: {} },
        pericias: { atletismo: {} },
        aptidoes: {},
      },
      items: [{ id: "item-1", type: "equipamento", name: "Lanterna" }],
    };
    actionHandler.actor = actor;
    await actionHandler.buildSystemActions();
    assert.ok(actionHandler.built.some((entry) => entry.group.id === "attributes"));
    assert.ok(actionHandler.built.some((entry) => entry.group.id === "skills"));
    assert.ok(actionHandler.built.some((entry) => entry.group.id === "equipment"));
    assert.ok(actionHandler.built.some((entry) => entry.group.id === "combat-general"));
    assert.ok(manager.getRollHandler("core") instanceof BaseRollHandler);
  } finally {
    delete globalThis.Hooks;
    delete globalThis.game;
    delete globalThis.CONFIG;
  }
});
