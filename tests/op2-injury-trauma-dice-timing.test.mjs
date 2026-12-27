import test from "node:test";
import assert from "node:assert/strict";
import {
  DICE_SO_NICE_ID,
  SYSTEM_ID,
  __test__,
  installOp2InjuryTraumaChatMessageDeferral,
  op2ChatCardTitle,
  registerOp2InjuryTraumaDiceTiming,
  waitForOp2TestAnimation,
  withBlindToGm,
} from "../scripts/tweaks/op2-injury-trauma-dice-timing.mjs";

const TITLES = {
  "OP2.Lesao.TesteTitulo": "Teste de lesão",
  "OP2.Lesao.TabelaTitulo": "Lesão",
  "OP2.TraumaBeta.TesteTitulo": "Teste de trauma",
  "OP2.TraumaBeta.TabelaTitulo": "Trauma",
};
const localize = (key) => TITLES[key] ?? key;
const card = (title) => `<div class="op2-card"><span class="op2-tag op2-tag--pequena">${title}</span></div>`;

function makeRollMessage({
  id = "roll-1",
  actorId = "actor-1",
  title = "Teste de lesão",
  authorId = "player-1",
  dsnFlags = {},
} = {}) {
  return {
    id,
    author: { id: authorId },
    flags: {
      [SYSTEM_ID]: { tipo: "teste", atorId: actorId, desfecho: "falha" },
      ...(Object.keys(dsnFlags).length ? { [DICE_SO_NICE_ID]: dsnFlags } : {}),
    },
    speaker: { actor: actorId },
    content: card(title),
    rolls: [{ formula: "1d20" }],
  };
}

function outcomeData({ actorId = "actor-1", title = "Lesão" } = {}) {
  return {
    flags: { [SYSTEM_ID]: { tipo: "vigilia" } },
    speaker: { actor: actorId },
    content: card(title),
  };
}

function makeEnvironment({ animationPromise = Promise.resolve(true), enabled = true, blindResultEnabled = false } = {}) {
  const hooks = new Map();
  const created = [];
  const calls = [];
  class MockChatMessage {
    static async create(data, ...args) {
      calls.push({ data, args });
      created.push(data);
      return { id: `created-${created.length}`, data };
    }
  }
  const gameRef = {
    system: { id: SYSTEM_ID },
    user: { id: "player-1" },
    users: [
      { id: "gm-1", isGM: true, active: true },
      { id: "gm-2", isGM: true, active: false },
      { id: "player-1", isGM: false, active: true },
    ],
    modules: { get: (id) => id === DICE_SO_NICE_ID ? { active: true } : undefined },
    i18n: { localize },
    dice3d: {
      waitFor3DAnimationByMessageID: (id) => {
        calls.push({ waitFor: id });
        return animationPromise;
      },
    },
  };
  const hookApi = {
    on(name, callback) {
      const list = hooks.get(name) ?? [];
      list.push(callback);
      hooks.set(name, list);
    },
  };
  const installed = installOp2InjuryTraumaChatMessageDeferral({
    gameRef,
    hooks: hookApi,
    ChatMessageClass: MockChatMessage,
    isEnabled: () => enabled,
    isBlindResultEnabled: () => blindResultEnabled,
  });
  return { hooks, hookApi, gameRef, MockChatMessage, created, calls, installed };
}

function reset() {
  __test__.pendingByActor.clear();
  __test__.completedMessageIds.clear();
}

test("extracts the localized title from OP2 card markup", () => {
  assert.equal(op2ChatCardTitle(card("Teste de lesão")), "teste de lesão");
  assert.equal(op2ChatCardTitle("<p>not an OP2 title</p>"), "");
});

test("Lesão failure: the written 'Lesão' consequence waits for its exact test animation", async () => {
  reset();
  let finishAnimation;
  const animation = new Promise((resolve) => { finishAnimation = resolve; });
  const env = makeEnvironment({ animationPromise: animation });
  assert.equal(env.installed, true);

  env.hooks.get("createChatMessage")[0](makeRollMessage({
    id: "lesao-roll",
    title: localize("OP2.Lesao.TesteTitulo"),
  }));

  const resultPromise = env.MockChatMessage.create(
    outcomeData({ title: localize("OP2.Lesao.TabelaTitulo") }),
    { keep: "options" },
  );

  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(env.created.length, 0,
    "the written failure/table card must not enter chat while the dice are still rolling");
  assert.deepEqual(env.calls.find((call) => call.waitFor)?.waitFor, "lesao-roll");

  finishAnimation(true);
  const created = await resultPromise;
  assert.equal(env.created.length, 1);
  assert.equal(created.id, "created-1");
  assert.equal(env.created[0].flags[DICE_SO_NICE_ID].linkedTo, "lesao-roll");
  assert.deepEqual(env.calls.find((call) => call.data)?.args, [{ keep: "options" }]);
});

