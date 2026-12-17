/**
 * Blind result cards for OP2 Vigília injury/trauma tables.
 *
 * The original result card stays GM-only. Dice So Nice's API broadcasts the
 * original Roll to connected clients and applies its native hidden-roll rules;
 * the chat message is marked with dice-so-nice.skip to prevent a second play.
 */

import { isFeatureEnabled } from "./module-settings.mjs";
import { withDiceSoNiceSkip } from "./hideout-dice.mjs";

const SYSTEM_ID = "ordem-paranormal-2e";
const DICE_SO_NICE_ID = "dice-so-nice";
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

/** Dice So Nice can broadcast hidden animations through either supported API. */
export function supportsGhostDiceApi({ active, dice3d } = {}) {
  return active === true
    && (typeof dice3d?.animateRoll === "function" || typeof dice3d?.showForRoll === "function");
}

function uniqueUserIds(users, isGM) {
  return [...new Set((users ?? [])
    .filter((user) => user?.isGM === isGM
      && user?.active !== false
      && typeof user.id === "string"
      && user.id.length > 0)
    .map((user) => user.id))];
}

/**
 * Send one hidden-roll animation to every client. Dice So Nice applies its
 * native Ghost Dice preference per client; the chat card itself remains GM-only.
 */
export function showBlindRollWithGhostDice({ roll, user, users, dice3d, speaker } = {}) {
  if (!roll || !supportsGhostDiceApi({ active: true, dice3d })) return false;

  const recipients = [...(users ?? [])];
  if (user?.id && !recipients.some((candidate) => candidate?.id === user.id)) {
    recipients.push(user);
  }

  const gmUserIds = uniqueUserIds(recipients, true);
  const playerUserIds = uniqueUserIds(recipients, false);
  if (!gmUserIds.length && !playerUserIds.length) return false;

  // Dice So Nice 6.4.4+ has animateRoll: it broadcasts the roll to all clients
  // and applies the same blind/ghost rules used by normal chat rolls.
  if (typeof dice3d.animateRoll === "function") {
    try {
      const animation = dice3d.animateRoll(roll, {
        speaker,
        whisper: gmUserIds,
        blind: true,
      });
      Promise.resolve(animation).catch((error) => {
        console.warn("[paranormal-tweaks] Dice So Nice hidden animation failed.", error);
        if (typeof dice3d.showForRoll === "function") {
          showBlindRollWithGhostDice({
            roll,
            user,
            users: recipients,
            dice3d: { showForRoll: dice3d.showForRoll.bind(dice3d) },
            speaker,
          });
        }
      });
      return true;
    } catch (error) {
      console.warn("[paranormal-tweaks] Dice So Nice animateRoll failed; trying showForRoll.", error);
    }
  }

  // Compatibility for Dice So Nice 5.x–6.4.3, before animateRoll existed.
  if (typeof dice3d.showForRoll !== "function") return false;

  const calls = [];
  if (gmUserIds.length) calls.push([gmUserIds, { ghost: false, secret: false }]);
  if (playerUserIds.length) calls.push([playerUserIds, { ghost: true, secret: false }]);

  let invoked = false;
  for (const [recipientIds, options] of calls) {
    try {
      const animation = dice3d.showForRoll(
        roll,
        user,
        true,
        recipientIds,
        false,
        null,
        speaker,
        options,
      );
      invoked = true;
      Promise.resolve(animation).catch((error) => {
        console.warn("[paranormal-tweaks] Dice So Nice Ghost Dice animation failed.", error);
      });
    } catch (error) {
      console.warn("[paranormal-tweaks] Dice So Nice Ghost Dice animation failed.", error);
    }
  }
  return invoked;
}

/** Show every distinct embedded Roll in a matching table-result card. */
export function showBlindRollsWithGhostDice({ rolls, user, users, dice3d, speaker } = {}) {
  const uniqueRolls = uniqueFallTableRolls(rolls);
  if (!uniqueRolls.length) return false;

  let invoked = false;
  for (const roll of uniqueRolls) {
    if (showBlindRollWithGhostDice({ roll, user, users, dice3d, speaker })) invoked = true;
  }
  return invoked;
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

      const dice3dModule = game.modules?.get?.(DICE_SO_NICE_ID);
      const animationStarted = supportsGhostDiceApi({
        active: dice3dModule?.active === true,
        dice3d: game.dice3d,
      }) && showBlindRollsWithGhostDice({
        rolls,
        user: game.user,
        users: [...(game.users ?? [])],
        dice3d: game.dice3d,
        speaker: data?.speaker ?? message.speaker,
      });

      const messageData = blindToGmMessageData(gmUserIds);
      // The explicit Dice So Nice API call is the sole animation source.
      // Keep the Roll attached to the GM-only card, but suppress chat auto-play.
      if (animationStarted) messageData.flags = withDiceSoNiceSkip(flags);
      message.updateSource(messageData);
    });
  });
}
