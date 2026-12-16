import test from "node:test";
import assert from "node:assert/strict";

const SYSTEM_ID = "ordem-paranormal-2e";
const HIDEOUT_LABEL = "Teste de esconderijo";

test("Foundry hook skips only the duplicate animation on a hideout Vigília card", async () => {
  const onceHooks = new Map();
  const eventHooks = new Map();

  globalThis.Hooks = {
    once(name, callback) {
      const callbacks = onceHooks.get(name) ?? [];
      callbacks.push(callback);
      onceHooks.set(name, callbacks);
    },
    on(name, callback) {
      eventHooks.set(name, callback);
    },
  };

  class MockApplicationV2 {}
  globalThis.foundry = {
    applications: {
      api: {
        ApplicationV2: MockApplicationV2,
        HandlebarsApplicationMixin: (Base) => class extends Base {},
      },
    },
  };
  globalThis.CONFIG = { statusEffects: {} };
  globalThis.ui = { notifications: { info() {} } };
  globalThis.game = {
    system: { id: SYSTEM_ID },
    modules: { get: (id) => (id === "dice-so-nice" ? { active: true } : undefined) },
    settings: {
      register() {},
      registerMenu() {},
      get: () => ({}),
      async set() {},
    },
    op2: { vigilia: { testeDeEsconderijo() {} } },
    i18n: {
      lang: "pt-BR",
      translations: { OP2: { Condicao: { caido: "Caído" } } },
      localize: (key) => (key === "OP2.Furtividade.Teste" ? HIDEOUT_LABEL : key),
    },
    user: { id: "user-1", isGM: true },
    actors: [],
  };

  try {
    await import(`../scripts/main.js?hook-test=${Date.now()}`);
    for (const callback of onceHooks.get("init") ?? []) callback();
    for (const callback of onceHooks.get("ready") ?? []) callback();

    const beforeCreate = eventHooks.get("preCreateChatMessage");
    assert.equal(typeof beforeCreate, "function");
    assert.equal(typeof eventHooks.get("updateActor"), "function");
    assert.equal(typeof eventHooks.get("createActiveEffect"), "function");
    assert.equal(typeof eventHooks.get("updateActiveEffect"), "function");
    assert.equal(typeof eventHooks.get("deleteActiveEffect"), "function");

    const makeMessage = (type, label) => ({
      flags: { [SYSTEM_ID]: { tipo: type } },
      rolls: [{ options: { rotulo: label } }],
      updateSource(changes) {
        this.flags = { ...this.flags, ...changes.flags };
      },
    });

    const target = makeMessage("vigilia", HIDEOUT_LABEL);
    beforeCreate(target, { flags: target.flags, rolls: target.rolls }, {}, "user-1");
    assert.equal(target.flags["dice-so-nice"]?.skip, true);

    const unrelatedVigiliaRoll = makeMessage("vigilia", "Esconder-se");
    beforeCreate(
      unrelatedVigiliaRoll,
      { flags: unrelatedVigiliaRoll.flags, rolls: unrelatedVigiliaRoll.rolls },
      {},
      "user-1",
    );
    assert.equal(unrelatedVigiliaRoll.flags["dice-so-nice"], undefined);

    const unrelatedCard = makeMessage("teste", HIDEOUT_LABEL);
    beforeCreate(unrelatedCard, { flags: unrelatedCard.flags, rolls: unrelatedCard.rolls }, {}, "user-1");
    assert.equal(unrelatedCard.flags["dice-so-nice"], undefined);
  } finally {
    delete globalThis.Hooks;
    delete globalThis.game;
    delete globalThis.foundry;
    delete globalThis.CONFIG;
    delete globalThis.ui;
  }
});
