import test from "node:test";
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import {
  blindToGmMessageData,
  createBlindRollAnimationPayload,
  exposeBlindFallTableGhostDice,
  fallTableCardTitle,
  fallTableTitleLabels,
  isFallTableResultMessage,
  receiveBlindRollAnimation,
  registerBlindFallTableRolls,
  showBlindRollWithGhostDice,
  supportsGhostDiceApi,
  uniqueFallTableRolls,
} from "../scripts/tweaks/fall-table-rolls.mjs";

const systemId = "ordem-paranormal-2e";
const labels = fallTableTitleLabels((key) => ({
  "OP2.Lesao.laceracao.nome": "Laceração",
  "OP2.TraumaBeta.panico.nome": "Pânico",
}[key] ?? key));

function makeRoll(formula = "1d20") {
  return { formula, total: 12, toJSON() { return { formula, total: this.total }; } };
}

async function signedPayload({ author, users, rolls = [makeRoll()], speaker = null } = {}) {
  const payload = createBlindRollAnimationPayload({
    rolls,
    user: author,
    users,
    speaker,
    messageId: "message-1",
  });
  const generated = await (await import("../scripts/tweaks/blind-roll-signing.mjs"))
    .createBlindRollSigningKeyPair(webcrypto);
  const signed = await (await import("../scripts/tweaks/blind-roll-signing.mjs"))
    .signBlindRollPayload(payload, generated.keyPair, webcrypto);
  return { payload: signed, publicKey: generated.publicKey };
}

test("extracts the result title from the standard Vigília card", () => {
  assert.equal(
    fallTableCardTitle('<div class="op2 op2-card"><header><span class="op2-tag op2-tag--pequena">Laceração</span></header></div>'),
    "laceração",
  );
});

test("matches only Vigília table-result cards with a roll and known localized title", () => {
  const flags = { [systemId]: { tipo: "vigilia" } };
  const card = '<span class="op2-tag op2-tag--pequena">Laceração</span>';
  assert.equal(isFallTableResultMessage({ flags, content: card, rolls: [makeRoll()], systemId, titleLabels: labels }), true);
  assert.equal(isFallTableResultMessage({ flags, content: '<span class="op2-tag op2-tag--pequena">Ataque</span>', rolls: [makeRoll()], systemId, titleLabels: labels }), false);
  assert.equal(isFallTableResultMessage({ flags: { [systemId]: { tipo: "teste" } }, content: card, rolls: [makeRoll()], systemId, titleLabels: labels }), false);
  assert.equal(isFallTableResultMessage({ flags, content: card, rolls: [], systemId, titleLabels: labels }), false);
});

test("the localized match set includes injury and trauma table entries", () => {
  assert.ok(labels.includes("laceração"));
  assert.ok(labels.includes("pânico"));
});

test("only explicitly marked blind Vigília result cards restore Ghost Dice visibility", () => {
  const message = {
    id: "blind-result-1",
    blind: true,
    flags: {
      [systemId]: { tipo: "vigilia" },
      "paranormal-tweaks": { blindFallTableGhostDice: true },
    },
  };
  const messages = new Map([[message.id, message]]);

  const privateContext = { blind: true };
  assert.equal(exposeBlindFallTableGhostDice(message.id, privateContext, messages), true);
  assert.equal(privateContext.blind, false, "the dice visual is public after privacy hooks run");
  assert.equal(message.blind, true, "the source ChatMessage remains blind");

  const unmarked = {
    ...message,
    id: "unmarked-blind",
    flags: { [systemId]: { tipo: "vigilia" } },
  };
  messages.set(unmarked.id, unmarked);
  const unmarkedContext = { blind: true };
  assert.equal(exposeBlindFallTableGhostDice(unmarked.id, unmarkedContext, messages), false);
  assert.equal(unmarkedContext.blind, true);

  const nonBlind = {
    ...message,
    id: "non-blind",
    blind: false,
  };
  messages.set(nonBlind.id, nonBlind);
  const nonBlindContext = { blind: true };
  assert.equal(exposeBlindFallTableGhostDice(nonBlind.id, nonBlindContext, messages), false);
  assert.equal(nonBlindContext.blind, true);

  const unrelated = {
    ...message,
    id: "unrelated-system-card",
    flags: {
      [systemId]: { tipo: "teste" },
      "paranormal-tweaks": { blindFallTableGhostDice: true },
    },
  };
  messages.set(unrelated.id, unrelated);
  const unrelatedContext = { blind: true };
  assert.equal(exposeBlindFallTableGhostDice(unrelated.id, unrelatedContext, messages), false);
  assert.equal(unrelatedContext.blind, true);

  assert.equal(exposeBlindFallTableGhostDice(null, { blind: true }, messages), false);
  assert.equal(exposeBlindFallTableGhostDice("missing", { blind: true }, messages), false);
});