test("Trauma success: the written 'Teste de trauma' outcome waits for its exact test animation", async () => {
  reset();
  let finishAnimation;
  const animation = new Promise((resolve) => { finishAnimation = resolve; });
  const env = makeEnvironment({ animationPromise: animation });

  env.hooks.get("createChatMessage")[0](makeRollMessage({
    id: "trauma-roll",
    title: localize("OP2.TraumaBeta.TesteTitulo"),
  }));

  const resultPromise = env.MockChatMessage.create(
    outcomeData({ title: localize("OP2.TraumaBeta.TesteTitulo") }),
  );

  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(env.created.length, 0,
    "the 'aguenta; nenhum efeito' card must not appear before the dice land");
  finishAnimation(true);
  await resultPromise;

  assert.equal(env.created.length, 1);
  assert.equal(env.created[0].flags[DICE_SO_NICE_ID].linkedTo, "trauma-roll");
});

test("Trauma failure: the written 'Trauma' table prompt waits for its exact test animation", async () => {
  reset();
  let finishAnimation;
  const animation = new Promise((resolve) => { finishAnimation = resolve; });
  const env = makeEnvironment({ animationPromise: animation });

  env.hooks.get("createChatMessage")[0](makeRollMessage({
    id: "trauma-fail-roll",
    title: localize("OP2.TraumaBeta.TesteTitulo"),
  }));
  const resultPromise = env.MockChatMessage.create(
    outcomeData({ title: localize("OP2.TraumaBeta.TabelaTitulo") }),
  );

  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(env.created.length, 0);
  finishAnimation(true);
  await resultPromise;
  assert.equal(env.created[0].flags[DICE_SO_NICE_ID].linkedTo, "trauma-fail-roll");
});

test("a completed animation is not waited twice but the companion link is still preserved", async () => {
  reset();
  const env = makeEnvironment();
  env.hooks.get("diceSoNiceRollComplete")[0]("already-finished");
  env.hooks.get("createChatMessage")[0](makeRollMessage({ id: "already-finished" }));

  await env.MockChatMessage.create(outcomeData({ title: "Lesão" }));
  assert.equal(env.calls.some((call) => call.waitFor), false);
  assert.equal(env.created[0].flags[DICE_SO_NICE_ID].linkedTo, "already-finished");
});

test("unrelated cards, unrelated tests, and other actors bypass the delay", async () => {
  reset();
  const env = makeEnvironment();

  env.hooks.get("createChatMessage")[0](makeRollMessage({ title: "Teste de Vigor" }));
  await env.MockChatMessage.create(outcomeData({ title: "Lesão" }));
  assert.equal(env.created.length, 1);
  assert.equal(env.calls.some((call) => call.waitFor), false);
  assert.equal(env.created[0].flags[DICE_SO_NICE_ID], undefined);

  env.hooks.get("createChatMessage")[0](makeRollMessage({ id: "other-actor-roll", actorId: "actor-2" }));
  await env.MockChatMessage.create(outcomeData({ actorId: "actor-3", title: "Lesão" }));
  assert.equal(env.created.length, 2);
  assert.equal(env.calls.some((call) => call.waitFor), false);
});

test("does not defer a roll that was already animated manually", async () => {
  reset();
  const env = makeEnvironment();
  env.hooks.get("createChatMessage")[0](makeRollMessage({
    id: "manual-roll",
    dsnFlags: { skip: true },
  }));
  await env.MockChatMessage.create(outcomeData({ title: "Lesão" }));

  assert.equal(env.created.length, 1);
  assert.equal(env.calls.some((call) => call.waitFor), false);
  assert.equal(env.created[0].flags[DICE_SO_NICE_ID], undefined);
});

test("preserves existing Dice So Nice flags on the consequence card", async () => {
  reset();
  const env = makeEnvironment();
  env.hooks.get("createChatMessage")[0](makeRollMessage({ id: "flagged-roll" }));
  await env.MockChatMessage.create({
    ...outcomeData({ title: "Lesão" }),
    flags: {
      [SYSTEM_ID]: { tipo: "vigilia" },
      [DICE_SO_NICE_ID]: { skip: false, persistent: true },
    },
  });
  assert.deepEqual(env.created[0].flags[DICE_SO_NICE_ID], {
    skip: false,
    persistent: true,
    linkedTo: "flagged-roll",
  });
});

