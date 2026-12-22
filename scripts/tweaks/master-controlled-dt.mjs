/**
 * DT Controlada pelo Mestre.
 *
 * Only reads of the OP2 world default DT made through the system's own
 * lerConfig("dtPadrao") helper return null. Explicit DT arguments remain intact.
 */

import { FEATURE_CHANGED_HOOK, isFeatureEnabled } from "./module-settings.mjs";

const SYSTEM_ID = "ordem-paranormal-2e";
const MODULE_ID = "paranormal-tweaks";
const DEFAULT_DT_SETTING = "dtPadrao";
const MANUAL_DT_ORIGIN_FLAG = "masterControlledDtOrigin";
const MANUAL_CARD_ATTRIBUTE = "data-pt-op2-master-dt-manual";
const MANUAL_COMPONENT_MARKER = "__ptManualDtComponent";
const MANUAL_ROLL_ORIGIN_OPTION = "__ptMasterControlledDtOrigin";
const MANUAL_DIALOG_SUBMITTED = "__ptManualDtSubmitted";
const ROLL_BRIDGE_MARKER = "__ptMasterControlledDtRollBridge";
const HIDDEN_CLASS = "pt-op2-master-controlled-dt";
const STYLE_ID = "paranormal-tweaks-master-controlled-dt";
const FIELD_ATTRIBUTE = "data-pt-op2-master-dt-field";
const FRAGMENT_ATTRIBUTE = "data-pt-op2-master-dt-fragment";
const EMPTY_ATTRIBUTE = "data-pt-op2-master-dt-empty";
const RESULT_ATTRIBUTE = "data-pt-op2-master-dt-result";
const EDITABLE_ATTRIBUTE = "data-pt-op2-master-dt-editable";
const EXPLICIT_ATTRIBUTE = "data-pt-op2-master-dt-explicit";
const OP2_ROOT_SELECTOR = ".op2, [class*='op2-']";
const TEST_DIALOG_ID = "op2-teste-dialog";
const SETTINGS_GET_MARKER = "__ptMasterControlledDt";

const DT_FRAGMENT_PATTERN = /(?:\s*[·•–—-]\s*)?\s*(?:\(\s*)?\b(?:D\.?\s*T\.?|D\.?\s*C\.?)\s*(?::|=)?\s*\d+(?:[.,]\d+)?\s*\)?/gi;
const TOOLTIP_ATTRIBUTES = ["data-tooltip", "data-tippy-content", "title", "aria-label", "placeholder"];
const originalAttributes = new WeakMap();
const hookedDialogs = new WeakSet();

// This presentation tweak intentionally hides only DT labels/values and ordinary
// success/failure verdicts. Keep die faces, totals, RA/RB and Dice So Nice output visible.
export const MASTER_CONTROLLED_DT_CSS = [
  "body." + HIDDEN_CLASS + " .pt-op2-master-dt-fragment,",
  "body." + HIDDEN_CLASS + " [" + FIELD_ATTRIBUTE + "],",
  "body." + HIDDEN_CLASS + " [" + EMPTY_ATTRIBUTE + "],",
  "body." + HIDDEN_CLASS + " .op2-teste-dialog[" + EXPLICIT_ATTRIBUTE + "] .op2-teste__dificuldade {",
  "  display: none !important;",
  "}",
  "",
  "body." + HIDDEN_CLASS + " .op2-card[" + RESULT_ATTRIBUTE + "] .op2-card__desfecho--sucesso,",
  "body." + HIDDEN_CLASS + " .op2-card[" + RESULT_ATTRIBUTE + "] .op2-card__desfecho--falha {",
  "  display: none !important;",
  "}",
  "",
  "body." + HIDDEN_CLASS + " .op2-card[" + RESULT_ATTRIBUTE + "].op2-card--sucesso,",
  "body." + HIDDEN_CLASS + " .op2-card[" + RESULT_ATTRIBUTE + "].op2-card--falha {",
  "  border-left-color: var(--op2-linha-forte, currentColor) !important;",
  "}",
  "",
  "body." + HIDDEN_CLASS + " .op2-card[" + RESULT_ATTRIBUTE + "].op2-confronto .op2-confronto__veredito:not(.op2-confronto__veredito--critico):not(.op2-confronto__veredito--falha-critica) {",
  "  display: none !important;",
  "}"
].join("\n");