test("forced Ghost Dice requires the explicit showForRoll API", () => {
  assert.equal(supportsGhostDiceApi({ active: true, dice3d: { showForRoll() {} } }), true);
  assert.equal(supportsGhostDiceApi({ active: true, dice3d: { animateRoll() {} } }), false);
  assert.equal(supportsGhostDiceApi({ active: false, dice3d: { showForRoll() {} } }), false);
  assert.equal(supportsGhostDiceApi({ active: true, dice3d: {} }), false);
});

test("each client renders only its own audience with the right die appearance", () => {
  const calls = [];
  const roll = makeRoll("2d20kh");
  const dice3d = { showForRoll: (...args) => { calls.push(args); return Promise.resolve(true); } };
  const speaker = { actor: "actor-1" };
  const gm = { id: "gm-1", isGM: true };
  const player = { id: "player-1", isGM: false };

  assert.equal(showBlindRollWithGhostDice({
    roll, author: gm, localUser: gm, dice3d, speaker, messageId: "message-1",
  }), true);
  assert.equal(showBlindRollWithGhostDice({
    roll, author: gm, localUser: player, dice3d, speaker, messageId: "message-1",
  }), true);
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[0], [roll, gm, false, ["gm-1"], false, "message-1", speaker, { ghost: false, secret: false }]);
  assert.deepEqual(calls[1], [roll, gm, false, ["player-1"], false, "message-1", speaker, { ghost: true, secret: false }]);
});

test("inactive local users do not receive an animation", () => {
  const calls = [];
  assert.equal(showBlindRollWithGhostDice({
    roll: makeRoll(),
    author: { id: "gm-1", isGM: true },
    localUser: { id: "player-1", isGM: false, active: false },
    dice3d: { showForRoll: (...args) => calls.push(args) },
  }), false);
  assert.equal(calls.length, 0);
});

test("payload includes active recipients and serializes each original Roll once", () => {
  const first = makeRoll("1d20");
  const second = makeRoll("2d20kh");
  const author = { id: "gm-1", isGM: true };
  const payload = createBlindRollAnimationPayload({
    rolls: [first, first, second],
    user: author,
    users: [
      author,
      { id: "gm-2", isGM: true, active: false },
      { id: "player-1", isGM: false },
      { id: "player-2", isGM: false, active: false },
    ],
    speaker: { actor: "actor-1" },
    messageId: "message-1",
  });

  assert.equal(payload.action, "blind-fall-table-ghost-dice");
  assert.equal(payload.originUserId, "gm-1");
  assert.deepEqual(payload.gmUserIds, ["gm-1"]);
  assert.deepEqual(payload.playerUserIds, ["player-1"]);
  assert.deepEqual(payload.rolls, [{ formula: "1d20", total: 12 }, { formula: "2d20kh", total: 12 }]);
  assert.deepEqual(payload.speaker, { actor: "actor-1" });
  assert.equal(payload.messageId, "message-1");
});

