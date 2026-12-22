import test from "node:test";
import assert from "node:assert/strict";

import {
  applyRelativeResourceInput,
  calculateAdjustedResourceValue,
  enableResourceValueAdjustment,
  parseResourceAdjustmentInput,
  registerResourceValueAdjustment,
} from "../scripts/tweaks/resource-value-adjustment.mjs";
import { FEATURE_CHANGED_HOOK } from "../scripts/tweaks/module-settings.mjs";

test("parses signed input as a relative adjustment and unsigned input as an absolute value", () => {
  assert.deepEqual(parseResourceAdjustmentInput("+5"), { kind: "relative", delta: 5 });
  assert.deepEqual(parseResourceAdjustmentInput("-5"), { kind: "relative", delta: -5 });
  assert.deepEqual(parseResourceAdjustmentInput("+ 12"), { kind: "relative", delta: 12 });
  assert.deepEqual(parseResourceAdjustmentInput("15"), { kind: "absolute" });
  assert.deepEqual(parseResourceAdjustmentInput(""), { kind: "absolute" });
});

test("rejects incomplete, decimal and unsafe relative values", () => {
  assert.deepEqual(parseResourceAdjustmentInput("+"), { kind: "invalid" });
  assert.deepEqual(parseResourceAdjustmentInput("-x"), { kind: "invalid" });
  assert.deepEqual(parseResourceAdjustmentInput("+1.5"), { kind: "invalid" });
  assert.deepEqual(parseResourceAdjustmentInput("+9007199254740992"), { kind: "invalid" });
});

test("calculates relative PV/PD values independently for current and maximum fields", () => {
  assert.equal(calculateAdjustedResourceValue(10, -5, "value"), 5);
  assert.equal(calculateAdjustedResourceValue(10, 5, "value"), 15);
  assert.equal(calculateAdjustedResourceValue(20, -5, "max"), 15);
  assert.equal(calculateAdjustedResourceValue(20, 5, "max"), 25);
});

test("maximum values cannot be reduced below zero, while current values keep their schema behavior", () => {
  assert.equal(calculateAdjustedResourceValue(3, -8, "max"), 0);
  assert.equal(calculateAdjustedResourceValue(3, -8, "value"), -5);
});

test("only OP2 PV/PD current and maximum field names are adjusted", async () => {
  const updates = [];
  const sheet = {
    actor: {
      system: { recursos: { pv: { value: 11, max: 20 }, pd: { value: 8, max: 15 } } },
      async update(data) { updates.push(data); },
    },
  };

  for (const name of [
    "system.recursos.pv.value",
    "system.recursos.pv.max",
    "system.recursos.pd.value",
    "system.recursos.pd.max",
  ]) {
    const input = { name, value: "-5" };
    const result = await applyRelativeResourceInput(sheet, input);
    assert.equal(result.handled, true);
    assert.equal(result.success, true);
    assert.deepEqual(updates.at(-1), { [name]: name.endsWith(".value")
      ? (name.includes(".pv.") ? 6 : 3)
      : (name.includes(".pv.") ? 15 : 10) });
  }

  assert.deepEqual(await applyRelativeResourceInput(sheet, {
    name: "system.nivel",
    value: "-5",
  }), { handled: false });
  assert.deepEqual(await applyRelativeResourceInput(sheet, {
    name: "system.recursos.pd.value",
    value: "17",
  }), { handled: false });
});

test("invalid relative entries are handled without writing a document update", async () => {
  let updates = 0;
  const sheet = {
    actor: {
      system: { recursos: { pd: { value: 8, max: 15 } } },
      async update() { updates += 1; },
    },
  };
  const result = await applyRelativeResourceInput(sheet, {
    name: "system.recursos.pd.value",
    value: "-",
  });
  assert.equal(result.handled, true);
  assert.equal(result.success, false);
  assert.equal(result.value, 8);
  assert.equal(result.reason, "invalid-input");
  assert.equal(updates, 0);
});

