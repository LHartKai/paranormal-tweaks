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
    uuid: "Actor.personagem",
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
      estado: {
        pavor: "",
        bonus: [],
        condicoes: new Set(),
        perseguicao: {
          avanco: 0,
          folego: 0,
          derrubado: false,
          obstaculo: false,
        },
        furtividade: {
          esconderijo: [],
          testou: false,
        },
        runaUsada: false,
      },
      relacoes: [
        { com: "Pessoa A", grau: 2, invocada: false },
        { com: "Pessoa B", grau: 1, invocada: true },
        { com: "Pessoa C", grau: 0, invocada: false },
      ],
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

test("condition lookup accepts both Set and array-backed actor state", () => {
  const character = actor();
  character.system.estado.condicoes.add("agarrado");
  const setGroups = buildHudActionGroups(character, { usesVigiliaCombat: true });
  assert.equal(setGroups.combat.melee.some((entry) => entry.system.kind === "combat-release"), true);

  character.system.estado.condicoes = ["agarrado"];
  const arrayGroups = buildHudActionGroups(character, { usesVigiliaCombat: true });
  assert.equal(arrayGroups.combat.melee.some((entry) => entry.system.kind === "combat-release"), true);
});

test("only OP2 personagem and npc actors are supported", () => {
  assert.equal(isSupportedHudActor(actor()), true);
  assert.equal(isSupportedHudActor(actor({ type: "npc" })), true);
  assert.equal(isSupportedHudActor(actor({ type: "investigacao" })), false);
  assert.equal(isSupportedHudActor(null), false);
});

test("Geral combines attributes, mode-appropriate skills and aptidoes in Perícias", () => {
  const groups = buildHudActionGroups(actor(), {
    mode: "moderno",
    skillDefinitions,
    localize: (key, fallback) => ({
      "OP2.Atributo.fisico": "Físico",
      "OP2.Pericia.atletismo": "Atletismo",
    }[key] ?? fallback),
  });

  assert.deepEqual(groups.general.attributes.map((entry) => entry.name), ["Físico", "Mente", "Emocao"]);
  assert.deepEqual(
    groups.general.skills.map((entry) => entry.system.rollKey),
    ["atletismo", "maquinas", "ocultismo", "aptidao.exatas", "aptidao.artes"],
  );
  assert.deepEqual(groups.general.skills.slice(-2).map((entry) => entry.name), [
    "Aptidão (Exatas)",
    "Aptidão (Artes)",
  ]);
  assert.equal("aptitudes" in groups, false);
});

test("Vigília skill labels use the mode-specific label and aptitude entries stay in Perícias", () => {
  const groups = buildHudActionGroups(actor(), {
    mode: "vigilia",
    skillDefinitions,
    localize: (key, fallback) => key === "OP2.Pericia.bruxaria" ? "Bruxaria" : fallback,
  });
  assert.deepEqual(
    groups.general.skills.map((entry) => entry.name),
    ["Atletismo", "Animais", "Bruxaria", "Aptidão (Exatas)", "Aptidão (Artes)"],
  );
});

test("Habilidades and Inventário split abilities, equipment and tools without generic use groups", () => {
  const groups = buildHudActionGroups(actor());
  assert.deepEqual(groups.abilities.items.map((entry) => entry.system.itemId), ["hab-1"]);
  assert.deepEqual(groups.inventory.equipment.map((entry) => entry.system.itemId), ["eq-1"]);
  assert.deepEqual(groups.inventory.tools.map((entry) => entry.system.itemId), ["ferr-1"]);
  assert.equal(groups.abilities.items[0].system.kind, "chat-item");
  assert.equal(groups.inventory.equipment[0].system.kind, "chat-item");
  assert.equal(groups.inventory.tools[0].system.kind, "chat-item");
  assert.equal("useResource" in groups.abilities, false);
  assert.equal("useResource" in groups.inventory, false);
});

