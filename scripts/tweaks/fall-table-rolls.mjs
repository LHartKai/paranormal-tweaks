/**
 * Identify the result cards created by the OP2 Vigília injury/trauma tables.
 * Only these cards should be forced into blind-to-GM mode; unrelated Vigília
 * rolls (attacks, stealth and opposed tests) must keep their current visibility.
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

/** Read only the title tag used by the system's shared Vigília card template. */
export function fallTableCardTitle(content) {
  const html = String(content ?? "");
  const match = /<span\b[^>]*class=["'][^"']*op2-tag--pequena[^"']*["'][^>]*>([\s\S]*?)<\/span>/i.exec(html);
  return match ? normalizeCardTitle(match[1]) : "";
}

/** Localized table-row titles, generated from the keys used by the OP2 system. */
export function fallTableTitleLabels(localize = (key) => key) {
  return [
    ...FALL_TABLE_KEYS.lesao.map((key) => localize("OP2.Lesao." + key + ".nome")),
    ...FALL_TABLE_KEYS.trauma.map((key) => localize("OP2.TraumaBeta." + key + ".nome")),
  ].filter((label) => typeof label === "string" && label.length > 0)
    .map(normalizeCardTitle);
}

/**
 * The table result is a generic Vigília card with an embedded Roll. Match its
 * title exactly against the localized injury/trauma table rows before changing
 * its visibility.
 */
export function isFallTableResultMessage({ flags, content, rolls, systemId, titleLabels } = {}) {
  if (!systemId || flags?.[systemId]?.tipo !== "vigilia") return false;
  if (!Array.isArray(rolls) || rolls.length === 0) return false;

  const title = fallTableCardTitle(content);
  if (!title) return false;
  const known = new Set((titleLabels ?? []).map(normalizeCardTitle));
  return known.has(title);
}

/** Data fields equivalent to Foundry's blind roll mode. */
export function blindToGmMessageData(gmUserIds) {
  return {
    whisper: [...new Set((gmUserIds ?? []).filter((id) => typeof id === "string" && id.length > 0))],
    blind: true,
  };
}


/** Register the optional blind-roll behavior for OP2 Vigília injury/trauma table results. */
export function registerBlindFallTableRolls() {
  Hooks.once("ready", () => {
    if (game.system?.id !== SYSTEM_ID) return;

    Hooks.on("preCreateChatMessage", (message, data, _options, userId) => {
      if (userId && userId !== game.user.id) return;
      if (!isFeatureEnabled("blindFallTableRolls")) return;

      const flags = data?.flags ?? message.flags ?? {};
      const rolls = [
        ...(Array.isArray(data?.rolls) ? data.rolls : []),
        ...(Array.isArray(message.rolls) ? message.rolls : []),
      ];
      const content = data?.content ?? message.content;
      const labels = fallTableTitleLabels((key) => game.i18n.localize(key));

      if (!isFallTableResultMessage({
        flags,
        content,
        rolls,
        systemId: SYSTEM_ID,
        titleLabels: labels,
      })) return;

      const gmUserIds = (game.users ?? []).filter((user) => user.isGM).map((user) => user.id);
      // Foundry blind-roll visibility: only GMs receive the whispered message,
      // and the blind flag hides it from players even if a GM later forwards it.
      message.updateSource(blindToGmMessageData(gmUserIds));
    });
  });
}
