/**
 * GM-authenticated signatures for Blind Roll Ghost Dice socket packets.
 *
 * Foundry module sockets relay arbitrary client payloads without exposing a
 * trusted sender ID to listeners. The active GM therefore signs every relay
 * with an ephemeral ECDSA key; clients trust only the public key stored in the
 * GM-controlled world setting.
 */

export const BLIND_ROLL_SIGNATURE_VERSION = 1;
export const BLIND_ROLL_MAX_AGE_MS = 30_000;
const encoder = new TextEncoder();

function toBase64(bytes) {
  let binary = "";
  for (const byte of new Uint8Array(bytes)) binary += String.fromCharCode(byte);
  return globalThis.btoa(binary);
}

function fromBase64(value) {
  if (typeof value !== "string" || !/^[A-Za-z0-9+/]+={0,2}$/.test(value)) return null;
  try {
    const binary = globalThis.atob(value);
    return Uint8Array.from(binary, (character) => character.charCodeAt(0));
  } catch {
    return null;
  }
}

function nonceFromCrypto(cryptoRef) {
  if (typeof cryptoRef?.randomUUID === "function") return cryptoRef.randomUUID();
  if (typeof cryptoRef?.getRandomValues !== "function") return null;
  const bytes = cryptoRef.getRandomValues(new Uint8Array(16));
  return [...bytes].map((value) => value.toString(16).padStart(2, "0")).join("");
}

function isStringIdList(value) {
  return Array.isArray(value)
    && value.length <= 100
    && value.every((item) => typeof item === "string" && item.length > 0 && item.length <= 128)
    && new Set(value).size === value.length;
}

function isSafeRollData(roll) {
  return Boolean(roll)
    && typeof roll === "object"
    && typeof roll.formula === "string"
    && roll.formula.length > 0
    && roll.formula.length <= 256
    && Number.isFinite(Number(roll.total));
}

export function blindRollSigningBody(payload) {
  return JSON.stringify({
    schema: payload.schema,
    action: payload.action,
    originUserId: payload.originUserId,
    authorId: payload.authorId,
    gmUserIds: payload.gmUserIds,
    playerUserIds: payload.playerUserIds,
    rolls: payload.rolls,
    speaker: payload.speaker ?? null,
    nonce: payload.nonce,
    issuedAt: payload.issuedAt,
  });
}

export function isValidBlindRollPayload(payload, now = Date.now()) {
  if (!payload || typeof payload !== "object") return false;
  if (payload.schema !== BLIND_ROLL_SIGNATURE_VERSION) return false;
  if (payload.action !== "blind-fall-table-ghost-dice") return false;
  if (typeof payload.authorId !== "string" || !payload.authorId) return false;
  if (payload.originUserId !== payload.authorId) return false;
  if (typeof payload.nonce !== "string" || payload.nonce.length < 16 || payload.nonce.length > 128) return false;
  if (!Number.isFinite(payload.issuedAt)) return false;
  const age = now - payload.issuedAt;
  if (age < -5_000 || age > BLIND_ROLL_MAX_AGE_MS) return false;
  if (!isStringIdList(payload.gmUserIds) || !isStringIdList(payload.playerUserIds)) return false;
  if (!payload.gmUserIds.length && !payload.playerUserIds.length) return false;
  if (!Array.isArray(payload.rolls) || payload.rolls.length < 1 || payload.rolls.length > 8) return false;
  if (!payload.rolls.every(isSafeRollData)) return false;
  try {
    return JSON.stringify(payload).length <= 64_000;
  } catch {
    return false;
  }
}

export async function createBlindRollSigningKeyPair(cryptoRef = globalThis.crypto) {
  if (typeof cryptoRef?.subtle?.generateKey !== "function"
    || typeof cryptoRef?.subtle?.exportKey !== "function") return null;

  const keyPair = await cryptoRef.subtle.generateKey(
    { name: "ECDSA", namedCurve: "P-256" },
    false,
    ["sign", "verify"],
  );
  const publicBytes = await cryptoRef.subtle.exportKey("spki", keyPair.publicKey);
  return { keyPair, publicKey: toBase64(publicBytes) };
}

export async function signBlindRollPayload(payload, keyPair, cryptoRef = globalThis.crypto) {
  if (!keyPair?.privateKey || typeof cryptoRef?.subtle?.sign !== "function") return null;
  const body = blindRollSigningBody(payload);
  const signature = await cryptoRef.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    keyPair.privateKey,
    encoder.encode(body),
  );
  return { ...payload, signature: toBase64(signature) };
}

export async function verifyBlindRollPayload(
  payload,
  publicKey,
  { cryptoRef = globalThis.crypto, now = Date.now() } = {},
) {
  if (!isValidBlindRollPayload(payload, now)) return false;
  if (typeof payload.signature !== "string" || !publicKey) return false;
  if (typeof cryptoRef?.subtle?.importKey !== "function"
    || typeof cryptoRef?.subtle?.verify !== "function") return false;

  const publicBytes = fromBase64(publicKey);
  const signature = fromBase64(payload.signature);
  if (!publicBytes || !signature) return false;

  try {
    const key = await cryptoRef.subtle.importKey(
      "spki",
      publicBytes,
      { name: "ECDSA", namedCurve: "P-256" },
      false,
      ["verify"],
    );
    return await cryptoRef.subtle.verify(
      { name: "ECDSA", hash: "SHA-256" },
      key,
      signature,
      encoder.encode(blindRollSigningBody(payload)),
    );
  } catch {
    return false;
  }
}
