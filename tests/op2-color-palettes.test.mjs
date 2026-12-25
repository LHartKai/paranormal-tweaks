import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  buildCustomPaletteCss,
  buildPaletteTokensCss,
  deleteSavedColorPreset,
  PALETTE_COLOR_GROUPS,
  defaultPaletteColors,
  getPaletteChoices,
  getPalettePreviewForGroup,
  getPaletteSelection,
  readStoredColorPresets,
  getSavedColorPresets,
  persistSavedColorPreset,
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
  assert.ok(css.includes('body.pt-op2-custom-palette .srr-app .window-content { background: var(--srr-paper) !important; color: var(--srr-ink) !important; }'));
  assert.ok(css.includes('body.pt-op2-custom-palette .srr-app .window-header { background: var(--srr-window-header) !important; color: var(--srr-ink) !important; border-color: var(--srr-line-strong) !important; }'));
  assert.ok(css.includes('body.pt-op2-custom-palette .srr-app .window-header .window-title, body.pt-op2-custom-palette .srr-app .window-header .header-control { color: var(--srr-ink) !important; }'));
  assert.ok(css.includes("--srr-critical: " + makePreset().colors.dark.critical + ";"));
  assert.ok(css.includes('body.pt-op2-custom-palette .srr-card .pt-srr-op2-outcome--critical { color: var(--srr-critical) !important; border-color: var(--srr-critical) !important; }'));
  assert.match(css, /Tema|Custom Roll Requests palette/);
  assert.doesNotMatch(css, /<script|javascript:/i);
});

