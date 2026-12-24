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
  let renderedResourceTemplate = false;
  let createdChatMessage = null;
  let appliedModeArgumentCount = null;
  let legacyRollModeReads = 0;
  let investigationRenderCount = 0;
  let investigationTab = null;
  let dialogPromptConfig = null;
  const investigationApp = {
    render() {
      investigationRenderCount += 1;
      return this;
    },
    changeTab(tab, group) {
      investigationTab = { tab, group };
    },
  };

  globalThis.foundry = {
    applications: {
      api: {
        DialogV2: {
          async prompt(config) {
            dialogPromptConfig = config;
            return { dado: "d8", rotulo: "Plano" };
          },
        },
      },
      ux: {
        TextEditor: {
          implementation: {
            async enrichHTML(content) {
              return "<p>" + content + "</p>";
            },
          },
        },
      },
      handlebars: {
        async renderTemplate(path, data) {
          assert.equal(path, "systems/ordem-paranormal-2e/templates/chat/recurso.hbs");
          assert.equal(data.itemNome, "Lanterna");
          renderedResourceTemplate = true;
          return '<div class="op2-card__acoes" data-op2-gm></div>';
        },
      },
    },
  };
  globalThis.ChatMessage = {
    applyMode(data) {
      appliedModeArgumentCount = arguments.length;
      return data;
    },
    getSpeaker() {
      return {};
    },
    async create(data) {
      createdChatMessage = data;
      return data;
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
    modules: new Map([
      ["paranormal-tweaks", { id: "paranormal-tweaks" }],
      ["token-action-hud-core", { id: "token-action-hud-core", active: true }],
    ]),
    i18n: {
      localize: (_key) => _key,
      format: (key, values) => `${key} ${values.ator} ${values.item}`,
    },
    settings: { get: (namespace, key) => {
      if (namespace === "paranormal-tweaks" && key === "enableTokenActionHud") return hudEnabled;
      if (namespace === "core" && key === "rollMode") legacyRollModeReads += 1;
      if (key === "modo") return "moderno";
      return false;
    } },
    user: { id: "user-1", isGM: false },
    op2: {
      rolarTeste() {},
      usarHabilidadeOuItem() {},
      atacar() {},
      acoesInvestigacao() {
        investigationApp.render();
        return investigationApp;
      },
    },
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
    assert.deepEqual(general.groups.map((entry) => entry.id), [
      "attributes", "skills", "tests", "conditions", "utilities",
    ]);
    assert.equal(general.groups.find((entry) => entry.id === "utilities").nestId, "general_utilities");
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
        estado: { pavor: "", bonus: [] },
      },
      items: [{ id: "item-1", type: "equipamento", name: "Lanterna" }],
      async update(changes) {
        this.updated = changes;
      },
    };
    actionHandler.actor = actor;
    await actionHandler.buildSystemActions();
    assert.ok(actionHandler.built.some((entry) => entry.group.id === "attributes"));
    assert.ok(actionHandler.built.some((entry) => entry.group.id === "skills"));
    assert.ok(actionHandler.built.some((entry) => entry.group.id === "equipment"));
    assert.ok(actionHandler.built.some((entry) => entry.group.id === "combat-general"));
    const utilities = actionHandler.built.find((entry) => entry.group.id === "utilities");
    assert.ok(utilities);
    assert.deepEqual(utilities.actions.map((entry) => entry.system.kind), ["store-bonus-die"]);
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
    const renderChatMessageHook = persistentHooks.get("renderChatMessageHTML")?.[0];
    assert.equal(typeof renderChatMessageHook, "function");

    // Foundry v13+ supplies a plain HTMLElement, not a jQuery collection.
    const attachedListeners = [];
    const resourceButton = {
      hidden: true,
      disabled: false,
      textContent: "Usar",
      addEventListener(type, callback) {
        attachedListeners.push({ type, callback });
      },
      remove() {
        this.removed = true;
      },
    };
    const htmlElement = {
      querySelector(selector) {
        assert.equal(selector, "[data-pt-use-resource]");
        return resourceButton;
      },
    };
    renderChatMessageHook({
      author: { id: "user-1" },
      flags: {
        "paranormal-tweaks": {
          tokenActionHudResource: true,
          actorUuid: "Actor.actor-1",
        },
      },
    }, htmlElement);
    assert.equal(resourceButton.hidden, false);
    assert.equal(attachedListeners.some((listener) => listener.type === "click"), true);

    // Exercise resource-card creation: the V14+ APIs must be used without
    // touching the deprecated global renderTemplate or the legacy rollMode key.
    const resourceItem = {
      id: "item-1",
      type: "equipamento",
      name: "Lanterna",
      system: { descricao: "Uma lanterna." },
    };
    const resourceItems = [resourceItem];
    resourceItems.get = (id) => resourceItems.find((item) => item.id === id);
    const resourceActor = {
      ...actor,
      id: "actor-1",
      uuid: "Actor.actor-1",
      name: "Personagem de teste",
      items: resourceItems,
    };
    const resourceRollHandler = manager.getRollHandler("core");
    resourceRollHandler.actor = resourceActor;
    resourceRollHandler.action = { system: { kind: "chat-item", itemId: "item-1" } };
    await resourceRollHandler.handleActionClick({}, {});
    assert.equal(renderedResourceTemplate, true);
    assert.equal(createdChatMessage.flags["paranormal-tweaks"].tokenActionHudResource, true);
    assert.equal(appliedModeArgumentCount, 1);
    assert.equal(legacyRollModeReads, 0);

    // The system API itself opens and renders this ApplicationV2. The adapter
    // should select the tab without issuing a second render.
    const investigationRollHandler = manager.getRollHandler("core");
    investigationRollHandler.actor = actor;
    investigationRollHandler.action = { system: { kind: "open-access-challenges" } };
    await investigationRollHandler.handleActionClick({}, {});
    assert.equal(investigationRenderCount, 1);
    assert.deepEqual(investigationTab, { tab: "desafios", group: "principal" });

    const storeDieHandler = manager.getRollHandler("core");
    storeDieHandler.actor = actor;
    storeDieHandler.action = { system: { kind: "store-bonus-die" } };
    await storeDieHandler.handleActionClick({}, {});
    assert.equal(dialogPromptConfig.window.title, "Guardar Dado");
    assert.match(dialogPromptConfig.content, /d4[\s\S]*d6[\s\S]*d8[\s\S]*d10[\s\S]*d12/);
    assert.deepEqual(actor.updated, {
      "system.estado.bonus": [{ dado: "d8", rotulo: "Plano" }],
    });

    hudEnabled = false;
    const disabledHandler = manager.getActionHandler();
    disabledHandler.actor = actor;
    await disabledHandler.buildSystemActions();
    assert.equal(disabledHandler.built, undefined);
  } finally {
    delete globalThis.Hooks;
    delete globalThis.game;
    delete globalThis.CONFIG;
    delete globalThis.foundry;
    delete globalThis.ChatMessage;
  }
});
