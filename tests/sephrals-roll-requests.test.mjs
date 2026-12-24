import test from "node:test";
import assert from "node:assert/strict";
import { isManualDtMessage } from "../scripts/tweaks/master-controlled-dt.mjs";
import {
  buildOp2RollGroups,
  createSephralsRollRequestsAdapter,
  evaluateOp2RollMessage,
  readOp2RollReadings,
  sephralsAdapterImportUrl,
  registerSephralsRollRequests,
  applyMasterControlledDtToSephralsRequest,
  registerMasterControlledDtForSephralsRequests,
  OP2_TEST_MODULE_PATH,
  SYSTEM_ID,
} from "../scripts/tweaks/sephrals-roll-requests.mjs";

const config = {
  ATRIBUTOS: { fisico: {}, mente: {}, emocao: {} },
  PERICIAS: {
    atletismo: {},
    aptidao: { especializada: true },
    furtividade: {},
    animais: { modos: ["vigilia"] },
    maquinas: { modos: ["moderno"] },
    pesquisar: { rotulos: { vigilia: "inspecionar" } },
  },
  APTIDOES_PADRAO: ["ciencias", "exatas"],
};

test("builds OP2 attribute and skill groups for the current mode", () => {
  const groups = buildOp2RollGroups({
    config,
    mode: "moderno",
    translate: (_key, fallback) => fallback,
  });
  const attributes = groups.find((group) => group.type === "attribute");
  const skills = groups.find((group) => group.type === "skill");

  assert.deepEqual(attributes.options.map((option) => option.key), ["fisico", "mente", "emocao"]);
  assert.ok(skills.options.some((option) => option.key === "furtividade"));
  assert.ok(skills.options.some((option) => option.key === "maquinas"));
  assert.ok(skills.options.some((option) => option.key === "aptidao.exatas"));
  assert.equal(skills.options.some((option) => option.key === "aptidao"), false);
  assert.equal(skills.options.some((option) => option.key === "animais"), false);
});

test("lists Vigília skills and only aptitudes visible in that mode or customized on the actor", () => {
  const groups = buildOp2RollGroups({
    config,
    mode: "vigilia",
    actors: [{
      type: "personagem",
      system: {
        aptidoes: {
          artes: { rotulo: "" },
          ciencias: { rotulo: "" },
          "conhecimento-local": { rotulo: "Conhecimento Local" },
          "campo-customizado": { rotulo: "" },
          artes: { rotulo: "Artes Cênicas" },
        },
      },
    }],
    translate: (_key, fallback) => fallback,
  });
  const skills = groups.find((group) => group.type === "skill");
  const keys = skills.options.map((option) => option.key);

  assert.ok(keys.includes("animais"));
  assert.ok(keys.includes("aptidao.artes"));
  assert.ok(keys.includes("aptidao.conhecimento-local"));
  assert.ok(keys.includes("aptidao.campo-customizado"));
  assert.equal(
    skills.options.find((option) => option.key === "aptidao.artes").label,
    "Aptidão (Artes Cênicas)",
  );
  assert.equal(keys.includes("aptidao.ciencias"), false);
  assert.equal(keys.includes("aptidao"), false);
});

test("adds actor-specific NPC skills without exposing them globally", () => {
  const groups = buildOp2RollGroups({
    config,
    mode: "moderno",
    actors: [{
      type: "npc",
      system: {
        pericias: {
          intimidacao: { rotulo: "Intimidação do Cultista" },
          rastrear: { rotulo: "Rastrear" },
        },
      },
    }],
    translate: (_key, fallback) => fallback,
  });
  const skills = groups.find((group) => group.type === "skill");
  assert.ok(skills.options.some((option) => option.key === "rastrear" && option.label === "Rastrear"));
  assert.equal(buildOp2RollGroups({ config, mode: "moderno" })
    .find((group) => group.type === "skill").options.some((option) => option.key === "rastrear"), false);
});

test("keeps only player character actors in Roll Requests party scopes", () => {
  const adapter = createSephralsRollRequestsAdapter({
    generic: { roll() {}, evaluate() {} },
  });
  assert.equal(adapter.isCharacter({ type: "personagem" }), true);
  assert.equal(adapter.isCharacter({ type: "npc" }), false);
  assert.equal(adapter.isCharacter({ type: "cena-acao" }), false);
});

