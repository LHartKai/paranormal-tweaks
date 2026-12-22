/**
 * Blind result cards for OP2 Vigília injury/trauma tables.
 * The original result card stays GM-only. Each connected recipient renders
 * its own local Dice So Nice animation: normal dice for GMs, Ghost Dice for players.
 */
import { isFeatureEnabled } from "./module-settings.mjs";
import { withDiceSoNiceSkip } from "./hideout-dice.mjs";

const MODULE_ID = "paranormal-tweaks";
const SOCKET_CHANNEL = `module.${MODULE_ID}`;
const SOCKET_ACTION = "blind-fall-table-ghost-dice";
const SYSTEM_ID = "ordem-paranormal-2e";
const DICE_SO_NICE_ID = "dice-so-nice";
const FALL_TABLE_KEYS = Object.freeze({
  lesao: ["morteSubita", "morteLenta", "laceracao", "semOlho", "semMao", "semPe", "tendao", "musculo", "orgaoInterno", "orgaoSensorial", "cicatriz", "contusao", "surto"],
  trauma: ["colapso", "estresse", "cognitiva", "macula", "chaga", "retracao", "panico", "estupor", "animo"],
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

export function fallTableCardTitle(content) {
  const html = String(content ?? "");
  const match = /<span\b[^>]*class=["'][^"']*op2-tag--pequena[^"']*["'][^>]*>([\s\S]*?)<\/span>/i.exec(html);
  return match ? normalizeCardTitle(match[1]) : "";
}

export function fallTableTitleLabels(localize = (key) => key) {
  return [
    ...FALL_TABLE_KEYS.lesao.map((key) => localize("OP2.Lesao." + key + ".nome")),
    ...FALL_TABLE_KEYS.trauma.map((key) => localize("OP2.TraumaBeta." + key + ".nome")),
  ].filter((label) => typeof label === "string" && label.length > 0).map(normalizeCardTitle);
}

export function isFallTableResultMessage({ flags, content, rolls, systemId, titleLabels } = {}) {
  if (!systemId || flags?.[systemId]?.tipo !== "vigilia") return false;
  if (!Array.isArray(rolls) || rolls.length === 0) return false;
  const title = fallTableCardTitle(content);
  if (!title) return false;
  return new Set((titleLabels ?? []).map(normalizeCardTitle)).has(title);
}

export function blindToGmMessageData(gmUserIds) {
  return {
    whisper: [...new Set((gmUserIds ?? []).filter((id) => typeof id === "string" && id.length > 0))],
    blind: true,
  };
}

export function supportsGhostDiceApi({ active, dice3d } = {}) {
  return active === true && typeof dice3d?.showForRoll === "function";
}

function uniqueUserIds(users, isGM) {
  return [...new Set((users ?? [])
    .filter((user) => user?.isGM === isGM
      && user?.active !== false
      && typeof user.id === "string"
      && user.id.length > 0)
    .map((user) => user.id))];
}

export function createBlindRollAnimationPayload({ rolls, user, users, speaker } = {}) {
  if (typeof user?.id !== "string" || !user.id) return null;
  const recipients = [...(users ?? [])];
  if (!recipients.some((candidate) => candidate?.id === user.id)) recipients.push(user);
  const uniqueRolls = uniqueFallTableRolls(rolls);
  if (!uniqueRolls.length) return null;

  let serializedRolls;
  try {
    serializedRolls = uniqueRolls.map((roll) => roll.toJSON());
  } catch (error) {
    console.warn("[paranormal-tweaks] Could not serialize a Blind Roll for Dice So Nice.", error);
    return null;
  }

  const gmUserIds = uniqueUserIds(recipients, true);
  const playerUserIds = uniqueUserIds(recipients, false);
  if (!gmUserIds.length && !playerUserIds.length) return null;
  return {
    action: SOCKET_ACTION,
    originUserId: user.id,
    authorId: user.id,
    gmUserIds,
    playerUserIds,
    rolls: serializedRolls,
    speaker: speaker ?? null,
  };
}

/** Render one roll only on this client; synchronization is deliberately disabled. */
export function showBlindRollWithGhostDice({ roll, author, localUser, dice3d, speaker } = {}) {
  if (!roll || !localUser?.id || localUser.active === false || typeof dice3d?.showForRoll !== "function") {
    return false;
  }
  const options = { ghost: localUser.isGM !== true, secret: false };
  try {
    const animation = dice3d.showForRoll(roll, author ?? localUser, false, [localUser.id], false, null, speaker, options);
    Promise.resolve(animation).catch((error) => {
      console.warn("[paranormal-tweaks] Dice So Nice Blind Roll animation failed.", error);
    });
    return true;
  } catch (error) {
    console.warn("[paranormal-tweaks] Dice So Nice Blind Roll animation failed.", error);
    return false;
  }
}

export function showBlindRollsWithGhostDice({ rolls, author, localUser, dice3d, speaker } = {}) {
  const uniqueRolls = uniqueFallTableRolls(rolls);
  if (!uniqueRolls.length) return false;
  let invoked = false;
  for (const roll of uniqueRolls) {
    if (showBlindRollWithGhostDice({ roll, author, localUser, dice3d, speaker })) invoked = true;
  }
  return invoked;
}

function findUser(users, userId) {
  if (!userId) return null;
  return users?.get?.(userId) ?? [...(users ?? [])].find((candidate) => candidate?.id === userId) ?? null;
}

export function receiveBlindRollAnimation(payload, { localUser, users, dice3d, rollClass } = {}) {
  if (payload?.action !== SOCKET_ACTION || !localUser?.id || !rollClass?.fromData) return false;
  if (payload.originUserId === localUser.id) return false;
  const recipientIds = localUser.isGM === true ? payload.gmUserIds : payload.playerUserIds;
  if (!Array.isArray(recipientIds) || !recipientIds.includes(localUser.id)) return false;

  const author = findUser(users, payload.authorId);
  if (!author || !Array.isArray(payload.rolls)) return false;
  let rolls;
  try {
    rolls = payload.rolls.map((data) => rollClass.fromData(data));
  } catch (error) {
    console.warn("[paranormal-tweaks] Could not restore a Blind Roll for Dice So Nice.", error);
    return false;
  }
  return showBlindRollsWithGhostDice({ rolls, author, localUser, dice3d, speaker: payload.speaker });
}

export function uniqueFallTableRolls(rolls) {
  if (!Array.isArray(rolls)) return [];
  return [...new Set(rolls.filter((roll) =>
    roll && typeof roll.formula === "string" && typeof roll.toJSON === "function"
  ))];
}

function playAndBroadcastBlindRolls({ rolls, author, users, dice3d, speaker } = {}) {
  const payload = createBlindRollAnimationPayload({ rolls, user: author, users, speaker });
  if (!payload) return false;

  const localStarted = showBlindRollsWithGhostDice({
    rolls: uniqueFallTableRolls(rolls),
    author,
    localUser: author,
    dice3d,
    speaker,
  });

  // Foundry broadcasts module socket events to all other clients, not the emitter.
  try {
    game.socket.emit(SOCKET_CHANNEL, payload);
  } catch (error) {
    console.warn("[paranormal-tweaks] Could not broadcast Blind Roll dice.", error);
    return localStarted;
  }
  return localStarted || payload.gmUserIds.length + payload.playerUserIds.length > 0;
}

export function registerBlindFallTableRolls() {
  Hooks.once("ready", () => {
    if (game.system?.id !== SYSTEM_ID) return;

    game.socket?.on?.(SOCKET_CHANNEL, (payload) => {
      if (game.system?.id !== SYSTEM_ID || payload?.action !== SOCKET_ACTION) return;
      const dice3dModule = game.modules?.get?.(DICE_SO_NICE_ID);
      if (!supportsGhostDiceApi({ active: dice3dModule?.active === true, dice3d: game.dice3d })) return;
      receiveBlindRollAnimation(payload, {
        localUser: game.user,
        users: game.users,
        dice3d: game.dice3d,
        rollClass: globalThis.Roll,
      });
    });

    Hooks.on("preCreateChatMessage", (message, data, _options, userId) => {
      if (userId && userId !== game.user.id) return;
      if (!isFeatureEnabled("blindFallTableRolls")) return;
      const flags = { ...(data?.flags ?? {}), ...(message.flags ?? {}) };
      const rolls = uniqueFallTableRolls([
        ...(Array.isArray(data?.rolls) ? data.rolls : []),
        ...(Array.isArray(message.rolls) ? message.rolls : []),
      ]);
      const content = data?.content ?? message.content;
      const labels = fallTableTitleLabels((key) => game.i18n.localize(key));
      if (!isFallTableResultMessage({ flags, content, rolls, systemId: SYSTEM_ID, titleLabels: labels })) return;

      // Chat whispers must retain every GM ID, including users who are offline now.
      // The animation payload keeps its separate active-client recipient lists.
      const gmUserIds = [...new Set([...(game.users ?? [])]
        .filter((user) => user?.isGM === true && typeof user.id === "string" && user.id.length > 0)
        .map((user) => user.id))];
      const dice3dModule = game.modules?.get?.(DICE_SO_NICE_ID);
      const animationStarted = supportsGhostDiceApi({
        active: dice3dModule?.active === true,
        dice3d: game.dice3d,
      }) && playAndBroadcastBlindRolls({
        rolls,
        author: game.user,
        users: [...(game.users ?? [])],
        dice3d: game.dice3d,
        speaker: data?.speaker ?? message.speaker,
      });

      const messageData = blindToGmMessageData(gmUserIds);
      if (animationStarted) messageData.flags = withDiceSoNiceSkip(flags);
      message.updateSource(messageData);
    });
  });
}
