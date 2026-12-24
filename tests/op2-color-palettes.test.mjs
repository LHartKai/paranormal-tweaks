import test from "node:test";
import assert from "node:assert/strict";
import {
  buildCustomPaletteCss,
  buildPaletteTokensCss,
  defaultPaletteColors,
  getPaletteChoices,
  getPaletteSelection,
  getSavedColorPresets,
  applyOp2ColorPalette,
  PALETTE_SETTING_KEY,
  PALETTE_STYLE_ID,
  PRESETS_SETTING_KEY,
  registerOp2ColorPaletteSettings,
  resolvePaletteSelection,
  resolveOp2SystemMode,
} from "../scripts/tweaks/op2-color-palettes.mjs";

const MODULE_ID = "paranormal-tweaks";

function makePreset(id = "nightwatch", overrides = {}) {
  const colors = defaultPaletteColors("vigilia");
  colors.dark.accent = "#123456";
  return {
    id,
    name: "Vigília Azul",
    baseMode: "vigilia",
    colors,
    ...overrides,
  };
}

function makeGame({ selected = "system", presets = {}, mode = "moderno" } = {}) {
  return {
    system: { id: "ordem-paranormal-2e" },
    settings: {
      get: (_moduleId, key) => {
        if (key === "modo") return mode;
        if (key === PALETTE_SETTING_KEY) return selected;
        if (key === PRESETS_SETTING_KEY) return presets;
        return undefined;
      },
    },
  };
}

function makeDocument() {
  const classes = new Set();
  const styles = new Map();
  const body = {
    dataset: {},
    classList: {
      add: (...names) => names.forEach((name) => classes.add(name)),
      remove: (...names) => names.forEach((name) => classes.delete(name)),
      toggle: (name, force) => {
        const shouldAdd = force === undefined ? !classes.has(name) : Boolean(force);
        if (shouldAdd) classes.add(name);
        else classes.delete(name);
        return shouldAdd;
      },
      contains: (name) => classes.has(name),
    },
  };
  const documentRef = {
    body,
    head: {
      append(element) {
        styles.set(element.id, element);
        element.remove = () => styles.delete(element.id);
      },
    },
    createElement: () => ({}),
    getElementById: (id) => styles.get(id) ?? null,
  };
  return { documentRef, body, styles };
}

test("keeps the real OP2 mode as the default palette selection", () => {
  const gameRef = makeGame();
  assert.equal(getPaletteSelection(gameRef), "system");
  assert.equal(resolvePaletteSelection("system", gameRef, "vigilia").mode, "vigilia");
  assert.equal(resolvePaletteSelection("system", gameRef, "moderno").mode, "moderno");
});

test("selects either built-in palette without depending on the world's OP2 mode", () => {
  const gameRef = makeGame();
  assert.equal(resolvePaletteSelection("moderno", gameRef, "vigilia").mode, "moderno");
  assert.equal(resolvePaletteSelection("vigilia", gameRef, "moderno").mode, "vigilia");
});

test("resolves automatic mode from the world setting, not the temporarily selected visual class", () => {
  const gameRef = makeGame({ mode: "moderno" });
  const { documentRef, body } = makeDocument();
  body.classList.add("op2-vigilia");

  assert.equal(resolveOp2SystemMode(gameRef, documentRef), "moderno");
  assert.equal(resolvePaletteSelection("system", gameRef, resolveOp2SystemMode(gameRef, documentRef)).mode, "moderno");
});

test("loads saved presets into the palette dropdown and resolves their own base mode", () => {
  const preset = makePreset();
  const gameRef = makeGame({ selected: "custom:nightwatch", presets: { nightwatch: preset } });

  assert.equal(getSavedColorPresets(gameRef).length, 1);
  assert.equal(getPaletteChoices(gameRef)["custom:nightwatch"], "Personalizada — Vigília Azul");
  const resolved = resolvePaletteSelection("custom:nightwatch", gameRef, "moderno");
  assert.equal(resolved.mode, "vigilia");
  assert.equal(resolved.preset.name, "Vigília Azul");
  assert.equal(resolved.preset.colors.dark.accent, "#123456");
});

test("ignores malformed preset colors and falls back to the built-in palette", () => {
  const preset = makePreset("broken", {
    colors: { dark: { accent: "url(javascript:alert(1))" }, light: null },
  });
  const gameRef = makeGame({ presets: { broken: preset } });
  const saved = getSavedColorPresets(gameRef)[0];

  assert.equal(saved.colors.dark.accent, defaultPaletteColors("vigilia").dark.accent);
  assert.equal(saved.colors.light.paper, defaultPaletteColors("vigilia").light.paper);
});