test("Investigação groups Ajudar, Recapitular and Compartilhar together", () => {
  const groups = buildHudActionGroups(actor());
  assert.deepEqual(
    groups.investigation.actions.map((entry) => entry.system.kind),
    ["investigation-help", "investigation-recap", "investigation-share"],
  );
  assert.equal("useResource" in groups.investigation, false);
});

test("Geral exposes tests and pavor, while access challenges have their own section", () => {
  const groups = buildHudActionGroups(actor());
  assert.deepEqual(groups.general.tests.map((entry) => entry.system.fallType), ["injury", "trauma"]);
  assert.equal("accessChallenges" in groups.general, false);
  assert.deepEqual(groups.accessChallenges.map((entry) => entry.system.kind), [
    "access-reach",
    "access-reach",
    "access-sustain",
    "open-access-challenges",
  ]);
  assert.deepEqual(groups.accessChallenges.map((entry) => entry.system.reachMode), [
    "arriscado",
    "seguro",
    undefined,
    undefined,
  ]);
  assert.deepEqual(groups.general.conditions.map((entry) => entry.system.kind), ["condition-pavor"]);
});

test("Geral exposes Utilidades with an access action for stored dice on characters only", () => {
  const characterGroups = buildHudActionGroups(actor());
  assert.deepEqual(characterGroups.general.utilities.map((entry) => entry.name), ["Dados guardados"]);
  assert.deepEqual(characterGroups.general.utilities.map((entry) => entry.system.kind), ["open-stored-dice"]);

  const npcGroups = buildHudActionGroups(actor({ type: "npc" }));
  assert.deepEqual(npcGroups.general.utilities, []);

  const legacyCharacter = actor();
  delete legacyCharacter.system.estado.bonus;
  assert.deepEqual(buildHudActionGroups(legacyCharacter).general.utilities, []);
});

test("combat actions are separated by phase category and never filtered by the current phase", () => {
  const attacks = [
    { id: "rifle", nome: "Rifle", tipo: "distancia" },
    { id: "fists", nome: "Desarmado", tipo: "corpo" },
  ];
  const combatGroups = ["geral", "distancia", "corpo"].map((fase) => {
    const groups = buildHudActionGroups(actor(), {
      usesVigiliaCombat: true,
      attacks,
      activeScene: { system: { tipo: "combate", fase } },
    });
    return {
      general: groups.combat.general.map((entry) => entry.id),
      ranged: groups.combat.ranged.map((entry) => entry.id),
      melee: groups.combat.melee.map((entry) => entry.id),
    };
  });

  assert.deepEqual(combatGroups[0], combatGroups[1]);
  assert.deepEqual(combatGroups[1], combatGroups[2]);
  assert.deepEqual(combatGroups[0].ranged, ["attack:rifle"]);
  assert.equal(combatGroups[0].melee.includes("attack:fists"), true);
  assert.deepEqual(
    combatGroups[0].melee.filter((id) => id.startsWith("combat:manoeuvre:")),
    [
      "combat:manoeuvre:agarrar",
      "combat:manoeuvre:derrubar",
      "combat:manoeuvre:desarmar",
      "combat:manoeuvre:empurrar",
      "combat:manoeuvre:quebrar",
    ],
  );
  assert.equal(combatGroups[0].general.includes("combat:general:mirar"), true);
  assert.equal(combatGroups[0].general.includes("combat:opposed:atrapalhar"), true);
});

test("release action appears in Corpo a Corpo when this actor or another participant is grabbed", () => {
  const selfGrabbed = actor();
  selfGrabbed.system.estado.condicoes.add("agarrado");
  const ownGroups = buildHudActionGroups(selfGrabbed, { usesVigiliaCombat: true });
  assert.equal(ownGroups.combat.melee.some((entry) => entry.system.kind === "combat-release"), true);

  const other = actor({ uuid: "Actor.aliado" });
  other.system.estado.condicoes.add("agarrado");
  const allyGroups = buildHudActionGroups(actor(), {
    usesVigiliaCombat: true,
    sceneParticipants: [actor(), other],
  });
  assert.equal(allyGroups.combat.melee.some((entry) => entry.system.kind === "combat-release"), true);
});

