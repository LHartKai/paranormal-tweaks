import test from "node:test";
import assert from "node:assert/strict";

const SYSTEM_ID = "ordem-paranormal-2e";
const MODULE_ID = "paranormal-tweaks";

test("Assign Status Effects starts Pavor at d6 and applies/removes linked injury and trauma markers", async () => {
  const onceHooks = new Map();
  const eventHooks = new Map();
  const registeredSettings = new Map();
  const settings = {
    conditionStatusMapping: { caido: "prone" },
    stateStatusMapping: {
      pavor: "frightened",
      "lesao:laceracao": "scarred",
      "trauma:estresse": "shaken",
    },
  };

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
  };
  globalThis.foundry = {
    applications: {
      api: {
        ApplicationV2: class {},
        HandlebarsApplicationMixin: (Base) => class extends Base {},
      },
    },
  };
  globalThis.CONFIG = {
    statusEffects: {
      prone: {},
      frightened: {},
      scarred: {},
      shaken: {},
    },
  };
  globalThis.ui = { notifications: { info() {} } };

  const actor = {
    uuid: "Actor.test",
    documentName: "Actor",
    type: "personagem",
    system: {
      estado: {
        condicoes: [],
        pavor: "",
        lesoes: ["semMao"],
        traumas: [],
      },
    },
    effects: [],
    async update(changes) {
      for (const [path, value] of Object.entries(changes)) {
        const parts = path.split(".");
        let target = this;
        for (const part of parts.slice(0, -1)) target = target[part] ??= {};
        target[parts.at(-1)] = Array.isArray(value) ? [...value] : value;
      }
      for (const callback of eventHooks.get("updateActor") ?? []) {
        callback(this, changes, {}, "player-1");
      }
    },
    async toggleStatusEffect(statusId, { active }) {
      this.toggledStatuses ??= [];
      this.toggledStatuses.push({ statusId, active });
    },
  };

  globalThis.game = {
    system: { id: SYSTEM_ID },
    user: { id: "player-1", isGM: false },
    users: [{ id: "player-1", isGM: false }],
    actors: [actor],
    modules: { get: () => ({ active: false }) },
    settings: {
      register(_moduleId, key, config) {
        registeredSettings.set(_moduleId + "." + key, config);
        if (!(key in settings)) settings[key] = config.default;
      },
      registerMenu() {},
      get(_moduleId, key) { return settings[key]; },
      async set(_moduleId, key, value) { settings[key] = value; },
    },
    i18n: {
      lang: "pt-BR",
      translations: { OP2: { Condicao: { caido: "Caído" } } },
      localize: (key) => key,
    },
  };

  const flushActorQueue = async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
    await new Promise((resolve) => setTimeout(resolve, 0));
  };

  try {
    const { registerConditionStatusSync } = await import(
      "../scripts/tweaks/condition-status-sync.mjs?assign-status-test"
    );
    registerConditionStatusSync();
    for (const callback of onceHooks.get("ready") ?? []) callback();

    const createEffect = (id, statusId) => {
      const effect = {
        id,
        uuid: "Actor.test.ActiveEffect." + id,
        parent: actor,
        statuses: new Set([statusId]),
        disabled: false,
      };
      actor.effects.push(effect);
      for (const callback of eventHooks.get("createActiveEffect") ?? []) {
        callback(effect, {}, "player-1");
      }
      return effect;
    };

    const pavor = createEffect("pavor", "frightened");
    const injury = createEffect("injury", "scarred");
    const trauma = createEffect("trauma", "shaken");
    await flushActorQueue();

    assert.equal(actor.system.estado.pavor, "d6");
    assert.deepEqual(actor.system.estado.lesoes, ["semMao", "laceracao"]);
    assert.deepEqual(actor.system.estado.traumas, ["estresse"]);
    assert.deepEqual(actor.system.estado.condicoes, []);

    pavor.disabled = true;
    for (const callback of eventHooks.get("updateActiveEffect") ?? []) {
      callback(pavor, { disabled: true }, {}, "player-1");
    }
    await flushActorQueue();

    assert.equal(actor.system.estado.pavor, "");
    assert.deepEqual(actor.system.estado.lesoes, ["semMao", "laceracao"]);
    assert.deepEqual(actor.system.estado.traumas, ["estresse"]);

    injury.disabled = true;
    trauma.disabled = true;
    for (const callback of eventHooks.get("updateActiveEffect") ?? []) {
      callback(injury, { disabled: true }, {}, "player-1");
      callback(trauma, { disabled: true }, {}, "player-1");
    }
    await flushActorQueue();

    assert.deepEqual(actor.system.estado.lesoes, ["semMao"]);
    assert.deepEqual(actor.system.estado.traumas, []);
    assert.deepEqual(actor.toggledStatuses ?? [], []);
  } finally {
    delete globalThis.Hooks;
    delete globalThis.foundry;
    delete globalThis.CONFIG;
    delete globalThis.ui;
    delete globalThis.game;
  }
});