test("builds scoped token overrides for custom color presets", () => {
  const tokens = buildPaletteTokensCss(makePreset());
  assert.match(tokens, /body\.pt-op2-palette-overrides/);
  assert.match(tokens, /body\.pt-op2-palette-overrides \.chat-message\.op2\.srr-message \.srr-card/);
  assert.match(tokens, /--srr-accent: #123456;/);
  assert.match(tokens, /--op2-acento: #123456;/);
  assert.match(tokens, /--op2-preto:/);
  assert.match(tokens, /--op2-transmissao-pv:/);
  assert.match(tokens, /--op2-transmissao-ra-texto:/);
  assert.match(tokens, /--op2-transmissao-rb-texto:/);
  assert.match(tokens, /--op2-faixa:/);
  assert.match(tokens, /--op2-defesa:/);
  assert.match(tokens, /op2-confronto__veredito--defesa/);
  assert.match(tokens, /op2-palco__figura--alvo/);
  assert.match(tokens, /body\.pt-op2-palette-overrides \.op2/);

  const css = buildCustomPaletteCss(makePreset());
  assert.match(css, /body\.pt-op2-custom-palette/);
  assert.match(css, /--srr-accent: #123456;/);
  assert.match(css, /--srr-profile-analyst:/);
  assert.match(css, /--op2-texto:/);
  assert.match(css, /Tema|Custom Roll Requests palette/);
  assert.doesNotMatch(css, /<script|javascript:/i);
});

test("applies the native Vigília visual class without changing the world's actual mode", () => {
  const gameRef = makeGame({ selected: "vigilia", mode: "moderno" });
  const { documentRef, body, styles } = makeDocument();

  assert.equal(applyOp2ColorPalette({ gameRef, documentRef }), true);
  assert.equal(gameRef.settings.get("ordem-paranormal-2e", "modo"), "moderno");
  assert.equal(body.classList.contains("op2-vigilia"), true);
  assert.equal(body.classList.contains("pt-op2-palette-overrides"), false);
  assert.equal(body.classList.contains("pt-op2-custom-palette"), false);
  assert.equal(styles.has(PALETTE_STYLE_ID), false);
});

test("applies a custom preset over its native base theme and restores automatic mode", () => {
  const preset = makePreset();
  const gameRef = makeGame({
    selected: "custom:nightwatch",
    presets: { nightwatch: preset },
    mode: "moderno",
  });
  const { documentRef, body, styles } = makeDocument();

  assert.equal(applyOp2ColorPalette({ gameRef, documentRef }), true);
  assert.equal(body.classList.contains("op2-vigilia"), true);
  assert.equal(body.classList.contains("pt-op2-palette-overrides"), true);
  assert.equal(body.classList.contains("pt-op2-custom-palette"), true);
  assert.equal(body.dataset.ptOp2Palette, "nightwatch");
  assert.match(styles.get(PALETTE_STYLE_ID).textContent, /--op2-acento: #123456;/);
  assert.match(styles.get(PALETTE_STYLE_ID).textContent, /Custom Roll Requests palette/);

  const automaticGame = makeGame({ selected: "system", mode: "moderno" });
  assert.equal(applyOp2ColorPalette({ gameRef: automaticGame, documentRef }), true);
  assert.equal(body.classList.contains("op2-vigilia"), false);
  assert.equal(styles.has(PALETTE_STYLE_ID), false);
  assert.equal(body.classList.contains("pt-op2-palette-overrides"), false);
  assert.equal(body.classList.contains("pt-op2-custom-palette"), false);
  assert.equal(body.dataset.ptOp2Palette, undefined);
});

test("registers the palette dropdown and editor in the standard Foundry module settings", () => {
  const previous = {
    game: globalThis.game,
    foundry: globalThis.foundry,
    Hooks: globalThis.Hooks,
    document: globalThis.document,
  };
  const registered = new Map();
  const menus = new Map();
  const hooks = [];
  globalThis.game = {
    system: { id: "ordem-paranormal-2e" },
    settings: {
      register: (moduleId, key, config) => registered.set(moduleId + "." + key, config),
      registerMenu: (moduleId, key, config) => menus.set(moduleId + "." + key, config),
      get: (_moduleId, key) => key === PRESETS_SETTING_KEY ? {} : "system",
      settings: { get: () => null },
    },
  };
  class MockFormApplication {
    static get defaultOptions() {
      return { classes: ["application"] };
    }
    activateListeners() {}
    render(...args) {
      this.renderArguments = args;
      return this;
    }
  }
  globalThis.foundry = {
    applications: {
      api: {
        ApplicationV2: class {},
        HandlebarsApplicationMixin: (Base) => class extends Base {},
      },
    },
    appv1: { api: { FormApplication: MockFormApplication } },
    utils: { randomID: () => "fixed-id" },
  };
  globalThis.Hooks = {
    once: (name, callback) => hooks.push({ name, callback }),
    callAll() {},
  };
  delete globalThis.document;

  try {
    assert.equal(registerOp2ColorPaletteSettings(), true);
    const paletteSetting = registered.get(MODULE_ID + "." + PALETTE_SETTING_KEY);
    assert.ok(paletteSetting);
    assert.equal(paletteSetting.config, true);
    assert.equal(paletteSetting.scope, "user");
    assert.equal(paletteSetting.default, "system");
    assert.equal(paletteSetting.choices.moderno, "Moderna");
    assert.equal(paletteSetting.choices.vigilia, "Vigília");

    const presetsSetting = registered.get(MODULE_ID + "." + PRESETS_SETTING_KEY);
    assert.ok(presetsSetting);
    assert.equal(presetsSetting.config, false);
    assert.equal(presetsSetting.type, Object);
    assert.equal(presetsSetting.scope, "user");

    const editorSetting = registered.get(MODULE_ID + ".op2ColorPaletteEditor");
    assert.ok(editorSetting, "the submenu must have its matching backing setting");
    assert.equal(editorSetting.scope, "user");
    assert.equal(editorSetting.config, false);
    assert.equal(editorSetting.type, Object);

    const editor = menus.get(MODULE_ID + ".op2ColorPaletteEditor");
    assert.ok(editor);
    assert.equal(editor.restricted, false);
    assert.equal(editor.label, "Abrir editor de cores");
    assert.equal(typeof editor.type, "function");
    assert.equal(editor.type.prototype instanceof MockFormApplication, true);
    assert.equal(editor.type.defaultOptions.template, "modules/paranormal-tweaks/templates/op2-palette-editor.hbs");
    assert.equal(editor.type.defaultOptions.closeOnSubmit, false);
    assert.equal(typeof editor.type.prototype.getData, "function");
    assert.equal(typeof editor.type.prototype.activateListeners, "function");
    const editorInstance = new editor.type();
    editorInstance.render(false, { width: 700 });
    assert.deepEqual(editorInstance.renderArguments, [true, { width: 700, focus: true }]);
    assert.ok(hooks.some((entry) => entry.name === "ready"));
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete globalThis[key];
      else globalThis[key] = value;
    }
  }
});

test("uses ApplicationV2 on Foundry V14 and forces the settings submenu to open", async () => {
  const previous = {
    game: globalThis.game,
    foundry: globalThis.foundry,
    Hooks: globalThis.Hooks,
    document: globalThis.document,
  };
  const registered = new Map();
  const menus = new Map();
  const hooks = [];

  class MockApplicationV2 {
    render(...args) {
      this.renderArguments = args;
      return Promise.resolve(this);
    }
  }

  globalThis.game = {
    release: { generation: 14 },
    system: { id: "ordem-paranormal-2e" },
    settings: {
      register: (moduleId, key, config) => registered.set(moduleId + "." + key, config),
      registerMenu: (moduleId, key, config) => menus.set(moduleId + "." + key, config),
      get: (_moduleId, key) => key === PRESETS_SETTING_KEY ? {} : "system",
      settings: { get: () => null },
    },
  };
  globalThis.foundry = {
    applications: {
      api: {
        ApplicationV2: MockApplicationV2,
        HandlebarsApplicationMixin: (Base) => class extends Base {
          async _onRender() {}
        },
      },
    },
    utils: { randomID: () => "v14-id" },
  };
  globalThis.Hooks = {
    once: (name, callback) => hooks.push({ name, callback }),
    on: (name, callback) => hooks.push({ name, callback }),
    callAll() {},
  };
  delete globalThis.document;

  try {
    const { registerOp2ColorPaletteSettings: registerV14 } = await import(
      "../scripts/tweaks/op2-color-palettes.mjs?v14-submenu-test"
    );
    assert.equal(registerV14(), true);
    const menu = menus.get(MODULE_ID + ".op2ColorPaletteEditor");
    assert.ok(menu);
    assert.equal(menu.type.prototype instanceof MockApplicationV2, true);
    assert.equal(menu.type.PARTS.body.template, "modules/paranormal-tweaks/templates/op2-palette-editor.hbs");

    const instance = new menu.type();
    await instance.render(false, { width: 700 });
    assert.deepEqual(instance.renderArguments, [true, { width: 700, focus: true }]);
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete globalThis[key];
      else globalThis[key] = value;
    }
  }
});