test("modern combat keeps its generic attack action in the Geral combat group", () => {
  const groups = buildHudActionGroups(actor());
  assert.deepEqual(groups.combat.general.map((entry) => entry.system.kind), ["attack-modern"]);
  assert.deepEqual(groups.combat.ranged, []);
  assert.deepEqual(groups.combat.melee, []);
});

test("Furtividade exposes only the hiding test before the initial roll", () => {
  const groups = buildHudActionGroups(actor(), {
    activeScene: {
      system: {
        tipo: "furtividade",
        areaAtual: 0,
        furtividade: { runa: true, areas: [{ nome: "Área", acoes: [{ nome: "Escalar" }] }] },
      },
    },
  });
  assert.deepEqual(groups.stealth.map((entry) => entry.system.kind), ["stealth-hideout-test"]);
});

test("Furtividade exposes the active area's actions and the rest of the available actions after rolling", () => {
  const character = actor();
  character.system.estado.furtividade.testou = true;
  const groups = buildHudActionGroups(character, {
    activeScene: {
      system: {
        tipo: "furtividade",
        areaAtual: 0,
        furtividade: {
          runa: true,
          areas: [{ nome: "Área", acoes: [{ nome: "Escalar" }, { nome: "Equilibrar-se" }] }],
        },
      },
    },
  });
  assert.deepEqual(groups.stealth.map((entry) => entry.system.kind), [
    "stealth-area",
    "stealth-area",
    "stealth-hide",
    "stealth-distract",
    "stealth-call-attention",
    "stealth-showy",
    "stealth-rune",
  ]);
});

test("Perseguição uses the active scene parameters and the participant state", () => {
  const character = actor();
  character.system.estado.perseguicao.obstaculo = true;
  const groups = buildHudActionGroups(character, {
    activeScene: {
      system: {
        tipo: "perseguicao",
        perseguicao: { recuperar: true, sacrificio: false, obstaculo: true },
      },
    },
  });
  assert.deepEqual(groups.chase.map((entry) => entry.system.kind), [
    "chase-advance",
    "chase-recover",
    "chase-warn-obstacle",
  ]);

  character.system.estado.perseguicao.derrubado = true;
  assert.deepEqual(buildHudActionGroups(character, {
    activeScene: { system: { tipo: "perseguicao", perseguicao: { recuperar: true, sacrificio: true } } },
  }).chase, []);
});

test("only relations that can still be invoked are listed", () => {
  const groups = buildHudActionGroups(actor());
  assert.deepEqual(groups.relationships.map((entry) => entry.name), ["Pessoa A"]);
  assert.equal(groups.relationships[0].system.relationshipIndex, 0);
});

test("NPCs retain their own skill and attack data without character-only actions", () => {
  const npc = actor({
    type: "npc",
    system: {
      atributos: { fisico: {}, mente: {} },
      pericias: { intimidacao: { rotulo: "Intimidação" }, percepcao: { rotulo: "Percepção" } },
    },
    items: [],
  });
  const groups = buildHudActionGroups(npc, {
    mode: "vigilia",
    attacks: [{ id: "npc-0", nome: "Garra", tipo: "corpo" }, { id: "npc-1", nome: "Rajada", tipo: "distancia" }],
    usesVigiliaCombat: true,
  });
  assert.deepEqual(groups.general.skills.map((entry) => entry.name), ["Intimidação", "Percepção"]);
  assert.deepEqual(groups.general.tests, []);
  assert.deepEqual(groups.general.conditions, []);
  assert.deepEqual(groups.combat.ranged.filter((entry) => entry.system.kind === "attack-vigilia").map((entry) => entry.system.attackId), ["npc-1"]);
  assert.deepEqual(groups.combat.melee.filter((entry) => entry.system.kind === "attack-vigilia").map((entry) => entry.system.attackId), ["npc-0"]);
  assert.deepEqual(groups.relationships, []);
});
