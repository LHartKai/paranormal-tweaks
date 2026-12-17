import test from "node:test";
import assert from "node:assert/strict";
import { buildHudActionGroups, isSupportedHudActor } from "../scripts/tweaks/token-action-hud-core.mjs";

const skillDefinitions = {
  atletismo: { atributo: "fisico" },
  animais: { atributo: "emocao", modos: ["vigilia"] },
  maquinas: { atributo: "mente", modos: ["moderno"] },
  aptidao: { atributo: "mente", especializada: true },
  ocultismo: { atributo: "mente", rotulos: { vigilia: "bruxaria" } },
};

function actor(overrides = {}) {
  return {
    type: "personagem",
    system: {
      atributos: { fisico: {}, mente: {}, emocao: {} },
      pericias: {
        atletismo: {},
        animais: {},
        maquinas: {},
        aptidao: {},
        ocultismo: {},
      },
      aptidoes: {
        exatas: { rotulo: "Exatas" },
        artes: { rotulo: "" },
      },
    },
    items: [
      { id: "eq-1", type: "equipamento", name: "Lanterna", img: "lanterna.webp" },
      { id: "hab-1", type: "habilidade", name: "Fôlego Extra", img: "habilidade.webp" },
      { id: "ferr-1", type: "ferramenta", name: "Câmera" },
      { id: "poi-1", type: "ponto-interesse", name: "Pista" },
    ],
    ...overrides,
  };
}

test("only OP2 personagem and npc actors are supported", () => {
  assert.equal(isSupportedHudActor(actor()), true);
  assert.equal(isSupportedHudActor(actor({ type: "npc" })), true);
  assert.equal(isSupportedHudActor(actor({ type: "investigacao" })), false);
  assert.equal(isSupportedHudActor(null), false);
});

test("character skills respect the current mode and keep aptidoes separate", () => {
  const groups = buildHudActionGroups(actor(), {
    mode: "moderno",
    skillDefinitions,
    localize: (key, fallback) => ({
      "OP2.Atributo.fisico": "Físico",
      "OP2.Pericia.atletismo": "Atletismo",
    }[key] ?? fallback),
  });

  assert.deepEqual(groups.attributes.map((entry) => entry.name), ["Físico", "Mente", "Emocao"]);
  assert.deepEqual(groups.skills.map((entry) => entry.system.rollKey), ["atletismo", "maquinas", "ocultismo"]);
  assert.deepEqual(groups.aptitudes.map((entry) => entry.system.rollKey), ["aptidao.exatas", "aptidao.artes"]);
  assert.equal(groups.aptitudes[0].name, "Aptidão (Exatas)");
});

test("Vigília skill labels use the mode-specific label", () => {
  const groups = buildHudActionGroups(actor(), {
    mode: "vigilia",
    skillDefinitions,
    localize: (key, fallback) => key === "OP2.Pericia.bruxaria" ? "Bruxaria" : fallback,
  });
  assert.deepEqual(groups.skills.map((entry) => entry.name), ["Atletismo", "Animais", "Bruxaria"]);
});

test("NPC custom skills and attacks are represented without assuming a character sheet schema", () => {
  const npc = actor({
    type: "npc",
    system: {
      atributos: { fisico: {}, mente: {} },
      pericias: { intimidacao: { rotulo: "Intimidação" }, percepcao: { rotulo: "Percepção" } },
    },
    items: [],
  });
  const attacks = [
    { id: "npc-0", nome: "Garra", tipo: "corpo" },
    { id: "npc-1", nome: "Rajada", tipo: "distancia" },
  ];
  const groups = buildHudActionGroups(npc, { mode: "vigilia", attacks, usesVigiliaCombat: true });
  assert.deepEqual(groups.skills.map((entry) => entry.name), ["Intimidação", "Percepção"]);
  assert.deepEqual(groups.combat.map((entry) => entry.system.attackId), ["npc-0", "npc-1"]);
});

test("inventory lists only actionable OP2 item types and modern combat has one attack action", () => {
  const groups = buildHudActionGroups(actor(), { mode: "moderno" });
  assert.deepEqual(groups.items.map((entry) => entry.system.itemId), ["ferr-1", "hab-1", "eq-1"]);
  assert.equal(groups.items.every((entry) => entry.isItem === true), true);
  assert.deepEqual(groups.combat.map((entry) => entry.system.kind), ["attack-modern"]);
  assert.deepEqual(groups.utilities.map((entry) => entry.system.kind), ["use-ability-or-item"]);
});