test("uses OP2's native roll API and publishes its card only after the native animation finishes", async () => {
  let call;
  const sequence = [];
  const roll = { resultado: { total: 17, sucesso: true, desfecho: "sucesso" } };
  const adapter = createSephralsRollRequestsAdapter({
    generic: { async roll() {}, evaluate() {} },
    getConfig: () => config,
    getRollTest: () => async (...args) => {
      call = args;
      sequence.push("native-roll-start");
      await Promise.resolve();
      sequence.push("native-roll-finished");
      return roll;
    },
    sendTestToChat: async (...args) => {
      sequence.push("publish-chat");
      assert.equal(args[0], roll);
      assert.equal(args[1], actor);
      assert.deepEqual(args[2], {pularDados3D: true});
    },
  });
  const actor = {
    name: "Agente",
    system: {
      resolverChave: (key) => key === "furtividade" ? { tipo: "pericia" } : null,
    },
  };

  const result = await adapter.roll(actor, {
    type: "skill",
    key: "furtividade",
    dc: 15,
    showDc: true,
  }, { fastForward: true });

  assert.equal(result, roll);
  assert.equal(call[0], actor);
  assert.deepEqual(call[1], {
    chavePericia: "furtividade",
    dt: 15,
    semDT: false,
    oposto: false,
    contexto: "Furtividade",
    rapido: true,
    semCard: true,
  });
  assert.deepEqual(sequence, ["native-roll-start", "native-roll-finished", "publish-chat"]);
});

test("does not publish a test message when the OP2 dialog is cancelled", async () => {
  let published = false;
  const adapter = createSephralsRollRequestsAdapter({
    generic: { async roll() {}, evaluate() {} },
    getRollTest: () => async () => null,
    sendTestToChat: async () => { published = true; },
  });
  const actor = {
    name: "Agente",
    system: {resolverChave: () => ({tipo: "pericia"})},
  };
  assert.equal(await adapter.roll(actor, {type: "skill", key: "furtividade"}), false);
  assert.equal(published, false);
});

test("hides the native OP2 verdict for secret DCs and opposed contests", async () => {
  const calls = [];
  const adapter = createSephralsRollRequestsAdapter({
    generic: { async roll() {}, evaluate() {} },
    getConfig: () => config,
    getRollTest: () => async (_actor, options) => {
      calls.push(options);
      return {};
    },
  });
  const actor = { system: { resolverChave: () => ({ tipo: "pericia" }) } };

  await adapter.roll(actor, { type: "skill", key: "furtividade", dc: 18, showDc: false });
  await adapter.roll(actor, {
    type: "skill",
    key: "furtividade",
    contest: { type: "skill", key: "atletismo", form: "roll" },
  });

  assert.equal(calls[0].dt, null);
  assert.equal(calls[0].semDT, true);
  assert.equal(calls[0].oposto, false);
  assert.equal(calls[1].semDT, true);
  assert.equal(calls[1].oposto, true);
});

test("a GM-selected Roll Requests DT is action-owned, not manually entered", async () => {
  let call;
  const adapter = createSephralsRollRequestsAdapter({
    generic: { async roll() {}, evaluate() {} },
    getConfig: () => config,
    getRollTest: () => async (_actor, options) => {
      call = options;
      return { resultado: { total: 16, sucesso: true, desfecho: "sucesso" } };
    },
    isMasterControlledDtEnabled: () => true,
  });
  const actor = { system: { resolverChave: () => ({ tipo: "pericia" }) } };

  await adapter.roll(actor, {
    type: "skill", key: "furtividade", dc: 12, showDc: false,
  });

  assert.equal(call.dt, 12, "the GM's requested threshold stays attached to the native OP2 roll");
  assert.equal(call.semDT, false, "OP2 must apply its normal own-DT rules, including criticals and disasters");
  assert.equal(call.oposto, false);
  assert.equal(call.__ptMasterControlledDtOrigin, undefined, "Roll Requests DT must never be marked as manual");
});

test("Master Controlled DT leaves the default-DT dialog blank and editable", async () => {
  let call;
  const adapter = createSephralsRollRequestsAdapter({
    generic: { async roll() {}, evaluate() {} },
    getConfig: () => config,
    getRollTest: () => async (_actor, options) => {
      call = options;
      return {};
    },
    isMasterControlledDtEnabled: () => true,
  });
  const actor = { system: { resolverChave: () => ({ tipo: "pericia" }) } };

  await adapter.roll(actor, { type: "skill", key: "furtividade", dc: null, showDc: true });

  assert.equal(call.dt, undefined, "no default DT should be passed by the adapter");
  assert.equal(call.semDT, false, "OP2 should open the default dialog with its blank manual field");
});

