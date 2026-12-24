import test from "node:test";
import assert from "node:assert/strict";
import {
  applySephralsRollRequestsTheme,
  decorateSephralsRollRequestsCard,
  registerSephralsRollRequestsTheme,
  resolveOp2Mode,
  SEPHRALS_ROLL_REQUESTS_THEME_CSS,
  THEME_STYLE_ID,
} from "../scripts/tweaks/sephrals-roll-requests-theme.mjs";

const SYSTEM_ID = "ordem-paranormal-2e";
const ROLL_REQUESTS_ID = "sephrals-roll-requests";

function makeGame({ mode = "moderno", active = true } = {}) {
  return {
    system: { id: SYSTEM_ID },
    modules: {
      get: (id) => id === ROLL_REQUESTS_ID ? { active } : undefined,
    },
    settings: {
      get: (_systemId, key) => key === "modo" ? mode : true,
    },
  };
}

function makeDocument() {
  const classes = new Set();
  const styles = new Map();
  const body = {
    dataset: {},
    classList: {
      add: (name) => classes.add(name),
      remove: (name) => classes.delete(name),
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
    createElement: () => ({ id: "", textContent: "" }),
    getElementById: (id) => styles.get(id) ?? null,
  };
  return { documentRef, body, classes, styles };
}

test("reads the active OP2 world mode and safely falls back to Moderno", () => {
  assert.equal(resolveOp2Mode(makeGame({ mode: "moderno" })), "moderno");
  assert.equal(resolveOp2Mode(makeGame({ mode: "vigilia" })), "vigilia");
  assert.equal(resolveOp2Mode(makeGame({ mode: "unknown" })), "moderno");
  assert.equal(resolveOp2Mode({
    settings: { get() { throw new Error("setting not available"); } },
  }), "moderno");
});

test("injects one scoped style sheet and marks the current Moderno mode", () => {
  const gameRef = makeGame();
  const { documentRef, body, styles } = makeDocument();

  assert.equal(applySephralsRollRequestsTheme({ gameRef, documentRef }), true);
  assert.equal(styles.size, 1);
  assert.equal(styles.has(THEME_STYLE_ID), true);
  assert.equal(body.classList.contains("pt-srr-op2-mode-moderno"), true);
  assert.equal(body.classList.contains("pt-srr-op2-mode-vigilia"), false);
  assert.equal(body.dataset.ptSrrOp2Mode, "moderno");
  assert.equal(styles.get(THEME_STYLE_ID).textContent, SEPHRALS_ROLL_REQUESTS_THEME_CSS);

  applySephralsRollRequestsTheme({ gameRef, documentRef });
  assert.equal(styles.size, 1, "repeated registration must not duplicate the style");
});

test("switches the same Roll Requests theme to Vigília when the OP2 world mode changes", () => {
  const gameRef = makeGame();
  const { documentRef, body, styles } = makeDocument();

  applySephralsRollRequestsTheme({ gameRef, documentRef });
  gameRef.settings.get = (_systemId, key) => key === "modo" ? "vigilia" : true;
  assert.equal(applySephralsRollRequestsTheme({ gameRef, documentRef }), true);

  assert.equal(styles.size, 1);
  assert.equal(body.classList.contains("pt-srr-op2-mode-moderno"), false);
  assert.equal(body.classList.contains("pt-srr-op2-mode-vigilia"), true);
  assert.equal(body.dataset.ptSrrOp2Mode, "vigilia");
});

test("removes the style and mode marker when the theme is disabled", () => {
  const gameRef = makeGame({ mode: "vigilia" });
  const { documentRef, body, styles } = makeDocument();

  applySephralsRollRequestsTheme({ gameRef, documentRef });
  assert.equal(styles.size, 1);
  assert.equal(applySephralsRollRequestsTheme({ enabled: false, gameRef, documentRef }), false);
  assert.equal(styles.size, 0);
  assert.equal(body.classList.contains("pt-srr-op2-mode-vigilia"), false);
  assert.equal(body.dataset.ptSrrOp2Mode, undefined);
});

test("does not touch other systems or an inactive Roll Requests module", () => {
  const { documentRef, styles } = makeDocument();
  assert.equal(
    applySephralsRollRequestsTheme({
      gameRef: { system: { id: "other-system" } },
      documentRef,
    }),
    false,
  );
  assert.equal(
    applySephralsRollRequestsTheme({
      gameRef: makeGame({ active: false }),
      documentRef,
    }),
    false,
  );
  assert.equal(styles.size, 0);
});

test("registers the setting hook and updates the theme immediately when toggled", () => {
  const previousGame = globalThis.game;
  const gameRef = makeGame();
  const { documentRef, body, styles } = makeDocument();
  const listeners = new Map();
  const hooks = {
    on(name, callback) {
      listeners.set(name, callback);
    },
  };
  globalThis.game = {
    ...gameRef,
    settings: {
      get: (_systemId, key) => key === "modo" ? "moderno" : true,
    },
  };

  try {
    assert.equal(registerSephralsRollRequestsTheme({ gameRef, documentRef, hooks }), true);
    assert.equal(styles.size, 1);
    assert.equal(typeof listeners.get("paranormalTweaksFeatureSettingChanged"), "function");

    const onChange = listeners.get("paranormalTweaksFeatureSettingChanged");
    onChange("anotherFeature", false);
    assert.equal(styles.size, 1);

    onChange("sephralsRollRequestsTheme", false);
    assert.equal(styles.size, 0);
    assert.equal(body.dataset.ptSrrOp2Mode, undefined);

    onChange("sephralsRollRequestsTheme", true);
    assert.equal(styles.size, 1);
    assert.equal(body.dataset.ptSrrOp2Mode, "moderno");
  } finally {
    if (previousGame === undefined) delete globalThis.game;
    else globalThis.game = previousGame;
  }
});

test("adds the native OP2 title tag to Roll Requests chat cards only", () => {
  const added = [];
  const title = { classList: { add: (...names) => added.push(...names) } };
  const element = {
    classList: { contains: (name) => name === "srr-message" },
    querySelector: (selector) => selector === ".srr-card .srr-card-head strong" ? title : null,
  };

  assert.equal(decorateSephralsRollRequestsCard({}, element), true);
  assert.deepEqual(added, ["op2-tag", "op2-tag--pequena"]);

  const unrelated = {
    classList: { contains: () => false },
    querySelector() { throw new Error("unrelated chat messages must not be queried"); },
  };
  assert.equal(decorateSephralsRollRequestsCard({}, unrelated), false);
});


test("themes the Request Rolls window like the OP2 Investigation panel in both modes", () => {
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /body\.pt-srr-op2-mode-moderno \.srr-app \.srr-body \{[\s\S]*?--srr-paper: #0d0908;[\s\S]*?--srr-card: #16100e;[\s\S]*?--srr-field: #1e1614/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /body\.pt-srr-op2-mode-moderno \.srr-app \.window-header \{\s*background: #1e1614/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /--srr-window-header: #1e1614/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /body\.pt-srr-op2-mode-moderno \.srr-app \.srr-rq \{\s*--srr-line-strong: rgb\(242 237 230 \/ 0\.26\)/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /body\.pt-srr-op2-mode-vigilia \.srr-app \.srr-body \{[\s\S]*?--srr-paper: #0e1315;[\s\S]*?--srr-card: #141b1d;[\s\S]*?--srr-field: #1c2427/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /--srr-window-header: #1c2427/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /body\.pt-srr-op2-mode-vigilia \.srr-app \.srr-rq \{\s*--srr-line-strong: rgb\(212 208 195 \/ 0\.3\)/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /body\.pt-srr-op2-mode-vigilia \.srr-app \.window-header \{\s*background: #1c2427/);

  // Foundry light theme follows the OP2 Investigation panel surface tokens.
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /:root\[data-theme="light"\] body\.pt-srr-op2-mode-moderno \.srr-app \.srr-body,[\s\S]*?\{[\s\S]*?--srr-paper: #ece7df;[\s\S]*?--srr-card: #f4f0e9;[\s\S]*?--srr-field: #fbf8f3/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /:root\[data-theme="light"\] body\.pt-srr-op2-mode-moderno \.srr-app \.srr-rq \{\s*--srr-line-strong: rgb\(26 21 18 \/ 0\.26\)/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /:root\[data-theme="light"\] body\.pt-srr-op2-mode-vigilia \.srr-app \.srr-body \{[\s\S]*?--srr-paper: #dde4e8;[\s\S]*?--srr-card: #e7ecef;[\s\S]*?--srr-field: #f2f5f7/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /:root\[data-theme="light"\] body\.pt-srr-op2-mode-moderno \.srr-app \.window-content,[\s\S]*?background: #ece7df/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /:root\[data-theme="light"\] body\.pt-srr-op2-mode-vigilia \.srr-app \.window-content,[\s\S]*?background: #dde4e8/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /:root\[data-theme="light"\] body\.pt-srr-op2-mode-moderno \.srr-app \.window-header \.window-title,[\s\S]*?color: #1a1512/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /:root\[data-theme="light"\] body\.pt-srr-op2-mode-vigilia \.srr-app \.window-header \.window-title,[\s\S]*?color: #1b2328/);

  // Preserve the current Moderno category colors: Attribute remains red,
  // Skill remains blue, and Formula remains green.
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /srr-rollgroup:nth-child\(2\) h3 > i \{\s*color: #6ba6ec/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /srr-rollgroup:nth-child\(3\) h3 > i \{\s*color: #86b943/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /body\.pt-srr-op2-mode-moderno \.srr-card-head > i,\s*body\.pt-srr-op2-mode-moderno \.srr-rollgroup h3 > i \{\s*color: var\(--srr-accent\)/);
});

test("keeps Moderno dark and applies the native OP2 red title tag in either Foundry theme", () => {
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /body\.pt-srr-op2-mode-moderno \.srr-card,[\s\S]*?--srr-paper: #0d0908/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /body\.pt-srr-op2-mode-moderno \.chat-message\.srr-message \{[\s\S]*?background: #0d0908/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /body\.pt-srr-op2-mode-moderno \.chat-message\.srr-message \.message-content \{[\s\S]*?color: #f2ede6/);
  assert.doesNotMatch(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /body\.pt-srr-op2-mode-moderno \.theme-light \.chat-message\.srr-message/);
  assert.doesNotMatch(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /body\.pt-srr-op2-mode-moderno \.theme-light \.srr-card/);
  assert.doesNotMatch(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /--srr-paper: #f4f0e9/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /body\.pt-srr-op2-mode-moderno \.chat-message\.srr-message \.srr-card-head strong \{[\s\S]*?background: #c8321e/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /srr-card-head strong \{[\s\S]*?clip-path: polygon\(0 6%, 100% 0/);
});

test("uses the Vigília title ribbon and its light chat palette", () => {
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /body\.pt-srr-op2-mode-vigilia \.srr-card/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /--srr-paper: #0e1315/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /body\.pt-srr-op2-mode-vigilia \.chat-message\.srr-message \{[\s\S]*?background: #141b1d/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /body\.pt-srr-op2-mode-vigilia \.chat-message\.srr-message \.srr-card-head strong \{[\s\S]*?data:image\/svg\+xml/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /:root\[data-theme="light"\] body\.pt-srr-op2-mode-vigilia \.chat-message\.srr-message \.srr-card-head strong,[\s\S]*?background:[\s\S]*?#4c6874/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /\.theme-light body\.pt-srr-op2-mode-vigilia \.chat-message\.srr-message \.srr-card-head strong/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /--op2-faixa: #4c6874/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /body\.pt-srr-op2-mode-vigilia \.theme-light \.chat-message\.srr-message/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /background: #e7ecef/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /color: #1b2328/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /color: #56636b/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /--srr-accent: #2f5866/);
  assert.doesNotMatch(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /\.chat-message\s*\{/);
});
