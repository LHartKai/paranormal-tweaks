import test from "node:test";
import assert from "node:assert/strict";

import {
  hasStoredDiceChange,
  storedDiceFromActor,
  storedDieDisplayValue,
  storedDiceOverlayPosition,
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
