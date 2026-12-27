import test from "node:test";
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import {
  BLIND_ROLL_MAX_AGE_MS,
  createBlindRollSigningKeyPair,
  isValidBlindRollPayload,
  signBlindRollPayload,
  verifyBlindRollPayload,
} from "../scripts/tweaks/blind-roll-signing.mjs";

function payload(overrides = {}) {
  return {
    schema: 2,
    action: "blind-fall-table-ghost-dice",
    originUserId: "player-1",
    authorId: "player-1",
    gmUserIds: ["gm-1"],
    playerUserIds: ["player-1", "player-2"],
    rolls: [{ formula: "2d20kh", total: 16 }],
    messageId: "message-1",
    speaker: { actor: "Actor.player" },
    nonce: "1234567890abcdef1234567890abcdef",
    issuedAt: Date.now(),
    ...overrides,
  };
}

test("active-GM ECDSA key signs and verifies an unchanged Blind Roll payload", async () => {
  const generated = await createBlindRollSigningKeyPair(webcrypto);
  assert.ok(generated);
  assert.equal(generated.keyPair.privateKey.extractable, false);

  const message = payload();
  const signed = await signBlindRollPayload(message, generated.keyPair, webcrypto);
  assert.equal(typeof signed.signature, "string");
  assert.equal(await verifyBlindRollPayload(signed, generated.publicKey, { cryptoRef: webcrypto }), true);
});

test("a signature cannot be reused after any recipient or roll field is changed", async () => {
  const generated = await createBlindRollSigningKeyPair(webcrypto);
  const signed = await signBlindRollPayload(payload(), generated.keyPair, webcrypto);

  assert.equal(await verifyBlindRollPayload({
    ...signed,
    playerUserIds: ["attacker"],
  }, generated.publicKey, { cryptoRef: webcrypto }), false);

  assert.equal(await verifyBlindRollPayload({
    ...signed,
    rolls: [{ formula: "20d20", total: 400 }],
  }, generated.publicKey, { cryptoRef: webcrypto }), false);

  assert.equal(await verifyBlindRollPayload({
    ...signed,
    messageId: "another-message",
  }, generated.publicKey, { cryptoRef: webcrypto }), false);
});

test("packets signed by another client or with an invalid shape are rejected", async () => {
  const gmKey = await createBlindRollSigningKeyPair(webcrypto);
  const attackerKey = await createBlindRollSigningKeyPair(webcrypto);
  const message = payload();
  const forged = await signBlindRollPayload(message, attackerKey.keyPair, webcrypto);

  assert.equal(await verifyBlindRollPayload(forged, gmKey.publicKey, { cryptoRef: webcrypto }), false);
  assert.equal(isValidBlindRollPayload(payload({ authorId: "another-user" })), false);
  assert.equal(isValidBlindRollPayload(payload({ playerUserIds: ["player-1", "player-1"] })), false);
  assert.equal(isValidBlindRollPayload(payload({ rolls: [] })), false);
  assert.equal(isValidBlindRollPayload(payload({ rolls: [{ formula: "x".repeat(300), total: 1 }] })), false);
});

test("expired packets and packets too far in the future are rejected", async () => {
  const generated = await createBlindRollSigningKeyPair(webcrypto);
  const expired = payload({ issuedAt: Date.now() - BLIND_ROLL_MAX_AGE_MS - 1 });
  const signedExpired = await signBlindRollPayload(expired, generated.keyPair, webcrypto);
  assert.equal(await verifyBlindRollPayload(signedExpired, generated.publicKey, { cryptoRef: webcrypto }), false);

  const future = payload({ issuedAt: Date.now() + 10_000 });
  const signedFuture = await signBlindRollPayload(future, generated.keyPair, webcrypto);
  assert.equal(await verifyBlindRollPayload(signedFuture, generated.publicKey, { cryptoRef: webcrypto }), false);
});

test("signature verification fails closed when no public key or Web Crypto is available", async () => {
  const generated = await createBlindRollSigningKeyPair(webcrypto);
  const signed = await signBlindRollPayload(payload(), generated.keyPair, webcrypto);
  assert.equal(await verifyBlindRollPayload(signed, "", { cryptoRef: webcrypto }), false);
  assert.equal(await verifyBlindRollPayload(signed, generated.publicKey, { cryptoRef: {} }), false);
});
