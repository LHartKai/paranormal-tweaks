import test from "node:test";
import assert from "node:assert/strict";
import {
  applyOp2ColorPalette,
  getPaletteChoices,
  getPaletteSelection,
  PALETTE_CHANGED_HOOK,
  PALETTE_SETTING_KEY,
  PALETTE_STYLE_ID,
  registerOp2ColorPaletteSettings,
  resolveOp2SystemMode,
  resolvePaletteSelection,
} from "../scripts/tweaks/op2-color-palettes.mjs";

const MODULE_ID = "paranormal-tweaks";
const SYSTEM_ID = "ordem-paranormal-2e";

function makeClassList(initial = []) {
  const classes = new Set(initial);
  return {
    add: (...names) => names.forEach((name) => classes.add(name)),
    remove: (...names) => names.forEach((name) => classes.delete(name)),
    toggle(name, force) {
      const enabled = force === undefined ? !classes.has(name) : Boolean(force);
      if (enabled) classes.add(name);
      else classes.delete(name);
      return enabled;
    },
    contains: (name) => classes.has(name),
  };
}

function makeDocument({ mode = "moderno", staleCustomPalette = false } = {}) {
  const classes = makeClassList(
    staleCustomPalette ? ["pt-op2-palette-overrides", "pt-op2-custom-palette"] : [],
  );
  const removedStyles = [];
  const body = {
    classList: classes,
    dataset: staleCustomPalette ? { ptOp2Palette: "old-preset" } : { op2Modo: mode },
  };
  const documentRef = {
    body,
    getElementById(id) {
      if (id !== PALETTE_STYLE_ID || !staleCustomPalette) return null;
      return { remove: () => removedStyles.push(id) };
    },
  };
  return { documentRef, body, classes, removedStyles };
}

function makeGame({ selection = "system", mode = "moderno" } = {}) {
  return {
    system: { id: SYSTEM_ID },
    settings: {
      get: (_moduleId, key) => {
        if (key === PALETTE_SETTING_KEY) return selection;
        if (key === "modo") return mode;
        return undefined;
      },
    },
  };
}

test("offers only automatic, modern and Vigília palettes", () => {
  assert.deepEqual(getPaletteChoices(), {
    system: "Automático — acompanhar o modo do mundo",
    moderno: "Moderna",
    vigilia: "Vigília",
  });
});

test("reads the shared world palette and safely falls back for invalid values", () => {
  assert.equal(getPaletteSelection(makeGame({ selection: "vigilia" })), "vigilia");
  assert.equal(getPaletteSelection(makeGame({ selection: "moderno" })), "moderno");
  assert.equal(getPaletteSelection(makeGame({ selection: "custom:old-preset" })), "system");
  assert.equal(getPaletteSelection({
    settings: { get: () => { throw new Error("setting unavailable"); } },
  }), "system");
});

test("automatic mode follows the actual OP2 world setting", () => {
  assert.equal(resolveOp2SystemMode(makeGame({ mode: "moderno" })), "moderno");
  assert.equal(resolveOp2SystemMode(makeGame({ mode: "vigilia" })), "vigilia");

  const fallbackGame = {
    settings: { get: () => { throw new Error("world setting unavailable"); } },
  };
  assert.equal(resolveOp2SystemMode(fallbackGame, {
    body: { dataset: { op2Modo: "vigilia" } },
  }), "vigilia");
  assert.equal(resolveOp2SystemMode(fallbackGame, {
    body: { dataset: { op2Modo: "moderno" } },
  }), "moderno");
});

test("resolves only the three supported palette selections", () => {
  assert.deepEqual(resolvePaletteSelection("system", "vigilia"), {
    mode: "vigilia",
    selection: "system",
  });
  assert.deepEqual(resolvePaletteSelection("system", "moderno"), {
    mode: "moderno",
    selection: "system",
  });
  assert.deepEqual(resolvePaletteSelection("moderno", "vigilia"), {
    mode: "moderno",
    selection: "moderno",
  });
  assert.deepEqual(resolvePaletteSelection("vigilia", "moderno"), {
    mode: "vigilia",
    selection: "vigilia",
  });
  assert.deepEqual(resolvePaletteSelection("custom:anything", "moderno"), {
    mode: "moderno",
    selection: "system",
  });
});

test("applies the shared Vigília palette without changing the world's rules mode", () => {
  const gameRef = makeGame({ selection: "vigilia", mode: "moderno" });
  const { documentRef, classes } = makeDocument({ mode: "moderno" });

  assert.equal(applyOp2ColorPalette({ gameRef, documentRef }), true);
  assert.equal(classes.contains("op2-vigilia"), true);
  assert.equal(gameRef.settings.get(SYSTEM_ID, "modo"), "moderno");
});

