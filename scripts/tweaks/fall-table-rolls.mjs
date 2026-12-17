/**
 * Blind result cards for OP2 Vigília injury/trauma tables.
 *
 * The original Roll stays attached to the chat message. Foundry/Dice So Nice
 * animate it once from that message: normal dice for GMs and, when the Dice So
 * Nice "Show Ghost dice for hidden rolls" preference is enabled, faceless dice
 * for players. Do not call showForRoll/animateRoll here; that would duplicate
 * the chat-driven animation.
 */

import { isFeatureEnabled } from "./module-settings.mjs";

const SYSTEM_ID = "ordem-paranormal-2e";
const FALL_TABLE_KEYS = Object.freeze({
  lesao: [
    "morteSubita", "morteLenta", "laceracao", "semOlho", "semMao", "semPe",
    "tendao", "musculo", "orgaoInterno", "orgaoSensorial", "cicatriz", "contusao", "surto",
  ],
  trauma: [
    "colapso", "estresse", "cognitiva", "macula", "chaga",
    "retracao", "panico", "estupor", "animo",
  ],
});

function normalizeCardTitle(value) {
  return String(value ?? "")
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_match, code) => String.fromCodePoint(Number(code)))
    .trim()
    .toLocaleLowerCase();
}

/** Extract the localized table-row title from the shared OP2 Vigília card. */
export function fallTableCardTitle(content) {
  const html = String(content ?? "");
  const match = /<span\b[^>]*class=["'][^"']*op2-tag--pequena[^"']*["'][^>]*>([\s\S]*?)<\/span>/i.exec(html);
  return match ? normalizeCardTitle(match[1]) : "";
}

/** Build the localized injury and trauma table-row title set. */
export function fallTableTitleLabels(localize = (key) => key) {
  return [
    ...FALL_TABLE_KEYS.lesao.map((key) => localize("OP2.Lesao." + key + ".nome")),
    ...FALL_TABLE_KEYS.trauma.map((key) => localize("OP2.TraumaBeta." + key + ".nome")),
  ]
    .filter((label) => typeof label === "string" && label.length > 0)
    .map(normalizeCardTitle);
}

/**
 * Only table-result cards are changed. Vigília attacks, stealth tests and
 * other cards do not match this combination of card type, roll and table title.
 */
export function isFallTableResultMessage({ flags, content, rolls, systemId, titleLabels } = {}) {
  if (!systemId || flags?.[systemId]?.tipo !== "vigilia") return false;
  if (!Array.isArray(rolls) || rolls.length === 0) return false;

  const title = fallTableCardTitle(content);
  if (!title) return false;
  return new Set((titleLabels ?? []).map(normalizeCardTitle)).has(title);
}

/** Foundry blind-roll message data: whispered to GMs and hidden from players. */
export function blindToGmMessageData(gmUserIds) {
  return {
    whisper: [...new Set((gmUserIds ?? []).filter((id) => typeof id === "string" && id.length > 0))],
    blind: true,
  };
}

/** Keep only actual Roll instances and remove duplicate references. */
export function uniqueFallTableRolls(rolls) {
  if (!Array.isArray(rolls)) return [];
  return [...new Set(rolls.filter((roll) =>
    roll
    && typeof roll.formula === "string"
    && typeof roll.toJSON === "function"
  ))];
}

/**
 * Mark only the three result-table card families as Blind Rolls.
 *
 * The Roll remains on the ChatMessage so Dice So Nice handles one animation
 * through its normal chat integration. Its native hidden-roll preference is
 * responsible for showing Ghost Dice to players and real faces to GMs.
 */
export function registerBlindFallTableRolls() {
  Hooks.once("ready", () => {
    if (game.system?.id !== SYSTEM_ID) return;

    Hooks.on("preCreateChatMessage", (message, data, _options, userId) => {
      if (userId && userId !== game.user.id) return;
      if (!isFeatureEnabled("blindFallTableRolls")) return;

      const flags = {
        ...(data?.flags ?? {}),
        ...(message.flags ?? {}),
      };
      const rolls = uniqueFallTableRolls([
        ...(Array.isArray(data?.rolls) ? data.rolls : []),
        ...(Array.isArray(message.rolls) ? message.rolls : []),
      ]);
      const content = data?.content ?? message.content;
      const labels = fallTableTitleLabels((key) => game.i18n.localize(key));

      if (!isFallTableResultMessage({
        flags,
        content,
        rolls,
        systemId: SYSTEM_ID,
        titleLabels: labels,
      })) return;

      const gmUserIds = [...(game.users ?? [])]
        .filter((user) => user?.isGM === true && typeof user.id === "string")
        .map((user) => user.id);

      // Do not call game.dice3d.showForRoll here and do not set
      // dice-so-nice.skip: this chat message is now the one and only animation
      // source for the original Roll.
      message.updateSource(blindToGmMessageData(gmUserIds));
    });
  });
}
