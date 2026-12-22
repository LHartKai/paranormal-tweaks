import test from "node:test";
import assert from "node:assert/strict";
import {
  OP2_FORM_LAYOUT_CSS,
  OP2_FORM_LAYOUT_STYLE_ID,
  installOp2FormLayoutStyles,
  setOp2FormLayoutEnabled,
  registerOp2FormLayoutFix,
  normalizeStandaloneAttributeRollLabel,
  installStandaloneAttributeRollLabelFix,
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


test("localizes standalone attribute roll cards and their die tooltips", () => {
  const labels = {
    "OP2.Atributo.fisico": "Físico",
    "OP2.Atributo.mente": "Mente",
    "OP2.Atributo.emocao": "Emoção",
  };

  for (const [attribute, expected] of [
    ["fisico", "Físico"],
    ["mente", "Mente"],
    ["emocao", "Emoção"],
  ]) {
    const legacyKey = `OP2.PERICIAS.${attribute.toUpperCase()}`;
    const roll = {
      options: {
        rotulo: legacyKey,
        componentes: [{
          chave: `pericia.${attribute}`,
          tipo: "pericia",
          rotulo: legacyKey,
        }],
      },
    };

    assert.equal(
      normalizeStandaloneAttributeRollLabel(
        roll,
        roll.options.componentes,
        (key) => labels[key] ?? key,
      ),
      true,
    );
    assert.equal(roll.options.rotulo, expected);
    assert.equal(roll.options.componentes[0].rotulo, expected);
  }
});

test("also corrects the singular OP2.Pericia key used by older system builds", () => {
  const roll = {
    options: {
      rotulo: "OP2.Pericia.fisico",
      componentes: [{ chave: "pericia.fisico", tipo: "pericia", rotulo: "OP2.Pericia.fisico" }],
    },
  };

  assert.equal(
    normalizeStandaloneAttributeRollLabel(roll, roll.options.componentes, () => "Físico"),
    true,
  );
  assert.equal(roll.options.rotulo, "Físico");
  assert.equal(roll.options.componentes[0].rotulo, "Físico");
});

test("normalizes an explicit attribute component but preserves paired tests and custom titles", () => {
  const explicit = {
    options: {
      rotulo: "OP2.PERICIAS.MENTE",
      componentes: [{ chave: "atributo.mente", tipo: "atributo", rotulo: "OP2.PERICIAS.MENTE" }],
    },
  };
  assert.equal(normalizeStandaloneAttributeRollLabel(explicit, explicit.options.componentes, () => "Mente"), true);
  assert.equal(explicit.options.rotulo, "Mente");

  const paired = {
    options: {
      rotulo: "ANIMAIS",
      componentes: [
        { chave: "pericia.animais", tipo: "pericia", rotulo: "Animais" },
        { chave: "atributo.emocao", tipo: "atributo", rotulo: "Emoção" },
      ],
    },
  };
  assert.equal(normalizeStandaloneAttributeRollLabel(paired, paired.options.componentes, () => "Emoção"), false);
  assert.equal(paired.options.rotulo, "ANIMAIS");

  const custom = {
    options: {
      rotulo: "TESTE PERSONALIZADO",
      componentes: [{ chave: "pericia.fisico", tipo: "pericia", rotulo: "Físico" }],
    },
  };
  assert.equal(normalizeStandaloneAttributeRollLabel(custom, custom.options.componentes, () => "Físico"), false);
  assert.equal(custom.options.rotulo, "TESTE PERSONALIZADO");
});

test("installs the attribute-label adapter under the existing OP2 layout setting", () => {
  const previousGame = globalThis.game;
  class MockOP2Roll {
    static paraComponentes(components, options = {}) {
      return {
        options: {
          ...options,
          componentes: components.map((component) => ({ ...component })),
        },
      };
    }
  }

  globalThis.game = {
    system: { id: "ordem-paranormal-2e" },
    settings: { get: (_module, key) => key === "op2FormLayout" ? true : undefined },
    i18n: { localize: (key) => key === "OP2.Atributo.fisico" ? "Físico" : key },
  };

  try {
    assert.equal(installStandaloneAttributeRollLabelFix(MockOP2Roll), true);
    const components = [{ chave: "pericia.fisico", tipo: "pericia", rotulo: "OP2.PERICIAS.FISICO", dado: "d8" }];
    const enabledRoll = MockOP2Roll.paraComponentes(components, { rotulo: "OP2.PERICIAS.FISICO" });
    assert.equal(enabledRoll.options.rotulo, "Físico");

    globalThis.game.settings.get = (_module, key) => key === "op2FormLayout" ? false : undefined;
    const disabledRoll = MockOP2Roll.paraComponentes(components, { rotulo: "OP2.PERICIAS.FISICO" });
    assert.equal(disabledRoll.options.rotulo, "OP2.PERICIAS.FISICO");
  } finally {
    if (previousGame === undefined) delete globalThis.game;
    else globalThis.game = previousGame;
  }
});
