/**
 * Keep the written OP2 Lesão/Trauma consequence card behind its test roll.
 *
 * OP2 posts the roll message and then creates a separate Vigília result card.
 * The result card is linked as a Dice So Nice companion, and its creation on
 * the originating client waits for the exact source animation to finish. The
 * direct wait closes the race where the companion is created before DsN has
 * started hiding the primary message.
 */
import { isFeatureEnabled } from "./module-settings.mjs";

export const SYSTEM_ID = "ordem-paranormal-2e";
export const DICE_SO_NICE_ID = "dice-so-nice";
export const FEATURE_ID = "op2InjuryTraumaDiceTiming";
export const BLIND_RESULT_FEATURE_ID = "blindFallTableResultBlind";

const PATCH_MARKER = Symbol.for("paranormal-tweaks.op2-injury-trauma-dice-timing");
const MAX_PENDING_AGE_MS = 60_000;
const MAX_PENDING_PER_ACTOR = 8;
const MAX_COMPLETED_IDS = 256;

const TEST_TYPES = Object.freeze([
  {
    type: "lesao",
    testTitleKey: "OP2.Lesao.TesteTitulo",
    outcomeTitleKeys: ["OP2.Lesao.TesteTitulo", "OP2.Lesao.TabelaTitulo"],
  },
  {
    type: "trauma",
    testTitleKey: "OP2.TraumaBeta.TesteTitulo",
    outcomeTitleKeys: ["OP2.TraumaBeta.TesteTitulo", "OP2.TraumaBeta.TabelaTitulo"],
  },
]);

const pendingByActor = new Map();
const completedMessageIds = new Set();

function normalizeLabel(value) {
  return String(value ?? "")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .trim()
    .toLocaleLowerCase();
}