test("the existing setting controls both rendering and relative input listeners", () => {
  const hooks = [];
  const previousHooks = globalThis.Hooks;
  const previousGame = globalThis.game;
  globalThis.Hooks = {
    on(name, callback) { hooks.push({ name, callback }); },
    once(name, callback) { hooks.push({ name, callback, once: true }); },
  };
  globalThis.game = {
    system: { id: "ordem-paranormal-2e" },
    settings: { get: (_module, key) => key === "resourceValueAdjustment" },
  };

  try {
    registerResourceValueAdjustment();
    assert.ok(hooks.some((hook) => hook.name === "renderActorSheetV2"));
    assert.ok(hooks.some((hook) => hook.name === FEATURE_CHANGED_HOOK));
    assert.ok(hooks.some((hook) => hook.name === "closeApplicationV1"));
    assert.ok(hooks.some((hook) => hook.name === "closeApplicationV2"));
  } finally {
    if (previousHooks === undefined) delete globalThis.Hooks;
    else globalThis.Hooks = previousHooks;
    if (previousGame === undefined) delete globalThis.game;
    else globalThis.game = previousGame;
  }
});

test("installs text input mode on all four resource fields and restores native types when disabled", () => {
  const previousGame = globalThis.game;
  globalThis.game = {
    system: { id: "ordem-paranormal-2e" },
    settings: { get: (_module, key) => key === "resourceValueAdjustment" },
  };

  const inputs = [
    { name: "system.recursos.pv.value", type: "number", inputMode: "decimal", autocomplete: "", title: "", value: "10" },
    { name: "system.recursos.pv.max", type: "number", inputMode: "decimal", autocomplete: "", title: "", value: "20" },
    { name: "system.recursos.pd.value", type: "number", inputMode: "decimal", autocomplete: "", title: "", value: "8" },
    { name: "system.recursos.pd.max", type: "number", inputMode: "decimal", autocomplete: "", title: "", value: "15" },
  ];
  const listeners = new Map();
  const element = {
    isConnected: true,
    querySelectorAll() { return inputs; },
    addEventListener(name, callback, capture) { listeners.set(name, { callback, capture }); },
    removeEventListener(name) { listeners.delete(name); },
    contains(input) { return inputs.includes(input); },
  };

  try {
    assert.equal(enableResourceValueAdjustment({ actor: {}, isEditable: true }, element), true);
    assert.ok(inputs.every((input) => input.type === "text"));
    assert.ok(inputs.every((input) => input.inputMode === "text"));
    assert.equal(listeners.get("change").capture, true);
    assert.equal(listeners.get("keydown").capture, true);

    // A disabled toggle restores native input types instead of leaving the
    // sheet with text fields and disabled relative listeners.
    globalThis.game.settings.get = () => false;
    assert.equal(enableResourceValueAdjustment({ actor: {}, isEditable: true }, element), false);
    assert.ok(inputs.every((input) => input.type === "number"));
    assert.ok(inputs.every((input) => input.inputMode === "decimal"));
    assert.equal(listeners.size, 0);
  } finally {
    if (previousGame === undefined) delete globalThis.game;
    else globalThis.game = previousGame;
  }
});


test("signed values are intercepted before the sheet submits and become numeric document updates", async () => {
  const previousGame = globalThis.game;
  globalThis.game = {
    system: { id: "ordem-paranormal-2e" },
    settings: { get: (_module, key) => key === "resourceValueAdjustment" },
  };

  const inputs = [
    { name: "system.recursos.pd.value", value: "-5", type: "number", inputMode: "decimal", autocomplete: "", title: "", isConnected: true,
      closest(selector) { return selector === ".op2-recurso__valor, .op2-recurso__max" ? this : null; } },
  ];
  const listeners = new Map();
  const updates = [];
  const sheet = {
    isEditable: true,
    actor: {
      system: { recursos: { pd: { value: 12, max: 20 } } },
      async update(data) {
        updates.push(data);
        this.system.recursos.pd.value = data["system.recursos.pd.value"];
      },
    },
  };
  const element = {
    querySelectorAll() { return inputs; },
    contains(input) { return inputs.includes(input); },
    addEventListener(name, callback, capture) { listeners.set(name, { callback, capture }); },
    removeEventListener(name) { listeners.delete(name); },
  };

  try {
    assert.equal(enableResourceValueAdjustment(sheet, element), true);
    const event = {
      target: inputs[0],
      prevented: false,
      stopped: false,
      preventDefault() { this.prevented = true; },
      stopImmediatePropagation() { this.stopped = true; },
    };
    listeners.get("change").callback(event);
    await new Promise((resolve) => setImmediate(resolve));

    assert.equal(event.prevented, true);
    assert.equal(event.stopped, true);
    assert.deepEqual(updates, [{ "system.recursos.pd.value": 7 }]);
    assert.equal(inputs[0].value, "7");
  } finally {
    if (previousGame === undefined) delete globalThis.game;
    else globalThis.game = previousGame;
  }
});
