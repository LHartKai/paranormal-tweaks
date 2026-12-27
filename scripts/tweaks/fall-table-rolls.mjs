/**
 * Blind result cards for OP2 Vigília injury/trauma tables.
 * The original result card stays GM-only. Dice So Nice handles the GM's native
 * chat-message animation; connected players receive their own local Ghost Dice.
 */
import { isFeatureEnabled } from "./module-settings.mjs";
import {
  BLIND_ROLL_SIGNATURE_VERSION,
  createBlindRollSigningKeyPair,
  signBlindRollPayload,
  verifyBlindRollPayload,
} from "./blind-roll-signing.mjs";

const MODULE_ID = "paranormal-tweaks";
const SOCKET_CHANNEL = `module.${MODULE_ID}`;
const SOCKET_ACTION = "blind-fall-table-ghost-dice";
const SYSTEM_ID = "ordem-paranormal-2e";
const DICE_SO_NICE_ID = "dice-so-nice";
const SIGNING_KEY_SETTING = "blindFallTableGhostDicePublicKey";

const processedNonces = new Set();
const pendingNonces = new Set();
let signingKeyPair = null;
let signingKeyOwnerId = null;
let signingKeyPromise = null;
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

/**
 * Restore visibility for this feature's dice animation after other modules
 * process diceSoNiceRollStart. The associated ChatMessage remains blind and
 * private; only the Ghost Dice visual is made public.
 *
 * This hook is registered during ready, after setup-time integrations such as
 * Many Tweaks have registered their own diceSoNiceRollStart handlers.
 */
export function exposeBlindFallTableGhostDice(messageId, context, messages = globalThis.game?.messages) {
  if (!messageId || !context || typeof context !== "object") return false;

  const message = messages?.get?.(String(messageId))
    ?? messages?.find?.((candidate) => String(candidate?.id ?? candidate?._id) === String(messageId))
    ?? null;
  if (!message) return false;
  if (message.blind !== true) return false;
  if (message.flags?.[SYSTEM_ID]?.tipo !== "vigilia") return false;
  if (message.flags?.[MODULE_ID]?.blindFallTableGhostDice !== true) return false;

  // Many Tweaks may have set context.blind for non-participants. Undo only
  // that visual restriction for an explicitly marked Blind Roll result.
  context.blind = false;
  return true;
}

function uniqueUserIds(users, isGM) {
  return [...new Set((users ?? [])
    .filter((user) => user?.isGM === isGM
      && user?.active !== false
      && typeof user.id === "string"
      && user.id.length > 0)
    .map((user) => user.id))];
}

export function createBlindRollAnimationPayload({ rolls, user, users, speaker, messageId, now = Date.now() } = {}) {
  if (typeof user?.id !== "string" || !user.id) return null;
  if (typeof messageId !== "string" || !messageId || messageId.length > 128) return null;
  const cryptoRef = globalThis.crypto;
  if (typeof cryptoRef?.randomUUID !== "function" && typeof cryptoRef?.getRandomValues !== "function") return null;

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
  const nonce = typeof cryptoRef.randomUUID === "function"
    ? cryptoRef.randomUUID()
    : [...cryptoRef.getRandomValues(new Uint8Array(16))]
      .map((value) => value.toString(16).padStart(2, "0")).join("");
  return {
    schema: BLIND_ROLL_SIGNATURE_VERSION,
    action: SOCKET_ACTION,
    originUserId: user.id,
    authorId: user.id,
    gmUserIds,
    playerUserIds,
    rolls: serializedRolls,
    messageId,
    speaker: speaker ?? null,
    nonce,
    issuedAt: now,
  };
}

/** Render one roll only on this client; synchronization is deliberately disabled. */
export function showBlindRollWithGhostDice({ roll, author, localUser, dice3d, speaker, messageId = null } = {}) {
  if (!roll || !localUser?.id || localUser.active === false || typeof dice3d?.showForRoll !== "function") {
    return false;
  }
  const options = { ghost: localUser.isGM !== true, secret: false };
  try {
    // Link the manual animation to its source ChatMessage so Private Messages
    // can identify the specific blind card that authorizes public Ghost Dice.
    const animation = dice3d.showForRoll(roll, author ?? localUser, false, [localUser.id], false, messageId, speaker, options);
    Promise.resolve(animation).catch((error) => {
      console.warn("[paranormal-tweaks] Dice So Nice Blind Roll animation failed.", error);
    });
    return true;
  } catch (error) {
    console.warn("[paranormal-tweaks] Dice So Nice Blind Roll animation failed.", error);
    return false;
  }
}

export function showBlindRollsWithGhostDice({ rolls, author, localUser, dice3d, speaker, messageId = null } = {}) {
  const uniqueRolls = uniqueFallTableRolls(rolls);
  if (!uniqueRolls.length) return false;
  let invoked = false;
  for (const roll of uniqueRolls) {
    if (showBlindRollWithGhostDice({ roll, author, localUser, dice3d, speaker, messageId })) invoked = true;
  }
  return invoked;
}