test("exposes independently editable chat message, card, row and button colors", () => {
  const fieldIds = new Set(PALETTE_COLOR_GROUPS.flatMap((group) => group.fields.map((field) => field.id)));
  for (const field of [
    "messageBackground", "messageText", "messageMeta", "messageBorder",
    "cardBackground", "cardBorder", "cardRail",
    "rowBackground", "rowText", "rowBorder",
    "buttonBackground", "buttonText", "buttonBorder",
    "buttonHoverBackground", "buttonHoverText",
  ]) {
    assert.equal(fieldIds.has(field), true, field + " should be available in the editor");
  }

  const preset = makePreset("chat-colors");
  preset.colors.dark.messageBackground = "#101112";
  preset.colors.dark.cardBackground = "#202122";
  preset.colors.dark.ribbon = "#303132";
  preset.colors.dark.rowBackground = "#404142";
  preset.colors.dark.buttonBackground = "#505152";

  const css = buildPaletteTokensCss(preset);
  assert.match(css, /--op2-chat-message-background: #101112;/);
  assert.match(css, /--op2-chat-card-background: #202122;/);
  assert.match(css, /--srr-ribbon: #303132;/);
  assert.match(css, /--srr-chat-row-background: #404142;/);
  assert.match(css, /--srr-chat-button-background: #505152;/);
  assert.match(css, /body\.pt-op2-palette-overrides \.chat-message\.op2/);
  assert.match(css, /body\.pt-op2-palette-overrides \.chat-message\.op2\.srr-message \.srr-card/);
  assert.match(css, /body\.pt-op2-palette-overrides \.chat-message\.op2 \{ background: var\(--op2-chat-message-background\) !important; border: 1px solid var\(--op2-chat-message-border\) !important;/);
  assert.match(css, /body\.pt-op2-palette-overrides \.chat-message\.op2\.srr-message \.srr-card \{ background-color: var\(--op2-chat-card-background\) !important; border: 1px solid var\(--op2-chat-card-border\) !important;/);
  assert.match(css, /body\.pt-op2-palette-overrides \.chat-message\.op2\.srr-message \.srr-card \.srr-entry \{ background-color: var\(--op2-chat-row-background\) !important; border: 1px solid var\(--op2-chat-row-border\) !important;/);

  assert.ok(css.includes('.srr-rollgroup[data-group="skill"] h3 > i { color: var(--srr-category-skill) !important;'));
  assert.ok(css.includes('.srr-rollgroup[data-group="attribute"] h3 > i { color: var(--srr-category-attribute) !important;'));
  assert.ok(!css.includes("srr-rollgroup:nth-child"));
});

function normalizeLegacyPresetForTest() {
  const legacy = makePreset("legacy-chat");
  for (const scheme of ["dark", "light"]) {
    for (const key of [
      "messageBackground", "messageText", "messageMeta", "messageBorder",
      "cardBackground", "cardBorder", "cardRail",
      "rowBackground", "rowText", "rowBorder",
      "buttonBackground", "buttonText", "buttonBorder",
      "buttonHoverBackground", "buttonHoverText",
    ]) delete legacy.colors[scheme][key];
  }
  return getSavedColorPresets(makeGame({ presets: { "legacy-chat": legacy } }))[0];
}

test("does not treat preset storage read failures as an empty saved-preset list for writes", async () => {
  const unavailable = {
    settings: {
      get() {
        throw new Error("storage unavailable");
      },
    },
  };
  assert.throws(() => readStoredColorPresets(unavailable), /storage unavailable/);
  assert.deepEqual(getSavedColorPresets(unavailable), []);

  const source = await readFile(
    new URL("../scripts/tweaks/op2-color-palettes.mjs", import.meta.url),
    "utf8",
  );
  assert.ok(source.includes("const existing = readStoredColorPresets();"));
  assert.doesNotMatch(source, /async _savePreset\(root, updateExisting\) \{[\s\S]*?const existing = getSavedColorPresets\(\)/);
});

test("normalizes older presets with complete chat-layer defaults", () => {
  const legacy = normalizeLegacyPresetForTest();
  assert.match(legacy.colors.dark.messageBackground, /^#[0-9a-f]{6}$/i);
  assert.match(legacy.colors.dark.cardBackground, /^#[0-9a-f]{6}$/i);
  assert.match(legacy.colors.dark.rowBackground, /^#[0-9a-f]{6}$/i);
  assert.match(legacy.colors.dark.buttonBackground, /^#[0-9a-f]{6}$/i);
  assert.match(legacy.colors.light.messageBackground, /^#[0-9a-f]{6}$/i);
  assert.notEqual(legacy.colors.dark.messageBackground, legacy.colors.light.messageBackground);
});

test("does not mistake Foundry's permanent chat-log theme-light class for the active light theme", () => {
  const css = buildPaletteTokensCss(makePreset());
  assert.doesNotMatch(css, /body\.pt-op2-palette-overrides \.theme-light \.op2/);
  assert.doesNotMatch(css, /body\.pt-op2-palette-overrides \.theme-light \.srr-card/);
  assert.match(css, /:root\[data-theme="light"\]/);
  assert.match(css, /\.srr-app\.theme-light/);

  const custom = buildCustomPaletteCss(makePreset());
  assert.doesNotMatch(custom, /body\.pt-op2-custom-palette \.theme-light \.srr-card/);
  assert.match(custom, /body\.pt-op2-custom-palette \.chat-message\.op2/);
  assert.match(custom, /body\.pt-op2-custom-palette \.srr-app \.srr-card \{/);
  assert.match(custom, /body\.pt-op2-custom-palette \.chat-message\.op2\.srr-message \.srr-card \{ background-color: var\(--srr-chat-card-background\)/);
  assert.doesNotMatch(custom, /body\.pt-op2-custom-palette \.chat-message\.op2\.srr-message \.srr-card \{[^}]*background-image:/);
});

test("targets ficha attribute colors by their OP2 data keys, not sibling positions", () => {
  const css = buildPaletteTokensCss(makePreset("attribute-selectors"));
  for (const [key, token] of [
    ["fisico", "fisico"],
    ["mente", "mente"],
    ["emocao", "emocao"],
  ]) {
    assert.ok(
      css.includes('.op2-ficha .op2-atributo:has(> .op2-atributo__nome[data-chave="' + key + '"]) { border-color: var(--op2-atributo-' + token + '); }'),
      key + " ficha attribute should use its semantic data key",
    );
  }
  assert.ok(css.includes('.op2-ficha .op2-atributo:has(> .op2-atributo__nome[data-chave="fisico"]) .op2-atributo__nome:hover'));
  assert.ok(css.includes('.op2-ficha .op2-atributo:has(> .op2-atributo__nome[data-chave="mente"]) .op2-atributo__nome:hover'));
  assert.ok(css.includes('.op2-ficha .op2-atributo:has(> .op2-atributo__nome[data-chave="emocao"]) .op2-atributo__nome:hover'));
  assert.doesNotMatch(css, /\.op2-atributo:nth-child\([123]\)/);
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

test("opens the palette editor through a direct DialogV2 launch from the standard settings menu", async () => {
  const previous = {
    game: globalThis.game,
    foundry: globalThis.foundry,
    Hooks: globalThis.Hooks,
    document: globalThis.document,
    window: globalThis.window,
  };
  const registered = new Map();
  const menus = new Map();
  const hooks = [];
  const templateCalls = [];
  const listeners = new Map();
  const editorRoot = {
    dataset: {},
    addEventListener: (name, callback) => listeners.set(name, callback),
    querySelector: () => null,
    querySelectorAll: () => [],
    contains: () => false,
  };
  const element = {
    querySelector: (selector) => selector === ".pt-op2-palette-editor" ? editorRoot : editorRoot,
  };

  class MockApplicationV2 {}
  class MockDialogV2 {
    constructor(options) {
      if (!Array.isArray(options.buttons) || options.buttons.length === 0) {
        throw new Error("You must define at least one entry in config.buttons");
      }
      this.options = options;
      this.element = element;
      this.rendered = false;
    }
    addEventListener(name, callback) {
      this.closeCallback = name === "close" ? callback : this.closeCallback;
    }
    render(options) {
      this.renderArguments = options;
      this.rendered = true;
      return Promise.resolve(this);
    }
    bringToFront() {
      this.broughtToFront = true;
    }
  }

  let worldMode = "moderno";
  let selectedPalette = "system";
  globalThis.game = {
    system: { id: "ordem-paranormal-2e" },
    settings: {
      register: (moduleId, key, config) => registered.set(moduleId + "." + key, config),
      registerMenu: (moduleId, key, config) => menus.set(moduleId + "." + key, config),
      get: (_moduleId, key) => {
        if (key === PRESETS_SETTING_KEY) return {};
        if (key === PALETTE_SETTING_KEY) return selectedPalette;
        if (key === "modo") return worldMode;
        return {};
      },
      settings: { get: () => null },
    },
  };
  globalThis.foundry = {
    applications: {
      api: {
        ApplicationV2: MockApplicationV2,
        DialogV2: MockDialogV2,
      },
      handlebars: {
        renderTemplate: async (path, context) => {
          templateCalls.push({ path, context });
          return '<div class="pt-op2-palette-editor"></div>';
        },
      },
    },
    utils: { randomID: () => "fixed-id" },
  };
  globalThis.Hooks = {
    once: (name, callback) => hooks.push({ name, callback }),
    on: (name, callback) => hooks.push({ name, callback }),
    callAll() {},
  };
  globalThis.window = { innerWidth: 864, innerHeight: 768 };
  delete globalThis.document;

  try {
    assert.equal(registerOp2ColorPaletteSettings(), true);

    const paletteSetting = registered.get(MODULE_ID + "." + PALETTE_SETTING_KEY);
    assert.ok(paletteSetting);
    assert.equal(paletteSetting.config, true);
    assert.equal(paletteSetting.scope, "user");
    assert.equal(paletteSetting.choices.moderno, "Moderna");
    assert.equal(paletteSetting.choices.vigilia, "Vigília");

    const presetsSetting = registered.get(MODULE_ID + "." + PRESETS_SETTING_KEY);
    assert.ok(presetsSetting);
    assert.equal(presetsSetting.scope, "user");
    assert.equal(presetsSetting.config, false);

    const editorSetting = registered.get(MODULE_ID + ".op2ColorPaletteEditor");
    assert.ok(editorSetting);
    assert.equal(editorSetting.scope, "user");
    assert.equal(editorSetting.config, false);

    const editor = menus.get(MODULE_ID + ".op2ColorPaletteEditor");
    assert.ok(editor);
    assert.equal(editor.restricted, false);
    assert.equal(editor.label, "Abrir editor de cores");
    assert.equal(editor.type.prototype instanceof MockApplicationV2, true);

    const launcher = new editor.type();
    const dialog = await launcher.render(true);
    assert.ok(dialog instanceof MockDialogV2);
    assert.equal(dialog.rendered, true);
    assert.deepEqual(dialog.renderArguments, { force: true });
    assert.equal(dialog.options.window.title, "Personalizar paleta de cores do sistema");
    assert.ok(dialog.options.classes.includes("pt-op2-palette-editor-dialog"));
    assert.equal(dialog.options.position.width, 777);
    assert.equal(dialog.options.position.height, 675);
    assert.equal(dialog.options.modal, false, "palette editor must not block interaction with the rest of Foundry");
    assert.deepEqual(dialog.options.buttons, [{
      action: "close",
      label: "Fechar",
      icon: "fa-solid fa-xmark",
      default: true,
    }]);
    assert.equal(templateCalls.length, 1);
    assert.equal(templateCalls[0].path, "modules/paranormal-tweaks/templates/op2-palette-editor.hbs");
    assert.equal(templateCalls[0].context.baseMode, "moderno");
    assert.equal(templateCalls[0].context.baseIsModerno, true);
    assert.equal(templateCalls[0].context.baseIsVigilia, false);

    // Automatic creation follows the world's current mode; explicit palette
    // selections override that only as the preset's structural starting point.
    worldMode = "vigilia";
    const vigiliaWorldContext = launcher._preparePaletteEditorContext();
    assert.equal(vigiliaWorldContext.baseMode, "vigilia");
    assert.equal(vigiliaWorldContext.baseIsVigilia, true);
    assert.equal(vigiliaWorldContext.baseIsModerno, false);

    selectedPalette = "moderno";
    const explicitModernContext = launcher._preparePaletteEditorContext();
    assert.equal(explicitModernContext.baseMode, "moderno");

    selectedPalette = "vigilia";
    const explicitVigiliaContext = launcher._preparePaletteEditorContext();
    assert.equal(explicitVigiliaContext.baseMode, "vigilia");

    assert.equal(listeners.has("click"), true);
    assert.equal(listeners.has("change"), true);
    assert.equal(listeners.has("input"), true);

    await launcher.render(true);
    assert.equal(dialog.broughtToFront, true, "reopening should focus the existing editor dialog");
    assert.equal(templateCalls.length, 1, "reopening an existing editor must not compile the template again");
    assert.ok(hooks.some((entry) => entry.name === "ready"));
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete globalThis[key];
      else globalThis[key] = value;
    }
  }
});


test("keeps preset selection, base palette and renaming aligned in the editor header", async () => {
  const template = await readFile(
    new URL("../templates/op2-palette-editor.hbs", import.meta.url),
    "utf8",
  );
  const header = template.indexOf('class="pt-op2-palette-editor__header-grid"');
  const loadPreset = template.indexOf('data-palette-load');
  const base = template.indexOf('data-palette-base');
  const name = template.indexOf('data-palette-name');

  assert.ok(header >= 0, "preset controls should share one aligned header grid");
  assert.ok(loadPreset > header && base > loadPreset && name > base);
  assert.ok(template.includes('value="moderno" {{#if baseIsModerno}}selected{{/if}}>Moderna</option>'));
  assert.ok(template.includes('value="vigilia" {{#if baseIsVigilia}}selected{{/if}}>Vigília</option>'));
  assert.ok(template.includes("Nome do preset"));
  assert.ok(template.includes("Salvar preset"));
});

test("keeps the editor, color viewport, preview and DialogV2 footer in separate layout regions", async () => {
  const source = await readFile(
    new URL("../scripts/tweaks/op2-color-palettes.mjs", import.meta.url),
    "utf8",
  );
  const template = await readFile(
    new URL("../templates/op2-palette-editor.hbs", import.meta.url),
    "utf8",
  );
  assert.ok(source.includes('classes: ["pt-op2-palette-editor-dialog"]'));
  assert.ok(source.includes('contentClasses: ["pt-op2-palette-editor-window"]'));
  assert.ok(source.includes(".pt-op2-palette-editor-dialog{max-width:calc(100vw - 1.5rem);max-height:calc(100vh - 1.5rem);background:var(--pt-editor-paper,#0d0908)!important"));
  assert.ok(source.includes(".pt-op2-palette-editor-dialog .window-header{background:var(--pt-editor-window-header,var(--pt-editor-paper,#0d0908))!important"));
  assert.ok(source.includes(".pt-op2-palette-editor-dialog .window-content.pt-op2-palette-editor-window{display:flex!important;flex:1 1 auto!important;flex-direction:column!important;min-width:0!important;min-height:0!important;width:100%!important;padding:.8rem!important;overflow:hidden!important;box-sizing:border-box!important;background:var(--pt-editor-paper,#0d0908)!important"));
  assert.ok(source.includes(".pt-op2-palette-editor-dialog .window-content.pt-op2-palette-editor-window>.dialog-content{display:flex!important;flex:1 1 auto!important;flex-direction:column!important;min-width:0!important;min-height:0!important;width:100%!important;padding:0!important;overflow:hidden!important;}"));
  assert.ok(source.includes(".pt-op2-palette-editor-dialog .window-content.pt-op2-palette-editor-window>.dialog-content>.pt-op2-palette-editor{display:grid!important;grid-template-rows:auto minmax(170px,1fr) minmax(190px,auto)!important"));
  assert.ok(source.includes(".pt-op2-palette-editor-dialog .window-content.pt-op2-palette-editor-window>.dialog-buttons{display:flex!important;flex:0 0 auto!important"));
  assert.ok(source.includes("padding:.2rem .5rem!important"));
  assert.ok(source.includes("min-height:1.65rem!important;height:1.65rem!important;min-width:5rem!important"));
  assert.ok(source.includes('margin-top:auto!important;border-top:1px solid var(--color-border-light-primary)!important'));
  assert.ok(source.includes('"--pt-editor-paper": colors.paper'));
  assert.ok(source.includes('"--pt-editor-window-header": colors.windowHeader'));
  assert.ok(source.includes(".pt-op2-palette-editor-dialog .window-content.pt-op2-palette-editor-window{display:flex!important"));
  assert.ok(source.includes(".pt-op2-palette-editor-dialog .window-content.pt-op2-palette-editor-window>.dialog-buttons{display:flex!important;flex:0 0 auto!important"));
  assert.ok(source.includes(".pt-op2-palette-editor-dialog .window-content.pt-op2-palette-editor-window>.dialog-content>.pt-op2-palette-editor{display:grid!important;grid-template-rows:auto minmax(170px,1fr) minmax(190px,auto)!important"));
  assert.ok(source.includes(".pt-op2-palette-editor__workspace{display:grid;grid-template-rows:auto auto minmax(0,1fr)"));
  assert.ok(source.includes(".pt-op2-palette-editor__workspace{display:grid;grid-template-rows:auto auto minmax(0,1fr);gap:.55rem;min-width:0;min-height:0;height:100%;overflow:hidden;}"));
  assert.ok(source.includes("width:100%;height:100%;overflow-x:hidden!important;overflow-y:scroll!important;"));
  assert.ok(source.includes(".pt-op2-palette-editor-dialog .pt-op2-palette-editor__colors-viewport{display:block;align-self:stretch;min-width:0;min-height:0"));
  assert.ok(source.includes("overflow-y:scroll!important"));
  assert.ok(source.includes("scrollbar-width:auto!important;scrollbar-color:#c18a55 #29201c!important"));
  assert.ok(source.includes("::-webkit-scrollbar{display:block!important;width:14px!important"));
  assert.ok(source.includes("::-webkit-scrollbar-track{border:1px solid #493a2f"));
  assert.ok(source.includes("::-webkit-scrollbar-thumb{min-height:34px;border:3px solid #211b18!important;border-radius:9px;background:#c18a55!important"));
  assert.ok(source.includes(".pt-op2-palette-editor__grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr))"));
  assert.ok(source.includes(".pt-op2-palette-editor__color{display:grid;grid-template-columns:minmax(7.5rem,1fr) auto;"));
  assert.ok(source.includes(".pt-op2-palette-editor__color-label{display:block;flex:none;min-width:0;width:100%;overflow:visible"));
  assert.ok(source.includes("text-overflow:clip;white-space:normal;overflow-wrap:break-word;word-break:normal;"));
  assert.ok(source.includes(".pt-op2-palette-editor__color-label{flex:1 1 100%;min-width:0;}"));
  assert.ok(source.includes(".pt-op2-palette-editor__preview{display:grid;grid-template-rows:auto minmax(0,1fr)"));
  assert.doesNotMatch(source, /\.pt-op2-palette-editor-dialog\{[^}]*width:100%!important/);
  assert.doesNotMatch(source, /\.pt-op2-palette-editor-window \.window-content/);
  assert.ok(template.indexOf("data-palette-scroll-viewport") < template.indexOf("data-palette-preview"));
  assert.match(source, /label: "Fechar"/);
});

test("rolls back a partially saved preset when activating its palette fails", async () => {
  let storedPresets = { existing: makePreset("existing") };
  let selection = "vigilia";
  const writes = [];
  const gameRef = {
    settings: {
      get: (_moduleId, key) => {
        if (key === PRESETS_SETTING_KEY) return storedPresets;
        if (key === PALETTE_SETTING_KEY) return selection;
        return undefined;
      },
      set: async (_moduleId, key, value) => {
        writes.push({key, value});
        if (key === PALETTE_SETTING_KEY && value === "custom:new-preset") {
          throw new Error("palette selection write failed");
        }
        if (key === PRESETS_SETTING_KEY) storedPresets = structuredClone(value);
        if (key === PALETTE_SETTING_KEY) selection = value;
      },
    },
  };

  await assert.rejects(
    () => persistSavedColorPreset(makePreset("new-preset"), [makePreset("existing")], {gameRef, activate: true}),
    /palette selection write failed/,
  );
  assert.deepEqual(Object.keys(storedPresets), ["existing"]);
  assert.equal(selection, "vigilia");
  assert.deepEqual(writes.map((write) => write.key), [
    PRESETS_SETTING_KEY,
    PALETTE_SETTING_KEY,
    PALETTE_SETTING_KEY,
    PRESETS_SETTING_KEY,
  ]);
});

test("deletes a stored preset and resets the selected palette to automatic", async () => {
  const preset = makePreset("to-delete");
  let storedPresets = { "to-delete": preset, keep: makePreset("keep") };
  let selection = "custom:to-delete";
  const writes = [];
  const gameRef = {
    system: { id: "ordem-paranormal-2e" },
    settings: {
      get: (_moduleId, key) => {
        if (key === PRESETS_SETTING_KEY) return storedPresets;
        if (key === PALETTE_SETTING_KEY) return selection;
        if (key === "modo") return "moderno";
        return undefined;
      },
      set: async (_moduleId, key, value) => {
        writes.push({ key, value });
        if (key === PRESETS_SETTING_KEY) storedPresets = structuredClone(value);
        if (key === PALETTE_SETTING_KEY) selection = value;
      },
      settings: { get: () => null },
    },
  };

  const result = await deleteSavedColorPreset("to-delete", gameRef);
  assert.equal(result.deleted, true);
  assert.equal(result.resetSelection, true);
  assert.deepEqual(Object.keys(storedPresets), ["keep"]);
  assert.equal(selection, "system");
  assert.equal(writes[0].key, PALETTE_SETTING_KEY);
  assert.equal(writes[1].key, PRESETS_SETTING_KEY);
  assert.equal(getSavedColorPresets(gameRef).some((entry) => entry.id === "to-delete"), false);
});

test("deleting an unused preset preserves the currently selected palette", async () => {
  let storedPresets = { unused: makePreset("unused"), active: makePreset("active") };
  let selection = "custom:active";
  const gameRef = {
    system: { id: "ordem-paranormal-2e" },
    settings: {
      get: (_moduleId, key) => {
        if (key === PRESETS_SETTING_KEY) return storedPresets;
        if (key === PALETTE_SETTING_KEY) return selection;
        if (key === "modo") return "moderno";
        return undefined;
      },
      set: async (_moduleId, key, value) => {
        if (key === PRESETS_SETTING_KEY) storedPresets = structuredClone(value);
        if (key === PALETTE_SETTING_KEY) selection = value;
      },
      settings: { get: () => null },
    },
  };

  const result = await deleteSavedColorPreset("unused", gameRef);
  assert.equal(result.deleted, true);
  assert.equal(result.resetSelection, false);
  assert.equal(selection, "custom:active");
  assert.deepEqual(Object.keys(storedPresets), ["active"]);
});

test("reports when a preset does not exist instead of claiming it was deleted", async () => {
  const gameRef = makeGame();
  const result = await deleteSavedColorPreset("missing", gameRef);
  assert.deepEqual(result, { deleted: false, reason: "not-found" });
});

test("organizes all Request Roll colors in one tab and maps each tab to its real component preview", () => {
  assert.deepEqual(PALETTE_COLOR_GROUPS.map((group) => group.id), ["requestRoll", "sheet", "transmission"]);
  assert.equal(PALETTE_COLOR_GROUPS[0].label, "Request Roll");
  assert.deepEqual({
    requestRoll: getPalettePreviewForGroup("requestRoll"),
    sheet: getPalettePreviewForGroup("sheet"),
    transmission: getPalettePreviewForGroup("transmission"),
  }, {
    requestRoll: "requestRoll",
    sheet: "sheet",
    transmission: "transmission",
  });
  assert.equal(getPalettePreviewForGroup("unknown"), "requestRoll");

  const ids = PALETTE_COLOR_GROUPS.flatMap((group) => group.fields.map((field) => field.id));
  assert.equal(ids.length, 72);
  assert.equal(new Set(ids).size, 72, "existing color field ids stay unique and preset-compatible");
  const requestRollIds = new Set(PALETTE_COLOR_GROUPS[0].fields.map((field) => field.id));
  for (const id of [
    "paper", "surface", "field", "windowHeader", "attribute", "skill", "formula",
    "physical", "mind", "emotion", "success", "critical", "danger",
    "profileExecutor", "profileAnalyst", "profileVigilante",
    "messageBackground", "cardBackground", "rowBackground", "buttonBackground",
  ]) assert.ok(requestRollIds.has(id), id + " should be grouped under Request Roll");
  const sheetIds = new Set(PALETTE_COLOR_GROUPS[1].fields.map((field) => field.id));
  assert.ok(sheetIds.has("sheetHeader"));
  assert.ok(sheetIds.has("defense"));
  assert.ok(!sheetIds.has("profileExecutor"));
});

test("applies draft palette tokens to the real Request Roll, sheet and transmission preview roots", async () => {
  const source = await readFile(
    new URL("../scripts/tweaks/op2-color-palettes.mjs", import.meta.url),
    "utf8",
  );
  assert.ok(source.includes('[data-palette-preview-panel="requestRoll"] .srr-body'));
  assert.ok(source.includes('[data-palette-preview-panel="requestRoll"] .srr-card'));
  assert.ok(source.includes('"--srr-paper": colors.paper'));
  assert.ok(source.includes('"--srr-profile-executor": colors.profileExecutor'));
  assert.ok(source.includes('"--srr-chat-card-background": colors.cardBackground'));
  assert.ok(source.includes('[data-palette-preview-panel="sheet"] .op2-ficha'));
  assert.ok(source.includes('"--op2-atributo-fisico": colors.physical'));
  assert.ok(source.includes('"--op2-ficha-pv": colors.sheetPv'));
  assert.ok(source.includes('[data-palette-preview-panel="transmission"] .op2-transmissao'));
  assert.ok(source.includes('"--op2-transmissao-ra-texto": colors.transmissionRaText'));
  assert.ok(source.includes('"--op2-transmissao-rb-texto": colors.transmissionRbText'));
  assert.ok(source.includes('"--op2-guia-rolagem": colors.transmissionGuide'));
});

test("uses real Request Roll, OP2 sheet and OBS component markup for the three previews", async () => {
  const template = await readFile(
    new URL("../templates/op2-palette-editor.hbs", import.meta.url),
    "utf8",
  );
  for (const preview of ["requestRoll", "sheet", "transmission"]) {
    assert.ok(template.includes('data-palette-preview-panel="' + preview + '"'), "missing " + preview + " preview");
  }
  assert.ok(template.includes("data-preview-title"));
  assert.ok(template.includes("data-preview-description"));
  assert.doesNotMatch(template, /data-preview-type|<span>Visualizar<\/span>/);
  for (const fragment of [
    'class="srr-app"',
    'class="window-header"',
    'class="srr-body srr-rq"',
    'class="srr-rq-panes"',
    'class="srr-rollgroup" data-group="skill"',
    'class="srr-tile is-checked"',
    'class="srr-rq-foot"',
    'class="chat-message op2 srr-message srr-output"',
    'class="srr-card"',
    'class="srr-entry is-success" data-perfil="executor"',
    'class="srr-entry is-failure" data-perfil="analista"',
    'class="srr-entry is-rolled" data-perfil="vigilante"',
    'class="op2 op2-ficha op2-ficha--personagem"',
    'class="op2-cabecalho op2-moldura"',
    'data-chave="fisico"',
    'data-chave="mente"',
    'data-chave="emocao"',
    'class="op2-dock-pericias op2-moldura"',
    'class="op2-pericia"',
    'class="op2-transmissao" data-guias="1"',
    'class="op2-transmissao__card op2-transmissao__card--rolou"',
    'class="op2-transmissao__vaga"',
    'class="op2-transmissao__rolagem op2-transmissao__rolagem--sucesso"',
  ]) assert.ok(template.includes(fragment), "authentic component markup should include " + fragment);
});

test("shows the save preset action before the palette color editor", async () => {
  const template = await readFile(
    new URL("../templates/op2-palette-editor.hbs", import.meta.url),
    "utf8",
  );
  const saveButton = template.indexOf('data-palette-action="save-new"');
  const nameField = template.indexOf("data-palette-name");
  const tabs = template.indexOf('data-palette-group-tab="{{id}}"');
  const colors = template.indexOf('data-palette-group-panel="{{group.id}}"');

  assert.notEqual(saveButton, -1, "the Save preset button must exist");
  assert.ok(saveButton > nameField, "the Save preset button must follow the preset name");
  assert.ok(saveButton < tabs, "the Save preset button must be visible before the category tabs");
  assert.ok(saveButton < colors, "the Save preset button must be visible before the color editor");
  assert.ok(template.includes('<i class="fa-solid fa-save"></i> Salvar preset'));
});


test("deleting the selected preset restores its prior selection when storage rejects deletion", async () => {
  const preset = makePreset("rollback");
  let selection = "custom:rollback";
  const gameRef = {
    system: { id: "ordem-paranormal-2e" },
    settings: {
      get: (_moduleId, key) => {
        if (key === PRESETS_SETTING_KEY) return { rollback: preset };
        if (key === PALETTE_SETTING_KEY) return selection;
        if (key === "modo") return "moderno";
        return undefined;
      },
      set: async (_moduleId, key, value) => {
        if (key === PALETTE_SETTING_KEY) selection = value;
        if (key === PRESETS_SETTING_KEY) throw new Error("write rejected");
      },
      settings: { get: () => null },
    },
  };

  await assert.rejects(() => deleteSavedColorPreset("rollback", gameRef), /write rejected/);
  assert.equal(selection, "custom:rollback", "the previous selection should be restored on failure");
});


test("keeps only the three OP2 attributes under the unified Request Roll category and migrates old presets", () => {
  const requestRollGroup = PALETTE_COLOR_GROUPS.find((group) => group.id === "requestRoll");
  const attributes = requestRollGroup.fields.filter((field) => ["physical", "mind", "emotion"].includes(field.id));
  assert.deepEqual(attributes.map((field) => field.id), ["physical", "mind", "emotion"]);
  assert.deepEqual(attributes.map((field) => field.label), ["Atributo Físico", "Atributo Mente", "Atributo Emoção"]);

  const legacy = makePreset("legacy-attributes");
  legacy.colors.dark.strength = "#112233";
  legacy.colors.dark.intelligence = "#223344";
  legacy.colors.dark.charisma = "#334455";
  delete legacy.colors.dark.physical;
  delete legacy.colors.dark.mind;
  delete legacy.colors.dark.emotion;
  const restored = getSavedColorPresets(makeGame({presets: {"legacy-attributes": legacy}}))[0];
  assert.equal(restored.colors.dark.physical, "#112233");
  assert.equal(restored.colors.dark.mind, "#223344");
  assert.equal(restored.colors.dark.emotion, "#334455");
});

test("palette editor uses functional category tabs and a separate color-scheme selector", async () => {
  const template = await readFile(
    new URL("../templates/op2-palette-editor.hbs", import.meta.url),
    "utf8",
  );
  assert.ok(template.includes('data-palette-group-tab="{{id}}"'));
  assert.ok(template.includes('data-palette-group-panel="{{group.id}}"'));
  const groupIds = PALETTE_COLOR_GROUPS.map((group) => group.id);
  assert.deepEqual(groupIds, ["requestRoll", "sheet", "transmission"]);
  assert.deepEqual(PALETTE_COLOR_GROUPS.map((group) => group.label), ["Request Roll", "Fichas", "Transmissão e OBS"]);
  assert.ok(template.includes('select data-palette-scheme'));
  assert.ok(template.includes("data-preview-title"));
  assert.doesNotMatch(template, /data-preview-type/);
  assert.doesNotMatch(template, /data-palette-tab="dark"|data-palette-tab="light"/);
});


test("renders color swatches with synchronized HEX inputs and copy controls in both schemes", async () => {
  const template = await readFile(
    new URL("../templates/op2-palette-editor.hbs", import.meta.url),
    "utf8",
  );
  assert.equal((template.match(/type="color"/g) ?? []).length, 2);
  assert.equal((template.match(/data-color-hex=/g) ?? []).length, 2);
  assert.equal((template.match(/data-copy-color=/g) ?? []).length, 2);
  assert.match(template, /data-color-key="{{field.id}}" data-color-scheme="dark"/);
  assert.match(template, /data-color-hex="{{field.id}}" data-color-scheme="dark"/);
  assert.match(template, /data-color-key="{{field.id}}" data-color-scheme="light"/);
  assert.match(template, /data-color-hex="{{field.id}}" data-color-scheme="light"/);
  assert.match(template, /maxlength="7"/);
  assert.match(template, /pattern="#\[0-9a-fA-F\]\{6\}"/);
});

test("synchronizes native color and HEX edits, restores invalid values and copies HEX", async () => {
  const source = await readFile(
    new URL("../scripts/tweaks/op2-color-palettes.mjs", import.meta.url),
    "utf8",
  );
  assert.ok(source.includes('target?.matches?.("[data-color-key]")'));
  assert.ok(source.includes('target?.matches?.("[data-color-hex]")'));
  assert.ok(source.includes('event.target?.closest?.("[data-copy-color]")'));
  assert.ok(source.includes('globalThis.navigator?.clipboard?.writeText'));
  assert.ok(source.includes('globalThis.document.execCommand("copy")'));
  assert.ok(source.includes('if (!copied) throw new Error("Clipboard copy is unavailable.")'));
  assert.ok(source.includes('target.value = colorInput?.value?.toUpperCase() ?? "#000000"'));
  assert.ok(source.includes('hexInput.value = preset.colors[scheme][field].toUpperCase()'));
  assert.ok(source.includes(".pt-op2-palette-editor__picker input[type=text]"));
  assert.ok(source.includes(".pt-op2-palette-editor__picker input[type=color]"));
});
