import test from "node:test";
import assert from "node:assert/strict";
import {
  ensureSephralsRequestTool,
  registerSephralsRollRequestsSceneControl,
  REQUEST_CONTROL_HOOK,
  REQUEST_TOOL_NAME,
} from "../scripts/tweaks/sephrals-roll-requests-controls.mjs";

const SYSTEM_ID = "ordem-paranormal-2e";
const MODULE_ID = "sephrals-roll-requests";

function makeGame({active = true, isGM = true, sceneControl = true} = {}) {
  let opened = 0;
  const gameRef = {
    system: {id: SYSTEM_ID},
    user: {isGM},
    modules: {
      get: (id) => id === MODULE_ID
        ? {active, api: {openDialog: () => { opened += 1; }}}
        : undefined,
    },
    settings: {
      get: (_moduleId, key) => key === "sceneControl" ? sceneControl : undefined,
    },
    i18n: {localize: (key) => key === "SRR.Request.title" ? "Solicitar rolagem" : key},
  };
  return {gameRef, opened: () => opened};
}

test("adds the Roll Requests tool to Foundry V14 token-control records", () => {
  const {gameRef, opened} = makeGame();
  const controls = {tokens: {name: "tokens", tools: {select: {name: "select"}}}};

  assert.equal(ensureSephralsRequestTool(controls, {gameRef}), true);
  const tool = controls.tokens.tools[REQUEST_TOOL_NAME];
  assert.ok(tool);
  assert.equal(tool.title, "Solicitar rolagem");
  assert.equal(tool.icon, "fa-solid fa-dice-d20");
  assert.equal(tool.button, true);
  assert.equal(tool.visible, true);

  tool.onChange();
  assert.equal(opened(), 1);
});

test("supports Foundry V13 array controls and array-based tools", () => {
  const {gameRef, opened} = makeGame();
  const controls = [{name: "token", tools: [{name: "select"}]}];

  assert.equal(ensureSephralsRequestTool(controls, {gameRef}), true);
  const tool = controls[0].tools.find((entry) => entry.name === REQUEST_TOOL_NAME);
  assert.ok(tool);
  tool.onClick();
  assert.equal(opened(), 1);
});

test("does not duplicate the native Roll Requests tool", () => {
  const {gameRef} = makeGame();
  const nativeTool = {name: REQUEST_TOOL_NAME, title: "Native Roll Requests"};
  const controls = {tokens: {tools: {[REQUEST_TOOL_NAME]: nativeTool}}};

  assert.equal(ensureSephralsRequestTool(controls, {gameRef}), false);
  assert.equal(controls.tokens.tools[REQUEST_TOOL_NAME], nativeTool);
  assert.equal(Object.keys(controls.tokens.tools).length, 1);
});

test("does not override an intentionally hidden scene-control preference", () => {
  const {gameRef} = makeGame({sceneControl: false});
  const controls = {tokens: {tools: {}}};
  assert.equal(ensureSephralsRequestTool(controls, {gameRef}), false);
  assert.deepEqual(controls.tokens.tools, {});
});

test("only exposes the fallback for an active Roll Requests module and a GM", () => {
  const controls = {tokens: {tools: {}}};
  assert.equal(ensureSephralsRequestTool(controls, {gameRef: makeGame({active: false}).gameRef}), false);
  assert.equal(ensureSephralsRequestTool(controls, {gameRef: makeGame({isGM: false}).gameRef}), false);
  assert.deepEqual(controls.tokens.tools, {});
});

test("registers a single fallback handler only when Roll Requests is active", () => {
  const {gameRef} = makeGame();
  const listeners = new Map();
  const hooks = {on: (name, callback) => listeners.set(name, callback)};

  assert.equal(registerSephralsRollRequestsSceneControl({gameRef, hooks}), true);
  assert.equal(typeof listeners.get(REQUEST_CONTROL_HOOK), "function");

  const controls = {tokens: {tools: {}}};
  listeners.get(REQUEST_CONTROL_HOOK)(controls);
  assert.ok(controls.tokens.tools[REQUEST_TOOL_NAME]);

  const inactiveHooks = {on() { throw new Error("must not register"); }};
  assert.equal(
    registerSephralsRollRequestsSceneControl({
      gameRef: makeGame({active: false}).gameRef,
      hooks: inactiveHooks,
    }),
    false,
  );
});