function findUser(users, userId) {
  if (!userId) return null;
  return users?.get?.(userId) ?? [...(users ?? [])].find((candidate) => candidate?.id === userId) ?? null;
}

export async function receiveBlindRollAnimation(
  payload,
  {
    localUser, users, dice3d, rollClass, publicKey, now = Date.now(),
    nonceCache = processedNonces, pendingNonceCache = pendingNonces,
  } = {},
) {
  if (payload?.action !== SOCKET_ACTION || !localUser?.id || !rollClass?.fromData) return false;
  // GMs receive the original blind ChatMessage with its Roll attached. Dice So Nice
  // animates that message natively and keeps its result hidden until the dice land.
  // Manual socket animations are only for players, who do not receive the GM-only card.
  if (localUser.isGM === true || payload.originUserId === localUser.id) return false;
  const recipientIds = payload.playerUserIds;
  if (!Array.isArray(recipientIds) || !recipientIds.includes(localUser.id)) return false;
  if (nonceCache.has(payload.nonce) || pendingNonceCache.has(payload.nonce)) return false;

  pendingNonceCache.add(payload.nonce);
  let verified = false;
  try {
    verified = await verifyBlindRollPayload(payload, publicKey, { now });
  } finally {
    pendingNonceCache.delete(payload.nonce);
  }
  if (!verified) return false;

  const author = findUser(users, payload.authorId);
  if (!author || !Array.isArray(payload.rolls)) return false;
  let rolls;
  try {
    rolls = payload.rolls.map((data) => rollClass.fromData(data));
  } catch (error) {
    console.warn("[paranormal-tweaks] Could not restore a Blind Roll for Dice So Nice.", error);
    return false;
  }

  nonceCache.add(payload.nonce);
  while (nonceCache.size > 512) {
    nonceCache.delete(nonceCache.values().next().value);
  }
  return showBlindRollsWithGhostDice({
    rolls, author, localUser, dice3d, speaker: payload.speaker, messageId: payload.messageId,
  });
}

export function uniqueFallTableRolls(rolls) {
  if (!Array.isArray(rolls)) return [];
  return [...new Set(rolls.filter((roll) =>
    roll && typeof roll.formula === "string" && typeof roll.toJSON === "function"
  ))];
}

function actorForBlindRollSpeaker(message) {
  const speaker = message?.speaker ?? {};
  const worldActor = speaker.actor ? game.actors?.get?.(speaker.actor) : null;
  if (worldActor) return worldActor;

  const scene = speaker.scene ? game.scenes?.get?.(speaker.scene) : null;
  const sceneToken = speaker.token ? scene?.tokens?.get?.(speaker.token) : null;
  if (sceneToken?.actor) return sceneToken.actor;

  return speaker.token
    ? globalThis.canvas?.tokens?.get?.(speaker.token)?.actor ?? null
    : null;
}

function isAuthorizedBlindRollAuthor(message) {
  const author = message?.author;
  if (!author?.id) return false;
  if (author.isGM === true) return true;
  const actor = actorForBlindRollSpeaker(message);
  return actor?.testUserPermission?.(author, "OWNER") === true;
}

function isTrustedBlindRollMessage(message) {
  const activeGmId = game.users?.activeGM?.id;
  if (!activeGmId || !message?.author?.id || message.isContentVisible !== true || message.blind !== true) return false;
  if (!Array.isArray(message.whisper) || !message.whisper.includes(activeGmId)) return false;
  if (message.flags?.[MODULE_ID]?.blindFallTableGhostDice !== true) return false;
  if (!isAuthorizedBlindRollAuthor(message)) return false;
  const labels = fallTableTitleLabels((key) => game.i18n.localize(key));
  return isFallTableResultMessage({
    flags: message.flags,
    content: message.content,
    rolls: message.rolls,
    systemId: SYSTEM_ID,
    titleLabels: labels,
  });
}

async function ensureActiveGmSigningKey() {
  if (game.user?.isGM !== true || game.users?.activeGM?.id !== game.user.id) return null;
  if (signingKeyPair && signingKeyOwnerId === game.user.id) return signingKeyPair;
  if (signingKeyPromise) return signingKeyPromise;

  signingKeyPromise = (async () => {
    const generated = await createBlindRollSigningKeyPair(globalThis.crypto);
    if (!generated) throw new Error("Web Crypto ECDSA is not available in this browser.");
    await game.settings.set(MODULE_ID, SIGNING_KEY_SETTING, generated.publicKey);
    signingKeyPair = generated.keyPair;
    signingKeyOwnerId = game.user.id;
    return signingKeyPair;
  })();
  try {
    return await signingKeyPromise;
  } finally {
    signingKeyPromise = null;
  }
}

