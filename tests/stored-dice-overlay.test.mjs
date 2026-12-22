import test from "node:test";
import assert from "node:assert/strict";

import {
  hasStoredDiceChange,
  storedDiceFromActor,
  storedDieDisplayValue,
  storedDiceOverlayPosition,
  isStoredDiceRemovalHotkeyPressed,
  hasConfiguredStoredDiceRemovalHotkey,
  canRemoveStoredDie,
  registerStoredDiceRemovalHotkey,
  removeStoredDieFromActor,
} from "../scripts/tweaks/stored-dice-overlay.mjs";

test("reads the native OP2 bonus dice without changing their order or labels", () => {
  const actor = {
    type: "personagem",
    system: {
      estado: {
        bonus: [
          { dado: "d4", rotulo: "Relação" },
          { dado: "d8", rotulo: "Plano" },
          { dado: "d6", rotulo: "Crucifixo" },
        ],
      },
    },
  };

  assert.deepEqual(storedDiceFromActor(actor), [
    { dado: "d4", rotulo: "Relação", index: 0 },
    { dado: "d8", rotulo: "Plano", index: 1 },
    { dado: "d6", rotulo: "Crucifixo", index: 2 },
  ]);
  assert.equal(actor.system.estado.bonus.length, 3);
});

test("uses the first number in the label as the displayed die value", () => {
  assert.equal(storedDieDisplayValue({ dado: "d6", rotulo: "Relação +2" }), "2");
  assert.equal(storedDieDisplayValue({ dado: "d10", rotulo: "Plano 12" }), "12");
  assert.equal(storedDieDisplayValue({ dado: "d8", rotulo: "Crucifixo" }), "8");
  assert.equal(storedDieDisplayValue({ dado: "d4", rotulo: "" }), "4");
});

test("ignores non-character actors, missing data and unsupported die values", () => {
  assert.deepEqual(storedDiceFromActor({ type: "npc", system: { estado: { bonus: [{ dado: "d6" }] } } }), []);
  assert.deepEqual(storedDiceFromActor({ type: "personagem", system: { estado: {} } }), []);
  assert.deepEqual(storedDiceFromActor({
    type: "personagem",
    system: { estado: { bonus: [{ dado: "d100" }, {}, { dado: "d6" }] } },
  }), [{ dado: "d6", rotulo: "", index: 2 }]);
});

test("detects dotted and nested updates to system.estado.bonus only", () => {
  assert.equal(hasStoredDiceChange({ "system.estado.bonus": [] }), true);
  assert.equal(hasStoredDiceChange({ "system.estado.bonus.0.dado": "d8" }), true);
  assert.equal(hasStoredDiceChange({ system: { estado: { bonus: [] } } }), true);
  assert.equal(hasStoredDiceChange({ "system.estado.pavor": "d6" }), false);
  assert.equal(hasStoredDiceChange({ system: { estado: { pavor: "d6" } } }), false);
  assert.equal(hasStoredDiceChange(null), false);
});

test("centers the dice row below the token", () => {
  assert.deepEqual(storedDiceOverlayPosition({
    tokenX: 100,
    tokenY: 200,
    tokenWidth: 100,
    tokenHeight: 150,
    totalWidth: 51,
    size: 24,
    gap: 3,
    offset: 5,
  }), { x: 124.5, y: 355 });
});

test("rejects invalid geometry rather than producing NaN canvas positions", () => {
  assert.equal(storedDiceOverlayPosition({
    tokenX: 100,
    tokenY: 200,
    tokenWidth: Number.NaN,
    tokenHeight: 150,
    totalWidth: 24,
    size: 24,
  }), null);
});

test("stored dice overlay refresh does not reorder the token canvas layer", async () => {
  const { refreshStoredDiceOverlayPosition, STORED_DICE_OVERLAY_KEY } =
    await import("../scripts/tweaks/stored-dice-overlay.mjs");
  let reordered = 0;
  const layer = {
    children: [{}],
    addChild() {},
    toLocal: (point) => point,
    setChildIndex() { reordered += 1; },
  };
  const overlay = { parent: layer, position: { set() {} }, zIndex: 0 };
  const token = {
    [STORED_DICE_OVERLAY_KEY]: overlay,
    actor: { type: "personagem", system: { estado: { bonus: [{ dado: "d6", rotulo: "Furtividade 5" }] } } },
    w: 100,
    h: 100,
    getGlobalPosition: () => ({ x: 10, y: 20 }),
  };
  const originalCanvas = globalThis.canvas;
  const originalDocument = globalThis.document;
  const originalGetComputedStyle = globalThis.getComputedStyle;
  globalThis.canvas = {
    grid: { size: 100 },
    tokens: layer,
  };
  globalThis.document = {
    createElement: () => {
      const style = {};
      return {
        style,
        append() {},
        remove() {},
        className: "",
        textContent: "",
      };
    },
    querySelector: () => null,
    body: { append() {} },
  };
  globalThis.getComputedStyle = () => ({
    width: "24px",
    clipPath: "polygon(50% 2%, 98% 94%, 2% 94%)",
    borderRadius: "0px",
    fontFamily: "Arial",
    fontWeight: "700",
    fontSize: "13px",
  });

  try {
    token.visible = true;
    token.isVisible = false;
    token.alpha = 0.35;
    assert.equal(refreshStoredDiceOverlayPosition(token), true);
    assert.equal(overlay.visible, false, "the overlay must follow the Token's user-specific visibility");
    assert.equal(overlay.alpha, 0.35, "the overlay must follow the Token's opacity");
    assert.equal(reordered, 0);

    token.isVisible = true;
    token.alpha = 0.8;
    assert.equal(refreshStoredDiceOverlayPosition(token), true);
    assert.equal(overlay.visible, true, "the overlay must return when the Token is visible");
    assert.equal(overlay.alpha, 0.8);
  } finally {
    if (originalCanvas === undefined) delete globalThis.canvas;
    else globalThis.canvas = originalCanvas;
    if (originalDocument === undefined) delete globalThis.document;
    else globalThis.document = originalDocument;
    if (originalGetComputedStyle === undefined) delete globalThis.getComputedStyle;
    else globalThis.getComputedStyle = originalGetComputedStyle;
  }
});


