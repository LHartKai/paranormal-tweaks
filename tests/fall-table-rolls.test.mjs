import test from "node:test";
import assert from "node:assert/strict";
import {
  blindToGmMessageData,
  createBlindRollAnimationPayload,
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

  assert.equal(showBlindRollWithGhostDice({ roll, author: gm, localUser: gm, dice3d, speaker }), true);
  assert.equal(showBlindRollWithGhostDice({ roll, author: gm, localUser: player, dice3d, speaker }), true);
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[0], [roll, gm, false, ["gm-1"], false, null, speaker, { ghost: false, secret: false }]);
  assert.deepEqual(calls[1], [roll, gm, false, ["player-1"], false, null, speaker, { ghost: true, secret: false }]);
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
  });

  assert.equal(payload.action, "blind-fall-table-ghost-dice");
  assert.equal(payload.originUserId, "gm-1");
  assert.deepEqual(payload.gmUserIds, ["gm-1"]);
  assert.deepEqual(payload.playerUserIds, ["player-1"]);
  assert.deepEqual(payload.rolls, [{ formula: "1d20", total: 12 }, { formula: "2d20kh", total: 12 }]);
  assert.deepEqual(payload.speaker, { actor: "actor-1" });
});

test("socket receiver ignores non-recipients and renders only its local audience", () => {
  const calls = [];
  const gm = { id: "gm-1", isGM: true };
  const player = { id: "player-1", isGM: false };
  const author = { id: "gm-author", isGM: true };
  const payload = {
    action: "blind-fall-table-ghost-dice",
    originUserId: "gm-author",
    authorId: "gm-author",
    gmUserIds: ["gm-1"],
    playerUserIds: ["player-1"],
    rolls: [{ formula: "1d20", total: 12 }],
    speaker: { actor: "actor-1" },
  };
  const dice3d = { showForRoll: (...args) => { calls.push(args); return Promise.resolve(true); } };
  const rollClass = { fromData: (data) => makeRoll(data.formula) };
  const users = [gm, player, author];

  assert.equal(receiveBlindRollAnimation(payload, { localUser: gm, users, dice3d, rollClass }), true);
  assert.equal(receiveBlindRollAnimation(payload, { localUser: player, users, dice3d, rollClass }), true);
  assert.equal(receiveBlindRollAnimation(payload, { localUser: { id: "outsider", isGM: false }, users, dice3d, rollClass }), false);
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[0][7], { ghost: false, secret: false });
  assert.deepEqual(calls[1][7], { ghost: true, secret: false });
  assert.equal(calls[0][2], false);
  assert.equal(calls[1][2], false);
});

test("socket receiver never replays the animation on its origin client", () => {
  const calls = [];
  const payload = {
    action: "blind-fall-table-ghost-dice",
    originUserId: "gm-1",
    authorId: "gm-1",
    gmUserIds: ["gm-1"],
    playerUserIds: ["player-1"],
    rolls: [{ formula: "1d20", total: 12 }],
  };
  assert.equal(receiveBlindRollAnimation(payload, {
    localUser: { id: "gm-1", isGM: true },
    users: [{ id: "gm-1", isGM: true }],
    dice3d: { showForRoll: (...args) => calls.push(args) },
    rollClass: { fromData: (data) => makeRoll(data.formula) },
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

test("the Blind Roll hook renders locally and broadcasts to the other clients", () => {
  const onceHooks = new Map();
  const eventHooks = new Map();
  const socketHandlers = new Map();
  const socketEmissions = [];
  const roll = makeRoll("2d20kh");
  const animationCalls = [];
  const gm = { id: "gm-1", isGM: true };
  const offlineGm = { id: "gm-offline", isGM: true, active: false };
  const player = { id: "player-1", isGM: false };

  globalThis.Hooks = {
    once(name, callback) { onceHooks.set(name, callback); },
    on(name, callback) { eventHooks.set(name, callback); },
  };
  globalThis.Roll = { fromData: (data) => makeRoll(data.formula) };
  globalThis.game = {
    system: { id: systemId },
    settings: { get: () => true },
    modules: { get: () => ({ active: true, version: "6.4.6" }) },
    dice3d: { showForRoll: (...args) => { animationCalls.push(args); return Promise.resolve(true); } },
    socket: {
      on(channel, callback) { socketHandlers.set(channel, callback); },
      emit(channel, payload) { socketEmissions.push({ channel, payload }); },
    },
    users: [gm, offlineGm, player],
    user: gm,
    i18n: { localize: (key) => ({
      "OP2.Lesao.laceracao.nome": "Laceração",
      "OP2.TraumaBeta.panico.nome": "Pânico",
    }[key] ?? key) },
  };

  try {
    registerBlindFallTableRolls();
    onceHooks.get("ready")();
    const beforeCreate = eventHooks.get("preCreateChatMessage");
    const originalFlags = { [systemId]: { tipo: "vigilia" }, custom: { keep: true } };
    const speaker = { actor: "actor-1" };
    const message = {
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
    }, {}, "gm-1");

    assert.deepEqual(message.whisper, ["gm-1", "gm-offline"]);
    assert.deepEqual(socketEmissions[0].payload.gmUserIds, ["gm-1"]);
    assert.equal(message.blind, true);
    assert.deepEqual(message.rolls, [roll]);
    assert.equal(message.flags["dice-so-nice"].skip, true);
    assert.equal(animationCalls.length, 1);
    assert.equal(animationCalls[0][2], false);
    assert.deepEqual(animationCalls[0][7], { ghost: false, secret: false });
    assert.equal(socketEmissions.length, 1);
    assert.equal(socketEmissions[0].channel, "module.paranormal-tweaks");

    globalThis.game.user = player;
    socketHandlers.get("module.paranormal-tweaks")(socketEmissions[0].payload);
    assert.equal(animationCalls.length, 2);
    assert.equal(animationCalls[1][2], false);
    assert.deepEqual(animationCalls[1][3], ["player-1"]);
    assert.deepEqual(animationCalls[1][7], { ghost: true, secret: false });
  } finally {
    delete globalThis.Hooks;
    delete globalThis.Roll;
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
    settings: { get: () => true },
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
