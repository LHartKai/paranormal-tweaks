import test from "node:test";
import assert from "node:assert/strict";
import {
  DICE_SO_NICE_ID,
  SYSTEM_ID,
  __test__,
  linkInjuryTraumaOutcomeMessage,
  op2ChatCardTitle,
  registerOp2InjuryTraumaDiceTiming,
} from "../scripts/tweaks/op2-injury-trauma-dice-timing.mjs";

const TITLES = {
  "OP2.Lesao.TesteTitulo": "Teste de lesão",
  "OP2.Lesao.TabelaTitulo": "Lesão",
  "OP2.TraumaBeta.TesteTitulo": "Teste de trauma",
  "OP2.TraumaBeta.TabelaTitulo": "Trauma",
};
const localize = (key) => TITLES[key] ?? key;
const card = (title) => `<div class="op2-card"><span class="op2-tag op2-tag--pequena">${title}</span></div>`;

function testRoll({ id = "roll-1", actorId = "actor-1", title = "Teste de lesão", dsnFlags = {} } = {}) {
  return {
    id,
    flags: {
      [SYSTEM_ID]: { tipo: "teste", atorId: actorId, desfecho: "sucesso" },
      ...(Object.keys(dsnFlags).length ? { [DICE_SO_NICE_ID]: dsnFlags } : {}),
    },
    speaker: { actor: actorId },
    content: card(title),
    rolls: [{ formula: "1d20" }],
    updateSource(changes) {
      this.flags = { ...this.flags, ...changes.flags };
    },
  };
}

function outcomeCard({ id = "outcome-1", actorId = "actor-1", title = "Teste de lesão" } = {}) {
  return {
    id,
    flags: { [SYSTEM_ID]: { tipo: "vigilia" } },
    speaker: { actor: actorId },
    content: card(title),
    updateSource(changes) {
      this.flags = { ...this.flags, ...changes.flags };
    },
  };
}

function reset() {
  __test__.pendingByActor.clear();
}

test("extracts the localized title from OP2 card markup", () => {
  assert.equal(op2ChatCardTitle(card("Teste de lesão")), "teste de lesão");
  assert.equal(op2ChatCardTitle("<p>not an OP2 title</p>"), "");
});

test("links the successful Lesão outcome card to its exact dice message", () => {
  reset();
  const roll = testRoll({ id: "lesao-roll", title: localize("OP2.Lesao.TesteTitulo") });
  assert.equal(linkInjuryTraumaOutcomeMessage(roll, {}, { localize, now: 1000 }), "roll");

  const result = outcomeCard({ id: "lesao-result", title: localize("OP2.Lesao.TesteTitulo") });
  assert.equal(linkInjuryTraumaOutcomeMessage(result, {}, { localize, now: 1200 }), "outcome");
  assert.equal(result.flags[DICE_SO_NICE_ID].linkedTo, "lesao-roll");
  assert.equal(result.flags[SYSTEM_ID].tipo, "vigilia");
});

test("links the failed Trauma table prompt to its exact dice message", () => {
  reset();
  const roll = testRoll({
    id: "trauma-roll",
    title: localize("OP2.TraumaBeta.TesteTitulo"),
  });
  assert.equal(linkInjuryTraumaOutcomeMessage(roll, {}, { localize, now: 2000 }), "roll");

  const result = outcomeCard({
    id: "trauma-table",
    title: localize("OP2.TraumaBeta.TabelaTitulo"),
  });
  assert.equal(linkInjuryTraumaOutcomeMessage(result, {}, { localize, now: 2200 }), "outcome");
  assert.equal(result.flags[DICE_SO_NICE_ID].linkedTo, "trauma-roll");
});

test("preserves existing Dice So Nice flags when adding the companion link", () => {
  reset();
  linkInjuryTraumaOutcomeMessage(testRoll({ id: "primary" }), {}, { localize, now: 3000 });
  const result = outcomeCard({ title: localize("OP2.Lesao.TabelaTitulo") });
  result.flags[DICE_SO_NICE_ID] = { skip: false, persistent: true };
  assert.equal(linkInjuryTraumaOutcomeMessage(result, {}, { localize, now: 3100 }), "outcome");
  assert.deepEqual(result.flags[DICE_SO_NICE_ID], {
    skip: false,
    persistent: true,
    linkedTo: "primary",
  });
});