export function op2ChatCardTitle(content) {
  const html = String(content ?? "");
  const match = /<span\b[^>]*class=["'][^"']*op2-tag--pequena[^"']*["'][^>]*>([\s\S]*?)<\/span>/i.exec(html);
  return match ? normalizeLabel(match[1]) : "";
}

function localizedTitle(localize, key) {
  return normalizeLabel(localize?.(key) ?? key);
}

function testTypeForTitle(title, localize) {
  const normalized = normalizeLabel(title);
  return TEST_TYPES.find((entry) => normalized === localizedTitle(localize, entry.testTitleKey))?.type ?? null;
}

function outcomeTypeForTitle(title, localize) {
  const normalized = normalizeLabel(title);
  return TEST_TYPES.find((entry) => entry.outcomeTitleKeys.some(
    (key) => normalized === localizedTitle(localize, key),
  ))?.type ?? null;
}

function flagsForMessage(message, data) {
  return { ...(data?.flags ?? {}), ...(message?.flags ?? {}) };
}

function actorIdForMessage(message, data, flags) {
  return flags?.[SYSTEM_ID]?.atorId
    ?? data?.speaker?.actor
    ?? message?.speaker?.actor
    ?? null;
}

function prunePending(now) {
  for (const [actorId, queue] of pendingByActor) {
    const fresh = queue.filter((entry) => now - entry.createdAt <= MAX_PENDING_AGE_MS);
    if (fresh.length) pendingByActor.set(actorId, fresh);
    else pendingByActor.delete(actorId);
  }
}

function rememberPendingRoll(actorId, type, messageId, alreadyAnimated, now) {
  const queue = pendingByActor.get(actorId) ?? [];
  queue.push({ type, messageId, alreadyAnimated: alreadyAnimated === true, createdAt: now });
  if (queue.length > MAX_PENDING_PER_ACTOR) {
    queue.splice(0, queue.length - MAX_PENDING_PER_ACTOR);
  }
  pendingByActor.set(actorId, queue);
}

function takeMatchingRoll(actorId, type) {
  const queue = pendingByActor.get(actorId);
  if (!queue?.length) return null;

  const index = queue.findIndex((entry) => entry.type === type);
  if (index < 0) return null;

  const [entry] = queue.splice(index, 1);
  if (queue.length) pendingByActor.set(actorId, queue);
  else pendingByActor.delete(actorId);
  return entry;
}

function rememberCompletedMessage(messageId) {
  if (!messageId) return;
  completedMessageIds.add(String(messageId));
  while (completedMessageIds.size > MAX_COMPLETED_IDS) {
    completedMessageIds.delete(completedMessageIds.values().next().value);
  }
}

function isPrimaryInjuryTraumaRoll(message, gameRef) {
  const flags = message?.flags ?? {};
  if (flags?.[SYSTEM_ID]?.tipo !== "teste") return null;
  if (!Array.isArray(message.rolls) || message.rolls.length === 0) return null;
  if (message.author?.id && message.author.id !== gameRef?.user?.id) return null;
  const type = testTypeForTitle(
    op2ChatCardTitle(message.content),
    (key) => gameRef?.i18n?.localize?.(key) ?? key,
  );
  if (!type) return null;

  const actorId = actorIdForMessage(message, null, flags);
  if (!actorId || !message.id) return null;
  return {
    type,
    actorId: String(actorId),
    messageId: String(message.id),
    alreadyAnimated: flags?.[DICE_SO_NICE_ID]?.skip === true,
  };
}

function matchingOutcomeForData(data, gameRef, now) {
  if (!data || Array.isArray(data) || data.flags?.[SYSTEM_ID]?.tipo !== "vigilia") return null;
  const actorId = data.speaker?.actor;
  if (!actorId) return null;

  const type = outcomeTypeForTitle(
    op2ChatCardTitle(data.content),
    (key) => gameRef?.i18n?.localize?.(key) ?? key,
  );
  if (!type) return null;

  prunePending(now);
  const source = takeMatchingRoll(String(actorId), type);
  return source ? { ...source, type } : null;
}

/**
 * Wait for the exact test message. The microtask allows the ChatMessage
 * createChatMessage listeners (including Dice So Nice) to register playback.
 */
export async function waitForOp2TestAnimation(messageId, {
  gameRef = globalThis.game,
} = {}) {
  if (!messageId || completedMessageIds.has(String(messageId))) return true;

  await Promise.resolve();
  if (completedMessageIds.has(String(messageId))) return true;

  const waitForAnimation = gameRef?.dice3d?.waitFor3DAnimationByMessageID;
  if (typeof waitForAnimation !== "function") return false;

  try {
    const result = await waitForAnimation.call(gameRef.dice3d, String(messageId));
    return result !== false;
  } catch (error) {
    console.warn("[paranormal-tweaks] Dice So Nice could not finish the Lesão/Trauma test animation.", error);
    return false;
  }
}

function withCompanionFlag(data, sourceMessageId) {
  const flags = data?.flags ?? {};
  const diceFlags = flags[DICE_SO_NICE_ID] ?? {};
  return {
    ...data,
    flags: {
      ...flags,
      [DICE_SO_NICE_ID]: {
        ...diceFlags,
        linkedTo: sourceMessageId,
      },
    },
  };
}

/** Make the written result visible only to GM users, like a Foundry Blind Roll. */
export function withBlindToGm(data, gameRef = globalThis.game) {
  const gmUserIds = [...(gameRef?.users ?? [])]
    .filter((user) => user?.isGM === true && typeof user.id === "string" && user.id.length > 0)
    .map((user) => user.id);
  return {
    ...data,
    whisper: [...new Set(gmUserIds)],
    blind: true,
  };
}

/**
 * Install a narrow ChatMessage.create wrapper. It only delays the exact OP2
 * outcome card that follows a locally authored Lesão/Trauma test; every other
 * ChatMessage.create call goes straight through unchanged.
 */
export function installOp2InjuryTraumaChatMessageDeferral({
  gameRef = globalThis.game,
  hooks = globalThis.Hooks,
  ChatMessageClass = globalThis.ChatMessage,
  isEnabled = () => isFeatureEnabled(FEATURE_ID),
  isBlindResultEnabled = () => isFeatureEnabled(BLIND_RESULT_FEATURE_ID),
} = {}) {
  if (gameRef?.system?.id !== SYSTEM_ID) return false;
  if (typeof hooks?.on !== "function" || typeof ChatMessageClass?.create !== "function") return false;
  if (ChatMessageClass[PATCH_MARKER]) return false;

  const originalCreate = ChatMessageClass.create;
  Object.defineProperty(ChatMessageClass, PATCH_MARKER, {
    configurable: false,
    enumerable: false,
    value: true,
  });

  ChatMessageClass.create = async function createWithOp2InjuryTraumaTiming(data, ...args) {
    const timingEnabled = isEnabled() && gameRef?.modules?.get?.(DICE_SO_NICE_ID)?.active === true;
    const blindResultEnabled = isBlindResultEnabled();
    const source = timingEnabled || blindResultEnabled
      ? matchingOutcomeForData(data, gameRef, Date.now())
      : null;
    if (!source) return originalCreate.call(this, data, ...args);

    let resultData = data;
    // Wait before the consequence exists in chat. The companion flag is kept
    // for clients that still have the source animation in progress.
    if (timingEnabled && !source.alreadyAnimated) {
      await waitForOp2TestAnimation(source.messageId, { gameRef });
      resultData = withCompanionFlag(resultData, source.messageId);
    }

    // This is a child of Blind Roll with Ghost Dice. It hides only the written
    // consequence card from players; the primary roll and its Ghost Dice remain
    // governed by the parent feature and its existing privacy behavior.
    if (blindResultEnabled) resultData = withBlindToGm(resultData, gameRef);
    return originalCreate.call(this, resultData, ...args);
  };

  hooks.on("createChatMessage", (message) => {
    if (!isEnabled() && !isBlindResultEnabled()) return;
    const source = isPrimaryInjuryTraumaRoll(message, gameRef);
    if (!source) return;
    rememberPendingRoll(source.actorId, source.type, source.messageId, source.alreadyAnimated, Date.now());
  });
  hooks.on("diceSoNiceRollComplete", rememberCompletedMessage);

  return true;
}

export function registerOp2InjuryTraumaDiceTiming({
  gameRef = globalThis.game,
  hooks = globalThis.Hooks,
  ChatMessageClass = globalThis.ChatMessage,
  isEnabled = () => isFeatureEnabled(FEATURE_ID),
  isBlindResultEnabled = () => isFeatureEnabled(BLIND_RESULT_FEATURE_ID),
} = {}) {
  if (gameRef?.system?.id !== SYSTEM_ID || typeof hooks?.once !== "function") return false;

  hooks.once("ready", () => {
    const installed = installOp2InjuryTraumaChatMessageDeferral({
      gameRef,
      hooks,
      ChatMessageClass,
      isEnabled,
      isBlindResultEnabled,
    });
    if (!installed) {
      console.warn("[paranormal-tweaks] Could not install OP2 Lesão/Trauma Dice So Nice result timing.");
    }
  });
  return true;
}

export const __test__ = {
  pendingByActor,
  completedMessageIds,
  rememberCompletedMessage,
  matchingOutcomeForData,
};
