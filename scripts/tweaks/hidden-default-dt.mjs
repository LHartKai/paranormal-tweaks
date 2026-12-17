/**
 * Hide difficulty thresholds from players when the world's default DT is 0.
 *
 * The value 0 is a presentation mode, not a numeric threshold:
 * - players do not see DTs in OP2 chat cards, sheets, dialogs, tooltips or panels;
 * - the GM continues to see the original values;
 * - document data and the system's roll/challenge logic are never changed;
 * - ordinary success/failure verdicts are concealed on cards whose roll used a DT.
 */

import { FEATURE_CHANGED_HOOK, isFeatureEnabled } from "./module-settings.mjs";

const SYSTEM_ID = "ordem-paranormal-2e";
const DEFAULT_DT_SETTING = "dtPadrao";
const HIDDEN_CLASS = "pt-op2-hide-dt";
const STYLE_ID = "paranormal-tweaks-hidden-op2-dt";
const FIELD_ATTRIBUTE = "data-pt-op2-dt-field";
const FRAGMENT_ATTRIBUTE = "data-pt-op2-dt-fragment";
const EMPTY_ATTRIBUTE = "data-pt-op2-dt-empty";
const RESULT_ATTRIBUTE = "data-pt-op2-dt-result";
const OP2_ROOT_SELECTOR = ".op2, [class*='op2-']";

const DT_FRAGMENT_PATTERN = /(?:\s*[·•–—-]\s*)?\s*(?:\(\s*)?\b(?:D\.?\s*T\.?|D\.?\s*C\.?)\s*(?::|=)?\s*\d+(?:[.,]\d+)?\s*\)?/gi;
const TOOLTIP_ATTRIBUTES = ["data-tooltip", "data-tippy-content", "title", "aria-label", "placeholder"];
const originalAttributes = new WeakMap();

export const HIDDEN_DT_CSS = [
  "body." + HIDDEN_CLASS + " .pt-op2-dt-fragment,",
  "body." + HIDDEN_CLASS + " [" + FIELD_ATTRIBUTE + "],",
  "body." + HIDDEN_CLASS + " [" + EMPTY_ATTRIBUTE + "] {",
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
  "}"
].join("\n");

function thresholdExpression() {
  return new RegExp(DT_FRAGMENT_PATTERN.source, "gi");
}

/** The concealment mode is active only for non-GM clients and a world default of 0. */
export function isHiddenDefaultDtMode(defaultDt, isGM, featureEnabled = true) {
  return featureEnabled === true && !isGM && defaultDt !== null && defaultDt !== undefined && Number(defaultDt) === 0;
}

/** A form field is a DT field when its final schema path is dt, dtObjeto, dtRapido, etc. */
export function isThresholdFieldName(name) {
  const leaf = String(name ?? "").split(".").at(-1) ?? "";
  return /^dt(?:$|[A-Z_-])/.test(leaf);
}

/** Split a string into visible text and threshold fragments without losing original text. */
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

