import {
  FEATURE_CHANGED_HOOK,
  isFeatureEnabled,
} from "./module-settings.mjs";

export const FEATURE_ID = "unifiedChatAesthetics";
export const CHAT_MESSAGE_SELECTOR = ".chat-message";
export const OWNED_MESSAGE_MARKER = "ptUnifiedChatAesthetics";

/**
 * Normalize Foundry's renderChatMessageHTML argument to the outer chat <li>.
 * The hook provides an HTMLElement on supported Foundry versions; accepting
 * jQuery-like wrappers keeps isolated tests and compatible modules harmless.
 */
export function getChatMessageElement(html) {
  const element = html?.jquery ? html[0] : html;
  if (!element) return null;
  if (element.classList?.contains?.("chat-message")) return element;
  return element.closest?.(CHAT_MESSAGE_SELECTOR) ?? null;
}

function hasNativeOp2Content(messageElement) {
  return Boolean(
    messageElement?.querySelector?.(".op2-card")
    || messageElement?.classList?.contains?.("srr-message"),
  );
}

/**
 * Give one chat envelope the system's native OP2 mode-aware styling.
 * We only remove the class again when this feature added it, never when the
 * OP2 system or an integration supplied it for a native card.
 */
export function decorateUnifiedChatMessage(html, {
  enabled = true,
} = {}) {
  const messageElement = getChatMessageElement(html);
  if (!messageElement?.classList) return false;

  const alreadyOp2 = messageElement.classList.contains("op2");
  const isOwned = messageElement.dataset?.[OWNED_MESSAGE_MARKER] === "true";

  if (enabled) {
    if (alreadyOp2) return false;
    messageElement.classList.add("op2");
    if (messageElement.dataset) messageElement.dataset[OWNED_MESSAGE_MARKER] = "true";
    return true;
  }

  if (!isOwned) return false;
  if (!hasNativeOp2Content(messageElement)) messageElement.classList.remove("op2");
  delete messageElement.dataset[OWNED_MESSAGE_MARKER];
  return true;
}

/** Apply or remove the unified envelope style from messages already in chat. */
export function applyUnifiedChatAesthetics(documentRef = globalThis.document, {
  enabled = isFeatureEnabled(FEATURE_ID),
} = {}) {
  const messages = documentRef?.querySelectorAll?.(CHAT_MESSAGE_SELECTOR) ?? [];
  let changed = 0;
  for (const message of messages) {
    if (decorateUnifiedChatMessage(message, { enabled })) changed += 1;
  }
  return changed;
}

/**
 * When enabled, use the OP2 system's own .chat-message.op2 rules on every chat
 * envelope. The body class op2-vigilia and the OP2 light-theme tokens then
 * select the correct Moderno/Vigília and dark/light palette automatically.
 */
export function registerUnifiedChatAesthetics({
  gameRef = globalThis.game,
  documentRef = globalThis.document,
  hooks = globalThis.Hooks,
  isEnabled = () => isFeatureEnabled(FEATURE_ID),
} = {}) {
  if (gameRef?.system?.id !== "ordem-paranormal-2e") return false;
  if (typeof hooks?.on !== "function") return false;

  hooks.on("renderChatMessageHTML", (_message, html) => {
    decorateUnifiedChatMessage(html, { enabled: isEnabled() });
  });

  hooks.on(FEATURE_CHANGED_HOOK, (feature, enabled) => {
    if (feature !== FEATURE_ID) return;
    applyUnifiedChatAesthetics(documentRef, { enabled: enabled === true });
  });

  applyUnifiedChatAesthetics(documentRef, { enabled: isEnabled() });
  return true;
}