test("syncs the existing Pavor die when its mapped Status Effect is applied", async () => {
  const onceHooks = new Map();
  const eventHooks = new Map();
  const registeredSettings = new Map();
  const settings = {
    conditionStatusMapping: {},
    stateStatusMapping: { pavor: "frightened" },
  };
  const counterValues = [];
  const effectUpdates = [];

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
  };
  globalThis.foundry = {
    applications: {
      api: {
        ApplicationV2: class {},
        HandlebarsApplicationMixin: (Base) => class extends Base {},
      },
    },
  };
  globalThis.CONFIG = { statusEffects: { frightened: {} } };
  globalThis.ui = { notifications: { info() {} } };

  const actor = {
    uuid: "Actor.existing-pavor",
    documentName: "Actor",
    type: "personagem",
    system: { estado: { condicoes: [], pavor: "d10", lesoes: [], traumas: [] } },
    effects: [],
    async update(changes) {
      for (const [path, value] of Object.entries(changes)) {
        const parts = path.split(".");
        let target = this;
        for (const part of parts.slice(0, -1)) target = target[part] ??= {};
        target[parts.at(-1)] = Array.isArray(value) ? [...value] : value;
      }
      for (const callback of eventHooks.get("updateActor") ?? []) {
        callback(this, changes, {}, "player-1");
      }
    },
  };

  globalThis.game = {
    system: { id: SYSTEM_ID },
    user: { id: "player-1", isGM: false },
    users: [{ id: "player-1", isGM: false }],
    actors: [actor],
    modules: {
      get(id) { return id === "statuscounter" ? { active: true } : { active: false }; },
    },
    settings: {
      register(_moduleId, key, config) {
        registeredSettings.set(_moduleId + "." + key, config);
        if (!(key in settings)) settings[key] = config.default;
      },
      registerMenu() {},
      get(_moduleId, key) { return settings[key]; },
      async set(_moduleId, key, value) { settings[key] = value; },
    },
    i18n: {
      lang: "pt-BR",
      translations: { OP2: { Condicao: {} } },
      localize: (key) => key,
    },
  };

  const flushActorQueue = async () => {
    for (let index = 0; index < 5; index += 1) {
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  };

  try {
    const { registerConditionStatusSync } = await import(
      "../scripts/tweaks/condition-status-sync.mjs?existing-pavor-counter-test"
    );
    registerConditionStatusSync();
    for (const callback of onceHooks.get("ready") ?? []) callback();

    const effect = {
      id: "existing-pavor",
      uuid: "Actor.existing-pavor.ActiveEffect.existing-pavor",
      parent: actor,
      statuses: new Set(["frightened"]),
      disabled: false,
      flags: {},
      statusCounter: {
        displayValue: 0,
        async setValue(value) {
          counterValues.push(value);
          this.displayValue = value;
        },
      },
      getFlag(scope, key) { return this.flags?.[scope]?.[key]; },
      async update(data) {
        effectUpdates.push(data);
        for (const [path, value] of Object.entries(data)) {
          const parts = path.split(".");
          let target = this;
          for (const part of parts.slice(0, -1)) target = target[part] ??= {};
          target[parts.at(-1)] = value;
        }
        for (const callback of eventHooks.get("updateActiveEffect") ?? []) {
          callback(this, data, {}, "player-1");
        }
      },
    };
    actor.effects.push(effect);
    for (const callback of eventHooks.get("createActiveEffect") ?? []) {
      callback(effect, {}, "player-1");
    }
    await flushActorQueue();

    assert.equal(actor.system.estado.pavor, "d10");
    assert.deepEqual(counterValues, [4]);
    assert.deepEqual(effectUpdates, [{ "flags.paranormal-tweaks.pavorCounter": true }]);
    assert.equal(effect.flags.statuscounter, undefined);

    // Manual decrement in Status Icon Counters: stack 4 -> 1 means d10 -> d4.
    effect.statusCounter.displayValue = 1;
    effect.flags.statuscounter = { value: 1 };
    for (const callback of eventHooks.get("updateActiveEffect") ?? []) {
      callback(effect, { "flags.statuscounter.value": 1 }, {}, "player-1");
    }
    await flushActorQueue();
    assert.equal(actor.system.estado.pavor, "d4");
    assert.equal(effect.statusCounter.displayValue, 1);

    // Manual increment: stack 1 -> 3 means d4 -> d8.
    effect.statusCounter.displayValue = 3;
    effect.flags.statuscounter.value = 3;
    for (const callback of eventHooks.get("updateActiveEffect") ?? []) {
      callback(effect, { "flags.statuscounter.value": 3 }, {}, "player-1");
    }
    await flushActorQueue();
    assert.equal(actor.system.estado.pavor, "d8");
    assert.equal(effect.statusCounter.displayValue, 3);
  } finally {
    delete globalThis.Hooks;
    delete globalThis.foundry;
    delete globalThis.CONFIG;
    delete globalThis.ui;
    delete globalThis.game;
  }
});


