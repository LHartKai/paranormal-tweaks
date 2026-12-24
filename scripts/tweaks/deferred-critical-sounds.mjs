/**
 * Defers only the OP2 critical/disaster sound effects until Dice So Nice finishes
 * animating the same chat message. The system's own exported sound function is
 * reused, so its volume and enable/disable settings remain authoritative.
 */

import { isFeatureEnabled } from "./module-settings.mjs";

export const SYSTEM_ID = "ordem-paranormal-2e";
export const DICE_SO_NICE_ID = "dice-so-nice";
export const EFFECTS_HANDLER_NAME = "aoChegarMensagem";
export const EFFECTS_HOOK_NAME = "createChatMessage";
export const EFFECTS_MODULE_PATH = "/systems/ordem-paranormal-2e/module/ui/efeitos.mjs";

const completedMessageIds = new Set();
const completionWaiters = new Map();

function systemTypeFlag(message) {
  return message?.getFlag?.(SYSTEM_ID, "tipo")
    ?? message?.flags?.[SYSTEM_ID]?.tipo
    ?? null;
}

/**
 * Mirrors only the sound selection from OP2's aoChegarMensagem handler.
 * Pavor's sound is intentionally not deferred.
 *
 * @returns {{sounds: string[], immediateSoundCount: number}}
 */
export function deferredCriticalSoundPlan(message) {
  const roll = message?.rolls?.[0];
  const sounds = [];
  const hasPavor = Array.isArray(roll?.dados) && roll.dados.some((die) => die?.pavor === true);

  if (roll?.critico === true) sounds.push("sino");
  else if (roll?.falhaCritica === true) sounds.push("dissonante");

  if (systemTypeFlag(message) === "falha-critica" && !sounds.includes("dissonante")) {
    sounds.push("dissonante");
  }

  return {
    sounds,
    // aoChegarMensagem emits the Pavor sound before the critical/disaster sound.
    // Let that first call through, then suppress only the critical/disaster calls.
    immediateSoundCount: hasPavor ? 1 : 0,
  };
}