test("registers a configurable hold-to-remove hotkey with Left Alt as the default", () => {
  let registration;
  const keybindings = {
    register: (namespace, action, config) => {
      registration = { namespace, action, config };
    },
  };

  assert.equal(registerStoredDiceRemovalHotkey(keybindings), true);
  assert.equal(registration.namespace, "paranormal-tweaks");
  assert.equal(registration.action, "removeStoredDie");
  assert.deepEqual(registration.config.editable, [{ key: "AltLeft", logicalKey: "Alt" }]);

  registration.config.onDown();
  assert.equal(isStoredDiceRemovalHotkeyPressed(), true);
  registration.config.onUp();
  assert.equal(isStoredDiceRemovalHotkeyPressed(), false);
});

test("removes the clicked bonus entry from the native OP2 bonus array", async () => {
  const bonus = [
    { dado: "d4", rotulo: "Relação" },
    { dado: "d8", rotulo: "Plano" },
    { dado: "d6", rotulo: "Crucifixo" },
  ];
  const updates = [];
  const actor = {
    type: "personagem",
    isOwner: true,
    system: { estado: { bonus: [...bonus] } },
    async update(changes) {
      updates.push(changes);
      this.system.estado.bonus = changes["system.estado.bonus"];
    },
  };

  assert.equal(await removeStoredDieFromActor(actor, { dado: "d8", rotulo: "Plano", index: 1 }), true);
  assert.deepEqual(actor.system.estado.bonus, [
    { dado: "d4", rotulo: "Relação" },
    { dado: "d6", rotulo: "Crucifixo" },
  ]);
  assert.deepEqual(Object.keys(updates[0]), ["system.estado.bonus"]);
});

test("does not remove a bonus die when the actor is not owned by the current user", async () => {
  let updateCount = 0;
  const actor = {
    type: "personagem",
    isOwner: false,
    system: { estado: { bonus: [{ dado: "d6", rotulo: "Plano" }] } },
    async update() { updateCount += 1; },
  };

  assert.equal(await removeStoredDieFromActor(actor, { dado: "d6", rotulo: "Plano", index: 0 }), false);
  assert.equal(updateCount, 0);
  assert.equal(actor.system.estado.bonus.length, 1);
});

test("resolves a clicked bonus entry if its array index shifted before the click is processed", async () => {
  const actor = {
    type: "personagem",
    isOwner: true,
    system: { estado: { bonus: [
      { dado: "d4", rotulo: "Outro" },
      { dado: "d8", rotulo: "Plano" },
    ] } },
    async update(changes) { this.system.estado.bonus = changes["system.estado.bonus"]; },
  };

  assert.equal(await removeStoredDieFromActor(actor, { dado: "d8", rotulo: "Plano", index: 0 }), true);
  assert.deepEqual(actor.system.estado.bonus, [{ dado: "d4", rotulo: "Outro" }]);
});


test("a configured hotkey requires the user to hold it before a die is clickable", () => {
  const actor = { type: "personagem", isOwner: true };
  const keybindings = { get: () => [{ key: "AltLeft", logicalKey: "Alt" }] };

  assert.equal(hasConfiguredStoredDiceRemovalHotkey(keybindings), true);
  assert.equal(canRemoveStoredDie(actor, { keybindings, hotkeyPressed: false }), false);
  assert.equal(canRemoveStoredDie(actor, { keybindings, hotkeyPressed: true }), true);
});

test("an empty or unavailable hotkey configuration makes a direct click remove the die", () => {
  const actor = { type: "personagem", isOwner: true };
  assert.equal(hasConfiguredStoredDiceRemovalHotkey({ get: () => [] }), false);
  assert.equal(canRemoveStoredDie(actor, { keybindings: { get: () => [] } }), true);
  assert.equal(canRemoveStoredDie(actor, { keybindings: null }), true);
});

test("a non-owner never gets a clickable stored-die cursor", () => {
  const actor = { type: "personagem", isOwner: false };
  assert.equal(canRemoveStoredDie(actor, { keybindings: { get: () => [] } }), false);
});