test("socket receiver verifies the active GM signature and renders only the addressed audience", async () => {
  const calls = [];
  const gm = { id: "gm-1", isGM: true };
  const player = { id: "player-1", isGM: false };
  const author = { id: "author-1", isGM: false };
  const users = [gm, player, author];
  const { payload, publicKey } = await signedPayload({
    author,
    users,
    speaker: { actor: "actor-1" },
  });
  const dice3d = { showForRoll: (...args) => { calls.push(args); return Promise.resolve(true); } };
  const rollClass = { fromData: (data) => makeRoll(data.formula) };

  const gmNonceCache = new Set();
  const playerNonceCache = new Set();
  assert.equal(await receiveBlindRollAnimation(payload, {
    localUser: gm, users, dice3d, rollClass, publicKey, nonceCache: gmNonceCache,
  }), false, "GMs use the native Dice So Nice ChatMessage animation");
  assert.equal(await receiveBlindRollAnimation(payload, {
    localUser: player, users, dice3d, rollClass, publicKey, nonceCache: playerNonceCache,
  }), true, "each connected client has its own replay cache");
  assert.equal(await receiveBlindRollAnimation(payload, {
    localUser: player, users, dice3d, rollClass, publicKey, nonceCache: playerNonceCache,
  }), false, "a signed packet cannot replay twice on one client");
  const outsiderNonceCache = new Set();
  assert.equal(await receiveBlindRollAnimation(payload, {
    localUser: { id: "outsider", isGM: false }, users, dice3d, rollClass, publicKey,
    nonceCache: outsiderNonceCache,
  }), false);
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0][7], { ghost: true, secret: false });
  assert.equal(calls[0][2], false);
});

test("a forged signature, an altered recipient list, and stale packets are rejected", async () => {
  const gm = { id: "gm-1", isGM: true };
  const player = { id: "player-1", isGM: false };
  const author = { id: "author-1", isGM: false };
  const users = [gm, player, author];
  const valid = await signedPayload({ author, users });
  const attacker = await (await import("../scripts/tweaks/blind-roll-signing.mjs"))
    .createBlindRollSigningKeyPair(webcrypto);
  const forged = await (await import("../scripts/tweaks/blind-roll-signing.mjs"))
    .signBlindRollPayload(valid.payload, attacker.keyPair, webcrypto);
  const altered = { ...valid.payload, playerUserIds: ["attacker"] };

  const options = {
    localUser: player,
    users,
    dice3d: { showForRoll() {} },
    rollClass: { fromData: (data) => makeRoll(data.formula) },
    publicKey: valid.publicKey,
  };
  assert.equal(await receiveBlindRollAnimation(forged, options), false);
  assert.equal(await receiveBlindRollAnimation(altered, options), false);
  assert.equal(await receiveBlindRollAnimation(valid.payload, { ...options, now: Date.now() + 60_000 }), false);
});

test("socket receiver never replays the animation on its origin client", async () => {
  const gm = { id: "gm-1", isGM: true };
  const player = { id: "player-1", isGM: false };
  const users = [gm, player];
  const { payload, publicKey } = await signedPayload({ author: gm, users });
  const calls = [];
  assert.equal(await receiveBlindRollAnimation(payload, {
    localUser: gm,
    users,
    dice3d: { showForRoll: (...args) => calls.push(args) },
    rollClass: { fromData: (data) => makeRoll(data.formula) },
    publicKey,
  }), false);
  assert.equal(calls.length, 0);
});

test("blind roll message data is whispered only to GMs and marked blind", () => {
  assert.deepEqual(blindToGmMessageData(["gm-a", "gm-b", "gm-a", null]), {
    whisper: ["gm-a", "gm-b"],
    blind: true,
  });
});

test("duplicate references are removed without discarding distinct original Rolls", () => {
  const first = makeRoll("1d20");
  const second = makeRoll("2d20kh");
  assert.deepEqual(uniqueFallTableRolls([first, first, second]), [first, second]);
  assert.deepEqual(uniqueFallTableRolls([null, {}, first]), [first]);
});