test("removing Pavor through a zero counter value cannot be reconciled back to d6", async () => {
  const onceHooks = new Map();
  const eventHooks = new Map();
  const settings = {
    conditionStatusMapping: {},
    stateStatusMapping: { pavor: "frightened" },
  };
  const toggledStatuses = [];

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
  };
  globalThis.foundry = {
    applications: {
      api: {
        ApplicationV2: class {},
        HandlebarsApplicationMixin: (Base) => class extends Base {},
      },
    },
  };
  globalThis.CONFIG = { statusEffects: { frightened: {} } };
  globalThis.ui = { notifications: { info() {} } };

  const actor = {
    uuid: "Actor.pavor-zero-counter",
    documentName: "Actor",
    type: "personagem",
    system: { estado: { condicoes: [], pavor: "d10", lesoes: [], traumas: [] } },
    effects: [],
    async update(changes) {
      for (const [path, value] of Object.entries(changes)) {
        const parts = path.split(".");
        let target = this;
        for (const part of parts.slice(0, -1)) target = target[part] ??= {};
        target[parts.at(-1)] = Array.isArray(value) ? [...value] : value;
      }
      for (const callback of eventHooks.get("updateActor") ?? []) {
        callback(this, changes, {}, "player-1");
      }
    },
    async toggleStatusEffect(statusId, { active }) {
      toggledStatuses.push({ statusId, active });
      const effect = this.effects.find((candidate) => candidate.statuses.has(statusId));
      if (!effect) return;
      effect.disabled = !active;
      for (const callback of eventHooks.get("updateActiveEffect") ?? []) {
        callback(effect, { disabled: !active }, {}, "player-1");
      }
    },
  };

  const effect = {
    id: "pavor-zero-counter",
    uuid: "Actor.pavor-zero-counter.ActiveEffect.pavor-zero-counter",
    parent: actor,
    statuses: new Set(["frightened"]),
    disabled: false,
    flags: {
      "statuscounter": { value: 4 },
      "paranormal-tweaks": { pavorCounter: true },
    },
    statusCounter: {
      displayValue: 4,
      async setValue(value) {
        this.displayValue = value;
        effect.flags.statuscounter.value = value;
      },
    },
    getFlag(scope, key) { return this.flags?.[scope]?.[key]; },
    async update(changes) {
      for (const [path, value] of Object.entries(changes)) {
        const parts = path.split(".");
        let target = this;
        for (const part of parts.slice(0, -1)) target = target[part] ??= {};
        if (parts.at(-1).startsWith("-=")) {
          delete target[parts.at(-1).slice(2)];
        } else {
          target[parts.at(-1)] = value;
        }
      }
      for (const callback of eventHooks.get("updateActiveEffect") ?? []) {
        callback(this, changes, {}, "player-1");
      }
    },
  };
  actor.effects.push(effect);

  globalThis.game = {
    system: { id: SYSTEM_ID },
    user: { id: "player-1", isGM: false },
    users: [{ id: "player-1", isGM: false }],
    actors: [actor],
    modules: {
      get(id) { return id === "statuscounter" ? { active: true } : { active: false }; },
    },
    settings: {
      register(_moduleId, key, config) {
        if (!(key in settings)) settings[key] = config.default;
      },
      registerMenu() {},
      get(_moduleId, key) { return settings[key]; },
      async set(_moduleId, key, value) { settings[key] = value; },
    },
    i18n: {
      lang: "pt-BR",
      translations: { OP2: { Condicao: {} } },
      localize: (key) => key,
    },
  };

  const flushActorQueue = async () => {
    for (let index = 0; index < 8; index += 1) {
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  };

  try {
    const { registerConditionStatusSync } = await import(
      "../scripts/tweaks/condition-status-sync.mjs?zero-counter-removal-test"
    );
    registerConditionStatusSync();
    for (const callback of onceHooks.get("ready") ?? []) callback();

    // Status Icon Counters emits the zero-value update while the effect can still
    // appear active. The sync must clear the OP2 die rather than restore it as d6.
    effect.flags.statuscounter.value = 0;
    effect.statusCounter.displayValue = 0;
    for (const callback of eventHooks.get("updateActiveEffect") ?? []) {
      callback(effect, { "flags.statuscounter.value": 0 }, {}, "player-1");
    }
    await flushActorQueue();

    assert.equal(actor.system.estado.pavor, "");
    assert.equal(effect.disabled, true);
    assert.deepEqual(toggledStatuses, [{ statusId: "frightened", active: false }]);
  } finally {
    delete globalThis.Hooks;
    delete globalThis.foundry;
    delete globalThis.CONFIG;
    delete globalThis.ui;
    delete globalThis.game;
  }
});

