import test from "node:test";
import assert from "node:assert/strict";
import {
  buildOp2RollGroups,
  createSephralsRollRequestsAdapter,
  evaluateOp2RollMessage,
  sephralsAdapterImportUrl,
  registerSephralsRollRequests,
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

test("uses OP2's native roll API, passing visible DT and preserving quick-roll behavior", async () => {
  let call;
  const roll = { resultado: { total: 17, sucesso: true, desfecho: "sucesso" } };
  const adapter = createSephralsRollRequestsAdapter({
    generic: { async roll() {}, evaluate() {} },
    getConfig: () => config,
    getRollTest: () => async (...args) => {
      call = args;
      return roll;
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
  });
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
    { total: 16, natural: null, success: true, degree: "success" },
  );
  assert.deepEqual(
    evaluateOp2RollMessage(hiddenResult(20, "falha-critica"), { dc: 15, showDc: false }),
    { total: 20, natural: null, success: false, degree: "criticalFailure" },
  );
  assert.deepEqual(
    evaluateOp2RollMessage(hiddenResult(3, "critico"), { dc: 15, showDc: false }),
    { total: 3, natural: null, success: true, degree: "criticalSuccess" },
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
    { total: 12, natural: null, success: false, degree: "failure" },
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
    { total: 17, natural: null, success: true, degree: "success" },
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
    const installed = await registerSephralsRollRequests({
      gameRef: gameMock,
      importAdapterModule: async (url) => {
        importedUrl = url;
        return { ADAPTERS: registry, generic };
      },
    });
    assert.equal(installed, true);
    assert.equal(importedUrl, "/modules/sephrals-roll-requests/scripts/adapters/index.mjs");
    assert.equal(registry[SYSTEM_ID]?.id, SYSTEM_ID);
    assert.equal(typeof registry[SYSTEM_ID]?.roll, "function");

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
