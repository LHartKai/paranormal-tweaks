import test from "node:test";
import assert from "node:assert/strict";
import {
  OP2_FORM_LAYOUT_CSS,
  OP2_FORM_LAYOUT_STYLE_ID,
  installOp2FormLayoutStyles,
  setOp2FormLayoutEnabled,
  registerOp2FormLayoutFix,
} from "../scripts/tweaks/op2-form-layout.mjs";

function createDocumentMock() {
  const elements = new Map();
  const appended = [];
  const head = {
    append(element) {
      appended.push(element);
      elements.set(element.id, element);
    },
    removeChild(element) {
      elements.delete(element.id);
      const index = appended.indexOf(element);
      if (index >= 0) appended.splice(index, 1);
    },
  };
  return {
    elements,
    appended,
    head,
    createElement(tagName) {
      return { tagName, id: "", textContent: "", parentNode: head };
    },
    getElementById(id) {
      return elements.get(id) ?? null;
    },
  };
}

test("installs the OP2 form layout stylesheet once", () => {
  const documentRef = createDocumentMock();

  assert.equal(installOp2FormLayoutStyles(documentRef), true);
  assert.equal(documentRef.appended.length, 1);
  assert.equal(documentRef.appended[0].id, OP2_FORM_LAYOUT_STYLE_ID);
  assert.equal(documentRef.appended[0].textContent, OP2_FORM_LAYOUT_CSS);
  assert.equal(installOp2FormLayoutStyles(documentRef), false);
  assert.equal(documentRef.appended.length, 1);
});

test("turns the OP2 form layout stylesheet off and on without reloading", () => {
  const documentRef = createDocumentMock();
  assert.equal(setOp2FormLayoutEnabled(true, documentRef), true);
  assert.ok(documentRef.getElementById(OP2_FORM_LAYOUT_STYLE_ID));
  assert.equal(setOp2FormLayoutEnabled(false, documentRef), true);
  assert.equal(documentRef.getElementById(OP2_FORM_LAYOUT_STYLE_ID), null);
  assert.equal(setOp2FormLayoutEnabled(false, documentRef), false);
  assert.equal(setOp2FormLayoutEnabled(true, documentRef), true);
});

test("does not attempt style injection without a usable document head", () => {
  assert.equal(installOp2FormLayoutStyles(null), false);
  assert.equal(installOp2FormLayoutStyles({}), false);
});

test("normalizes OP2 labels, inputs, responsive field grids and fieldset legends", () => {
  assert.match(OP2_FORM_LAYOUT_CSS, /\.application\.op2 \.op2-campo/);
  assert.match(OP2_FORM_LAYOUT_CSS, /\.op2-campo > span/);
  assert.match(OP2_FORM_LAYOUT_CSS, /\.op2-campo--inline/);
  assert.match(OP2_FORM_LAYOUT_CSS, /grid-template-columns: repeat\(auto-fit/);
  assert.match(OP2_FORM_LAYOUT_CSS, /fieldset\.op2-efeito > legend/);
  assert.ok(OP2_FORM_LAYOUT_CSS.includes(".application[class*='op2-ficha--'] .op2-item-ficha"));
  assert.ok(OP2_FORM_LAYOUT_CSS.includes(".application.op2-ficha--evento .op2-evento-editor__corpo"));
  assert.ok(OP2_FORM_LAYOUT_CSS.includes("width: 4.5rem !important"));
  const richTextRule = OP2_FORM_LAYOUT_CSS.split(".application.op2 .op2-campo > prose-mirror")[1]?.split("}")[0];
  assert.ok(richTextRule);
  assert.doesNotMatch(richTextRule, /min-height: 1.9rem/);
  assert.match(OP2_FORM_LAYOUT_CSS, /position: static !important/);
});

test("registers the stylesheet on ready only for Ordem Paranormal 2", () => {
  const previousHooks = globalThis.Hooks;
  const previousGame = globalThis.game;
  const previousDocument = globalThis.document;
  const previousSettings = globalThis.game?.settings;
  const callbacks = [];
  const eventHooks = [];
  const documentRef = createDocumentMock();

  globalThis.Hooks = {
    once(name, callback) {
      if (name === "ready") callbacks.push(callback);
    },
    on(name, callback) {
      if (name === "paranormalTweaksFeatureSettingChanged") eventHooks.push(callback);
    },
  };
  globalThis.game = {
    system: { id: "ordem-paranormal-2e" },
    settings: { get: () => true },
  };
  globalThis.document = documentRef;

  try {
    registerOp2FormLayoutFix();
    assert.equal(callbacks.length, 1);
    callbacks[0]();
    assert.equal(documentRef.appended.length, 1);
    eventHooks[0]("op2FormLayout", false);
    assert.equal(documentRef.appended.length, 0);
    eventHooks[0]("op2FormLayout", true);
    assert.equal(documentRef.appended.length, 1);
  } finally {
    if (previousHooks === undefined) delete globalThis.Hooks;
    else globalThis.Hooks = previousHooks;
    if (previousGame === undefined) delete globalThis.game;
    else globalThis.game = previousGame;
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
});

test("does not install the stylesheet on another game system", () => {
  const previousHooks = globalThis.Hooks;
  const previousGame = globalThis.game;
  const previousDocument = globalThis.document;
  const callbacks = [];
  const documentRef = createDocumentMock();

  globalThis.Hooks = {
    once(name, callback) {
      if (name === "ready") callbacks.push(callback);
    },
  };
  globalThis.game = { system: { id: "dnd5e" }, settings: { get: () => true } };
  globalThis.document = documentRef;

  try {
    registerOp2FormLayoutFix();
    callbacks[0]();
    assert.equal(documentRef.appended.length, 0);
  } finally {
    if (previousHooks === undefined) delete globalThis.Hooks;
    else globalThis.Hooks = previousHooks;
    if (previousGame === undefined) delete globalThis.game;
    else globalThis.game = previousGame;
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  }
});
