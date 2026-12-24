/**
 * Adapter opcional entre Ordem Paranormal 2 e Sephral's Roll Requests.
 *
 * O Roll Requests ainda não oferece um ponto público de registro de adaptadores.
 * A integração importa o índice de adaptadores do próprio módulo e acrescenta
 * uma entrada ao objeto ADAPTERS exportado. Se a estrutura mudar, falha fechada.
 */

import {
  areFeatureDependenciesActive,
  isFeatureEnabled,
  isFeatureSettingEnabled,
} from "./module-settings.mjs";
import { isManualDtMessage } from "./master-controlled-dt.mjs";

export const SYSTEM_ID = "ordem-paranormal-2e";
export const ROLL_REQUESTS_ID = "sephrals-roll-requests";
export const FEATURE_ID = "sephralsRollRequests";
export const MASTER_CONTROLLED_DT_FEATURE_ID = "masterControlledDt";
export const OP2_TEST_MODULE_PATH = "/systems/ordem-paranormal-2e/module/dice/teste.mjs";

const ATTRIBUTE_FALLBACKS = {
  fisico: "Físico",
  mente: "Mente",
  emocao: "Emoção",
};
const VIGILIA_DEFAULT_APTIDOES = [
  "artes", "erudicao", "folclore", "guerra", "nobreza", "religiao",
];

function localize(key, fallback) {
  const translated = globalThis.game?.i18n?.localize?.(key);
  return translated && translated !== key ? translated : fallback;
}

function humanize(key) {
  return String(key ?? "")
    .replace(/[._-]+/g, " ")
    .replace(/\b\p{L}/gu, (letter) => letter.toLocaleUpperCase());
}

