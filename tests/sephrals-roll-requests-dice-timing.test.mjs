import test from "node:test";
import assert from "node:assert/strict";
import {
  DICE_SO_NICE_ID,
  ROLL_REQUESTS_ID,
  SYSTEM_ID,
  __test__,
  registerSephralsRollRequestsDiceAnimationDeferral,
  waitForSephralsRollRequestAnimation,
} from "../scripts/tweaks/sephrals-roll-requests-dice-timing.mjs";

test("waits for Dice So Nice's message animation before releasing the request result", async () => {
  let finishAnimation;
  const gameRef = {
    dice3d: {
      waitFor3DAnimationByMessageID: async id => {
        assert.equal(id, "roll-message");
        await new Promise(resolve => { finishAnimation = resolve; });
      },
    },
  };

  let resolved = false;
  const wait = waitForSephralsRollRequestAnimation("roll-message", {gameRef}).then(() => {
    resolved = true;
  });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(resolved, false);
  finishAnimation();
  await wait;
  assert.equal(resolved, true);
});

test("uses the Dice So Nice completion hook when its wait API is unavailable", async () => {
  __test__.completedMessageIds.delete("legacy-roll");
  let resolved = false;
  const wait = waitForSephralsRollRequestAnimation("legacy-roll", {
    gameRef: {dice3d: {}},
    timeoutMs: 1000,
  }).then(() => { resolved = true; });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(resolved, false);
  __test__.rememberCompletedMessage("legacy-roll");
  await wait;
  assert.equal(resolved, true);
});

test("wraps only Sephral's OP2 create/update answer handlers", async () => {
  const eventHooks = new Map();
  const onceHooks = new Map();
  const processed = [];
  const hooks = {
    on(name, callback) {
      const list = eventHooks.get(name) ?? [];
      list.push(callback);
      eventHooks.set(name, list);
      return callback;
    },
    once(name, callback) {
      const list = onceHooks.get(name) ?? [];
      list.push(callback);
      onceHooks.set(name, list);
    },
  };
  const originalOn = hooks.on;
  const requestCard = {
    id: "request-card",
    flags: {[ROLL_REQUESTS_ID]: {request: {system: SYSTEM_ID}}},
  };
  let finishAnimation;
  const gameRef = {
    system: {id: SYSTEM_ID},
    user: {isGM: true, isActiveGM: true},
    modules: {get: id => ({
      active: id === ROLL_REQUESTS_ID || id === DICE_SO_NICE_ID,
    })},
    messages: {get: id => id === requestCard.id ? requestCard : null},
    dice3d: {
      waitFor3DAnimationByMessageID: async id => {
        assert.ok(id.startsWith("sephral-"));
        await new Promise(resolve => { finishAnimation = resolve; });
      },
    },
  };

  assert.equal(registerSephralsRollRequestsDiceAnimationDeferral({gameRef, hooks}), true);

  function onCreateChatMessage() { processed.push("create"); }
  function onUpdateAnswer() { processed.push("update"); }
  function onUpdateChatMessage() {}
  function requestOf() { return null; }
  function onCreate(message) {
    onCreateChatMessage(message);
    if (!requestOf(message)) return;
  }
  function onUpdate(message) {
    onUpdateAnswer(message);
    if (!requestOf(message)) return;
    onUpdateChatMessage(message);
  }
  hooks.on("createChatMessage", onCreate);
  hooks.on("updateChatMessage", onUpdate);

  const createHandler = eventHooks.get("createChatMessage").at(-1);
  const updateHandler = eventHooks.get("updateChatMessage").at(-1);
  assert.notEqual(createHandler, onCreate);
  assert.notEqual(updateHandler, onUpdate);

  const createMessage = {
    id: "sephral-create-roll",
    flags: {[ROLL_REQUESTS_ID]: {answer: {cardId: requestCard.id}}},
  };
  createHandler(createMessage);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(processed, []);
  finishAnimation();
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(processed, ["create"]);

  const updateMessage = {
    id: "sephral-update-roll",
    flags: {[ROLL_REQUESTS_ID]: {answer: {cardId: requestCard.id}}},
  };
  updateHandler(updateMessage);
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(processed, ["create"]);
  finishAnimation();
  await new Promise(resolve => setImmediate(resolve));
  assert.deepEqual(processed, ["create", "update"]);

  for (const callback of onceHooks.get("ready") ?? []) callback();
  assert.equal(hooks.on, originalOn);
});

test("does not wrap unrelated modules, inactive Roll Requests, or messages without an OP2 request answer", async () => {
  const eventHooks = new Map();
  const hooks = {
    on(name, callback) {
      const list = eventHooks.get(name) ?? [];
      list.push(callback);
    },
    once() {},
  };
  assert.equal(registerSephralsRollRequestsDiceAnimationDeferral({
    gameRef: {system: {id: "other"}, modules: {get: () => ({active: true})}},
    hooks,
  }), false);
  assert.equal(registerSephralsRollRequestsDiceAnimationDeferral({
    gameRef: {system: {id: SYSTEM_ID}, modules: {get: () => ({active: false})}},
    hooks,
  }), false);
  assert.equal(eventHooks.size, 0);
});
