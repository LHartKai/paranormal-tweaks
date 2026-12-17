import { buildHudActionGroups, isSupportedHudActor } from "./token-action-hud-core.mjs";

const MODULE_ID = "paranormal-tweaks";
const SYSTEM_ID = "ordem-paranormal-2e";
const REQUIRED_CORE_MODULE_VERSION = "2.1";

const GROUPS = {
  attributes: { id: "attributes", name: "Atributos", type: "system" },
  skills: { id: "skills", name: "Perícias", type: "system" },
  aptitudes: { id: "aptitudes", name: "Aptidões", type: "system" },
  attacks: { id: "attacks", name: "Ataques", type: "system" },
  items: { id: "items", name: "Itens", type: "system" },
  utilities: { id: "utilities", name: "Ações", type: "system" },
};

function localize(key, fallback) {
  const value = game.i18n.localize(key);
  return value && value !== key ? value : fallback;
}

function usesVigiliaCombat() {
  let mode = "moderno";
  let modernCombat = false;
  try {
    mode = game.settings.get(SYSTEM_ID, "modo") ?? "moderno";
    modernCombat = game.settings.get(SYSTEM_ID, "combateNovoModerno") === true;
  } catch {
    // Settings may not be available during early initialization.
  }
  return mode === "vigilia" || modernCombat;
}

function currentMode() {
  try {
    return game.settings.get(SYSTEM_ID, "modo") ?? "moderno";
  } catch {
    return "moderno";
  }
}

function buildActorActions(actor) {
  if (!isSupportedHudActor(actor)) return null;

  const usesBetaCombat = usesVigiliaCombat();
  const attacks = usesBetaCombat && typeof game.op2?.vigilia?.ataquesDe === "function"
    ? game.op2.vigilia.ataquesDe(actor)
    : [];

  return buildHudActionGroups(actor, {
    mode: currentMode(),
    skillDefinitions: CONFIG.OP2?.PERICIAS ?? {},
    attacks,
    usesVigiliaCombat: usesBetaCombat && typeof game.op2?.vigilia?.atacar === "function",
    localize,
  });
}

function resolveActor(handler) {
  return handler.actor ?? handler.token?.actor ?? null;
}

class OP2SystemManagerFactory {
  constructor(coreApi) {
    const BaseSystemManager = coreApi.SystemManager;
    const BaseActionHandler = coreApi.ActionHandler;
    const BaseRollHandler = coreApi.RollHandler;

    class OP2ActionHandler extends BaseActionHandler {
      async buildSystemActions() {
        const actor = resolveActor(this);
        if (!isSupportedHudActor(actor)) return;

        const groups = buildActorActions(actor);
        if (!groups) return;

        const mapping = [
          ["attributes", groups.attributes],
          ["skills", groups.skills],
          ["aptitudes", groups.aptitudes],
          ["attacks", groups.combat],
          ["items", groups.items],
          ["utilities", groups.utilities],
        ];

        for (const [groupId, actions] of mapping) {
          if (actions.length) {
            this.addActions(actions, { id: GROUPS[groupId].id, type: GROUPS[groupId].type });
          }
        }
      }
    }

    class OP2RollHandler extends BaseRollHandler {
      async handleActionClick(_event, _buttonValue) {
        const actor = resolveActor(this);
        const actionData = this.action?.system;
        if (!actor || !actionData || !isSupportedHudActor(actor)) return;

        switch (actionData.kind) {
          case "roll": {
            if (typeof game.op2?.rolarTeste !== "function") {
              ui.notifications.warn("A API de rolagem do Ordem Paranormal 2 não está disponível.");
              return;
            }
            let dialogPreference = false;
            try {
              dialogPreference = game.settings.get(SYSTEM_ID, "cliqueAbreDialogo") === true;
            } catch {
              // The setting is client-side and may not yet be registered.
            }
            const opensDialog = Boolean(this.isShift) !== dialogPreference;
            await game.op2.rolarTeste(actor, {
              chavePericia: actionData.rollKey,
              rapido: !opensDialog,
            });
            return;
          }

          case "use-ability-or-item":
            if (typeof game.op2?.usarHabilidadeOuItem === "function") {
              await game.op2.usarHabilidadeOuItem(actor);
            }
            return;

          case "item-sheet": {
            const item = actor.items.get(actionData.itemId);
            if (!item) return;
            if (this.isRenderItem?.()) {
              this.renderItem(actor, actionData.itemId);
              return;
            }
            item.sheet?.render({ force: true });
            return;
          }

          case "attack-modern":
            if (typeof game.op2?.atacar === "function") {
              await game.op2.atacar(actor, { rapido: false });
            }
            return;

          case "attack-vigilia": {
            const attack = game.op2?.vigilia?.ataquesDe?.(actor)
              ?.find((entry) => entry.id === actionData.attackId);
            if (!attack || typeof game.op2?.vigilia?.atacar !== "function") return;
            await game.op2.vigilia.atacar(actor, attack, { rapido: false });
            return;
          }

          default:
            return;
        }
      }
    }

    return class OP2SystemManager extends BaseSystemManager {
      getActionHandler() {
        return new OP2ActionHandler();
      }

      getAvailableRollHandlers() {
        // Core accepts "core" or an active module ID as a Roll Handler choice.
        // The system companion supplies the implementation behind the "core" choice.
        return { core: "Ordem Paranormal 2" };
      }

      getRollHandler(rollHandlerId) {
        return rollHandlerId === "core" ? new OP2RollHandler() : null;
      }

      async registerDefaults() {
        const groups = Object.values(GROUPS);
        return {
          layout: [
            {
              nestId: "tests",
              id: "tests",
              name: "Testes",
              groups: [
                { ...GROUPS.attributes, nestId: "tests_attributes" },
                { ...GROUPS.skills, nestId: "tests_skills" },
                { ...GROUPS.aptitudes, nestId: "tests_aptitudes" },
              ],
            },
            {
              nestId: "combat",
              id: "combat",
              name: "Combate",
              groups: [
                { ...GROUPS.attacks, nestId: "combat_attacks" },
              ],
            },
            {
              nestId: "inventory",
              id: "inventory",
              name: "Inventário",
              groups: [
                { ...GROUPS.items, nestId: "inventory_items" },
                { ...GROUPS.utilities, nestId: "inventory_utilities" },
              ],
            },
          ],
          groups,
        };
      }

      registerStyles() {
        return {};
      }
    };
  }
}

/**
 * Register the Token Action HUD Core companion adapter when that optional module
 * is present. We never patch Core or the upstream Ordem Paranormal system.
 */
export function registerTokenActionHud() {
  if (game.system?.id !== SYSTEM_ID) return;

  Hooks.once("tokenActionHudCoreApiReady", (coreModule) => {
    const coreApi = coreModule?.api;
    if (!coreApi?.SystemManager || !coreApi?.ActionHandler || !coreApi?.RollHandler) {
      console.warn(`[${MODULE_ID}] Token Action HUD Core API not found; the OP2 HUD adapter was not registered.`);
      return;
    }

    const module = game.modules.get(MODULE_ID);
    if (!module) return;

    const SystemManager = OP2SystemManagerFactory(coreApi);
    module.api = {
      ...(module.api ?? {}),
      requiredCoreModuleVersion: REQUIRED_CORE_MODULE_VERSION,
      SystemManager,
    };

    Hooks.call("tokenActionHudSystemReady", module);
    console.info(`[${MODULE_ID}] Token Action HUD adapter for Ordem Paranormal 2 registered.`);
  });
}
