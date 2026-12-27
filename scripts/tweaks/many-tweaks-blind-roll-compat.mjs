/**
 * Compatibility for Many Tweaks' Private Messages filter.
 *
 * Many Tweaks intentionally removes Blind Roll cards from uninvolved players.
 * Paranormal Tweaks' injury, trauma and nonlethal table rolls use a GM-only
 * Blind ChatMessage plus a separately authenticated Ghost Dice relay. For
 * those marked messages only, let Foundry render its native hidden-content
 * placeholder while keeping the actual content explicitly invisible.
 */

const MODULE_ID = "paranormal-tweaks";
const MANY_TWEAKS_ID = "many-tweaks";
const PRIVATE_MESSAGES_SETTING = "feature-private-messages";
const BLIND_FALL_TABLE_FLAG = "blindFallTableGhostDice";
const OVERRIDDEN_PROPERTIES = Object.freeze({
  isAuthor: true,
  isContentVisible: false,
});

const activeOverrides = new WeakMap();
const WRAPPER_MARKER = Symbol.for("paranormal-tweaks.many-tweaks-blind-placeholder");
let compatibilityInstalled = false;

export function isParanormalTweaksBlindFallTableMessage(message) {
  const blind = message?.blind === true || message?._source?.blind === true;
  if (!blind) return false;

  return message?.flags?.[MODULE_ID]?.[BLIND_FALL_TABLE_FLAG] === true
    || message?._source?.flags?.[MODULE_ID]?.[BLIND_FALL_TABLE_FLAG] === true;
}

export function isManyTweaksPrivateMessagesEnabled(gameRef = globalThis.game) {
  if (gameRef?.modules?.get?.(MANY_TWEAKS_ID)?.active !== true) return false;

  try {
    return gameRef.settings.get(MANY_TWEAKS_ID, PRIVATE_MESSAGES_SETTING) === true;
  } catch {
    return false;
  }
}

function restorePropertyDescriptors(message, descriptors) {
  for (const [property, descriptor] of descriptors) {
    try {
      if (descriptor) Object.defineProperty(message, property, descriptor);
      else delete message[property];
    } catch (error) {
      console.warn(
        "[paranormal-tweaks] Could not restore a temporary Blind Roll visibility property.",
        property,
        error,
      );
    }
  }
}

function acquirePlaceholderVisibility(message) {
  const current = activeOverrides.get(message);
  if (current) {
    current.depth += 1;
    return () => releasePlaceholderVisibility(message, current);
  }

  const descriptors = new Map();
  for (const property of Object.keys(OVERRIDDEN_PROPERTIES)) {
    descriptors.set(property, Object.getOwnPropertyDescriptor(message, property) ?? null);
  }

  try {
    for (const [property, value] of Object.entries(OVERRIDDEN_PROPERTIES)) {
      Object.defineProperty(message, property, {
        configurable: true,
        enumerable: false,
        writable: true,
        value,
      });
    }
  } catch (error) {
    restorePropertyDescriptors(message, descriptors);
    console.warn(
      "[paranormal-tweaks] Could not prepare a safe native Blind Roll placeholder; leaving Many Tweaks filtering unchanged.",
      error,
    );
    return null;
  }

  const state = { depth: 1, descriptors };
  activeOverrides.set(message, state);
  return () => releasePlaceholderVisibility(message, state);
}

function releasePlaceholderVisibility(message, state) {
  if (activeOverrides.get(message) !== state) return;
  state.depth -= 1;
  if (state.depth > 0) return;

  activeOverrides.delete(message);
  restorePropertyDescriptors(message, state.descriptors);
}

/**
 * Temporarily make the message count as involved to Many Tweaks, while forcing
 * Foundry's own renderer to treat its content as hidden. This exposes only the
 * native "blind roll" placeholder, never the underlying card or Roll data.
 */
export function withManyTweaksBlindPlaceholder(message, callback, {
  gameRef = globalThis.game,
} = {}) {
  if (typeof callback !== "function") throw new TypeError("A callback is required.");
  if (gameRef?.user?.isGM === true) return callback();
  if (!isManyTweaksPrivateMessagesEnabled(gameRef)) return callback();
  if (!isParanormalTweaksBlindFallTableMessage(message)) return callback();

  const release = acquirePlaceholderVisibility(message);
  if (!release) return callback();

  let result;
  try {
    result = callback();
  } catch (error) {
    release();
    throw error;
  }

  if (result && typeof result.then === "function") {
    return Promise.resolve(result).finally(release);
  }

  release();
  return result;
}

function getChatLogClass() {
  const apiClass = globalThis.foundry?.applications?.sidebar?.tabs?.ChatLog;
  if (typeof apiClass === "function") return apiClass;

  const instanceClass = globalThis.ui?.chat?.constructor;
  return typeof instanceClass === "function" ? instanceClass : null;
}

function installMethodWrapper(target, methodName, createWrapper) {
  const original = target?.[methodName];
  if (typeof original !== "function" || original[WRAPPER_MARKER] === true) return false;

  const hadOwnMethod = Object.hasOwn(target, methodName);
  const wrapper = createWrapper(original);
  Object.defineProperty(wrapper, WRAPPER_MARKER, { value: true });

  try {
    target[methodName] = wrapper;
  } catch (error) {
    console.warn(
      `[paranormal-tweaks] Could not install Many Tweaks compatibility for ChatLog.${methodName}.`,
      error,
    );
    return false;
  }

  return target[methodName] === wrapper && (hadOwnMethod || target[methodName] === wrapper);
}

/**
 * Install after setup, when Many Tweaks has already wrapped the ChatLog
 * methods. Our wrappers sit outside its filter and let only the three marked
 * Blind Rolls reach Foundry's native hidden-content renderer.
 */
export function registerManyTweaksBlindRollPlaceholderCompatibility({
  gameRef = globalThis.game,
  foundryRef = globalThis.foundry,
  uiRef = globalThis.ui,
} = {}) {
  if (compatibilityInstalled) return false;
  if (gameRef?.system?.id !== "ordem-paranormal-2e") return false;
  if (gameRef?.modules?.get?.(MANY_TWEAKS_ID)?.active !== true) return false;

  const ChatLog = foundryRef?.applications?.sidebar?.tabs?.ChatLog
    ?? (typeof uiRef?.chat?.constructor === "function" ? uiRef.chat.constructor : null);
  if (typeof ChatLog !== "function") {
    console.warn(
      "[paranormal-tweaks] Many Tweaks is active, but Foundry's ChatLog class was not found; Blind Roll compatibility was not installed.",
    );
    return false;
  }

  const wrap = (original) => function (message, ...args) {
    return withManyTweaksBlindPlaceholder(message, () => original.call(this, message, ...args), {
      gameRef,
    });
  };

  const installed = [];
  if (installMethodWrapper(ChatLog.prototype, "postOne", wrap)) installed.push("postOne");
  if (installMethodWrapper(ChatLog.prototype, "updateMessage", wrap)) installed.push("updateMessage");
  if (installMethodWrapper(ChatLog, "renderMessage", wrap)) installed.push("renderMessage");

  if (!installed.length) {
    console.warn(
      "[paranormal-tweaks] Many Tweaks is active, but no compatible ChatLog methods were found.",
    );
    return false;
  }

  compatibilityInstalled = true;
  console.info(
    `[paranormal-tweaks] Many Tweaks Blind Roll placeholder compatibility enabled (${installed.join(", ")}).`,
  );
  return true;
}
