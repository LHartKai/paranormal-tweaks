/**
 * Delay Sephral's Roll Requests answer processing until Dice So Nice finishes
 * animating the exact OP2 roll message. Sephral writes the result into its
 * request card from its createChatMessage/updateChatMessage listeners; wrapping
 * those two handlers keeps the result unpublished until the animation ends.
 */

export const SYSTEM_ID = "ordem-paranormal-2e";
export const ROLL_REQUESTS_ID = "sephrals-roll-requests";
export const DICE_SO_NICE_ID = "dice-so-nice";

const completedMessageIds = new Set();
const completionWaiters = new Map();

function rememberCompletedMessage(messageId) {
  if (!messageId) return;
  completedMessageIds.add(messageId);
  const resolve = completionWaiters.get(messageId);
  if (resolve) {
    completionWaiters.delete(messageId);
    resolve();
  }
  while (completedMessageIds.size > 256) {
    completedMessageIds.delete(completedMessageIds.values().next().value);
  }
}

function waitForCompletionHook(messageId, timeoutMs = 30000) {
  if (completedMessageIds.has(messageId)) return Promise.resolve();
  return new Promise(resolve => {
    const finish = () => {
      clearTimeout(timeout);
      completionWaiters.delete(messageId);
      resolve();
    };
    const timeout = setTimeout(finish, timeoutMs);
    completionWaiters.set(messageId, finish);
  });
}

export async function waitForSephralsRollRequestAnimation(messageId, {
  gameRef = globalThis.game,
  timeoutMs = 30000,
} = {}) {
  if (!messageId || completedMessageIds.has(messageId)) return;

  // The microtask gives all createChatMessage listeners, including Dice So Nice,
  // time to register the animation before we ask it to wait for that message.
  await Promise.resolve();
  if (completedMessageIds.has(messageId)) return;

  const waitForAnimation = gameRef?.dice3d?.waitFor3DAnimationByMessageID;
  if (typeof waitForAnimation === "function") {
    try {
      await waitForAnimation.call(gameRef.dice3d, messageId);
      rememberCompletedMessage(messageId);
      return;
    } catch (error) {
      console.warn("[paranormal-tweaks] Dice So Nice could not report the Roll Requests animation; waiting for its completion hook.", error);
    }
  }

  await waitForCompletionHook(messageId, timeoutMs);
}

function requestAnswerForOp2(message, gameRef) {
  const answer = message?.flags?.[ROLL_REQUESTS_ID]?.answer
    ?? message?.getFlag?.(ROLL_REQUESTS_ID, "answer");
  if (!answer?.cardId) return null;

  const card = gameRef?.messages?.get?.(answer.cardId);
  const request = card?.flags?.[ROLL_REQUESTS_ID]?.request
    ?? card?.getFlag?.(ROLL_REQUESTS_ID, "request");
  return request?.system === SYSTEM_ID ? answer : null;
}

function shouldWaitForAnimation(message, gameRef) {
  return gameRef?.user?.isActiveGM === true
    && gameRef?.modules?.get?.(DICE_SO_NICE_ID)?.active === true
    && Boolean(gameRef?.dice3d)
    && Boolean(message?.id)
    && Boolean(requestAnswerForOp2(message, gameRef));
}

function isSephralsCreateHandler(callback) {
  if (typeof callback !== "function" || callback.name !== "onCreate") return false;
  const source = Function.prototype.toString.call(callback);
  return source.includes("onCreateChatMessage(message)") && source.includes("requestOf(message)");
}

function isSephralsUpdateHandler(callback) {
  if (typeof callback !== "function" || callback.name !== "onUpdate") return false;
  const source = Function.prototype.toString.call(callback);
  return source.includes("onUpdateAnswer(message)") && source.includes("onUpdateChatMessage(message)");
}

function deferHandlerUntilAnimation(callback, gameRef) {
  return function sephralsRollRequestAfterDiceSoNice(message, ...args) {
    if (!shouldWaitForAnimation(message, gameRef)) {
      return callback.call(this, message, ...args);
    }

    // Foundry's Hooks.callAll is synchronous. Return immediately so the
    // Dice So Nice listener later in the same hook cycle can start its
    // animation; only invoke Sephral's result writer after that animation.
    const context = this;
    waitForSephralsRollRequestAnimation(message.id, {gameRef})
      .catch(error => {
        console.warn("[paranormal-tweaks] Could not wait for the Roll Requests dice animation; recording the result anyway.", error);
      })
      .then(() => callback.call(context, message, ...args))
      .catch(error => {
        console.error("[paranormal-tweaks] Sephral's delayed Roll Requests handler failed.", error);
      });
    return undefined;
  };
}

/**
 * Install before Sephral registers its init-time chat hooks. Only its exact
 * create/update handlers are wrapped; unrelated chat messages run unchanged.
 */
export function registerSephralsRollRequestsDiceAnimationDeferral({
  gameRef = globalThis.game,
  hooks = globalThis.Hooks,
} = {}) {
  if (gameRef?.system?.id !== SYSTEM_ID) return false;
  if (gameRef?.modules?.get?.(ROLL_REQUESTS_ID)?.active !== true) return false;
  if (typeof hooks?.on !== "function") return false;

  hooks.on("diceSoNiceRollComplete", rememberCompletedMessage);

  const originalOn = hooks.on;
  let createWrapped = false;
  let updateWrapped = false;
  let restored = false;

  const restore = () => {
    if (restored) return;
    if (hooks.on === interceptOn) hooks.on = originalOn;
    restored = true;
  };

  const interceptOn = function interceptSephralsAnswerHooks(hookName, callback, ...args) {
    if (hookName === "createChatMessage" && !createWrapped && isSephralsCreateHandler(callback)) {
      createWrapped = true;
      const result = originalOn.call(this, hookName, deferHandlerUntilAnimation(callback, gameRef), ...args);
      if (createWrapped && updateWrapped) restore();
      return result;
    }

    if (hookName === "updateChatMessage" && !updateWrapped && isSephralsUpdateHandler(callback)) {
      updateWrapped = true;
      const result = originalOn.call(this, hookName, deferHandlerUntilAnimation(callback, gameRef), ...args);
      if (createWrapped && updateWrapped) restore();
      return result;
    }

    return originalOn.call(this, hookName, callback, ...args);
  };

  hooks.on = interceptOn;
  hooks.once?.("ready", () => {
    restore();
    if (!createWrapped || !updateWrapped) {
      console.warn("[paranormal-tweaks] Sephral's Roll Requests answer hooks were not fully recognized; Dice So Nice result deferral may be unavailable.");
    } else {
      console.info("[paranormal-tweaks] Sephral's Roll Requests results will appear after Dice So Nice finishes.");
    }
  });
  return true;
}

export const __test__ = {
  completedMessageIds,
  completionWaiters,
  rememberCompletedMessage,
  requestAnswerForOp2,
};