async function relayTrustedBlindRollMessage(message) {
  if (!isFeatureEnabled("blindFallTableRolls")) return false;
  if (game.user?.isGM !== true || game.users?.activeGM?.id !== game.user.id) return false;
  if (!isTrustedBlindRollMessage(message)) return false;

  const author = findUser(game.users, message.author.id) ?? message.author;
  const rolls = uniqueFallTableRolls(message.rolls);
  const payload = createBlindRollAnimationPayload({
    rolls,
    user: author,
    // The GM's ChatMessage is deliberately excluded: Dice So Nice handles its
    // native animation and withholds the result until the roll finishes.
    users: [...(game.users ?? [])].filter((user) => user?.isGM !== true),
    speaker: message.speaker,
    messageId: message.id ?? message._id,
  });
  if (!payload) return false;

  // Only player clients need the signed socket animation. The author already
  // animated locally in preCreateChatMessage; the GM uses the native chat flow.
  const dice3dModule = game.modules?.get?.(DICE_SO_NICE_ID);
  if (!supportsGhostDiceApi({ active: dice3dModule?.active === true, dice3d: game.dice3d })) return false;

  const keyPair = await ensureActiveGmSigningKey();
  if (!keyPair) return false;
  const signedPayload = await signBlindRollPayload(payload, keyPair, globalThis.crypto);
  if (!signedPayload) return false;

  // Only a relay signed by the active GM is accepted by other clients. Raw
  // module-socket packets from players cannot forge another user's dice visuals.
  game.socket.emit(SOCKET_CHANNEL, signedPayload);
  return true;
}

export function registerBlindFallTableRolls() {
  if (game.system?.id !== SYSTEM_ID) return false;

  game.settings.register(MODULE_ID, SIGNING_KEY_SETTING, {
    name: "Blind Roll Ghost Dice signing key",
    hint: "Public key used by clients to verify Ghost Dice animation packets.",
    scope: "world",
    config: false,
    type: String,
    default: "",
  });

  Hooks.once("ready", () => {
    if (game.system?.id !== SYSTEM_ID) return;

    // Many Tweaks registers its privacy handler during setup. Register after
    // that handler so this feature can selectively restore public Ghost Dice
    // only for its marked blind ChatMessages, without exposing their chat cards.
    Hooks.on("diceSoNiceRollStart", (messageId, context) => {
      exposeBlindFallTableGhostDice(messageId, context);
    });

    game.socket?.on?.(SOCKET_CHANNEL, async (payload) => {
      if (game.system?.id !== SYSTEM_ID || payload?.action !== SOCKET_ACTION) return;
      const dice3dModule = game.modules?.get?.(DICE_SO_NICE_ID);
      if (!supportsGhostDiceApi({ active: dice3dModule?.active === true, dice3d: game.dice3d })) return;
      let publicKey = "";
      try {
        publicKey = game.settings.get(MODULE_ID, SIGNING_KEY_SETTING);
      } catch {
        return;
      }
      await receiveBlindRollAnimation(payload, {
        localUser: game.user,
        users: game.users,
        dice3d: game.dice3d,
        rollClass: globalThis.Roll,
        publicKey,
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

      const gmUserIds = uniqueUserIds([...(game.users ?? [])], true);
      const dice3dModule = game.modules?.get?.(DICE_SO_NICE_ID);
      // The authoring player sees Ghost Dice locally. For a GM-authored roll,
      // leave animation to Dice So Nice's native ChatMessage integration.
      if (game.user?.isGM !== true && supportsGhostDiceApi({
        active: dice3dModule?.active === true,
        dice3d: game.dice3d,
      })) {
        showBlindRollsWithGhostDice({
          rolls,
          author: game.user,
          localUser: game.user,
          dice3d: game.dice3d,
          speaker: data?.speaker ?? message.speaker,
          messageId: message.id ?? message._id,
        });
      }

      const currentFlags = {
        ...flags,
        [MODULE_ID]: {
          ...(flags[MODULE_ID] ?? {}),
          blindFallTableGhostDice: true,
        },
      };
      const messageData = blindToGmMessageData(gmUserIds);
      // Do not set dice-so-nice.skip: the GM's ChatMessage must retain its Roll
      // so Dice So Nice can animate it and reveal the result afterward.
      messageData.flags = currentFlags;
      message.updateSource(messageData);
    });

    Hooks.on("createChatMessage", (message) => (
      relayTrustedBlindRollMessage(message).catch((error) => {
        console.error("[paranormal-tweaks] Could not authenticate and relay Blind Roll Ghost Dice.", error);
        return false;
      })
    ));

    if (game.users?.activeGM?.id === game.user?.id) {
      void ensureActiveGmSigningKey().catch((error) => {
        console.error("[paranormal-tweaks] Could not initialize Blind Roll Ghost Dice signing.", error);
      });
    }
  });

  return true;
}