test("recovers RA/RB from serialized OP2 dice when the custom result getter is absent", () => {
  const roll = {
    total: 8,
    options: {
      componentes: [
        {tipo: "pericia"},
        {tipo: "atributo"},
        {tipo: "pavor"},
        {tipo: "extra"},
      ],
    },
    dice: [
      {faces: 8, results: [{result: 6, active: true}]},
      {faces: 6, results: [{result: 2, active: true}]},
      {faces: 4, results: [{result: 3, active: true}]},
      {faces: 10, results: [{result: 9, active: false}]},
    ],
  };

  assert.deepEqual(readOp2RollReadings(roll, null), {ra: 6, rb: 2});
  assert.deepEqual(
    evaluateOp2RollMessage({
      rolls: [roll],
      flags: {[SYSTEM_ID]: {tipo: "teste", desfecho: "critico"}},
    }, {dc: null, showDc: true}, {masterControlledDt: true}),
    {
      total: 8, natural: null, success: true, degree: "criticalSuccess",
      ra: 6, rb: 2, critical: true, disaster: false, hideOutcomeFromPlayers: false,
    },
  );
});

test("Master Controlled DT still lets the player see a manually entered DT result", () => {
  const message = {
    rolls: [{ total: 14, resultado: { total: 14, sucesso: true, desfecho: "sucesso" } }],
    flags: {
      "paranormal-tweaks": { masterControlledDtOrigin: "manual" },
    },
  };
  assert.deepEqual(
    evaluateOp2RollMessage(message, { dc: null, showDc: true }, { masterControlledDt: true }),
    { total: 14, natural: null, success: true, degree: "success", ra: null, rb: null, critical: false, disaster: false, hideOutcomeFromPlayers: false },
  );
});

test("Master Controlled DT suppresses default verdicts but keeps critical outcomes", () => {
  const ordinary = {
    rolls: [{ total: 14, resultado: { total: 14, sucesso: true, desfecho: "sucesso" } }],
  };
  assert.deepEqual(
    evaluateOp2RollMessage(ordinary, { dc: null, showDc: true }, { masterControlledDt: true }),
    { total: 14, natural: null, success: true, degree: "success", ra: null, rb: null, critical: false, disaster: false, hideOutcomeFromPlayers: true },
  );

  const critical = {
    rolls: [{
      total: 2,
      resultado: {
        total: 2, ra: 6, rb: 1, critico: false, falhaCritica: true,
        sucesso: null, desfecho: "falha-critica",
      },
    }],
  };
  assert.deepEqual(
    evaluateOp2RollMessage(critical, { dc: null, showDc: true }, { masterControlledDt: true }),
    { total: 2, natural: null, success: false, degree: "criticalFailure", ra: 6, rb: 1, critical: false, disaster: true, hideOutcomeFromPlayers: false },
  );
});

test("the Roll Requests threshold remains an action-owned DT and is never flagged as a manual dialog entry", () => {
  const message = {
    rolls: [{
      total: 16,
      options: { dt: 12 },
      resultado: { total: 16, ra: 8, rb: 3, sucesso: true, desfecho: "sucesso" },
    }],
    flags: { [SYSTEM_ID]: { tipo: "teste" } },
  };
  assert.deepEqual(
    evaluateOp2RollMessage(message, { dc: 12, showDc: false }, {
      masterControlledDt: true,
    }),
    { total: 16, natural: null, success: true, degree: "success", ra: 8, rb: 3, critical: false, disaster: false, hideOutcomeFromPlayers: true },
  );
  assert.equal(isManualDtMessage(message), false);
});

test("hides an explicit Roll Requests DT in the shared request card and plain chat fallback", () => {
  const request = {
    system: SYSTEM_ID,
    type: "skill",
    key: "artes",
    title: "Artes",
    dc: 12,
    showDc: true,
  };
  const data = {
    content: "<p>Artes (DT 12)</p>",
    flags: { "sephrals-roll-requests": { request } },
  };
  const changes = [];
  const message = {
    flags: data.flags,
    updateSource(update) {
      changes.push(update);
      this.flags = update.flags;
    },
  };

  assert.equal(applyMasterControlledDtToSephralsRequest(message, data, {
    enabled: true,
    isGM: true,
  }), true);
  assert.equal(message.flags["sephrals-roll-requests"].request.showDc, false);
  assert.equal(data.flags["sephrals-roll-requests"].request.showDc, false);
  assert.doesNotMatch(data.content, /12/);
  assert.match(data.content, /Artes/);
  assert.equal(changes.length, 1);
});