test("does not link unrelated tests, cards, or another actor's outcome", () => {
  reset();
  const unrelatedTest = testRoll({ title: "Teste de Vigor" });
  assert.equal(linkInjuryTraumaOutcomeMessage(unrelatedTest, {}, { localize, now: 4000 }), null);

  const lesionRoll = testRoll({ id: "lesion-primary" });
  assert.equal(linkInjuryTraumaOutcomeMessage(lesionRoll, {}, { localize, now: 4100 }), "roll");

  const unrelatedCard = outcomeCard({ title: "Condição recebida" });
  assert.equal(linkInjuryTraumaOutcomeMessage(unrelatedCard, {}, { localize, now: 4200 }), null);
  assert.equal(unrelatedCard.flags[DICE_SO_NICE_ID], undefined);

  const otherActorCard = outcomeCard({ actorId: "actor-2", title: "Lesão" });
  assert.equal(linkInjuryTraumaOutcomeMessage(otherActorCard, {}, { localize, now: 4300 }), null);
  assert.equal(otherActorCard.flags[DICE_SO_NICE_ID], undefined);

  const matchingResult = outcomeCard({ title: "Lesão" });
  assert.equal(linkInjuryTraumaOutcomeMessage(matchingResult, {}, { localize, now: 4400 }), "outcome");
  assert.equal(matchingResult.flags[DICE_SO_NICE_ID].linkedTo, "lesion-primary");
});

test("does not link rolls already marked for manual Dice So Nice animation", () => {
  reset();
  const roll = testRoll({ id: "manual-roll", dsnFlags: { skip: true } });
  assert.equal(linkInjuryTraumaOutcomeMessage(roll, {}, { localize, now: 5000 }), null);

  const result = outcomeCard({ title: "Teste de lesão" });
  assert.equal(linkInjuryTraumaOutcomeMessage(result, {}, { localize, now: 5100 }), null);
  assert.equal(result.flags[DICE_SO_NICE_ID], undefined);
});

test("expires stale pending rolls and consumes each source only once", () => {
  reset();
  linkInjuryTraumaOutcomeMessage(testRoll({ id: "old-roll" }), {}, { localize, now: 6000 });
  const stale = outcomeCard({ title: "Teste de lesão" });
  assert.equal(linkInjuryTraumaOutcomeMessage(stale, {}, { localize, now: 67_001 }), null);

  linkInjuryTraumaOutcomeMessage(testRoll({ id: "fresh-roll" }), {}, { localize, now: 70_000 });
  const first = outcomeCard({ id: "first-result", title: "Lesão" });
  assert.equal(linkInjuryTraumaOutcomeMessage(first, {}, { localize, now: 70_100 }), "outcome");
  const duplicate = outcomeCard({ id: "duplicate-result", title: "Lesão" });
  assert.equal(linkInjuryTraumaOutcomeMessage(duplicate, {}, { localize, now: 70_200 }), null);
  assert.equal(first.flags[DICE_SO_NICE_ID].linkedTo, "fresh-roll");
});

test("registers only for OP2 and only processes locally authored messages while enabled", () => {
  reset();
  const handlers = new Map();
  const hooks = { on(name, callback) { handlers.set(name, callback); } };
  const gameRef = {
    system: { id: SYSTEM_ID },
    user: { id: "local-user" },
    i18n: { localize },
  };
  assert.equal(registerOp2InjuryTraumaDiceTiming({ gameRef, hooks, isEnabled: () => true }), true);

  const handler = handlers.get("preCreateChatMessage");
  const roll = testRoll({ id: "local-primary" });
  handler(roll, {}, {}, "another-user");
  const otherUserResult = outcomeCard({ title: "Lesão" });
  handler(otherUserResult, {}, {}, "another-user");
  assert.equal(otherUserResult.flags[DICE_SO_NICE_ID], undefined);

  handler(roll, {}, {}, "local-user");
  const localResult = outcomeCard({ title: "Lesão" });
  handler(localResult, {}, {}, "local-user");
  assert.equal(localResult.flags[DICE_SO_NICE_ID].linkedTo, "local-primary");

  const disabledHooks = new Map();
  registerOp2InjuryTraumaDiceTiming({
    gameRef, hooks: { on(name, callback) { disabledHooks.set(name, callback); } }, isEnabled: () => false,
  });
  const disabledRoll = testRoll({ id: "disabled-roll" });
  disabledHooks.get("preCreateChatMessage")(disabledRoll, {}, {}, "local-user");
  const disabledResult = outcomeCard({ title: "Lesão" });
  disabledHooks.get("preCreateChatMessage")(disabledResult, {}, {}, "local-user");
  assert.equal(disabledResult.flags[DICE_SO_NICE_ID], undefined);

  assert.equal(registerOp2InjuryTraumaDiceTiming({
    gameRef: { system: { id: "other-system" } }, hooks,
  }), false);
});
