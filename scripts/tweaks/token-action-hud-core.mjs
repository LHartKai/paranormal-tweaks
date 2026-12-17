/**
 * Pure data preparation for the Token Action HUD adapter.
 * This file intentionally has no Foundry globals so its actor/action mapping can
 * be tested independently from a running game.
 */

const SUPPORTED_ACTOR_TYPES = new Set(["personagem", "npc"]);
const HUD_ITEM_TYPES = new Set(["habilidade", "equipamento", "ferramenta"]);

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

function action({ id, name, kind, img, isItem = false, ...system }) {
  return {
    id,
    name,
    ...(img ? { img } : {}),
    ...(isItem ? { isItem: true } : {}),
    system: { kind, ...system },
  };
}

export function isSupportedHudActor(actor) {
  return Boolean(actor)
    && SUPPORTED_ACTOR_TYPES.has(actor.type)
    && Boolean(actor.system?.atributos);
}

/**
 * Prepare all system actions for one OP2 Actor.
 *
 * @param {Actor} actor
 * @param {object} options
 * @param {string} options.mode Current world mode ("moderno" or "vigilia").
 * @param {object} options.skillDefinitions CONFIG.OP2.PERICIAS.
 * @param {Array} options.attacks Attack entries from game.op2.vigilia.ataquesDe(actor).
 * @param {boolean} options.usesVigiliaCombat Whether the world uses beta combat rules.
 * @param {(key:string,fallback:string)=>string} options.localize
 */
export function buildHudActionGroups(actor, {
  mode = "moderno",
  skillDefinitions = {},
  attacks = [],
  usesVigiliaCombat = false,
  localize = (_key, fallback) => fallback,
} = {}) {
  if (!isSupportedHudActor(actor)) return null;

  const attributes = Object.entries(actor.system.atributos ?? {}).map(([key]) => {
    const fallback = fallbackLabel(key);
    const name = localized(localize, `OP2.Atributo.${key}`, fallback);
    return action({
      id: `attribute:${key}`,
      name,
      kind: "roll",
      rollKey: key,
      rollType: "attribute",
    });
  });

  const skillEntries = Object.entries(actor.system.pericias ?? {});
  const skills = skillEntries
    .filter(([key]) => {
      if (actor.type === "npc") return true;
      const definition = skillDefinitions[key];
      if (definition?.especializada) return false;
      return !definition?.modos || definition.modos.includes(mode);
    })
    .map(([key, skill]) => {
      let fallback;
      let labelKey;
      if (actor.type === "npc") {
        fallback = skill.rotulo?.trim() || fallbackLabel(key);
        labelKey = "";
      } else {
        const definition = skillDefinitions[key] ?? {};
        const displayKey = definition.rotulos?.[mode] ?? key;
        fallback = fallbackLabel(displayKey);
        labelKey = `OP2.Pericia.${displayKey}`;
      }
      const name = labelKey ? localized(localize, labelKey, fallback) : fallback;
      return action({
        id: `skill:${key}`,
        name,
        kind: "roll",
        rollKey: key,
        rollType: "skill",
      });
    });

  const aptitudes = actor.type === "personagem"
    ? Object.entries(actor.system.aptidoes ?? {}).map(([key, aptitude]) => {
      const genericLabel = localized(localize, "OP2.Pericia.aptidao", "Aptidão");
      const fallback = aptitude.rotulo?.trim()
        || localized(localize, `OP2.Aptidao.${key}`, fallbackLabel(key));
      const name = `${genericLabel} (${fallback})`;
      return action({
        id: `aptitude:${key}`,
        name,
        kind: "roll",
        rollKey: `aptidao.${key}`,
        rollType: "skill",
      });
    })
    : [];

  const items = [...(actor.items ?? [])]
    .filter((item) => HUD_ITEM_TYPES.has(item.type))
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((item) => action({
      id: `item:${item.id}`,
      name: item.name,
      kind: "item-sheet",
      itemId: item.id,
      itemType: item.type,
      isItem: true,
      img: item.img,
    }));

  const combatActions = usesVigiliaCombat
    ? attacks.map((attackEntry) => action({
      id: `attack:${attackEntry.id}`,
      name: attackEntry.nome || fallbackLabel(attackEntry.id),
      kind: "attack-vigilia",
      attackId: attackEntry.id,
    }))
    : [{
      id: "attack:modern",
      name: localized(localize, "OP2.Combate.Atacar", "Atacar"),
      system: { kind: "attack-modern" },
    }];

  const utilityActions = [{
    id: "use-ability-or-item",
    name: localized(localize, "OP2.Recurso.Titulo", "Usar habilidade ou item"),
    system: { kind: "use-ability-or-item" },
  }];

  return {
    attributes,
    skills,
    aptitudes,
    items,
    combat: combatActions,
    utilities: utilityActions,
  };
}