/** Identify the exact OP2 handler without depending on internal Hooks event arrays. */
export function isOp2EffectsMessageHandler(callback) {
  if (typeof callback !== "function" || callback.name !== EFFECTS_HANDLER_NAME) return false;
  const source = Function.prototype.toString.call(callback);
  return source.includes("efeitosDaRolagem")
    && /tocar\(["']sino["']\)/.test(source)
    && /tocar\(["']dissonante["']\)/.test(source);
}

function rememberCompletedMessage(messageId) {
  if (!messageId) return;
  completedMessageIds.add(messageId);
  const resolve = completionWaiters.get(messageId);
  if (resolve) {
    completionWaiters.delete(messageId);
    resolve();
  }
  // The fallback set is only a short-lived race guard for older Dice So Nice builds.
  while (completedMessageIds.size > 256) {
    completedMessageIds.delete(completedMessageIds.values().next().value);
  }
}

function waitForDiceSoNice(messageId) {
  if (completedMessageIds.has(messageId)) return Promise.resolve();

  const waitForAnimation = game.dice3d?.waitFor3DAnimationByMessageID;
  if (typeof waitForAnimation === "function") {
    return Promise.resolve(waitForAnimation.call(game.dice3d, messageId));
  }

  // Legacy fallback. The completion hook is registered during init, before rolls
  // can happen, so a fast animation cannot finish before this waiter is installed.
  return new Promise((resolve) => completionWaiters.set(messageId, resolve));
}

function playSystemSoundWhenReady(messageId, sounds, tocar) {
  // Let all createChatMessage listeners (including Dice So Nice) finish handling
  // the message before asking Dice So Nice to wait for its animation.
  Promise.resolve()
    .then(() => waitForDiceSoNice(messageId))
    .then(() => {
      for (const sound of sounds) tocar(sound);
    })
    .catch((error) => {
      console.error("[paranormal-tweaks] Could not defer OP2 critical sound until Dice So Nice completed.", error);
    });
}

function wrapOp2EffectsHandler(callback, getTocar) {
  return function wrappedOp2EffectsMessage(message, ...args) {
    const plan = deferredCriticalSoundPlan(message);
    const tocar = getTocar();
    const canDefer = isFeatureEnabled("deferredCriticalSounds")
      && plan.sounds.length > 0
      && typeof tocar === "function"
      && Boolean(message?.isContentVisible)
      && Boolean(message?.id)
      && Array.isArray(message?.rolls)
      && message.rolls.length > 0
      && game.modules?.get(DICE_SO_NICE_ID)?.active === true
      && Boolean(game.dice3d);

    if (!canDefer) return callback.call(this, message, ...args);

    const settings = game.settings;
    const originalGet = settings.get;
    let immediateSoundCount = plan.immediateSoundCount;
    let result;

    // OP2 checks this client setting for every synthesized sound. Temporarily allow
    // its preceding Pavor sound (when present), then suppress later calls made by
    // this one message handler.
    settings.get = function deferredOp2SoundSetting(namespace, key, ...settingArgs) {
      if (namespace === SYSTEM_ID && key === "efeitosSonoros") {
        if (immediateSoundCount > 0) {
          immediateSoundCount -= 1;
          return originalGet.call(this, namespace, key, ...settingArgs);
        }
        return false;
      }
      return originalGet.call(this, namespace, key, ...settingArgs);
    };

    try {
      result = callback.call(this, message, ...args);
    } finally {
      settings.get = originalGet;
    }

    playSystemSoundWhenReady(message.id, plan.sounds, tocar);
    return result;
  };
}

/**
 * Install before the system's ready hook registers aoChegarMensagem.
 * Only that exact createChatMessage handler is wrapped; all other Hooks calls
 * and all other OP2 audio remain untouched.
 */
export function registerDeferredCriticalSounds() {
  if (game.system?.id !== SYSTEM_ID) return false;
  // This adapter exists only to synchronize OP2 sound timing with Dice So Nice.
  if (game.modules?.get?.(DICE_SO_NICE_ID)?.active !== true) return false;

  let tocar = null;
  import(EFFECTS_MODULE_PATH)
    .then((effectsModule) => {
      if (typeof effectsModule.tocar === "function") tocar = effectsModule.tocar;
      else console.warn("[paranormal-tweaks] OP2 sound function not found; critical sound deferral disabled.");
    })
    .catch((error) => {
      console.warn("[paranormal-tweaks] Could not load the OP2 sound API; critical sound deferral disabled.", error);
    });

  // Register the completion listener before any player can create a roll message.
  Hooks.on("diceSoNiceRollComplete", rememberCompletedMessage);

  const originalOn = Hooks.on;
  let wrapped = false;
  const interceptOn = function interceptOp2EffectsRegistration(hookName, callback, ...args) {
    if (hookName === EFFECTS_HOOK_NAME && isOp2EffectsMessageHandler(callback)) {
      wrapped = true;
      Hooks.on = originalOn;
      return originalOn.call(
        this,
        hookName,
        wrapOp2EffectsHandler(callback, () => tocar),
        ...args,
      );
    }
    return originalOn.call(this, hookName, callback, ...args);
  };

  Hooks.on = interceptOn;

  Hooks.once("ready", () => {
    // If this OP2 build changed its handler shape, restore the global hook method
    // and leave the system's normal sound behavior alone.
    if (Hooks.on === interceptOn) Hooks.on = originalOn;
    if (!wrapped) {
      console.warn("[paranormal-tweaks] OP2 critical sound handler was not recognized; sound deferral disabled.");
    } else {
      console.info("[paranormal-tweaks] Critical/disaster sounds will play after Dice So Nice finishes.");
    }
  });

  return true;
}
