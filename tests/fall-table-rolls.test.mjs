import test from "node:test";
import assert from "node:assert/strict";
import {
  blindToGmMessageData,
  fallTableCardTitle,
  fallTableTitleLabels,
  isFallTableResultMessage,
  registerBlindFallTableRolls,
  showBlindRollWithGhostDice,
  showBlindRollsWithGhostDice,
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
  assert.equal(isFallTableResultMessage({
    flags,
    content: '<span class="op2-tag op2-tag--pequena">Laceração</span>',
    rolls: [makeRoll()],
    systemId,
    titleLabels: labels,
  }), true);
  assert.equal(isFallTableResultMessage({
    flags,
    content: '<span class="op2-tag op2-tag--pequena">Ataque</span>',
    rolls: [makeRoll()],
    systemId,
    titleLabels: labels,
  }), false);
  assert.equal(isFallTableResultMessage({
    flags: { [systemId]: { tipo: "teste" } },
    content: '<span class="op2-tag op2-tag--pequena">Laceração</span>',
    rolls: [makeRoll()],
    systemId,
    titleLabels: labels,
  }), false);
  assert.equal(isFallTableResultMessage({
    flags,
    content: '<span class="op2-tag op2-tag--pequena">Laceração</span>',
    rolls: [],
    systemId,
    titleLabels: labels,
  }), false);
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

test("latest Dice So Nice uses explicit normal-GM and forced-Ghost-player animations", () => {
  const calls = [];
  let animateRollCalls = 0;
  const roll = makeRoll("2d20kh");
  const dice3d = {
    animateRoll() { animateRollCalls += 1; },
    showForRoll: (...args) => { calls.push(args); return Promise.resolve(true); },
  };
  const speaker = { actor: "actor-1" };
  const users = [
    { id: "gm-1", isGM: true },
    { id: "gm-2", isGM: true, active: false },
    { id: "player-1", isGM: false },
    { id: "player-2", isGM: false, active: false },
  ];

  assert.equal(showBlindRollWithGhostDice({
    roll,
    user: users[2],
    users,
    dice3d,
    speaker,
  }), true);
  assert.equal(animateRollCalls, 0);
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[0], [roll, users[2], true, ["gm-1"], false, null, speaker, { ghost: false, secret: false }]);
  assert.deepEqual(calls[1], [roll, users[2], true, ["player-1"], false, null, speaker, { ghost: true, secret: false }]);
});

test("showForRoll separates normal-GM and forced-Ghost-Dice-player audiences", () => {
  const calls = [];
  const roll = makeRoll();
  const dice3d = { showForRoll: (...args) => { calls.push(args); return Promise.resolve(true); } };
  const speaker = { actor: "actor-1" };
  const users = [
    { id: "gm-1", isGM: true },
    { id: "player-1", isGM: false },
    { id: "player-2", isGM: false, active: false },
  ];

  assert.equal(showBlindRollWithGhostDice({
    roll,
    user: users[1],
    users,
    dice3d,
    speaker,
  }), true);
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[0], [roll, users[1], true, ["gm-1"], false, null, speaker, { ghost: false, secret: false }]);
  assert.deepEqual(calls[1], [roll, users[1], true, ["player-1"], false, null, speaker, { ghost: true, secret: false }]);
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

test("the Blind Roll hook forces player Ghost Dice and suppresses chat auto-play", () => {
  const onceHooks = new Map();
  const eventHooks = new Map();
  const roll = makeRoll("2d20kh");
  const animationCalls = [];

  globalThis.Hooks = {
    once(name, callback) { onceHooks.set(name, callback); },
    on(name, callback) { eventHooks.set(name, callback); },
  };
  globalThis.game = {
    system: { id: systemId },
    settings: { get: () => true },
    modules: { get: () => ({ active: true, version: "6.4.6" }) },
    dice3d: {
      animateRoll() { throw new Error("animateRoll must not be used for forced Ghost Dice"); },
      showForRoll: (...args) => { animationCalls.push(args); return Promise.resolve(true); },
    },
    users: [{ id: "gm-1", isGM: true }, { id: "player-1", isGM: false }],
    user: { id: "player-1", isGM: false },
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
    }, {}, "player-1");

    assert.deepEqual(message.whisper, ["gm-1"]);
    assert.equal(message.blind, true);
    assert.deepEqual(message.rolls, [roll]);
    assert.equal(message.flags["dice-so-nice"].skip, true);
    assert.equal(animationCalls.length, 2);
    assert.deepEqual(animationCalls.map((call) => [call[3], call[7]]), [
      [["gm-1"], { ghost: false, secret: false }],
      [["player-1"], { ghost: true, secret: false }],
    ]);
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