test("does not change a default/no-DT request, other systems, disabled feature or player-created message", () => {
  const makeMessage = (request) => ({
    flags: { "sephrals-roll-requests": { request } },
    updateSource() { throw new Error("request should not be modified"); },
  });
  const base = { system: SYSTEM_ID, dc: null, showDc: true };
  assert.equal(applyMasterControlledDtToSephralsRequest(makeMessage(base), {}, {
    enabled: true, isGM: true,
  }), false);
  assert.equal(applyMasterControlledDtToSephralsRequest(makeMessage({
    ...base, system: "other-system", dc: 12,
  }), {}, { enabled: true, isGM: true }), false);
  assert.equal(applyMasterControlledDtToSephralsRequest(makeMessage({
    ...base, dc: 12,
  }), {}, { enabled: false, isGM: true }), false);
  assert.equal(applyMasterControlledDtToSephralsRequest(makeMessage({
    ...base, dc: 12,
  }), {}, { enabled: true, isGM: false }), false);
});

test("registers the Master Controlled DT request-card guard only for the OP2 system", () => {
  const listeners = new Map();
  const hooks = { on: (name, callback) => listeners.set(name, callback) };
  const gameRef = { system: { id: SYSTEM_ID }, user: { id: "gm", isGM: true } };
  assert.equal(registerMasterControlledDtForSephralsRequests({
    hooks, gameRef, isEnabled: () => true,
  }), true);
  assert.equal(typeof listeners.get("preCreateChatMessage"), "function");

  const data = {
    content: "<p>Artes (DT 12)</p>",
    flags: { "sephrals-roll-requests": { request: {
      system: SYSTEM_ID, type: "skill", key: "artes", title: "Artes", dc: 12, showDc: true,
    } } },
  };
  const message = { flags: data.flags, updateSource(update) { this.flags = update.flags; } };
  listeners.get("preCreateChatMessage")(message, data, {}, "gm");
  assert.equal(data.flags["sephrals-roll-requests"].request.showDc, false);

  assert.equal(registerMasterControlledDtForSephralsRequests({
    hooks, gameRef: { system: { id: "other" }, user: { isGM: true } },
    isEnabled: () => true,
  }), false);
});

test("delegates formula requests to Roll Requests' generic adapter", async () => {
  let args;
  const generic = {
    async roll(...input) {
      args = input;
      return "formula result";
    },
    evaluate() {
      return { total: 9 };
    },
  };
  const adapter = createSephralsRollRequestsAdapter({ generic });
  const actor = { name: "Agente" };
  const request = { type: "formula", formula: "1d20 + 3", label: "Teste próprio" };
  const options = { fastForward: false };

  assert.equal(await adapter.roll(actor, request, options), "formula result");
  assert.deepEqual(args, [actor, request, options]);
  assert.deepEqual(adapter.evaluate({}, request), { total: 9 });
});

test("matches OP2 request answers by the requested test key", () => {
  const adapter = createSephralsRollRequestsAdapter({
    generic: { roll() {}, evaluate() {} },
  });
  const message = {
    flags: { [SYSTEM_ID]: { tipo: "teste" } },
    rolls: [{
      componentes: [
        { chave: "pericia.furtividade", tipo: "pericia" },
        { chave: "atributo.fisico", tipo: "atributo" },
      ],
    }],
  };

  assert.equal(adapter.matches(message, { type: "skill", key: "furtividade" }), true);
  assert.equal(adapter.matches(message, { type: "attribute", key: "fisico" }), false);
  assert.equal(adapter.matches({
    flags: { [SYSTEM_ID]: { tipo: "teste" } },
    rolls: [{ componentes: [{ chave: "pericia.atletismo" }] }],
  }, { type: "skill", key: "furtividade" }), false);
  assert.equal(adapter.matches({
    flags: { [SYSTEM_ID]: { tipo: "ataque" } },
    rolls: [{ componentes: [{ chave: "pericia.furtividade" }] }],
  }, { type: "skill", key: "furtividade" }), false);
});

test("judges hidden DCs in Roll Requests while retaining OP2 critical outcomes", () => {
  const hiddenResult = (total, desfecho = "indefinido") => ({
    rolls: [{
      total,
      resultado: { total, sucesso: null, desfecho },
    }],
    flags: { [SYSTEM_ID]: { tipo: "teste", desfecho } },
  });

  assert.deepEqual(
    evaluateOp2RollMessage(hiddenResult(16), { dc: 15, showDc: false }),
    { total: 16, natural: null, success: true, degree: "success", ra: null, rb: null, critical: false, disaster: false, hideOutcomeFromPlayers: false },
  );
  assert.deepEqual(
    evaluateOp2RollMessage(hiddenResult(20, "falha-critica"), { dc: 15, showDc: false }),
    { total: 20, natural: null, success: false, degree: "criticalFailure", ra: null, rb: null, critical: false, disaster: true, hideOutcomeFromPlayers: false },
  );
  assert.deepEqual(
    evaluateOp2RollMessage(hiddenResult(3, "critico"), { dc: 15, showDc: false }),
    { total: 3, natural: null, success: true, degree: "criticalSuccess", ra: null, rb: null, critical: true, disaster: false, hideOutcomeFromPlayers: false },
  );
});

