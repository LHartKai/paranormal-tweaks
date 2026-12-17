/**
 * Pure data preparation for the Token Action HUD adapter.
 * This file intentionally has no Foundry globals so its actor/action mapping can
 * be tested independently from a running game.
 */

const SUPPORTED_ACTOR_TYPES = new Set(["personagem", "npc"]);
const HUD_ITEM_TYPES = new Set(["habilidade", "equipamento", "ferramenta"]);
const GENERAL_COMBAT_ACTIONS = [
  "defender", "mirar", "preparar", "usar", "erguer",
  "erguerLivre", "sacar", "sacarLivre", "jogarSe",
];
const MELEE_MANOEUVRES = ["agarrar", "derrubar", "desarmar", "empurrar", "quebrar"];

export function isSupportedHudActor(actor) {
  return Boolean(actor)
    && SUPPORTED_ACTOR_TYPES.has(actor.type)
    && Boolean(actor.system?.atributos);
}

function fallbackLabel(value) {
  return String(value ?? "")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[._-]+/g, " ")
    .replace(/^\w/, (letter) => letter.toLocaleUpperCase());
}

function localized(localize, key, fallback) {
  if (typeof localize !== "function") return fallback;
  const value = localize(key, fallback);
  return value && value !== key ? value : fallback;
}

function makeAction({ id, name, kind, img, isItem = false, ...system }) {
  return {
    id,
    name,
    ...(img ? { img } : {}),
    ...(isItem ? { isItem: true } : {}),
    system: { kind, ...system },
  };
}

function hasCondition(actor, condition) {
  const conditions = actor.system?.estado?.condicoes;
  if (typeof conditions?.has === "function") return conditions.has(condition);
  return Array.isArray(conditions) && conditions.includes(condition);
}

function sortedItems(actor, type) {
  return [...(actor.items ?? [])]
    .filter((item) => item.type === type)
    .sort((a, b) => String(a.name).localeCompare(String(b.name), "pt-BR"));
}

function useResourceAction(slot, localize) {
  return [makeAction({
    id: "use-ability-or-item:" + slot,
    name: localized(localize, "OP2.Recurso.Titulo", "Usar Item ou Habilidade"),
    kind: "use-ability-or-item",
  })];
}

function chatItemActions(actor, type) {
  return sortedItems(actor, type).map((item) => makeAction({
    id: "chat-item:" + item.id,
    name: item.name,
    kind: "chat-item",
    itemId: item.id,
    itemType: item.type,
    isItem: true,
    img: item.img,
  }));
}

function buildCombatActions(actor, { attacks, usesVigiliaCombat, participants, localize }) {
  if (!usesVigiliaCombat) {
    return {
      general: [makeAction({
        id: "attack:modern",
        name: localized(localize, "OP2.Combate.Atacar", "Atacar"),
        kind: "attack-modern",
      })],
      ranged: [],
      melee: [],
    };
  }

  const t = (key, fallback) => localized(localize, key, fallback);
  const general = [
    ...GENERAL_COMBAT_ACTIONS.map((qual) => makeAction({
      id: "combat:general:" + qual,
      name: t("OP2.Combate2." + qual, fallbackLabel(qual)),
      kind: "combat-general",
      generalAction: qual,
    })),
    ...["atrapalhar", "fintar"].map((qual) => makeAction({
      id: "combat:opposed:" + qual,
      name: t("OP2.Combate2." + qual, fallbackLabel(qual)),
      kind: "combat-opposed",
      opposedAction: qual,
    })),
  ];

  if ((actor.items ?? []).some((item) => item.type === "habilidade" && item.system?.mecanica === "analise")) {
    general.push(makeAction({
      id: "combat:analisar",
      name: t("OP2.Analise.Titulo", "Analisar"),
      kind: "combat-analyze",
    }));
  }
  if (actor.type === "personagem") {
    general.push(makeAction({
      id: "combat:investigar",
      name: t("OP2.CenaAcao.Investigar", "Investigar"),
      kind: "combat-investigate",
    }));
  }

  const hasOtherGrabbed = participants.some((other) =>
    other && other.uuid !== actor.uuid
    && other.type === actor.type
    && hasCondition(other, "agarrado"));
  const melee = [];
  if (hasCondition(actor, "agarrado") || hasOtherGrabbed) {
    melee.push(makeAction({
      id: "combat:soltar",
      name: t(
        hasCondition(actor, "agarrado") ? "OP2.Agarre.SoltarSe" : "OP2.Agarre.SoltarAliado",
        hasCondition(actor, "agarrado") ? "Soltar-se" : "Soltar aliado",
      ),
      kind: "combat-release",
    }));
  }

  const ranged = [];
  for (const entry of attacks) {
    const rangedAttack = entry.tipo === "distancia";
    const target = rangedAttack ? ranged : melee;
    target.push(makeAction({
      id: "attack:" + entry.id,
      name: entry.nome || fallbackLabel(entry.id),
      kind: "attack-vigilia",
      attackId: entry.id,
    }));
  }

  for (const manoeuvre of MELEE_MANOEUVRES) {
    melee.push(makeAction({
      id: "combat:manoeuvre:" + manoeuvre,
      name: t("OP2.Manobra." + manoeuvre + ".nome", fallbackLabel(manoeuvre)),
      kind: "combat-manoeuvre",
      manoeuvre,
    }));
  }

  return { general, ranged, melee };
}