function thresholdExpression() {
  return new RegExp(DT_FRAGMENT_PATTERN.source, "gi");
}

export function isMasterControlledDtMode(isGM, featureEnabled = true) {
  return featureEnabled === true && isGM !== true;
}

/** Detect only the upstream system helper that reads the world's default DT. */
export function isSystemDefaultDtRead({ namespace, key, stack } = {}) {
  return namespace === SYSTEM_ID
    && key === DEFAULT_DT_SETTING
    && /module[\\/]settings[\\/]register\.mjs(?:[:?#]|$)/i.test(String(stack ?? ""));
}

/**
 * Dynamically overrides only lerConfig("dtPadrao") reads. The saved world
 * setting, its configuration UI, and explicit DT arguments are not modified.
 */
export function installMasterControlledDtReadOverride(
  settings,
  isEnabled = () => false,
  stackProvider = () => new Error().stack,
) {
  if (!settings || typeof settings.get !== "function" || settings.get[SETTINGS_GET_MARKER]) return false;

  const originalGet = settings.get;
  function patchedGet(namespace, key, ...args) {
    if (namespace === SYSTEM_ID && key === DEFAULT_DT_SETTING && isEnabled()) {
      let stack = "";
      try { stack = stackProvider(); } catch { /* preserve the actual setting read */ }
      if (isSystemDefaultDtRead({ namespace, key, stack })) return null;
    }
    return originalGet.call(this, namespace, key, ...args);
  }

  Object.defineProperty(patchedGet, SETTINGS_GET_MARKER, { value: true });
  Object.defineProperty(patchedGet, "__ptOriginalGet", { value: originalGet });
  try {
    settings.get = patchedGet;
    return settings.get === patchedGet;
  } catch {
    return false;
  }
}

function normalizeRollLabel(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLocaleLowerCase();
}

/**
 * Salto de Fé is the one OP2 action that passes the system DT_PADRAO constant
 * directly instead of reading lerConfig("dtPadrao"). Identify it by its action
 * context, never by the numeric DT (an action-owned DT can also be 7).
 */
export function isInheritedDefaultConstantRoll(rollOptions = {}) {
  return normalizeRollLabel(rollOptions.rotulo) === "salto de fe"
    && rollOptions.dt !== null
    && rollOptions.dt !== undefined
    && rollOptions.oposto !== true;
}

/**
 * Carry manual origin through the system's own OP2Roll construction and handle
 * direct use of DT_PADRAO in Salto de Fé. No roll mode or ChatMessage visibility
 * properties are read or modified here.
 */
/** Mark the exact generic-dialog component objects as manually sourced. */
export function markManualDtComponents(components) {
  if (!Array.isArray(components)) return components;
  for (const component of components) {
    if (component && typeof component === "object") {
      Object.defineProperty(component, MANUAL_COMPONENT_MARKER, { value: true });
    }
  }
  return components;
}

export function installMasterControlledDtRollBridge(
  op2Api,
  isEnabled = () => false,
) {
  const RollClass = op2Api?.OP2Roll;
  const original = RollClass?.paraComponentes;
  if (!RollClass || typeof original !== "function" || original[ROLL_BRIDGE_MARKER]) return false;

  function patchedParaComponentes(components, options = {}) {
    const nextOptions = { ...options };
    const manualOrigin = Array.isArray(components) && components.some((component) => component?.[MANUAL_COMPONENT_MARKER] === true);

    if (manualOrigin) nextOptions[MANUAL_ROLL_ORIGIN_OPTION] = "manual";
    else if (isEnabled() && isInheritedDefaultConstantRoll(nextOptions)) nextOptions.dt = null;

    return original.call(this, components, nextOptions);
  }

  Object.defineProperty(patchedParaComponentes, ROLL_BRIDGE_MARKER, { value: true });
  Object.defineProperty(patchedParaComponentes, "__ptOriginal", { value: original });
  try {
    RollClass.paraComponentes = patchedParaComponentes;
    return RollClass.paraComponentes === patchedParaComponentes;
  } catch {
    return false;
  }
}

export function isEditableDefaultTestDialog(base) {
  return Boolean(base) && base.dt == null && base.oposto !== true && base.semDT !== true;
}

export function parseManualDialogDt(value) {
  if (value === "" || value === null || value === undefined) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export function shouldForceNoDtForBlankInput(value) {
  return value === "" || value === null || value === undefined;
}

/**
 * A manual marker travels with the exact component array returned by TesteDialog,
 * then with the matching Roll options. This avoids actor/value/time heuristics.
 */
export function isManualTestMessage({ flags, rolls } = {}) {
  const test = flags?.[SYSTEM_ID];
  if (test?.tipo !== "teste" || !Array.isArray(rolls)) return false;
  return rolls.some((roll) => roll?.options?.[MANUAL_ROLL_ORIGIN_OPTION] === "manual");
}

/** The marker is stored on the chat message so all clients use the same origin. */
export function isManualDtMessage(messageOrFlags) {
  const flags = messageOrFlags?.flags ?? messageOrFlags;
  return flags?.[MODULE_ID]?.[MANUAL_DT_ORIGIN_FLAG] === "manual";
}

export function splitThresholdText(value) {
  const text = String(value ?? "");
  const expression = thresholdExpression();
  const parts = [];
  let cursor = 0;
  for (const match of text.matchAll(expression)) {
    const start = match.index ?? 0;
    if (start > cursor) parts.push({ text: text.slice(cursor, start), hidden: false });
    parts.push({ text: match[0], hidden: true });
    cursor = start + match[0].length;
  }
  if (cursor < text.length) parts.push({ text: text.slice(cursor), hidden: false });
  return parts.length ? parts : [{ text, hidden: false }];
}

function stripThresholdText(value) {
  return splitThresholdText(value).filter((part) => !part.hidden).map((part) => part.text).join("");
}

function hasThresholdRoll(rolls) {
  return Array.isArray(rolls) && rolls.some((roll) => {
    const dt = roll?.options?.dt;
    return dt !== null && dt !== undefined && Number.isFinite(Number(dt));
  });
}

export function shouldHideThresholdVerdict({
  isGM, rolls, featureEnabled = true, manualDt = false, hasExplicitResult = false,
} = {}) {
  return manualDt !== true
    && isMasterControlledDtMode(isGM, featureEnabled)
    && (hasThresholdRoll(rolls) || hasExplicitResult === true);
}

function topLevelOp2Roots(root) {
  if (!root?.querySelectorAll) return [];
  const candidates = [];
  if (root.matches?.(OP2_ROOT_SELECTOR)) candidates.push(root);
  candidates.push(...root.querySelectorAll(OP2_ROOT_SELECTOR));
  return candidates.filter((element) =>
    !candidates.some((ancestor) => ancestor !== element && ancestor.contains?.(element))
  );
}

function findTestDialog(root) {
  if (root?.matches?.(".op2-teste-dialog")) return root;
  return root?.querySelector?.(".op2-teste-dialog") ?? null;
}

function isTestDialogApplication(application) {
  return application?.options?.id === TEST_DIALOG_ID
    || application?.constructor?.DEFAULT_OPTIONS?.id === TEST_DIALOG_ID
    || (application?.base && application?.estado
      && Object.prototype.hasOwnProperty.call(application.estado, "dt"));
}

function attachDefaultDialogBehavior(application, dialog) {
  if (!dialog || hookedDialogs.has(dialog)) return;
  hookedDialogs.add(dialog);

  // TesteDialog.#enviar calls this.componentes() while assembling the result.
  // Tag that exact returned array so the matching OP2Roll can retain its origin.
  const originalComponents = application?.componentes;
  if (typeof originalComponents === "function") {
    application.componentes = function (...args) {
      const components = originalComponents.apply(this, args);
      if (this[MANUAL_DIALOG_SUBMITTED] && Array.isArray(components)) {
        markManualDtComponents(components);
        this[MANUAL_DIALOG_SUBMITTED] = false;
      }
      return components;
    };
  }

  dialog.addEventListener?.("input", (event) => {
    const target = event.target;
    if (!target?.matches?.('input[name="dt"]')) return;
    if (!target.closest?.(".op2-teste__dificuldade[" + EDITABLE_ATTRIBUTE + "]")) return;

    const value = parseManualDialogDt(target.value);
    if (application?.estado) {
      application.estado.dt = value;
      application.estado.semDT = value === null;
    }
  }, true);

  // Capture submit before Foundry's handler. A blank field means no DT; it is
  // not a fake DT 0 and does not toggle the actual "oposto" checkbox.
  dialog.addEventListener?.("submit", () => {
    const input = dialog.querySelector?.('input[name="dt"]');
    const opposed = dialog.querySelector?.('input[name="oposto"]');
    const manualDt = parseManualDialogDt(input?.value);
    const isManual = manualDt !== null && !opposed?.checked;

    application[MANUAL_DIALOG_SUBMITTED] = isManual;
    if (application?.estado) {
      application.estado.dt = manualDt;
      application.estado.semDT = manualDt === null;
    }
  }, true);
}

function markTestDialog(root, application) {
  const dialog = findTestDialog(root);
  if (!dialog || !isTestDialogApplication(application)) return;

  if (isEditableDefaultTestDialog(application.base)) {
    dialog.removeAttribute?.(EXPLICIT_ATTRIBUTE);
    dialog.setAttribute?.(EDITABLE_ATTRIBUTE, "");
    dialog.querySelector?.(".op2-teste__dificuldade")?.setAttribute?.(EDITABLE_ATTRIBUTE, "");
    attachDefaultDialogBehavior(application, dialog);
  } else {
    dialog.removeAttribute?.(EDITABLE_ATTRIBUTE);
    dialog.setAttribute?.(EXPLICIT_ATTRIBUTE, "");
    dialog.querySelector?.(".op2-teste__dificuldade")?.removeAttribute?.(EDITABLE_ATTRIBUTE);
  }
}

function markThresholdFields(root) {
  for (const control of root.querySelectorAll?.("input[name], select[name], textarea[name]") ?? []) {
    if (control.closest?.("[" + MANUAL_CARD_ATTRIBUTE + "]")) continue;
    const name = control.getAttribute?.("name") ?? control.name;
    const leaf = String(name ?? "").split(".").at(-1) ?? "";
    if (!/^dt(?:$|[A-Z_-])/.test(leaf)) continue;

    // Leave the blank default-test field editable; every explicit-DT field is hidden.
    if (name === "dt" && control.closest?.(".op2-teste__dificuldade[" + EDITABLE_ATTRIBUTE + "]")) continue;

    const field = control.closest?.("label.op2-campo, .op2-campo, label, .form-group")
      ?? control.parentElement;
    field?.setAttribute?.(FIELD_ATTRIBUTE, "");
  }
}

function markEmptyThresholdBadges(root) {
  for (const badge of root.querySelectorAll?.(".op2-card__dt, .op2-poi__dt") ?? []) {
    if (badge.closest?.("[" + MANUAL_CARD_ATTRIBUTE + "]")) continue;
    const original = badge.textContent ?? "";
    if (original.trim() && !stripThresholdText(original).trim()) badge.setAttribute(EMPTY_ATTRIBUTE, "");
  }
}

function markCardsWithDisplayedThresholds(root) {
  const cards = [...(root.querySelectorAll?.(".op2-card") ?? [])];
  if (root.matches?.(".op2-card")) cards.push(root);
  let count = 0;
  for (const card of cards) {
    if (card.hasAttribute?.(MANUAL_CARD_ATTRIBUTE)) continue;
    if (!splitThresholdText(card.textContent ?? "").some((part) => part.hidden)) continue;
    card.setAttribute(RESULT_ATTRIBUTE, "");
    count += 1;
  }
  return count;
}

function markThresholdText(root) {
  const documentRef = root.ownerDocument ?? globalThis.document;
  if (!documentRef?.createTreeWalker || !documentRef?.createElement) return;
  const walker = documentRef.createTreeWalker(root, 4);
  const textNodes = [];
  let node;
  while ((node = walker.nextNode())) {
    const parent = node.parentElement;
    if (!parent || parent.closest?.("script, style, textarea, code, [" + FRAGMENT_ATTRIBUTE + "], [" + MANUAL_CARD_ATTRIBUTE + "]")) continue;
    if (thresholdExpression().test(node.nodeValue ?? "")) textNodes.push(node);
  }

  for (const textNode of textNodes) {
    const parts = splitThresholdText(textNode.nodeValue);
    if (!parts.some((part) => part.hidden)) continue;
    const fragment = documentRef.createDocumentFragment();
    for (const part of parts) {
      if (!part.text) continue;
      if (!part.hidden) {
        fragment.append(documentRef.createTextNode(part.text));
        continue;
      }
      const span = documentRef.createElement("span");
      span.className = "pt-op2-master-dt-fragment";
      span.setAttribute(FRAGMENT_ATTRIBUTE, "");
      span.textContent = part.text;
      fragment.append(span);
    }
    textNode.parentNode?.replaceChild(fragment, textNode);
  }
}

function sanitizeTooltipAttributes(root) {
  const elements = [];
  if (root.matches?.("*")) elements.push(root);
  elements.push(...(root.querySelectorAll?.("*") ?? []));
  for (const element of elements) {
    if (element.closest?.("[" + MANUAL_CARD_ATTRIBUTE + "]")) continue;
    for (const attribute of TOOLTIP_ATTRIBUTES) {
      if (!element.hasAttribute?.(attribute)) continue;
      const original = element.getAttribute(attribute);
      const sanitized = stripThresholdText(original);
      if (sanitized === original) continue;
      let saved = originalAttributes.get(element);
      if (!saved) {
        saved = new Map();
        originalAttributes.set(element, saved);
      }
      if (!saved.has(attribute)) saved.set(attribute, original);
      element.setAttribute(attribute, sanitized);
    }
  }
}

function restoreTooltipAttributes(root) {
  const elements = [];
  if (root.matches?.("*")) elements.push(root);
  elements.push(...(root.querySelectorAll?.("*") ?? []));
  for (const element of elements) {
    const saved = originalAttributes.get(element);
    if (!saved) continue;
    for (const [attribute, original] of saved) {
      const sanitized = stripThresholdText(original);
      if (element.getAttribute(attribute) === sanitized) element.setAttribute(attribute, original);
    }
    originalAttributes.delete(element);
  }
}

export function markManualDtCards(root) {
  if (!root?.querySelectorAll) return 0;
  const cards = [...(root.querySelectorAll(".op2-card") ?? [])];
  if (root.matches?.(".op2-card")) cards.push(root);
  for (const card of cards) card.setAttribute?.(MANUAL_CARD_ATTRIBUTE, "");
  return cards.length;
}

export function markOp2MasterDtUi(root, application = null) {
  for (const op2Root of topLevelOp2Roots(root)) {
    if (application) markTestDialog(op2Root, application);
    markThresholdFields(op2Root);
    markEmptyThresholdBadges(op2Root);
    markCardsWithDisplayedThresholds(op2Root);
    markThresholdText(op2Root);
    sanitizeTooltipAttributes(op2Root);
  }
}

export function markMasterDtResultCards(root, {
  isGM, rolls, featureEnabled = true, manualDt = false, hasExplicitResult = false,
} = {}) {
  if (!shouldHideThresholdVerdict({ isGM, rolls, featureEnabled, manualDt, hasExplicitResult })) return 0;
  let count = 0;
  for (const card of root?.querySelectorAll?.(".op2-card") ?? []) {
    card.setAttribute(RESULT_ATTRIBUTE, "");
    count += 1;
  }
  if (root?.matches?.(".op2-card")) {
    root.setAttribute(RESULT_ATTRIBUTE, "");
    count += 1;
  }
  return count;
}

export function installMasterControlledDtStyles(documentRef) {
  if (!documentRef?.head || typeof documentRef.createElement !== "function") return false;
  if (documentRef.getElementById?.(STYLE_ID)) return false;
  const style = documentRef.createElement("style");
  style.id = STYLE_ID;
  style.textContent = MASTER_CONTROLLED_DT_CSS;
  documentRef.head.append(style);
  return true;
}

function isTargetSystem() {
  return game.system?.id === SYSTEM_ID;
}

function hasStandaloneActionVerdict(root, message) {
  const type = message?.flags?.[SYSTEM_ID]?.tipo;
  const cards = [...(root?.querySelectorAll?.(".op2-card") ?? [])];
  if (root?.matches?.(".op2-card")) cards.push(root);

  let expected = null;
  if (type === "desafio") expected = game.i18n?.localize?.("OP2.Desafio.Alcancar");
  if (type === "investigacao") expected = game.i18n?.localize?.("OP2.Investigacao.Examinar");
  if (!expected || expected.startsWith("OP2.")) return false;

  const normalizedExpected = normalizeRollLabel(expected);
  return cards.some((card) => {
    const title = normalizeRollLabel(card.querySelector?.(".op2-tag--pequena")?.textContent);
    const hasOrdinaryVerdict = Boolean(card.querySelector?.(
      ".op2-card__desfecho--sucesso, .op2-card__desfecho--falha",
    ));
    return title.startsWith(normalizedExpected) && hasOrdinaryVerdict;
  });
}

export function markManualTestMessage(message, data) {
  const flags = { ...(data?.flags ?? {}), ...(message?.flags ?? {}) };
  const rolls = [
    ...(Array.isArray(data?.rolls) ? data.rolls : []),
    ...(Array.isArray(message?.rolls) ? message.rolls : []),
  ];
  if (!isManualTestMessage({ flags, rolls })) return false;
  message.updateSource?.({
    flags: {
      ...flags,
      [MODULE_ID]: {
        ...(flags[MODULE_ID] ?? {}),
        [MANUAL_DT_ORIGIN_FLAG]: "manual",
      },
    },
  });
  for (const roll of rolls) {
    if (roll?.options?.[MANUAL_ROLL_ORIGIN_OPTION] === "manual") {
      try { delete roll.options[MANUAL_ROLL_ORIGIN_OPTION]; } catch { /* serialization can still retain the card flag */ }
    }
  }
  return true;
}

function refreshCurrentClientMode() {
  if (!isTargetSystem() || !globalThis.document?.body) return;
  const enabled = isFeatureEnabled("masterControlledDt");
  const conceal = isMasterControlledDtMode(game.user?.isGM, enabled);
  document.body.classList.toggle(HIDDEN_CLASS, conceal);
  if (conceal) {
    const entries = [...(document.body.querySelectorAll?.(".chat-message[data-message-id]") ?? [])];
    for (const entry of entries) {
      const message = game.messages?.get?.(entry.dataset.messageId);
      if (isManualDtMessage(message)) markManualDtCards(entry);
    }
    markOp2MasterDtUi(document.body);
    for (const entry of entries) {
      const message = game.messages?.get?.(entry.dataset.messageId);
      if (!message) continue;
      const manualDt = isManualDtMessage(message);
      markMasterDtResultCards(entry, {
        isGM: game.user?.isGM,
        rolls: message.rolls,
        featureEnabled: enabled,
        manualDt,
        hasExplicitResult: !manualDt && hasStandaloneActionVerdict(entry, message),
      });
    }
  } else {
    restoreTooltipAttributes(document.body);
  }
}

export function registerMasterControlledDt() {
  Hooks.once("ready", () => {
    if (!isTargetSystem()) return;
    const installed = installMasterControlledDtReadOverride(
      game.settings,
      () => isFeatureEnabled("masterControlledDt"),
    );
    if (!installed) console.warn("[paranormal-tweaks] Could not install the dtPadrao read override.");

    if (!installMasterControlledDtRollBridge(game.op2, () => isFeatureEnabled("masterControlledDt"))) {
      console.warn("[paranormal-tweaks] Could not install the OP2 roll-origin bridge.");
    }

    installMasterControlledDtStyles(globalThis.document);
    refreshCurrentClientMode();

    Hooks.on("preCreateChatMessage", (message, data, _options, userId) => {
      if (userId && userId !== game.user.id) return;
      markManualTestMessage(message, data);
    });
    Hooks.on("renderChatMessageHTML", (message, html) => {
      const enabled = isFeatureEnabled("masterControlledDt");
      if (!isMasterControlledDtMode(game.user?.isGM, enabled)) return;
      const manualDt = isManualDtMessage(message);
      if (manualDt) markManualDtCards(html);
      markOp2MasterDtUi(html);
      markMasterDtResultCards(html, {
        isGM: game.user?.isGM,
        rolls: message?.rolls,
        featureEnabled: enabled,
        manualDt,
        hasExplicitResult: !manualDt && hasStandaloneActionVerdict(html, message),
      });
    });
    Hooks.on("renderApplicationV2", (application, element) => {
      if (isFeatureEnabled("masterControlledDt")) markOp2MasterDtUi(element, application);
    });
    Hooks.on("renderApplicationV1", (application, html) => {
      if (isFeatureEnabled("masterControlledDt")) markOp2MasterDtUi(html?.[0] ?? html, application);
    });
    Hooks.on(FEATURE_CHANGED_HOOK, (feature) => {
      if (feature === "masterControlledDt") refreshCurrentClientMode();
    });
  });
}
