import test from "node:test";
import assert from "node:assert/strict";
import {
  blindToGmMessageData,
  fallTableCardTitle,
  fallTableTitleLabels,
  isFallTableResultMessage,
  registerBlindFallTableRolls,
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

test("the Blind Roll hook updates visibility but leaves the Roll for Dice So Nice chat integration", () => {
  const onceHooks = new Map();
  const eventHooks = new Map();
  const roll = makeRoll("2d20kh");
  const diceAnimations = [];

  globalThis.Hooks = {
    once(name, callback) { onceHooks.set(name, callback); },
    on(name, callback) { eventHooks.set(name, callback); },
  };
  globalThis.game = {
    system: { id: systemId },
    settings: { get: () => true },
    dice3d: { showForRoll: (...args) => { diceAnimations.push(args); } },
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
    const message = {
      flags: originalFlags,
      rolls: [roll],
      speaker: { actor: "actor-1" },
      updateSource(changes) {
        this.whisper = changes.whisper;
        this.blind = changes.blind;
        this.flags = { ...this.flags, ...(changes.flags ?? {}) };
        this.rolls = changes.rolls ?? this.rolls;
      },
    };

    beforeCreate(message, {
      flags: originalFlags,
      rolls: [roll],
      content: '<span class="op2-tag op2-tag--pequena">Laceração</span>',
      speaker: message.speaker,
    }, {}, "player-1");

    assert.deepEqual(message.whisper, ["gm-1"]);
    assert.equal(message.blind, true);
    assert.deepEqual(message.rolls, [roll]);
    assert.deepEqual(message.flags, originalFlags);
    assert.equal(message.flags["dice-so-nice"]?.skip, undefined);
    assert.equal(diceAnimations.length, 0);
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