test("disabled setting and inactive system leave ChatMessage.create untouched", async () => {
  reset();
  const disabled = makeEnvironment({ enabled: false });
  disabled.hooks.get("createChatMessage")[0](makeRollMessage({ id: "disabled-roll" }));
  await disabled.MockChatMessage.create(outcomeData({ title: "Lesão" }));
  assert.equal(disabled.calls.some((call) => call.waitFor), false);
  assert.equal(disabled.created[0].flags[DICE_SO_NICE_ID], undefined);

  const handlers = new Map();
  const hookApi = {
    once(name, callback) {
      handlers.set(name, callback);
    },
  };
  assert.equal(registerOp2InjuryTraumaDiceTiming({
    gameRef: { system: { id: "other-system" } },
    hooks: hookApi,
  }), false);
});

test("Blind Roll child makes only the written consequence a blind message for all GMs", async () => {
  reset();
  const env = makeEnvironment({
    enabled: false,
    blindResultEnabled: true,
  });

  const source = makeRollMessage({
    id: "blind-result-source",
    title: localize("OP2.Lesao.TesteTitulo"),
  });
  env.hooks.get("createChatMessage")[0](source);

  const result = await env.MockChatMessage.create(
    outcomeData({ title: localize("OP2.Lesao.TabelaTitulo") }),
  );

  assert.equal(env.calls.some((call) => call.waitFor), false,
    "the child privacy setting must work independently from the optional timing tweak");
  assert.equal(env.created.length, 1);
  assert.equal(result.data.blind, true);
  assert.deepEqual(result.data.whisper, ["gm-1", "gm-2"],
    "all GM users, including currently inactive GMs, can read the blind result");
  assert.equal(result.data.flags[DICE_SO_NICE_ID], undefined,
    "the child privacy setting does not change the source dice animation");
});

test("Blind Roll child does not hide the written result when its own toggle is off", async () => {
  reset();
  const env = makeEnvironment({ enabled: false, blindResultEnabled: false });
  env.hooks.get("createChatMessage")[0](makeRollMessage({ id: "public-result-source" }));
  const result = await env.MockChatMessage.create(outcomeData({ title: "Lesão" }));
  assert.equal(result.data.blind, undefined);
  assert.equal(result.data.whisper, undefined);
});

test("withBlindToGm preserves card content and unrelated flags while setting blind recipients", () => {
  const data = {
    content: "<p>Resultado do teste</p>",
    flags: {
      [SYSTEM_ID]: { tipo: "vigilia" },
      custom: { preserve: true },
    },
    speaker: { actor: "actor-1" },
  };
  const prepared = withBlindToGm(data, {
    users: [
      { id: "gm-1", isGM: true },
      { id: "gm-2", isGM: true },
      { id: "player-1", isGM: false },
      { id: "", isGM: true },
    ],
  });
  assert.equal(prepared.content, data.content);
  assert.deepEqual(prepared.flags, data.flags);
  assert.deepEqual(prepared.whisper, ["gm-1", "gm-2"]);
  assert.equal(prepared.blind, true);
});

test("wait helper tolerates a completed roll and a missing public API", async () => {
  reset();
  __test__.rememberCompletedMessage("finished");
  assert.equal(await waitForOp2TestAnimation("finished", { gameRef: {} }), true);
  assert.equal(await waitForOp2TestAnimation("missing-api", { gameRef: {} }), false);
});

test("registers its ChatMessage deferral during ready only for Ordem Paranormal 2", () => {
  reset();
  const callbacks = new Map();
  const eventHooks = new Map();
  const hooks = {
    once(name, callback) { callbacks.set(name, callback); },
    on(name, callback) {
      const list = eventHooks.get(name) ?? [];
      list.push(callback);
      eventHooks.set(name, list);
    },
  };
  class FreshChatMessage {
    static async create(data) { return data; }
  }
  const gameRef = {
    system: { id: SYSTEM_ID },
    user: { id: "player-1" },
    modules: { get: (id) => id === DICE_SO_NICE_ID ? { active: true } : undefined },
    i18n: { localize },
    dice3d: { waitFor3DAnimationByMessageID: async () => true },
  };
  assert.equal(registerOp2InjuryTraumaDiceTiming({
    gameRef,
    hooks,
    ChatMessageClass: FreshChatMessage,
    isEnabled: () => true,
  }), true);

  callbacks.get("ready")();
  assert.equal(FreshChatMessage[Symbol.for("paranormal-tweaks.op2-injury-trauma-dice-timing")], true);
  assert.equal((eventHooks.get("createChatMessage") ?? []).length, 1);
  assert.equal((eventHooks.get("diceSoNiceRollComplete") ?? []).length, 1);
  assert.equal(__test__.pendingByActor.size, 0);
});