test("automatic selection restores the actual world mode", () => {
  const gameRef = makeGame({ selection: "system", mode: "vigilia" });
  const { documentRef, classes } = makeDocument({ mode: "vigilia" });

  assert.equal(applyOp2ColorPalette({ gameRef, documentRef }), true);
  assert.equal(classes.contains("op2-vigilia"), true);

  const modernGame = makeGame({ selection: "system", mode: "moderno" });
  assert.equal(applyOp2ColorPalette({
    gameRef: modernGame,
    documentRef: {
      ...documentRef,
      body: { ...documentRef.body, classList: makeClassList(["op2-vigilia"]) },
    },
  }), true);
});

test("removes retired custom-palette CSS state and rejects non-OP2 systems", () => {
  const gameRef = makeGame({ selection: "moderno" });
  const { documentRef, classes, body, removedStyles } = makeDocument({
    mode: "moderno",
    staleCustomPalette: true,
  });

  assert.equal(applyOp2ColorPalette({ gameRef, documentRef }), true);
  assert.equal(classes.contains("pt-op2-palette-overrides"), false);
  assert.equal(classes.contains("pt-op2-custom-palette"), false);
  assert.equal(body.dataset.ptOp2Palette, undefined);
  assert.deepEqual(removedStyles, [PALETTE_STYLE_ID]);
  assert.equal(applyOp2ColorPalette({
    gameRef: { system: { id: "another-system" } },
    documentRef,
  }), false);
});

test("registers the palette selector as a shared world setting controlled through native settings", () => {
  const previous = {
    game: globalThis.game,
    Hooks: globalThis.Hooks,
  };
  const registered = new Map();
  const hookListeners = new Map();
  const readyHooks = new Map();
  let selected = "system";
  let worldMode = "moderno";
  const classes = makeClassList();

  globalThis.game = {
    system: { id: SYSTEM_ID },
    settings: {
      register: (moduleId, key, config) => registered.set(moduleId + "." + key, config),
      get: (_moduleId, key) => {
        if (key === PALETTE_SETTING_KEY) return selected;
        if (key === "modo") return worldMode;
        return undefined;
      },
    },
  };
  globalThis.Hooks = {
    on: (name, callback) => hookListeners.set(name, callback),
    once: (name, callback) => readyHooks.set(name, callback),
    callAll: (name, ...args) => hookListeners.get(name)?.(...args),
  };

  try {
    assert.equal(registerOp2ColorPaletteSettings(), true);

    const setting = registered.get(MODULE_ID + "." + PALETTE_SETTING_KEY);
    assert.ok(setting);
    assert.equal(setting.scope, "world");
    assert.equal(setting.config, true);
    assert.equal(setting.type, String);
    assert.equal(setting.default, "system");
    assert.deepEqual(setting.choices, getPaletteChoices());

    // No settings submenu/editor is registered anymore.
    assert.equal(registered.has(MODULE_ID + ".op2ColorPaletteEditor"), false);
    assert.equal(registered.has(MODULE_ID + ".op2ColorPresets"), false);
    assert.equal(readyHooks.has("ready"), true);

    const documentRef = {
      body: { classList: classes, dataset: { op2Modo: "moderno" } },
      getElementById: () => null,
    };
    const originalGame = globalThis.game;
    globalThis.game = {
      ...originalGame,
      settings: {
        ...originalGame.settings,
        get: (_moduleId, key) => {
          if (key === PALETTE_SETTING_KEY) return selected;
          if (key === "modo") return worldMode;
          return undefined;
        },
      },
    };
    // The onChange hook is broadcast to all clients, and each client applies
    // the same world value to its own document.
    hookListeners.get(PALETTE_CHANGED_HOOK) && setting.onChange("vigilia");
    selected = "vigilia";
    setting.onChange("vigilia");
    assert.equal(classes.contains("op2-vigilia"), true);

    selected = "system";
    worldMode = "moderno";
    setting.onChange("system");
    assert.equal(classes.contains("op2-vigilia"), false);

    globalThis.game = originalGame;
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete globalThis[key];
      else globalThis[key] = value;
    }
  }
});

test("does not register the palette setting for other game systems", () => {
  const previous = globalThis.game;
  globalThis.game = { system: { id: "another-system" }, settings: { register() {
    throw new Error("settings should not be registered for another system");
  } } };
  try {
    assert.equal(registerOp2ColorPaletteSettings(), false);
  } finally {
    if (previous === undefined) delete globalThis.game;
    else globalThis.game = previous;
  }
});