test("replacing a condition mapping disables the old native status and enables the new one", async () => {
  const onceHooks = new Map();
  const eventHooks = new Map();
  const registeredSettings = new Map();
  const settings = {
    conditionStatusMapping: { caido: "prone" },
    stateStatusMapping: {},
  };
  const toggles = [];

  globalThis.Hooks = {
    once(name, callback) {
      const list = onceHooks.get(name) ?? [];
      list.push(callback);
      onceHooks.set(name, list);
    },
    on(name, callback) {
      const list = eventHooks.get(name) ?? [];
      list.push(callback);
      eventHooks.set(name, list);
    },
  };
  globalThis.foundry = {
    applications: {
      api: {
        ApplicationV2: class {},
        HandlebarsApplicationMixin: (Base) => class extends Base {},
      },
    },
  };
  globalThis.CONFIG = { statusEffects: { prone: {}, restrained: {} } };
  globalThis.ui = { notifications: { info() {} } };

  const actor = {
    uuid: "Actor.remap-status",
    documentName: "Actor",
    type: "personagem",
    system: { estado: { condicoes: ["caido"], pavor: "", lesoes: [], traumas: [] } },
    effects: [],
    async update(changes) {
      for (const [path, value] of Object.entries(changes)) {
        const parts = path.split(".");
        let target = this;
        for (const part of parts.slice(0, -1)) target = target[part] ??= {};
        target[parts.at(-1)] = Array.isArray(value) ? [...value] : value;
      }
      for (const callback of eventHooks.get("updateActor") ?? []) {
        callback(this, changes, {}, "gm-1");
      }
    },
    async toggleStatusEffect(statusId, { active }) {
      toggles.push({ statusId, active });
      let effect = this.effects.find((candidate) => candidate.statuses.has(statusId));
      if (!effect && active) {
        effect = {
          uuid: "Actor.remap-status.ActiveEffect." + statusId,
          parent: this,
          statuses: new Set([statusId]),
          disabled: false,
        };
        this.effects.push(effect);
        for (const callback of eventHooks.get("createActiveEffect") ?? []) {
          callback(effect, {}, "gm-1");
        }
      } else if (effect) {
        effect.disabled = !active;
        for (const callback of eventHooks.get("updateActiveEffect") ?? []) {
          callback(effect, { disabled: !active }, {}, "gm-1");
        }
      }
    },
  };

  globalThis.game = {
    system: { id: SYSTEM_ID },
    user: { id: "gm-1", isGM: true },
    users: [{ id: "gm-1", isGM: true }],
    actors: [actor],
    modules: { get: () => ({ active: false }) },
    settings: {
      register(_moduleId, key, config) {
        registeredSettings.set(_moduleId + "." + key, config);
        if (!(key in settings)) settings[key] = config.default;
      },
      registerMenu() {},
      get(_moduleId, key) { return settings[key]; },
      async set(_moduleId, key, value) {
        settings[key] = value;
        registeredSettings.get(_moduleId + "." + key)?.onChange?.(value);
      },
    },
    i18n: {
      lang: "pt-BR",
      translations: { OP2: { Condicao: { caido: "Caído" } } },
      localize: (key) => key,
    },
  };

  const flushActorQueue = async () => {
    for (let index = 0; index < 8; index += 1) {
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  };

  try {
    const { registerConditionStatusSync } = await import(
      "../scripts/tweaks/condition-status-sync.mjs?stale-mapping-test"
    );
    registerConditionStatusSync();
    for (const callback of onceHooks.get("ready") ?? []) callback();
    await flushActorQueue();

    assert.equal(actor.effects.find((effect) => effect.statuses.has("prone"))?.disabled, false);
    assert.ok(toggles.some((entry) => entry.statusId === "prone" && entry.active === true));

    await game.settings.set(MODULE_ID, "conditionStatusMapping", { caido: "restrained" });
    await flushActorQueue();

    assert.equal(actor.effects.find((effect) => effect.statuses.has("prone"))?.disabled, true);
    assert.equal(actor.effects.find((effect) => effect.statuses.has("restrained"))?.disabled, false);
    assert.ok(toggles.some((entry) => entry.statusId === "prone" && entry.active === false));
    assert.ok(toggles.some((entry) => entry.statusId === "restrained" && entry.active === true));
  } finally {
    delete globalThis.Hooks;
    delete globalThis.foundry;
    delete globalThis.CONFIG;
    delete globalThis.ui;
    delete globalThis.game;
  }
});

