import { buildHudActionGroups, isSupportedHudActor } from "./token-action-hud-core.mjs";
import { FEATURE_CHANGED_HOOK, isFeatureEnabled } from "./module-settings.mjs";

const MODULE_ID = "paranormal-tweaks";
const SYSTEM_ID = "ordem-paranormal-2e";
const TOKEN_ACTION_HUD_ID = "token-action-hud-core";
const REQUIRED_CORE_MODULE_VERSION = "2.1";
const RESOURCE_TEMPLATE = "systems/" + SYSTEM_ID + "/templates/chat/recurso.hbs";

const GROUPS = {
  attributes: { id: "attributes", name: "Atributos", type: "system" },
  skills: { id: "skills", name: "Perícias", type: "system" },
  tests: { id: "tests", name: "Testes", type: "system" },
  conditions: { id: "conditions", name: "Condições", type: "system" },
  utilities: { id: "utilities", name: "Utilidades", type: "system" },

  abilities: { id: "abilities", name: "Habilidades", type: "system" },

  equipment: { id: "equipment", name: "Equipamento", type: "system" },
  tools: { id: "tools", name: "Ferramentas", type: "system" },

  investigationActions: { id: "investigation-actions", name: "Ações", type: "system" },
  accessChallenges: { id: "access-challenge-actions", name: "Ações", type: "system" },

  combatGeneral: { id: "combat-general", name: "Geral", type: "system" },
  combatRanged: { id: "combat-ranged", name: "A Distância", type: "system" },
  combatMelee: { id: "combat-melee", name: "Corpo a Corpo", type: "system" },

  stealth: { id: "stealth", name: "Ações", type: "system" },
  chase: { id: "chase", name: "Ações", type: "system" },
  relationships: { id: "relationships", name: "Invocar", type: "system" },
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

function actorFromUuid(uuid) {
  if (!uuid || typeof fromUuidSync !== "function") return null;
  const document = fromUuidSync(uuid);
  return document?.actor ?? document ?? null;
}

function participantsOf(scene) {
  return (scene?.system?.participantes ?? [])
    .map(actorFromUuid)
    .filter(Boolean);
}

function activeSceneOfType(type) {
  const scene = game.op2?.cenaAcaoAtiva?.();
  return scene?.system?.tipo === type ? scene : null;
}

function buildActorActions(actor) {
  if (!isSupportedHudActor(actor)) return null;

  const usesBetaCombat = usesVigiliaCombat();
  const activeScene = typeof game.op2?.cenaAcaoAtiva === "function"
    ? game.op2.cenaAcaoAtiva()
    : null;
  const attacks = usesBetaCombat && typeof game.op2?.vigilia?.ataquesDe === "function"
    ? game.op2.vigilia.ataquesDe(actor)
    : [];

  return buildHudActionGroups(actor, {
    mode: currentMode(),
    skillDefinitions: CONFIG.OP2?.PERICIAS ?? {},
    attacks,
    usesVigiliaCombat: usesBetaCombat && typeof game.op2?.vigilia?.atacar === "function",
    activeScene,
    sceneParticipants: participantsOf(activeScene),
    localize,
  });
}

function resolveActor(handler) {
  return handler.actor ?? handler.token?.actor ?? null;
}

function quickRoll(handler) {
  let dialogPreference = false;
  try {
    dialogPreference = game.settings.get(SYSTEM_ID, "cliqueAbreDialogo") === true;
  } catch {
    // The setting is client-side and may not yet be registered.
  }
  const opensDialog = Boolean(handler.isShift) !== dialogPreference;
  return !opensDialog;
}

function applyCurrentChatVisibility(data) {
  // Foundry V14+ uses message visibility modes and reads the current client
  // preference when no explicit mode is supplied.
  if (typeof ChatMessage.applyMode === "function") {
    return ChatMessage.applyMode(data) ?? data;
  }

  // Foundry V13 still uses the legacy rollMode setting and helper.
  let mode;
  try {
    mode = game.settings.get("core", "rollMode");
  } catch {
    mode = null;
  }
  if (typeof ChatMessage.applyRollMode === "function") {
    return ChatMessage.applyRollMode(data, mode || "roll") ?? data;
  }

  // Fallback for a Foundry build without either documented helper.
  const privateModes = new Set(["gmroll", "blindroll", "gm", "blind"]);
  const selfModes = new Set(["selfroll", "self"]);
  if (selfModes.has(mode)) {
    data.whisper = [game.user.id];
    data.blind = false;
  } else if (privateModes.has(mode)) {
    data.whisper = game.users.filter((user) => user.isGM).map((user) => user.id);
    data.blind = mode === "blindroll" || mode === "blind";
  } else {
    data.whisper = [];
    data.blind = false;
  }
  return data;
}

async function sendResourceItem(actor, item) {
  if (!actor || !item || !["habilidade", "equipamento", "ferramenta"].includes(item.type)) return null;

  const editor = foundry.applications.ux.TextEditor.implementation;
  const description = await editor.enrichHTML(item.system?.descricao ?? "", { relativeTo: item });
  const resourceCard = await foundry.applications.handlebars.renderTemplate(RESOURCE_TEMPLATE, {
    titulo: localize("OP2.Recurso.Titulo", "Habilidade ou item"),
    texto: game.i18n.format("OP2.Recurso.Card", { ator: actor.name, item: item.name }),
    descricao: description,
    atorId: actor.id,
    itemNome: item.name,
    rotuloConceder: localize("OP2.Recurso.Conceder", "Conceder +1 passo"),
  });
  const useButton = '<div class="op2-card__acoes"><button type="button" class="op2-botao op2-botao--pequeno" data-pt-use-resource>' +
    localize("OP2.Combate2.usar", "Usar") + "</button></div>";
  const content = resourceCard.replace(
    '<div class="op2-card__acoes" data-op2-gm>',
    useButton + '<div class="op2-card__acoes" data-op2-gm>',
  );

  const message = applyCurrentChatVisibility({
    content,
    speaker: ChatMessage.getSpeaker({ actor }),
    flags: {
      [SYSTEM_ID]: { tipo: "recurso", atorId: actor.id },
      [MODULE_ID]: { tokenActionHudResource: true, actorUuid: actor.uuid },
    },
  });
  await ChatMessage.create(message);
  return item;
}

async function chooseSceneAlly(actor, scene) {
  const others = participantsOf(scene).filter((candidate) =>
    candidate.type === "personagem" && candidate.uuid !== actor.uuid);
  if (!others.length) return actor;

  const candidates = [actor, ...others];
  const options = candidates.map((candidate) =>
    '<option value="' + foundry.utils.escapeHTML(candidate.uuid) + '">' +
    foundry.utils.escapeHTML(candidate.name) + "</option>",
  ).join("");
  const uuid = await foundry.applications.api.DialogV2.prompt({
    window: { title: actor.name },
    content: '<div class="form-group"><select name="aliado">' + options + "</select></div>",
    ok: { callback: (_event, button) => button.form.elements.aliado.value },
    rejectClose: false,
  });
  return candidates.find((candidate) => candidate.uuid === uuid) ?? null;
}

async function performShowyStealthAction(actor) {
  const hiding = actor.system.estado?.furtividade?.esconderijo ?? [];
  if (!hiding.length) return null;

  await actor.update({
    "system.estado.furtividade.esconderijo": hiding.slice(1),
  });

  const title = localize("OP2.Furtividade.Chamativa", "Ação chamativa");
  const text = game.i18n.format("OP2.Furtividade.PerdeuDado", {
    ator: foundry.utils.escapeHTML(actor.name),
  });
  const message = applyCurrentChatVisibility({
    content: '<div class="op2 op2-card op2-card--investigacao"><header class="op2-card__topo">' +
      '<span class="op2-tag op2-tag--pequena">' + foundry.utils.escapeHTML(title) +
      '</span></header><p class="op2-card__texto">' + text + "</p></div>",
    speaker: ChatMessage.getSpeaker({ actor }),
    flags: { [SYSTEM_ID]: { tipo: "acao-furtividade", atorId: actor.id } },
  });
  await ChatMessage.create(message);
  return true;
}

async function openInvestigationChallenges(actor) {
  // The OP2 public API already creates and renders AcoesInvestigacaoApp.
  // Rendering it again here causes duplicate work and can race the tab change.
  const app = game.op2?.acoesInvestigacao?.(actor);
  if (!app) return null;
  if (typeof app.changeTab === "function") {
    app.changeTab("desafios", "principal");
  }
  return app;
}

function OP2SystemManagerFactory(coreApi) {
  const BaseSystemManager = coreApi.SystemManager;
  const BaseActionHandler = coreApi.ActionHandler;
  const BaseRollHandler = coreApi.RollHandler;

  class OP2ActionHandler extends BaseActionHandler {
    async buildSystemActions() {
      const actor = resolveActor(this);
      if (!isFeatureEnabled("tokenActionHud") || !isSupportedHudActor(actor)) return;

      const groups = buildActorActions(actor);
      if (!groups) return;

      const mapping = [
        ["attributes", groups.general.attributes],
        ["skills", groups.general.skills],
        ["tests", groups.general.tests],
        ["conditions", groups.general.conditions],
        ["utilities", groups.general.utilities],

        ["abilities", groups.abilities.items],
        ["equipment", groups.inventory.equipment],
        ["tools", groups.inventory.tools],

        ["investigationActions", groups.investigation.actions],

        ["combatGeneral", groups.combat.general],
        ["combatRanged", groups.combat.ranged],
        ["combatMelee", groups.combat.melee],

        ["stealth", groups.stealth],
        ["chase", groups.chase],
        ["accessChallenges", groups.accessChallenges],
        ["relationships", groups.relationships],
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
      if (!isFeatureEnabled("tokenActionHud") || !actor || !actionData || !isSupportedHudActor(actor)) return;

      const quick = quickRoll(this);

      switch (actionData.kind) {
        case "roll": {
          if (typeof game.op2?.rolarTeste !== "function") {
            ui.notifications.warn("A API de rolagem do Ordem Paranormal 2 não está disponível.");
            return;
          }
          const rollOptions = actionData.rollType === "attribute"
            ? { chaveAtributo: actionData.rollKey }
            : { chavePericia: actionData.rollKey };
          await game.op2.rolarTeste(actor, { ...rollOptions, rapido: quick });
          return;
        }

        case "fall-test": {
          if (currentMode() === "vigilia" && typeof game.op2?.vigilia?.rolarTesteBeta === "function") {
            await game.op2.vigilia.rolarTesteBeta(actor, actionData.fallType === "injury" ? "lesao" : "trauma", {
              rapido: quick,
            });
            return;
          }
          if (typeof game.op2?.rolarTesteDeQueda === "function") {
            await game.op2.rolarTesteDeQueda(actor, actionData.fallType === "injury" ? "ferimento" : "trauma", {
              rapido: quick,
            });
          }
          return;
        }

        case "chat-item": {
          const item = actor.items.get(actionData.itemId);
          if (item) await sendResourceItem(actor, item);
          return;
        }

        case "store-bonus-die": {
          if (!Array.isArray(actor.system.estado?.bonus)) return;

          const bonus = await foundry.applications.api.DialogV2.prompt({
            window: { title: localize("OP2.Condicao2.PorDado", "Guardar Dado") },
            content: '<div class="form-group"><select name="dado">' +
              ["d4", "d6", "d8", "d10", "d12"].map((die) => '<option value="' + die + '">' + die + "</option>").join("") +
              '</select><input type="text" name="rotulo" placeholder="' +
              localize("OP2.Relacao.Rotulo", "Rótulo") + '"></div>',
            ok: {
              callback: (_event, button) => ({
                dado: button.form.elements.dado.value,
                rotulo: button.form.elements.rotulo.value.trim(),
              }),
            },
            rejectClose: false,
          });
          if (!bonus) return;

          const currentBonus = actor.system.estado?.bonus;
          if (!Array.isArray(currentBonus)) return;
          await actor.update({ "system.estado.bonus": [...currentBonus, bonus] });
          return;
        }

        case "access-reach":
          if (typeof game.op2?.alcancar === "function") {
            await game.op2.alcancar(actor, { modo: actionData.reachMode, rapido: quick });
          }
          return;

        case "access-sustain":
          if (typeof game.op2?.sustentar === "function") {
            await game.op2.sustentar(actor, { rapido: quick });
          }
          return;

        case "open-access-challenges":
          await openInvestigationChallenges(actor);
          return;

        case "condition-pavor":
          if (typeof game.op2?.vigilia?.receberPavor === "function") {
            await game.op2.vigilia.receberPavor(actor);
          }
          return;

        case "investigation-help":
          if (typeof game.op2?.ajudar === "function") await game.op2.ajudar(actor);
          return;

        case "investigation-recap":
          if (typeof game.op2?.recapitular === "function") {
            await game.op2.recapitular(actor, { rapido: quick });
          }
          return;

        case "investigation-share":
          if (typeof game.op2?.compartilhar === "function") await game.op2.compartilhar(actor);
          return;

        case "attack-modern":
          if (typeof game.op2?.atacar === "function") await game.op2.atacar(actor, { rapido: false });
          return;

        case "attack-vigilia": {
          const attack = game.op2?.vigilia?.ataquesDe?.(actor)
            ?.find((entry) => entry.id === actionData.attackId);
          if (!attack || typeof game.op2?.vigilia?.atacar !== "function") return;
          await game.op2.vigilia.atacar(actor, attack, {
            cena: activeSceneOfType("combate"),
            rapido: false,
          });
          return;
        }

        case "combat-general": {
          const action = game.op2?.vigilia?.acaoGeral;
          if (typeof action === "function") {
            await action(actor, actionData.generalAction, { cena: activeSceneOfType("combate") });
          }
          return;
        }

        case "combat-opposed": {
          const action = game.op2?.vigilia?.acaoOposta;
          if (typeof action === "function") {
            await action(actor, actionData.opposedAction, { cena: activeSceneOfType("combate"), rapido: false });
          }
          return;
        }

        case "combat-manoeuvre": {
          const action = game.op2?.vigilia?.manobra;
          if (typeof action === "function") {
            await action(actor, actionData.manoeuvre, { cena: activeSceneOfType("combate"), rapido: false });
          }
          return;
        }

        case "combat-analyze":
          if (typeof game.op2?.vigilia?.analisar === "function") await game.op2.vigilia.analisar(actor);
          return;

        case "combat-investigate":
          await game.op2?.acoesInvestigacao?.(actor);
          return;

        case "combat-release": {
          const action = game.op2?.vigilia?.soltar;
          if (typeof action === "function") {
            await action(actor, { cena: activeSceneOfType("combate"), rapido: false });
          }
          return;
        }

        case "stealth-hideout-test":
          if (typeof game.op2?.vigilia?.testeDeEsconderijo === "function") {
            await game.op2.vigilia.testeDeEsconderijo(actor, { rapido: quick });
          }
          return;

        case "stealth-area": {
          const scene = activeSceneOfType("furtividade");
          const areaAction = scene?.system?.furtividade?.areas?.[scene.system.areaAtual]?.acoes?.[actionData.areaActionIndex];
          if (scene && areaAction && typeof game.op2?.vigilia?.acaoDeArea === "function") {
            await game.op2.vigilia.acaoDeArea(actor, scene, areaAction, { rapido: quick });
          }
          return;
        }

        case "stealth-hide": {
          const scene = activeSceneOfType("furtividade");
          if (scene && typeof game.op2?.vigilia?.esconderSe === "function") {
            await game.op2.vigilia.esconderSe(actor, scene, { rapido: quick });
          }
          return;
        }

        case "stealth-distract": {
          const scene = activeSceneOfType("furtividade");
          if (!scene || typeof game.op2?.vigilia?.distrair !== "function") return;
          const ally = await chooseSceneAlly(actor, scene);
          if (ally) await game.op2.vigilia.distrair(actor, scene, { aliado: ally, rapido: quick });
          return;
        }

        case "stealth-call-attention": {
          const scene = activeSceneOfType("furtividade");
          if (!scene || typeof game.op2?.vigilia?.chamarAtencaoPara !== "function") return;
          const ally = await chooseSceneAlly(actor, scene);
          if (ally) await game.op2.vigilia.chamarAtencaoPara(actor, ally, scene);
          return;
        }

        case "stealth-showy":
          await performShowyStealthAction(actor);
          return;

        case "stealth-rune":
          if (typeof game.op2?.vigilia?.usarRuna === "function") await game.op2.vigilia.usarRuna(actor);
          return;

        case "chase-advance": {
          const scene = activeSceneOfType("perseguicao");
          if (scene && typeof game.op2?.vigilia?.avancar === "function") {
            await game.op2.vigilia.avancar(actor, scene, { rapido: quick });
          }
          return;
        }

        case "chase-recover": {
          const scene = activeSceneOfType("perseguicao");
          if (scene && typeof game.op2?.vigilia?.recuperarFolego === "function") {
            await game.op2.vigilia.recuperarFolego(actor, scene);
          }
          return;
        }

        case "chase-sacrifice": {
          const scene = activeSceneOfType("perseguicao");
          if (scene && typeof game.op2?.vigilia?.sacrificio === "function") {
            await game.op2.vigilia.sacrificio(actor, scene);
          }
          return;
        }

        case "chase-warn-obstacle": {
          const scene = activeSceneOfType("perseguicao");
          if (!scene) return;
          const others = participantsOf(scene).filter((other) =>
            other.type === "personagem"
            && other.uuid !== actor.uuid
            && !other.system.estado?.perseguicao?.obstaculo);
          if (!game.user.isGM && !game.users.activeGM) {
            ui.notifications.warn(localize("OP2.Aviso.SemMestreOnline", "Nenhum mestre está online."));
            return;
          }
          for (const other of others) {
            if (game.user.isGM) {
              await other.update({ "system.estado.perseguicao.avisado": true });
            } else {
              // Reuses the system's registered GM-side socket action because its
              // avisarDaVala helper is not part of the public game.op2 API.
              game.socket.emit("system." + SYSTEM_ID, {
                acao: "vigilia-avisado",
                dados: { atorUuid: other.uuid },
              });
            }
          }
          const title = localize("OP2.Perseguicao.Vala", "Aviso da vala");
          const text = game.i18n.format("OP2.Perseguicao.Avisou", {
            ator: foundry.utils.escapeHTML(actor.name),
          });
          const message = applyCurrentChatVisibility({
            content: '<div class="op2 op2-card op2-card--investigacao"><header class="op2-card__topo">' +
              '<span class="op2-tag op2-tag--pequena">' + foundry.utils.escapeHTML(title) +
              '</span></header><p class="op2-card__texto">' + text + "</p></div>",
            speaker: ChatMessage.getSpeaker({ actor }),
            flags: { [SYSTEM_ID]: { tipo: "aviso-perseguicao", atorId: actor.id } },
          });
          await ChatMessage.create(message);
          return true;
        }

        case "relationship-invoke":
          if (typeof game.op2?.vigilia?.invocarRelacao === "function") {
            await game.op2.vigilia.invocarRelacao(actor, actionData.relationshipIndex);
          }
          return;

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
            nestId: "general",
            id: "general",
            name: "Geral",
            groups: [
              { ...GROUPS.attributes, nestId: "general_attributes" },
              { ...GROUPS.skills, nestId: "general_skills" },
              { ...GROUPS.tests, nestId: "general_tests" },
              { ...GROUPS.conditions, nestId: "general_conditions" },
              { ...GROUPS.utilities, nestId: "general_utilities" },
            ],
          },
          {
            nestId: "abilities",
            id: "abilities",
            name: "Habilidades",
            groups: [
              { ...GROUPS.abilities, nestId: "abilities_items" },
            ],
          },
          {
            nestId: "inventory",
            id: "inventory",
            name: "Inventário",
            groups: [
              { ...GROUPS.equipment, nestId: "inventory_equipment" },
              { ...GROUPS.tools, nestId: "inventory_tools" },
            ],
          },
          {
            nestId: "investigation",
            id: "investigation",
            name: "Investigação",
            groups: [
              { ...GROUPS.investigationActions, nestId: "investigation_actions" },
            ],
          },
          {
            nestId: "combat",
            id: "combat",
            name: "Combate",
            groups: [
              { ...GROUPS.combatGeneral, nestId: "combat_general" },
              { ...GROUPS.combatRanged, nestId: "combat_ranged" },
              { ...GROUPS.combatMelee, nestId: "combat_melee" },
            ],
          },
          {
            nestId: "stealth",
            id: "stealth",
            name: "Furtividade",
            groups: [
              { ...GROUPS.stealth, nestId: "stealth_actions" },
            ],
          },
          {
            nestId: "chase",
            id: "chase",
            name: "Perseguição",
            groups: [
              { ...GROUPS.chase, nestId: "chase_actions" },
            ],
          },
          {
            nestId: "access-challenges",
            id: "access-challenges",
            name: "Desafios de Acesso",
            groups: [
              { ...GROUPS.accessChallenges, nestId: "access_challenge_actions" },
            ],
          },
          {
            nestId: "relationships",
            id: "relationships",
            name: "Relações",
            groups: [
              { ...GROUPS.relationships, nestId: "relationships_invokable" },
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

function registerResourceUseButton() {
  Hooks.on(FEATURE_CHANGED_HOOK, (feature, enabled) => {
    if (feature !== "tokenActionHud") return;
    for (const button of globalThis.document?.querySelectorAll?.("[data-pt-use-resource]") ?? []) {
      button.hidden = enabled !== true;
    }
  });

  Hooks.on("renderChatMessageHTML", (message, html) => {
    const flags = message.flags?.[MODULE_ID];
    if (!flags?.tokenActionHudResource) return;

    const button = html?.querySelector?.("[data-pt-use-resource]");
    if (!button) return;
    button.hidden = !isFeatureEnabled("tokenActionHud");

    // The action belongs to the player who declared the item; other viewers
    // still see the description card but not a button they cannot use.
    if (message.author?.id !== game.user.id) {
      button.remove();
      return;
    }

    button.addEventListener("click", async (event) => {
      event.preventDefault();
      event.stopPropagation();
      if (button.disabled || !isFeatureEnabled("tokenActionHud")) return;
      button.disabled = true;

      try {
        const actor = typeof fromUuid === "function"
          ? await fromUuid(flags.actorUuid)
          : actorFromUuid(flags.actorUuid);
        if (!actor?.isOwner) {
          ui.notifications.warn(localize("OP2.Aviso.SemPermissao", "Você não tem permissão para usar este personagem."));
          button.disabled = false;
          return;
        }

        const useAction = game.op2?.vigilia?.acaoGeral;
        if (typeof useAction !== "function") {
          ui.notifications.warn("A ação geral de combate do Ordem Paranormal 2 não está disponível.");
          button.disabled = false;
          return;
        }

        await useAction(actor, "usar", { cena: activeSceneOfType("combate") });
        button.textContent = localize("OP2.Combate2.usado", "Usado");
      } catch (error) {
        console.error("[" + MODULE_ID + "] Failed to use an item from its HUD chat card.", error);
        button.disabled = false;
      }
    });
  });
}

/**
 * Register the Token Action HUD Core companion adapter when that optional module
 * is present. We never patch Core or the upstream Ordem Paranormal system.
 */
export function registerTokenActionHud() {
  if (game.system?.id !== SYSTEM_ID) return false;
  if (game.modules?.get?.(TOKEN_ACTION_HUD_ID)?.active !== true) return false;
  registerResourceUseButton();

  Hooks.once("tokenActionHudCoreApiReady", (coreModule) => {
    const coreApi = coreModule?.api;
    if (!coreApi?.SystemManager || !coreApi?.ActionHandler || !coreApi?.RollHandler) {
      console.warn("[" + MODULE_ID + "] Token Action HUD Core API not found; the OP2 HUD adapter was not registered.");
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
    console.info("[" + MODULE_ID + "] Token Action HUD adapter for Ordem Paranormal 2 registered.");
  });
}
