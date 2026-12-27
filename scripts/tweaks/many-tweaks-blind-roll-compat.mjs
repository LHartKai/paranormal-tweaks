/**
 * Compatibility for Many Tweaks' Private Messages filter.
 *
 * Many Tweaks intentionally hides Blind Roll cards from uninvolved players.
 * Paranormal Tweaks' injury, trauma and nonlethal table rolls use a GM-only
 * Blind ChatMessage plus a separately authenticated Ghost Dice relay.
 *
 * For those marked messages only, make the message count as involved to the
 * Private Messages filter while forcing Foundry's own content-visibility
 * accessor to remain false. Foundry therefore renders only its native hidden
 * content placeholder; the original ChatMessage data is never made public.
 */

const MODULE_ID = "paranormal-tweaks";
const MANY_TWEAKS_ID = "many-tweaks";
const PRIVATE_MESSAGES_SETTING = "feature-private-messages";
const BLIND_FALL_TABLE_FLAG = "blindFallTableGhostDice";
const ACCESSOR_MARKER = Symbol.for("paranormal-tweaks.many-tweaks-blind-placeholder");

const patchedPrototypes = new WeakSet();

export function isParanormalTweaksBlindFallTableMessage(message) {
  const blind = typeof message?.blind === "boolean"
    ? message.blind
    : message?._source?.blind === true;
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

function shouldExposeNativePlaceholder(message, gameRef) {
  return gameRef?.user?.isGM !== true
    && isManyTweaksPrivateMessagesEnabled(gameRef)
    && isParanormalTweaksBlindFallTableMessage(message);
}

function findAccessorDescriptor(prototype, property) {
  let current = prototype;
  while (current) {
    const descriptor = Object.getOwnPropertyDescriptor(current, property);
    if (descriptor) return descriptor;
    current = Object.getPrototypeOf(current);
  }
  return null;
}

function installAccessorOverride(prototype, property, overrideValue, gameRef) {
  const descriptor = findAccessorDescriptor(prototype, property);
  if (typeof descriptor?.get !== "function") return false;
  if (descriptor.get[ACCESSOR_MARKER] === true) return true;

  const ownDescriptor = Object.getOwnPropertyDescriptor(prototype, property);
  if (ownDescriptor && ownDescriptor.configurable === false) return false;

  const originalGetter = descriptor.get;
  const getter = function () {
    if (shouldExposeNativePlaceholder(this, gameRef)) return overrideValue;
    return originalGetter.call(this);
  };
  Object.defineProperty(getter, ACCESSOR_MARKER, { value: true });

  const replacement = {
    configurable: true,
    enumerable: descriptor.enumerable ?? false,
    get: getter,
  };
  if (typeof descriptor.set === "function") {
    replacement.set = function (value) {
      return descriptor.set.call(this, value);
    };
  }

  try {
    Object.defineProperty(prototype, property, replacement);
    return true;
  } catch (error) {
    console.warn(
      `[paranormal-tweaks] Could not install Many Tweaks compatibility for ChatMessage.${property}.`,
      error,
    );
    return false;
  }
}

/**
 * Install on the configured ChatMessage class. Accessor-level compatibility
 * works regardless of when Many Tweaks enables/disables Private Messages or
 * wraps ChatLog methods, and it does not change the Blind flag or recipients.
 */
export function registerManyTweaksBlindRollPlaceholderCompatibility({
  gameRef = globalThis.game,
  ChatMessageClass = globalThis.CONFIG?.ChatMessage?.documentClass
    ?? gameRef?.messages?.documentClass
    ?? globalThis.foundry?.documents?.ChatMessage,
} = {}) {
  if (gameRef?.system?.id !== "ordem-paranormal-2e") return false;
  if (gameRef?.modules?.get?.(MANY_TWEAKS_ID)?.active !== true) return false;

  if (typeof ChatMessageClass !== "function" || !ChatMessageClass.prototype) {
    console.warn(
      "[paranormal-tweaks] Many Tweaks is active, but the configured ChatMessage class was not found; Blind Roll compatibility was not installed.",
    );
    return false;
  }

  const prototype = ChatMessageClass.prototype;
  if (patchedPrototypes.has(prototype)) return true;

  const originalDescriptors = new Map(
    ["isAuthor", "isContentVisible"].map((property) => [
      property,
      Object.getOwnPropertyDescriptor(prototype, property) ?? null,
    ]),
  );

  const authorPatched = installAccessorOverride(prototype, "isAuthor", true, gameRef);
  const contentPatched = installAccessorOverride(prototype, "isContentVisible", false, gameRef);

  if (!authorPatched || !contentPatched) {
    for (const [property, descriptor] of originalDescriptors) {
      try {
        if (descriptor) Object.defineProperty(prototype, property, descriptor);
        else delete prototype[property];
      } catch (error) {
        console.warn(
          `[paranormal-tweaks] Could not roll back ChatMessage.${property} after an incomplete compatibility patch.`,
          error,
        );
      }
    }
    console.warn(
      "[paranormal-tweaks] Could not install both safe ChatMessage visibility accessors; Blind Roll compatibility is disabled.",
    );
    return false;
  }

  patchedPrototypes.add(prototype);
  console.info(
    "[paranormal-tweaks] Many Tweaks Blind Roll placeholder compatibility enabled.",
  );
  return true;
}