test("uses the OP2 system verdict for visible and default DTs", () => {
  const message = {
    rolls: [{
      total: 12,
      resultado: { total: 12, sucesso: false, desfecho: "falha" },
    }],
  };
  assert.deepEqual(
    evaluateOp2RollMessage(message, { dc: 15, showDc: true }),
    { total: 12, natural: null, success: false, degree: "failure", ra: null, rb: null, critical: false, disaster: false, hideOutcomeFromPlayers: false },
  );
});


test("the Roll Requests card applies the GM's visible DT even if the native dialog verdict differs", () => {
  const message = {
    rolls: [{
      total: 17,
      resultado: { total: 17, sucesso: false, desfecho: "falha" },
    }],
  };
  assert.deepEqual(
    evaluateOp2RollMessage(message, { dc: 15, showDc: true }),
    { total: 17, natural: null, success: true, degree: "success", ra: null, rb: null, critical: false, disaster: false, hideOutcomeFromPlayers: false },
  );
});

test("registers the adapter only when the optional module is active and its exports are compatible", async () => {
  const previousGame = globalThis.game;
  const previousConfig = globalThis.CONFIG;
  const registry = {};
  const generic = {
    async roll() {},
    evaluate() { return { total: 1 }; },
  };
  const gameMock = {
    system: { id: SYSTEM_ID },
    modules: {
      get: (id) => id === "sephrals-roll-requests"
        ? { active: true, path: "modules/sephrals-roll-requests/" }
        : { active: true },
    },
    settings: { get: () => true },
    op2: { rolarTeste() {} },
    actors: [],
  };
  globalThis.game = gameMock;
  globalThis.CONFIG = { OP2: config };

  try {
    let importedUrl;
    const requestHooks = new Map();
    let importedOp2Path;
    const installed = await registerSephralsRollRequests({
      gameRef: gameMock,
      importOp2TestModule: async (url) => {
        importedOp2Path = url;
        return {enviarParaChat: async () => {}};
      },
      hooks: { on: (name, callback) => requestHooks.set(name, callback) },
      isMasterControlledDtEnabled: () => true,
      importAdapterModule: async (url) => {
        importedUrl = url;
        return { ADAPTERS: registry, generic };
      },
    });
    assert.equal(installed, true);
    assert.equal(importedUrl, "/modules/sephrals-roll-requests/scripts/adapters/index.mjs");
    assert.equal(importedOp2Path, OP2_TEST_MODULE_PATH);
    assert.equal(registry[SYSTEM_ID]?.id, SYSTEM_ID);
    assert.equal(typeof registry[SYSTEM_ID]?.roll, "function");
    assert.equal(typeof requestHooks.get("preCreateChatMessage"), "function");

    const incompatible = await registerSephralsRollRequests({
      gameRef: gameMock,
      importAdapterModule: async () => ({ ADAPTERS: {} }),
    });
    assert.equal(incompatible, false);
  } finally {
    if (previousGame === undefined) delete globalThis.game;
    else globalThis.game = previousGame;
    if (previousConfig === undefined) delete globalThis.CONFIG;
    else globalThis.CONFIG = previousConfig;
  }
});

test("does not import or patch Roll Requests when its optional module is absent", async () => {
  const calls = [];
  const gameMock = {
    system: { id: SYSTEM_ID },
    modules: { get: () => undefined },
  };
  const installed = await registerSephralsRollRequests({
    gameRef: gameMock,
    importAdapterModule: async (url) => {
      calls.push(url);
      return {};
    },
  });
  assert.equal(installed, false);
  assert.deepEqual(calls, []);
});

test("normalizes the module path for the defensive adapter import", () => {
  assert.equal(
    sephralsAdapterImportUrl({ path: "modules/sephrals-roll-requests/" }),
    "/modules/sephrals-roll-requests/scripts/adapters/index.mjs",
  );
  assert.equal(
    sephralsAdapterImportUrl({}),
    "/modules/sephrals-roll-requests/scripts/adapters/index.mjs",
  );
});