/** Verdicts are concealed for every DT-backed roll in hidden-DT mode, including explicit POI DTs. */
export function shouldHideThresholdVerdict({ defaultDt, isGM, rolls, featureEnabled = true } = {}) {
  return isHiddenDefaultDtMode(defaultDt, isGM, featureEnabled) && hasThresholdRoll(rolls);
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

function markThresholdFields(root) {
  for (const control of root.querySelectorAll?.("input[name], select[name], textarea[name]") ?? []) {
    const name = control.getAttribute?.("name") ?? control.name;
    if (!isThresholdFieldName(name)) continue;
    const field = control.closest?.("label.op2-campo, .op2-campo, label, .form-group")
      ?? control.parentElement;
    field?.setAttribute?.(FIELD_ATTRIBUTE, "");
  }
}

function markEmptyThresholdBadges(root) {
  for (const badge of root.querySelectorAll?.(".op2-card__dt, .op2-poi__dt") ?? []) {
    const original = badge.textContent ?? "";
    const visible = stripThresholdText(original).trim();
    if (original.trim() && !visible) badge.setAttribute(EMPTY_ATTRIBUTE, "");
  }
}

function markCardsWithDisplayedThresholds(root) {
  const cards = [...(root.querySelectorAll?.(".op2-card") ?? [])];
  if (root.matches?.(".op2-card")) cards.push(root);
  let count = 0;
  for (const card of cards) {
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
    if (!parent || parent.closest?.("script, style, textarea, code, [" + FRAGMENT_ATTRIBUTE + "]")) continue;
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
      span.className = "pt-op2-dt-fragment";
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

/** Mark OP2 UI without deleting or rewriting any original value. */
export function markOp2DtUi(root) {
  for (const op2Root of topLevelOp2Roots(root)) {
    markThresholdFields(op2Root);
    markEmptyThresholdBadges(op2Root);
    markCardsWithDisplayedThresholds(op2Root);
    markThresholdText(op2Root);
    sanitizeTooltipAttributes(op2Root);
  }
}

/** Restore tooltip metadata if a world changes out of hidden-DT mode. */
export function restoreOp2DtUi(root) {
  for (const op2Root of topLevelOp2Roots(root)) restoreTooltipAttributes(op2Root);
}

/** Attach a per-client presentation marker to DT-backed chat cards. */
export function markThresholdResultCards(root, { defaultDt, isGM, rolls } = {}) {
  if (!shouldHideThresholdVerdict({ defaultDt, isGM, rolls })) return 0;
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

export function installHiddenDtStyles(documentRef) {
  if (!documentRef?.head || typeof documentRef.createElement !== "function") return false;
  if (documentRef.getElementById?.(STYLE_ID)) return false;
  const style = documentRef.createElement("style");
  style.id = STYLE_ID;
  style.textContent = HIDDEN_DT_CSS;
  documentRef.head.append(style);
  return true;
}

function readDefaultDt() {
  try {
    return game.settings.get(SYSTEM_ID, DEFAULT_DT_SETTING);
  } catch {
    return undefined;
  }
}

function isTargetSystem() {
  return game.system?.id === SYSTEM_ID;
}

function refreshCurrentClientMode() {
  if (!isTargetSystem() || !globalThis.document?.body) return;
  const defaultDt = readDefaultDt();
  const isGM = game.user?.isGM;
  const hidden = isHiddenDefaultDtMode(defaultDt, isGM, isFeatureEnabled("dtZero"));
  document.body.classList.toggle(HIDDEN_CLASS, hidden);

  if (hidden) {
    markOp2DtUi(document.body);
    for (const entry of document.body.querySelectorAll?.(".chat-message[data-message-id]") ?? []) {
      const message = game.messages?.get?.(entry.dataset.messageId);
      if (message) markThresholdResultCards(entry, { defaultDt, isGM, rolls: message.rolls, featureEnabled: isFeatureEnabled("dtZero") });
    }
  } else {
    restoreOp2DtUi(document.body);
  }
}

function isDefaultDtSetting(setting) {
  const candidates = [setting?.key, setting?.id, setting?._id, setting?.name];
  return candidates.some((candidate) => candidate === DEFAULT_DT_SETTING
    || candidate === SYSTEM_ID + "." + DEFAULT_DT_SETTING);
}

/** Register per-client redaction on supported OP2 interfaces. */
export function registerHiddenDefaultDtCards() {
  Hooks.once("ready", () => {
    if (!isTargetSystem()) return;

    if (!game.user?.isGM) installHiddenDtStyles(globalThis.document);
    refreshCurrentClientMode();

    Hooks.on("renderChatMessageHTML", (message, html) => {
      const defaultDt = readDefaultDt();
      const isGM = game.user?.isGM;
      if (!isHiddenDefaultDtMode(defaultDt, isGM, isFeatureEnabled("dtZero"))) return;
      markOp2DtUi(html);
      markThresholdResultCards(html, { defaultDt, isGM, rolls: message?.rolls, featureEnabled: isFeatureEnabled("dtZero") });
    });

    Hooks.on("renderApplicationV2", (_application, element) => {
      if (!isHiddenDefaultDtMode(readDefaultDt(), game.user?.isGM, isFeatureEnabled("dtZero"))) return;
      markOp2DtUi(element);
    });

    Hooks.on("renderApplicationV1", (_application, html) => {
      if (!isHiddenDefaultDtMode(readDefaultDt(), game.user?.isGM, isFeatureEnabled("dtZero"))) return;
      markOp2DtUi(html?.[0] ?? html);
    });

    Hooks.on("updateSetting", (setting) => {
      if (isDefaultDtSetting(setting)) refreshCurrentClientMode();
    });

    Hooks.on(FEATURE_CHANGED_HOOK, (feature) => {
      if (feature === "dtZero") refreshCurrentClientMode();
    });
  });
}