function hasExplicitRequestDt(value) {
  return value !== null && value !== undefined && value !== ""
    && Number.isFinite(Number(value));
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

/**
 * A fixed DT in a Roll Requests card is an action-owned threshold, not a
 * player-entered manual DT. Keep the value on the GM's request, but hide it
 * from players through Roll Requests' own viewFor(showDc=false) contract.
 *
 * The fallback ChatMessage content must also be scrubbed: SRR renders its own
 * card from flags later, but the plain message content can be read without it.
 */
export function applyMasterControlledDtToSephralsRequest(message, data, {
  enabled = false,
  isGM = false,
} = {}) {
  if (enabled !== true || isGM !== true) return false;

  const flags = {
    ...(data?.flags ?? {}),
    ...(message?.flags ?? {}),
  };
  const srrFlags = flags[ROLL_REQUESTS_ID];
  const request = srrFlags?.request;
  if (request?.system !== SYSTEM_ID || !hasExplicitRequestDt(request.dc)) return false;

  const protectedRequest = { ...request, showDc: false };
  const nextFlags = {
    ...flags,
    [ROLL_REQUESTS_ID]: {
      ...srrFlags,
      request: protectedRequest,
    },
  };
  const title = escapeHtml(request.title || request.label || request.key || "Solicitação de rolagem");
  const safeContent = `<p><strong>${title}</strong></p>`;

  message?.updateSource?.({ flags: nextFlags, content: safeContent });
  if (data && typeof data === "object") {
    data.flags = nextFlags;
    data.content = safeContent;
  }
  return true;
}

export function registerMasterControlledDtForSephralsRequests({
  hooks = globalThis.Hooks,
  gameRef = globalThis.game,
  isEnabled = () => isFeatureEnabled(MASTER_CONTROLLED_DT_FEATURE_ID),
} = {}) {
  if (gameRef?.system?.id !== SYSTEM_ID || typeof hooks?.on !== "function") return false;

  hooks.on("preCreateChatMessage", (message, data, _options, userId) => {
    if (userId && userId !== gameRef.user?.id) return;
    applyMasterControlledDtToSephralsRequest(message, data, {
      enabled: isEnabled(),
      isGM: gameRef.user?.isGM === true,
    });
  });
  return true;
}

function currentMode() {
  try {
    const mode = globalThis.game?.settings?.get?.(SYSTEM_ID, "modo");
    if (mode) return mode;
  } catch {
    // A ficha ainda pode estar carregando durante a preparação dos grupos.
  }
  return "moderno";
}

/**
 * Build Roll Requests groups from the public OP2 config and the actors shown in
 * its request window. NPC skills and custom aptitudes are collected per actor.
 */
export function buildOp2RollGroups({
  config = globalThis.CONFIG?.OP2,
  actors = [],
  mode = currentMode(),
  translate = localize,
} = {}) {
  const attributesConfig = config?.ATRIBUTOS ?? ATTRIBUTE_FALLBACKS;
  const attributes = Object.keys(attributesConfig).map((key) => ({
    key,
    label: translate(`OP2.Atributo.${key}`, ATTRIBUTE_FALLBACKS[key] ?? humanize(key)),
  }));

  const skills = new Map();
  const customSkillKeys = new Set();
  const addSkill = (key, label, { custom = false } = {}) => {
    const normalizedKey = String(key ?? "").trim();
    if (!normalizedKey) return;
    const normalizedLabel = String(label ?? "").trim() || humanize(normalizedKey);
    if (!skills.has(normalizedKey) || (custom && !customSkillKeys.has(normalizedKey))) {
      skills.set(normalizedKey, normalizedLabel);
      if (custom) customSkillKeys.add(normalizedKey);
    }
  };

  for (const [key, definition] of Object.entries(config?.PERICIAS ?? {})) {
    // "aptidao" is a special parent entry in OP2 config, not a standalone roll.
    if (definition?.especializada) continue;
    if (Array.isArray(definition?.modos) && !definition.modos.includes(mode)) continue;
    const visibleKey = definition?.rotulos?.[mode] ?? key;
    addSkill(
      key,
      translate(`OP2.Pericia.${visibleKey}`, humanize(visibleKey)),
    );
  }

  const modeDefaultAptitudes = mode === "vigilia"
    ? VIGILIA_DEFAULT_APTIDOES
    : (config?.APTIDOES_PADRAO ?? []);
  for (const aptitude of modeDefaultAptitudes) {
    const key = `aptidao.${aptitude}`;
    addSkill(
      key,
      translate(`OP2.Aptidao.${aptitude}`, `Aptidão (${humanize(aptitude)})`),
    );
  }

  for (const actor of actors ?? []) {
    const system = actor?.system;
    if (!system) continue;

    // The NPC sheet stores only the skills that the GM gave this NPC.
    if (actor.type === "npc") {
      for (const [key, skill] of Object.entries(system.pericias ?? {})) {
        addSkill(key, skill?.rotulo || humanize(key), { custom: Boolean(skill?.rotulo?.trim()) });
      }
    }

    const vigiliaDefaults = new Set(VIGILIA_DEFAULT_APTIDOES);
    const modernDefaults = new Set(config?.APTIDOES_PADRAO ?? []);
    const knownDefaultAptitudes = new Set([...vigiliaDefaults, ...modernDefaults]);
    const currentModeDefaults = mode === "vigilia" ? vigiliaDefaults : modernDefaults;
    for (const [key, aptitude] of Object.entries(system.aptidoes ?? {})) {
      const customLabel = aptitude?.rotulo?.trim();
      const belongsToMode = currentModeDefaults.has(key);
      const belongsToOtherMode = knownDefaultAptitudes.has(key) && !belongsToMode;
      if (!customLabel && belongsToOtherMode) continue;
      const aptitudeName = customLabel
        || translate(`OP2.Aptidao.${key}`, humanize(key));
      addSkill(`aptidao.${key}`, `Aptidão (${aptitudeName})`, { custom: Boolean(customLabel) });
    }
  }

  const sortedSkills = [...skills.entries()]
    .map(([key, label]) => ({ key, label }))
    .sort((a, b) => a.label.localeCompare(b.label, globalThis.game?.i18n?.lang ?? "pt-BR"));

  return [
    {
      type: "attribute",
      icon: "fa-person",
      cols: 3,
      options: attributes,
    },
    {
      type: "skill",
      icon: "fa-star",
      cols: 4,
      options: sortedSkills,
    },
  ].filter((group) => group.options.length);
}

function resultDegree(outcome, success) {
  if (outcome === "critico") return "criticalSuccess";
  if (outcome === "falha-critica") return "criticalFailure";
  if (typeof success === "boolean") return success ? "success" : "failure";
  if (outcome === "sucesso") return "success";
  if (outcome === "falha") return "failure";
  return null;
}

/**
 * Read OP2's RA/RB from a live OP2Roll result when available, or reconstruct
 * them from serialized DiceTerm results. The latter matters when another client
 * receives the chat message as a plain Roll: custom getters such as .resultado
 * are not guaranteed to survive serialization.
 */
export function readOp2RollReadings(roll, systemResult = roll?.resultado) {
  const rawRa = systemResult?.ra;
  const rawRb = systemResult?.rb;
  const directRa = Number(rawRa);
  const directRb = Number(rawRb);
  const hasDirectRa = rawRa !== null && rawRa !== undefined && rawRa !== ""
    && Number.isFinite(directRa);
  const hasDirectRb = rawRb !== null && rawRb !== undefined && rawRb !== ""
    && Number.isFinite(directRb);
  if (hasDirectRa && hasDirectRb) {
    return { ra: directRa, rb: directRb };
  }

  const terms = Array.isArray(roll?.dice)
    ? roll.dice
    : (Array.isArray(roll?.terms) ? roll.terms.filter(term => Number.isFinite(Number(term?.faces))) : []);
  const components = roll?.options?.componentes ?? roll?.componentes ?? [];
  if (!terms.length) {
    return {
      ra: hasDirectRa ? directRa : null,
      rb: hasDirectRb ? directRb : null,
    };
  }

  const dice = terms.map((term, index) => ({
    value: Number(term?.results?.[0]?.result),
    active: term?.results?.[0]?.active !== false,
    pavor: components[index]?.tipo === "pavor",
  })).filter(die => Number.isFinite(die.value));

  const pavor = dice.find(die => die.pavor);
  const considered = dice.filter(die => !die.pavor && (
    die.active || (pavor && die.value < pavor.value)
  ));
  const values = considered.map(die => die.value);
  return {
    ra: hasDirectRa ? directRa : (values.length ? Math.max(...values) : null),
    rb: hasDirectRb ? directRb : (values.length ? Math.min(...values) : null),
  };
}

export function evaluateOp2RollMessage(message, request = {}, {
  masterControlledDt = false,
  manualDt = isManualDtMessage(message),
} = {}) {
  const roll = message?.rolls?.[0] ?? null;
  const systemResult = roll?.resultado ?? null;
  const outcome = systemResult?.desfecho
    ?? message?.flags?.[SYSTEM_ID]?.desfecho
    ?? null;
  const total = Number(systemResult?.total ?? roll?.total);

  const { ra, rb } = readOp2RollReadings(roll, systemResult);
  const critical = systemResult?.critico === true || outcome === "critico";
  const disaster = systemResult?.falhaCritica === true || outcome === "falha-critica";

  if (!Number.isFinite(total)) {
    return {
      total: null, natural: null, success: null, degree: null,
      ra, rb, critical, disaster, hideOutcomeFromPlayers: false,
    };
  }

  const hasRequestDc = hasExplicitRequestDt(request.dc);
  let success = null;

  // The request card must judge against the GM's requested DT even if a player
  // changed the DT in the native dialog. OP2 critical outcomes always take priority.
  if (critical) {
    success = true;
  } else if (disaster) {
    success = false;
  } else if (hasRequestDc) {
    success = total >= Number(request.dc);
  } else if (typeof systemResult?.sucesso === "boolean") {
    // Keep the GM's full result in the stored request. SRR's player view is
    // filtered below when Master Controlled DT says this ordinary verdict is private.
    success = systemResult.sucesso;
  }

  const hideOutcomeFromPlayers = masterControlledDt && !manualDt && !critical && !disaster;

  return {
    total,
    natural: null,
    success,
    degree: resultDegree(outcome, success),
    ra,
    rb,
    critical,
    disaster,
    hideOutcomeFromPlayers,
  };
}

export function createSephralsRollRequestsAdapter({
  generic,
  enabled = () => true,
  getRollTest = () => globalThis.game?.op2?.rolarTeste,
  sendTestToChat = async () => {},
  getConfig = () => globalThis.CONFIG?.OP2,
  getActors = () => [],
  isMasterControlledDtEnabled = () => false,
} = {}) {
  if (!generic || typeof generic.roll !== "function" || typeof generic.evaluate !== "function") {
    throw new TypeError("A compatible Sephral's Roll Requests generic adapter is required.");
  }

  return {
    id: SYSTEM_ID,
    scheme: "d20",
    advantage: false,
    defaultDc: null,
    quick: ["skill:percepcao", "skill:furtividade", "attribute:mente"],

    groups(actors = []) {
      if (!enabled()) return [];
      return buildOp2RollGroups({
        config: getConfig(),
        actors: actors.length ? actors : getActors(),
      });
    },

    isCharacter(actor) {
      // Only real player characters enter the Party / Scene / All scopes.
      // Selected NPC tokens remain supported by their own actor data.
      return actor?.type === "personagem";
    },

    async roll(actor, request, options = {}) {
      if (request.type === "formula") {
        return generic.roll(actor, request, options);
      }

      const rollTest = getRollTest();
      if (typeof rollTest !== "function") {
        throw new Error("The Ordem Paranormal 2 roll API is not available.");
      }
      if (typeof actor?.system?.resolverChave !== "function"
        || !actor.system.resolverChave(request.key)) {
        throw new Error(`${actor?.name ?? "Actor"} has no OP2 test "${request.key}".`);
      }

      const contest = Boolean(request.contest);
      const hasRequestDc = hasExplicitRequestDt(request.dc);
      const masterControlledDt = isMasterControlledDtEnabled() === true;
      const hiddenDc = request.showDc === false && hasRequestDc;
      const dt = hasRequestDc ? Number(request.dc) : undefined;

      // Master Controlled DT owns the secrecy of explicit/action-owned values.
      // Keep the actual DT on OP2Roll so the system still calculates criticals
      // and disasters; its own hooks hide the DT and ordinary verdict from players.
      // Without the feature, retain SRR's existing semDT behavior for hidden DCs.
      const useSystemHiddenDt = hiddenDc && !masterControlledDt;
      const groups = buildOp2RollGroups({
        config: getConfig(),
        actors: [actor],
      });
      const label = request.label
        || groups.flatMap((group) => group.options)
          .find((option) => option.key === request.key)?.label
        || request.key;

      // Ask OP2 to run the exact same native test, but suppress its immediate
      // chat publication. With semCard:true, rolarTeste awaits showForRoll()
      // before returning (including post-roll choices/reactions when present).
      const roll = await rollTest(actor, {
        chavePericia: request.key,
        dt: contest || useSystemHiddenDt ? null : dt,
        semDT: contest || useSystemHiddenDt,
        oposto: contest,
        contexto: label,
        rapido: options.fastForward === true,
        semCard: true,
      });

      // null means the user cancelled the native OP2 test dialog.
      if (!roll) return false;

      // Publish the native OP2 chat card only after Dice So Nice has finished.
      // OP2's own exporter sets dice-so-nice.skip so the same roll is not
      // animated for a second time when this delayed message enters the chat.
      await sendTestToChat(roll, actor, { pularDados3D: true });
      return roll;
    },

    matches(message, request) {
      if (request.type === "formula") {
        return generic.matches?.(message, request) ?? null;
      }
      if (message?.flags?.[SYSTEM_ID]?.tipo !== "teste") return false;

      // The pending marker carries the requested OP2 key. Match the actual
      // component list so concurrent requests for different skills/attributes
      // belonging to the same actor cannot claim one another's roll message.
      const expectedKey = `pericia.${request.key}`;
      return (message.rolls ?? []).some((roll) =>
        (roll?.componentes ?? roll?.options?.componentes ?? [])
          .some((component) => component?.chave === expectedKey),
      );
    },

    evaluate(message, request) {
      if (request.type === "formula") {
        return generic.evaluate(message, request);
      }
      return evaluateOp2RollMessage(message, request, {
        masterControlledDt: isMasterControlledDtEnabled() === true,
        manualDt: isManualDtMessage(message),
      });
    },
  };
}

export function sephralsAdapterImportUrl(moduleRecord) {
  const modulePath = String(moduleRecord?.path || `modules/${ROLL_REQUESTS_ID}`)
    .replace(/\/+$/g, "");
  const absolutePath = modulePath.startsWith("/") ? modulePath : `/${modulePath}`;
  return `${absolutePath}/scripts/adapters/index.mjs`;
}

/**
 * Install a defensive bridge into Roll Requests' exported adapter registry.
 * There is no public adapter-registration API yet, so only the minimum known
 * exports are touched. Any incompatible future version is left unmodified.
 */
export async function registerSephralsRollRequests({
  importAdapterModule = (url) => import(url),
  importOp2TestModule = (url) => import(url),
  gameRef = globalThis.game,
  hooks = globalThis.Hooks,
  isMasterControlledDtEnabled = () => isFeatureEnabled(MASTER_CONTROLLED_DT_FEATURE_ID),
} = {}) {
  if (gameRef?.system?.id !== SYSTEM_ID) return false;

  const moduleRecord = gameRef.modules?.get?.(ROLL_REQUESTS_ID);
  if (!moduleRecord || moduleRecord.active !== true) return false;
  if (!areFeatureDependenciesActive(FEATURE_ID)) return false;
  if (typeof gameRef.op2?.rolarTeste !== "function") {
    console.warn("[paranormal-tweaks] OP2 roll API unavailable; Sephral's Roll Requests integration skipped.");
    return false;
  }

  try {
    const upstream = await importAdapterModule(sephralsAdapterImportUrl(moduleRecord));
    const op2TestModule = await importOp2TestModule(OP2_TEST_MODULE_PATH);
    if (typeof op2TestModule?.enviarParaChat !== "function") {
      console.warn("[paranormal-tweaks] OP2 chat publisher unavailable; Sephral's Roll Requests integration skipped safely.");
      return false;
    }
    if (!upstream?.ADAPTERS || typeof upstream.ADAPTERS !== "object"
      || typeof upstream.generic?.roll !== "function"
      || typeof upstream.generic?.evaluate !== "function") {
      console.warn("[paranormal-tweaks] Sephral's Roll Requests adapter API changed; integration skipped safely.");
      return false;
    }

    const adapter = createSephralsRollRequestsAdapter({
      generic: upstream.generic,
      enabled: () => isFeatureSettingEnabled(FEATURE_ID),
      getRollTest: () => gameRef.op2?.rolarTeste,
      sendTestToChat: (roll, actor, options) => op2TestModule.enviarParaChat(roll, actor, options),
      getConfig: () => globalThis.CONFIG?.OP2,
      getActors: () => gameRef.actors ?? [],
      isMasterControlledDtEnabled,
    });

    upstream.ADAPTERS[SYSTEM_ID] = adapter;
    registerMasterControlledDtForSephralsRequests({
      hooks,
      gameRef,
      isEnabled: isMasterControlledDtEnabled,
    });
    console.info("[paranormal-tweaks] Sephral's Roll Requests integration enabled for Ordem Paranormal 2.");
    return true;
  } catch (error) {
    console.warn("[paranormal-tweaks] Could not load Sephral's Roll Requests adapter bridge; integration skipped safely.", error);
    return false;
  }
}