/**
 * Prepare all Token Action HUD actions for one OP2 Actor.
 *
 * @param {Actor} actor
 * @param {object} options
 * @param {string} options.mode Current world mode ("moderno" or "vigilia").
 * @param {object} options.skillDefinitions CONFIG.OP2.PERICIAS.
 * @param {Array} options.attacks Attack entries from game.op2.vigilia.ataquesDe(actor).
 * @param {boolean} options.usesVigiliaCombat Whether the world uses beta combat rules.
 * @param {object|null} options.activeScene The active OP2 action scene, if any.
 * @param {Array} options.sceneParticipants Actor documents in the active action scene.
 * @param {(key:string,fallback:string)=>string} options.localize
 */
export function buildHudActionGroups(actor, {
  mode = "moderno",
  skillDefinitions = {},
  attacks = [],
  usesVigiliaCombat = false,
  activeScene = null,
  sceneParticipants = [],
  localize = (_key, fallback) => fallback,
} = {}) {
  if (!isSupportedHudActor(actor)) return null;

  const attributes = Object.entries(actor.system.atributos ?? {}).map(([key]) => {
    const fallback = fallbackLabel(key);
    return makeAction({
      id: "attribute:" + key,
      name: localized(localize, "OP2.Atributo." + key, fallback),
      kind: "roll",
      rollKey: key,
      rollType: "attribute",
    });
  });

  const skills = Object.entries(actor.system.pericias ?? [])
    .filter(([key]) => {
      if (actor.type === "npc") return true;
      const definition = skillDefinitions[key];
      if (definition?.especializada) return false;
      return !definition?.modos || definition.modos.includes(mode);
    })
    .map(([key, skill]) => {
      let fallback;
      let labelKey = "";
      if (actor.type === "npc") {
        fallback = skill.rotulo?.trim() || fallbackLabel(key);
      } else {
        const definition = skillDefinitions[key] ?? {};
        const displayKey = definition.rotulos?.[mode] ?? key;
        fallback = fallbackLabel(displayKey);
        labelKey = "OP2.Pericia." + displayKey;
      }
      return makeAction({
        id: "skill:" + key,
        name: labelKey ? localized(localize, labelKey, fallback) : fallback,
        kind: "roll",
        rollKey: key,
        rollType: "skill",
      });
    });

  if (actor.type === "personagem") {
    const genericLabel = localized(localize, "OP2.Pericia.aptidao", "Aptidão");
    for (const [key, aptitude] of Object.entries(actor.system.aptidoes ?? {})) {
      const fallback = aptitude.rotulo?.trim()
        || localized(localize, "OP2.Aptidao." + key, fallbackLabel(key));
      skills.push(makeAction({
        id: "aptitude:" + key,
        name: genericLabel + " (" + fallback + ")",
        kind: "roll",
        rollKey: "aptidao." + key,
        rollType: "skill",
      }));
    }
  }

  const tests = actor.type === "personagem" ? [
    makeAction({
      id: "test:injury",
      name: localized(localize, "OP2.Lesao.TesteTitulo", "Teste de Lesão"),
      kind: "fall-test",
      fallType: "injury",
    }),
    makeAction({
      id: "test:trauma",
      name: localized(localize, "OP2.TraumaBeta.TesteTitulo", "Teste de Trauma"),
      kind: "fall-test",
      fallType: "trauma",
    }),
  ] : [];

  const accessChallenges = [
    makeAction({
      id: "access:reach-risky",
      name: localized(localize, "OP2.Desafio.Alcancar", "Alcançar") + " (arriscado)",
      kind: "access-reach",
      reachMode: "arriscado",
    }),
    makeAction({
      id: "access:reach-safe",
      name: localized(localize, "OP2.Desafio.Alcancar", "Alcançar") + " (seguro)",
      kind: "access-reach",
      reachMode: "seguro",
    }),
    makeAction({
      id: "access:sustain",
      name: localized(localize, "OP2.Desafio.Sustentar", "Sustentar"),
      kind: "access-sustain",
    }),
    makeAction({
      id: "access:open-challenges",
      name: localized(localize, "OP2.Desafio.AbrirPainel", "Abrir painel de desafios"),
      kind: "open-access-challenges",
    }),
  ];

  const conditions = actor.type === "personagem" && actor.system.estado
    && Object.prototype.hasOwnProperty.call(actor.system.estado, "pavor")
    ? [makeAction({
      id: "condition:pavor",
      name: localized(localize, "OP2.Pavor.Receber", "Receber dado de Pavor"),
      kind: "condition-pavor",
    })]
    : [];

  const abilities = chatItemActions(actor, "habilidade");
  const equipment = chatItemActions(actor, "equipamento");
  const tools = chatItemActions(actor, "ferramenta");

  const investigation = {
    help: [makeAction({
      id: "investigation:help",
      name: localized(localize, "OP2.Acao.Ajudar", "Ajudar"),
      kind: "investigation-help",
    })],
    recap: [makeAction({
      id: "investigation:recap",
      name: localized(localize, "OP2.Investigacao.Recapitular", "Recapitular"),
      kind: "investigation-recap",
    })],
    share: [makeAction({
      id: "investigation:share",
      name: localized(localize, "OP2.Investigacao.Compartilhar", "Compartilhar"),
      kind: "investigation-share",
    })],
    useResource: useResourceAction("investigation", localize),
  };

  const combat = buildCombatActions(actor, {
    attacks,
    usesVigiliaCombat,
    participants: sceneParticipants,
    localize,
  });

  const stealth = [];
  if (activeScene?.system?.tipo === "furtividade") {
    const state = actor.system.estado?.furtividade;
    const config = activeScene.system.furtividade ?? {};
    if (actor.type === "personagem" && state) {
      if (!state.testou) {
        stealth.push(makeAction({
          id: "stealth:hideout-test",
          name: localized(localize, "OP2.Furtividade.Teste", "Teste de esconderijo"),
          kind: "stealth-hideout-test",
        }));
      } else {
        const area = config.areas?.[activeScene.system.areaAtual];
        for (const [index, areaAction] of (area?.acoes ?? []).entries()) {
          stealth.push(makeAction({
            id: "stealth:area:" + index,
            name: areaAction.nome || ("Ação " + (index + 1)),
            kind: "stealth-area",
            areaActionIndex: index,
          }));
        }
        stealth.push(
          makeAction({
            id: "stealth:hide",
            name: localized(localize, "OP2.Furtividade.Esconder", "Esconder-se"),
            kind: "stealth-hide",
          }),
          makeAction({
            id: "stealth:distract",
            name: localized(localize, "OP2.Furtividade.Distrair", "Distrair"),
            kind: "stealth-distract",
          }),
          makeAction({
            id: "stealth:call-attention",
            name: localized(localize, "OP2.Furtividade.Chamar", "Chamar atenção"),
            kind: "stealth-call-attention",
          }),
          makeAction({
            id: "stealth:showy",
            name: localized(localize, "OP2.Furtividade.Chamativa", "Ação chamativa"),
            kind: "stealth-showy",
          }),
        );
        if (config.runa && !actor.system.estado.runaUsada) {
          stealth.push(makeAction({
            id: "stealth:rune",
            name: localized(localize, "OP2.Furtividade.Runa", "Usar runa"),
            kind: "stealth-rune",
          }));
        }
      }
    }
  }

  const chase = [];
  if (activeScene?.system?.tipo === "perseguicao" && actor.type === "personagem") {
    const state = actor.system.estado?.perseguicao;
    const params = activeScene.system.perseguicao ?? {};
    if (state && !state.derrubado) {
      chase.push(makeAction({
        id: "chase:advance",
        name: localized(localize, "OP2.Perseguicao.Avancar", "Avançar"),
        kind: "chase-advance",
      }));
      if (params.recuperar) {
        chase.push(makeAction({
          id: "chase:recover",
          name: localized(localize, "OP2.Perseguicao.Recuperar", "Recuperar fôlego"),
          kind: "chase-recover",
        }));
      }
      if (params.sacrificio) {
        chase.push(makeAction({
          id: "chase:sacrifice",
          name: localized(localize, "OP2.Perseguicao.Sacrificio", "Sacrifício"),
          kind: "chase-sacrifice",
        }));
      }
      if (params.obstaculo && state.obstaculo) {
        chase.push(makeAction({
          id: "chase:warn-obstacle",
          name: localized(localize, "OP2.Perseguicao.Avisar", "Avisar da vala"),
          kind: "chase-warn-obstacle",
        }));
      }
    }
  }

  const relationships = actor.type === "personagem"
    ? (actor.system.relacoes ?? [])
      .map((relation, index) => ({ relation, index }))
      .filter(({ relation }) => Number(relation.grau) > 0 && !relation.invocada)
      .map(({ relation, index }) => makeAction({
        id: "relationship:" + index,
        name: relation.com?.trim() || relation.rotulo?.trim() || ("Relação " + (index + 1)),
        kind: "relationship-invoke",
        relationshipIndex: index,
      }))
    : [];

  return {
    general: { attributes, skills, tests, accessChallenges, conditions },
    abilities: { useResource: useResourceAction("abilities", localize), items: abilities },
    inventory: {
      useResource: useResourceAction("inventory", localize),
      equipment,
      tools,
    },
    investigation,
    combat,
    stealth,
    chase,
    relationships,
  };
}