test("player Blind Rolls are animated locally and relayed only after an active GM signs them", async () => {
  const onceHooks = new Map();
  const eventHooks = new Map();
  const socketHandlers = new Map();
  const socketEmissions = [];
  const registeredSettings = new Map();
  const roll = makeRoll("2d20kh");
  const animationCalls = [];
  const gm = { id: "gm-1", isGM: true, active: true };
  const player = { id: "player-1", isGM: false, active: true };
  const otherPlayer = { id: "player-2", isGM: false, active: true };
  const users = [gm, player, otherPlayer];
  users.activeGM = gm;
  const settingValues = {};

  globalThis.Hooks = {
    once(name, callback) { onceHooks.set(name, callback); },
    on(name, callback) { eventHooks.set(name, callback); },
  };
  globalThis.Roll = { fromData: (data) => makeRoll(data.formula) };
  globalThis.game = {
    system: { id: systemId },
    settings: {
      register(_moduleId, key, config) {
        registeredSettings.set(key, config);
        settingValues[key] = config.default;
      },
      get(_moduleId, key) { return settingValues[key]; },
      async set(_moduleId, key, value) { settingValues[key] = value; },
    },
    modules: { get: () => ({ active: true, version: "6.4.6" }) },
    actors: new Map([["actor-1", {
      testUserPermission(user, permission) {
        return user.id === "player-1" && permission === "OWNER";
      },
    }]]),
    dice3d: { showForRoll: (...args) => { animationCalls.push(args); return Promise.resolve(true); } },
    socket: {
      on(channel, callback) { socketHandlers.set(channel, callback); },
      emit(channel, payload) { socketEmissions.push({ channel, payload }); },
    },
    users,
    user: player,
    i18n: { localize: (key) => ({
      "OP2.Lesao.laceracao.nome": "Laceração",
      "OP2.TraumaBeta.panico.nome": "Pânico",
    }[key] ?? key) },
  };

  try {
    assert.equal(registerBlindFallTableRolls(), true);
    assert.equal(registeredSettings.get("blindFallTableGhostDicePublicKey").scope, "world");
    await onceHooks.get("ready")();

    const beforeCreate = eventHooks.get("preCreateChatMessage");
    const originalFlags = { [systemId]: { tipo: "vigilia" }, custom: { keep: true } };
    const speaker = { actor: "actor-1" };
    const message = {
      id: "message-1",
      flags: originalFlags,
      rolls: [roll],
      speaker,
      updateSource(changes) {
        Object.assign(this, changes);
        this.flags = { ...this.flags, ...(changes.flags ?? {}) };
      },
    };

    beforeCreate(message, {
      flags: originalFlags,
      rolls: [roll],
      content: '<span class="op2-tag op2-tag--pequena">Laceração</span>',
      speaker,
    }, {}, "player-1");

    assert.deepEqual(message.whisper, ["gm-1"]);
    assert.equal(message.blind, true);
    assert.equal(message.flags["paranormal-tweaks"].blindFallTableGhostDice, true);
    globalThis.game.messages = new Map([[message.id, message]]);
    const ghostDiceContext = { blind: true };
    eventHooks.get("diceSoNiceRollStart")(message.id, ghostDiceContext);
    assert.equal(ghostDiceContext.blind, false,
      "Paranormal Tweaks restores visibility after the Private Message hook");
    assert.equal(message.blind, true, "the chat card remains a blind message");
    assert.equal(message.flags["dice-so-nice"]?.skip, undefined,
      "Blind Roll cards must retain the native Dice So Nice ChatMessage animation");
    assert.equal(animationCalls.length, 1);
    assert.deepEqual(animationCalls[0][3], ["player-1"]);
    assert.equal(animationCalls[0][5], "message-1");
    assert.deepEqual(animationCalls[0][7], { ghost: true, secret: false });
    assert.equal(socketEmissions.length, 0, "the player must not broadcast an unsigned packet");

    // The active GM sees the actual blind ChatMessage and verifies it before relaying.
    globalThis.game.user = gm;
    const createdMessage = {
      id: "message-1",
      author: player,
      flags: message.flags,
      content: '<span class="op2-tag op2-tag--pequena">Laceração</span>',
      rolls: [roll],
      speaker,
      whisper: message.whisper,
      blind: true,
      isContentVisible: true,
    };
    await eventHooks.get("createChatMessage")(createdMessage);
    assert.equal(typeof settingValues.blindFallTableGhostDicePublicKey, "string");
    assert.ok(settingValues.blindFallTableGhostDicePublicKey.length > 20);
    assert.equal(animationCalls.length, 1,
      "the GM must not get a second manual animation; Dice So Nice handles the chat message");
    assert.equal(socketEmissions.length, 1);
    assert.equal(socketEmissions[0].channel, "module.paranormal-tweaks");
    assert.equal(typeof socketEmissions[0].payload.signature, "string");
    assert.deepEqual(socketEmissions[0].payload.gmUserIds, [],
      "the signed Ghost Dice relay must target players only");
    assert.deepEqual(socketEmissions[0].payload.playerUserIds, ["player-1", "player-2"]);
    assert.equal(socketEmissions[0].payload.messageId, "message-1");

    globalThis.game.user = otherPlayer;
    await socketHandlers.get("module.paranormal-tweaks")(socketEmissions[0].payload);
    assert.equal(animationCalls.length, 2);
    assert.deepEqual(animationCalls[1][3], ["player-2"]);
    assert.equal(animationCalls[1][5], "message-1");
    assert.deepEqual(animationCalls[1][7], { ghost: true, secret: false });

    // Even a correctly shaped Blind Roll card is not relayed when its author
    // does not own the speaker actor.
    const unownedMessage = {
      id: "chat-forged-owner",
      author: player,
      flags: message.flags,
      content: '<span class="op2-tag op2-tag--pequena">Laceração</span>',
      rolls: [roll],
      speaker: { actor: "someone-elses-actor" },
      whisper: ["gm-1"],
      blind: true,
      isContentVisible: true,
    };
    await eventHooks.get("createChatMessage")(unownedMessage);
    assert.equal(socketEmissions.length, 1);
    assert.equal(animationCalls.length, 2);
  } finally {
    delete globalThis.Hooks;
    delete globalThis.Roll;
    delete globalThis.game;
  }
});

