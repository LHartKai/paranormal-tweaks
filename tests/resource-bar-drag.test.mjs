import test from "node:test";
import assert from "node:assert/strict";

import {
  RESOURCE_DRAG_HIT_RADIUS,
  RESOURCE_DRAG_THRESHOLD,
  resourceValueAtPosition,
  registerResourceBarDrag,
} from "../scripts/tweaks/resource-bar-drag.mjs";
import { FEATURE_CHANGED_HOOK } from "../scripts/tweaks/module-settings.mjs";

const barRect = { left: 10, top: 10, right: 110, bottom: 30 };
const pips = [
  { value: 1, left: 12, right: 20, top: 16, bottom: 24 },
  { value: 2, left: 24, right: 32, top: 16, bottom: 24 },
  { value: 3, left: 36, right: 44, top: 16, bottom: 24 },
  { value: 4, left: 48, right: 56, top: 16, bottom: 24 },
];

test("resource drag uses the closest pip value", () => {
  assert.equal(resourceValueAtPosition({ pips, barRect, x: 28, y: 20 }), 2);
  assert.equal(resourceValueAtPosition({ pips, barRect, x: 51, y: 20 }), 4);
});

test("dragging to the left of the first pip sets the resource to zero", () => {
  assert.equal(resourceValueAtPosition({ pips, barRect, x: 10, y: 20 }), 0);
});

test("pointer positions outside the bar hit area are ignored", () => {
  assert.equal(resourceValueAtPosition({ pips, barRect, x: 250, y: 20 }), null);
  assert.equal(resourceValueAtPosition({ pips: [], barRect, x: 20, y: 20 }), null);
});

test("drag gesture thresholds and hit radius are positive", () => {
  assert.ok(RESOURCE_DRAG_THRESHOLD > 0);
  assert.ok(RESOURCE_DRAG_HIT_RADIUS > RESOURCE_DRAG_THRESHOLD);
});

test("resource drag listens to both Foundry application close hooks", () => {
  const registered = [];
  globalThis.Hooks = {
    on(name, callback) {
      registered.push({ name, callback });
    },
  };

  try {
    registerResourceBarDrag();
    assert.ok(registered.some(({ name }) => name === "closeApplicationV1"));
    assert.ok(registered.some(({ name }) => name === "closeApplicationV2"));
    assert.equal(registered.some(({ name }) => name === "closeApplication"), false);
    assert.equal(registered.find(({ name }) => name === "closeApplicationV1").callback,
      registered.find(({ name }) => name === "closeApplicationV2").callback);
    assert.ok(registered.some(({ name }) => name === FEATURE_CHANGED_HOOK));
  } finally {
    delete globalThis.Hooks;
  }
});


test("closing an ActorSheet cancels active document pointer listeners", () => {
  const hooks = new Map();
  const listeners = new Map();
  const removed = [];
  const elementListeners = new Map();

  globalThis.Hooks = {
    on(name, callback) {
      const callbacks = hooks.get(name) ?? [];
      callbacks.push(callback);
      hooks.set(name, callbacks);
    },
  };
  globalThis.game = {
    system: { id: "ordem-paranormal-2e" },
    settings: { get: () => true },
  };
  globalThis.document = {
    addEventListener(name, callback, capture) {
      listeners.set(name, { callback, capture });
    },
    removeEventListener(name, callback, capture) {
      removed.push({ name, callback, capture });
      listeners.delete(name);
    },
  };

  const button = {
    dataset: { recurso: "pv", valor: "1" },
    style: {},
    disabled: false,
    closest(selector) {
      if (selector === ".op2-traco") return this;
      if (selector === ".op2-tracos") return bar;
      return null;
    },
  };
  const bar = {
    style: {},
    classList: { add() {}, remove() {}, toggle() {} },
    querySelectorAll() { return [button]; },
    getBoundingClientRect() {
      return { left: 0, top: 0, right: 40, bottom: 20 };
    },
  };
  const element = {
    isConnected: true,
    dataset: {},
    querySelector() { return button; },
    querySelectorAll() { return [bar]; },
    addEventListener(name, callback) { elementListeners.set(name, callback); },
    contains(candidate) { return candidate === bar; },
  };
  const sheet = {
    element,
    isEditable: true,
    actor: {
      system: { recursos: { pv: { value: 1 } } },
      async update() {},
    },
  };

  try {
    registerResourceBarDrag();
    hooks.get("renderActorSheetV2")[0](sheet, element);
    elementListeners.get("pointerdown")({
      isPrimary: true,
      button: 0,
      pointerId: 7,
      clientX: 20,
      clientY: 10,
      target: button,
    });

    assert.equal(listeners.size, 3);

    // Foundry clears ApplicationV2#element before closeApplicationV2 fires.
    // The cleanup must locate the sheet through the tracked application state.
    delete sheet.element;
    hooks.get("closeApplicationV2")[0](sheet);

    assert.equal(listeners.size, 0);
    assert.deepEqual(removed.map((entry) => entry.name).sort(), [
      "pointercancel",
      "pointermove",
      "pointerup",
    ]);
  } finally {
    delete globalThis.Hooks;
    delete globalThis.game;
    delete globalThis.document;
  }
});
