/**
 * Keep OP2 injury/trauma outcome cards hidden until their dice animation ends.
 *
 * The system posts the roll as a normal ChatMessage, then posts the consequence
 * as a separate Vigília card. Dice So Nice's companion-message flag links the
 * latter to the former so each client reveals it only after its own animation.
 */
import { isFeatureEnabled } from "./module-settings.mjs";

export const SYSTEM_ID = "ordem-paranormal-2e";
export const DICE_SO_NICE_ID = "dice-so-nice";
export const FEATURE_ID = "op2InjuryTraumaDiceTiming";
const MAX_PENDING_AGE_MS = 60_000;
const MAX_PENDING_PER_ACTOR = 8;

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

function mergeFlags(message, data) {
  return { ...(data?.flags ?? {}), ...(message?.flags ?? {}) };
}

function rollsForMessage(message, data) {
  return [
    ...(Array.isArray(data?.rolls) ? data.rolls : []),
    ...(Array.isArray(message?.rolls) ? message.rolls : []),
  ];
}

function actorIdForMessage(message, data, flags) {
  return flags?.[SYSTEM_ID]?.atorId
    ?? data?.speaker?.actor
    ?? message?.speaker?.actor
    ?? null;
}

function messageIdForMessage(message, data) {
  return message?.id ?? message?._id ?? data?._id ?? null;
}

function prunePending(now) {
  for (const [actorId, queue] of pendingByActor) {
    const fresh = queue.filter((entry) => now - entry.createdAt <= MAX_PENDING_AGE_MS);
    if (fresh.length) pendingByActor.set(actorId, fresh);
    else pendingByActor.delete(actorId);
  }
}

function rememberTestRoll(actorId, type, messageId, now) {
  const queue = pendingByActor.get(actorId) ?? [];
  queue.push({ type, messageId, createdAt: now });
  if (queue.length > MAX_PENDING_PER_ACTOR) queue.splice(0, queue.length - MAX_PENDING_PER_ACTOR);
  pendingByActor.set(actorId, queue);
}

function takeMatchingTestRoll(actorId, type) {
  const queue = pendingByActor.get(actorId);
  if (!queue?.length) return null;
  const index = queue.findIndex((entry) => entry.type === type);
  if (index < 0) return null;
  const [entry] = queue.splice(index, 1);
  if (queue.length) pendingByActor.set(actorId, queue);
  else pendingByActor.delete(actorId);
  return entry;
}

/**
 * Correlate only a Lesão/Trauma test roll with its immediate system outcome card.
 * Returns "roll", "outcome", or null to make behavior straightforward to test.
 */
export function linkInjuryTraumaOutcomeMessage(message, data, {
  localize = (key) => globalThis.game?.i18n?.localize?.(key) ?? key,
  now = Date.now(),
} = {}) {
  const flags = mergeFlags(message, data);
  const systemFlags = flags?.[SYSTEM_ID];
  if (!systemFlags) return null;

  prunePending(now);

  if (systemFlags.tipo === "teste") {
    const messageId = messageIdForMessage(message, data);
    const actorId = actorIdForMessage(message, data, flags);
    if (!messageId || !actorId || rollsForMessage(message, data).length === 0) return null;

    // Some OP2 paths already play the dice manually and mark the chat roll as
    // skipped. Their animation has already been awaited, so no companion link
    // is necessary (or useful) for the follow-up card.
    if (flags?.[DICE_SO_NICE_ID]?.skip === true) return null;

    const type = testTypeForTitle(
      op2ChatCardTitle(data?.content ?? message?.content),
      localize,
    );
    if (!type) return null;

    rememberTestRoll(String(actorId), type, String(messageId), now);
    return "roll";
  }

  if (systemFlags.tipo !== "vigilia") return null;

  const actorId = actorIdForMessage(message, data, flags);
  if (!actorId) return null;
  const type = outcomeTypeForTitle(
    op2ChatCardTitle(data?.content ?? message?.content),
    localize,
  );
  if (!type) return null;

  const primary = takeMatchingTestRoll(String(actorId), type);
  if (!primary) return null;
  if (typeof message?.updateSource !== "function") return null;

  const dsnFlags = flags?.[DICE_SO_NICE_ID] ?? {};
  message.updateSource({
    flags: {
      ...flags,
      [DICE_SO_NICE_ID]: {
        ...dsnFlags,
        linkedTo: primary.messageId,
      },
    },
  });
  return "outcome";
}

export function registerOp2InjuryTraumaDiceTiming({
  gameRef = globalThis.game,
  hooks = globalThis.Hooks,
  isEnabled = () => isFeatureEnabled(FEATURE_ID),
} = {}) {
  if (gameRef?.system?.id !== SYSTEM_ID || typeof hooks?.on !== "function") return false;

  hooks.on("preCreateChatMessage", (message, data, _options, userId) => {
    if (userId && userId !== gameRef.user?.id) return;
    if (!isEnabled()) return;
    linkInjuryTraumaOutcomeMessage(message, data, {
      localize: (key) => gameRef.i18n?.localize?.(key) ?? key,
    });
  });
  return true;
}

export const __test__ = {
  pendingByActor,
  prunePending,
};