test("GM-authored Blind Rolls leave the native Dice So Nice chat animation untouched", async () => {
  const onceHooks = new Map();
  const eventHooks = new Map();
  const animationCalls = [];
  const gm = { id: "gm-1", isGM: true, active: true };
  const player = { id: "player-1", isGM: false, active: true };

  globalThis.Hooks = {
    once(name, callback) { onceHooks.set(name, callback); },
    on(name, callback) { eventHooks.set(name, callback); },
  };
  globalThis.game = {
    system: { id: systemId },
    settings: { register() {}, get: () => true },
    modules: { get: () => ({ active: true, version: "6.4.6" }) },
    users: [gm, player],
    user: gm,
    dice3d: {
      showForRoll: (...args) => {
        animationCalls.push(args);
        return Promise.resolve(true);
      },
    },
    i18n: {
      localize: (key) => ({
        "OP2.Lesao.laceracao.nome": "Laceração",
      }[key] ?? key),
    },
  };

  try {
    assert.equal(registerBlindFallTableRolls(), true);
    await onceHooks.get("ready")();

    const flags = { [systemId]: { tipo: "vigilia" } };
    const message = {
      flags,
      rolls: [makeRoll()],
      updateSource(changes) {
        Object.assign(this, changes);
        this.flags = { ...this.flags, ...(changes.flags ?? {}) };
      },
    };
    eventHooks.get("preCreateChatMessage")(message, {
      flags,
      rolls: message.rolls,
      content: '<span class="op2-tag op2-tag--pequena">Laceração</span>',
    }, {}, gm.id);

    assert.deepEqual(message.whisper, [gm.id]);
    assert.equal(message.blind, true);
    assert.equal(message.flags["paranormal-tweaks"].blindFallTableGhostDice, true);
    assert.equal(message.flags["dice-so-nice"]?.skip, undefined);
    assert.equal(animationCalls.length, 0,
      "the GM's native ChatMessage must be the only source of their dice animation");
  } finally {
    delete globalThis.Hooks;
    delete globalThis.game;
  }
});

test("unrelated Vigília cards are not converted to Blind Rolls", () => {
  const onceHooks = new Map();
  const eventHooks = new Map();
  globalThis.Hooks = {
    once(name, callback) { onceHooks.set(name, callback); },
    on(name, callback) { eventHooks.set(name, callback); },
  };
  globalThis.game = {
    system: { id: systemId },
    settings: { register() {}, get: () => true },
    users: [{ id: "gm-1", isGM: true }, { id: "player-1", isGM: false }],
    user: { id: "gm-1", isGM: true },
    i18n: { localize: (key) => key },
  };
  try {
    registerBlindFallTableRolls();
    onceHooks.get("ready")();
    const beforeCreate = eventHooks.get("preCreateChatMessage");
    const message = {
      flags: { [systemId]: { tipo: "vigilia" } },
      rolls: [makeRoll()],
      updateSource() { throw new Error("unrelated card should not be changed"); },
    };
    beforeCreate(message, {
      flags: message.flags,
      rolls: message.rolls,
      content: '<span class="op2-tag op2-tag--pequena">Ataque</span>',
    }, {}, "gm-1");
  } finally {
    delete globalThis.Hooks;
    delete globalThis.game;
  }
});
