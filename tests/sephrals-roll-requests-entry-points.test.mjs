import test from "node:test";
import assert from "node:assert/strict";
import {
  ACTOR_CONTEXT_ENTRY_NAME,
  ACTOR_CONTEXT_HOOK,
  ROLL_REQUESTS_ID,
  SYSTEM_ID,
  TOKEN_HUD_BUTTON_SELECTOR,
  TOKEN_HUD_RENDER_HOOK,
  registerSephralsRollRequestsEntryPointRemoval,
  removeSephralsActorContextEntry,
  removeSephralsTokenHudButton,
} from "../scripts/tweaks/sephrals-roll-requests-entry-points.mjs";

test("removes only Sephral's Ask for a roll action from actor context options", () => {
  const entries = [
    {name: "open", label: "Open"},
    {name: ACTOR_CONTEXT_ENTRY_NAME, label: ACTOR_CONTEXT_ENTRY_NAME},
    {name: "delete", label: "Delete"},
  ];

  assert.equal(removeSephralsActorContextEntry(entries), 1);
  assert.deepEqual(entries.map(entry => entry.name), ["open", "delete"]);
  assert.equal(removeSephralsActorContextEntry(entries), 0);
  assert.equal(removeSephralsActorContextEntry(null), 0);
});

test("removes the Sephral button from the Token HUD without affecting other controls", () => {
  const removed = [];
  const button = {remove: () => removed.push("srr")};
  const other = {remove: () => removed.push("other")};
  const root = {
    querySelectorAll: selector => selector === TOKEN_HUD_BUTTON_SELECTOR ? [button] : [other],
  };

  assert.equal(removeSephralsTokenHudButton({}, root), 1);
  assert.deepEqual(removed, ["srr"]);
});

test("registers both removal hooks only for an active Roll Requests module in OP2", () => {
  const listeners = new Map();
  const hooks = {on: (name, callback) => listeners.set(name, callback)};
  const gameRef = {
    system: {id: SYSTEM_ID},
    modules: {get: id => id === ROLL_REQUESTS_ID ? {active: true} : null},
  };

  assert.equal(registerSephralsRollRequestsEntryPointRemoval({
    gameRef,
    hooks,
    documentRef: {querySelectorAll: () => []},
  }), true);
  assert.equal(typeof listeners.get(ACTOR_CONTEXT_HOOK), "function");
  assert.equal(typeof listeners.get(TOKEN_HUD_RENDER_HOOK), "function");

  const entries = [{name: ACTOR_CONTEXT_ENTRY_NAME}, {name: "keep"}];
  listeners.get(ACTOR_CONTEXT_HOOK)({}, entries);
  assert.deepEqual(entries.map(entry => entry.name), ["keep"]);

  const removed = [];
  listeners.get(TOKEN_HUD_RENDER_HOOK)({}, {
    querySelectorAll: selector => selector === TOKEN_HUD_BUTTON_SELECTOR
      ? [{remove: () => removed.push("removed")}]
      : [],
  });
  assert.deepEqual(removed, ["removed"]);
});

test("does not register outside OP2 or when Sephral's module is inactive", () => {
  const hooks = {on() { throw new Error("must not register"); }};
  assert.equal(registerSephralsRollRequestsEntryPointRemoval({
    gameRef: {system: {id: "other"}, modules: {get: () => ({active: true})}},
    hooks,
  }), false);
  assert.equal(registerSephralsRollRequestsEntryPointRemoval({
    gameRef: {system: {id: SYSTEM_ID}, modules: {get: () => ({active: false})}},
    hooks,
  }), false);
});
