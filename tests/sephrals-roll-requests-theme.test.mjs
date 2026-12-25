import test from "node:test";
import assert from "node:assert/strict";
import {
  applySephralsRollRequestsTheme,
  decorateSephralsRollRequestsCard,
  decorateSephralsRollRequestsButtons,
  decorateSephralsRollRequestsProfiles,
  decorateSephralsRollRequestsResultDetails,
  decorateSephralsRollRequestsWindow,
  scheduleSephralsRollRequestsResultRefresh,
  observeSephralsRollRequestsCardRedraws,
  registerSephralsRollRequestsTheme,
  resolveOp2Mode,
  resolveProfileDocument,
  SEPHRALS_ROLL_REQUESTS_THEME_CSS,
  THEME_STYLE_ID,
} from "../scripts/tweaks/sephrals-roll-requests-theme.mjs";

const SYSTEM_ID = "ordem-paranormal-2e";
const ROLL_REQUESTS_ID = "sephrals-roll-requests";

function makeFakeTitleElement(text = "PERSUASÃO") {
  const state = { current: null, replacements: [] };

  const createNode = (tagName) => {
    const classes = new Set();
    const attributes = [];
    const node = {
      tagName: tagName.toUpperCase(),
      attributes,
      childNodes: [{ textContent: text }],
      classList: {
        add: (...names) => names.forEach(name => classes.add(name)),
        contains: name => classes.has(name),
      },
      setAttribute(name, value) {
        const existing = attributes.find(attribute => attribute.name === name);
        if (existing) existing.value = value;
        else attributes.push({ name, value });
        if (name === "class") {
          for (const className of String(value).split(/\\s+/).filter(Boolean)) classes.add(className);
        }
      },
      append(child) {
        this.childNodes.push(child);
      },
      replaceWith(replacement) {
        state.current = replacement;
        state.replacements.push(replacement);
      },
    };
    return node;
  };

  const title = createNode("strong");
  title.ownerDocument = { createElement: createNode };
  state.current = title;
  title.setAttribute("data-roll-title", "skill");
  return state;
}

function makeGame({ mode = "moderno", palette = "system", active = true } = {}) {
  return {
    system: { id: SYSTEM_ID },
    modules: {
      get: (id) => id === ROLL_REQUESTS_ID ? { active } : undefined,
    },
    settings: {
      get: (_namespace, key) => {
        if (key === "modo") return mode;
        if (key === "op2ColorPalette") return palette;
        return true;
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
      add: (name) => classes.add(name),
      remove: (...names) => names.forEach((name) => classes.delete(name)),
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

test("resolves the effective visual mode from the shared palette and world fallback", () => {
  assert.equal(resolveOp2Mode(makeGame({ mode: "moderno" })), "moderno");
  assert.equal(resolveOp2Mode(makeGame({ mode: "vigilia" })), "vigilia");
  assert.equal(resolveOp2Mode(makeGame({ mode: "unknown" })), "moderno");

  assert.equal(resolveOp2Mode(makeGame({ mode: "moderno", palette: "vigilia" })), "vigilia");
  assert.equal(resolveOp2Mode(makeGame({ mode: "vigilia", palette: "moderno" })), "moderno");
  assert.equal(resolveOp2Mode(makeGame({ mode: "moderno", palette: "custom:retired-preset" })), "moderno");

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

test("allows Vigília colors while the actual OP2 world mode remains Moderno", () => {
  const gameRef = makeGame({ mode: "moderno" });
  gameRef.settings.get = (_systemId, key) => {
    if (key === "modo") return "moderno";
    if (key === "op2ColorPalette") return "vigilia";
    return true;
  };
  const { documentRef, body, styles } = makeDocument();

  assert.equal(applySephralsRollRequestsTheme({ gameRef, documentRef }), true);
  assert.equal(resolveOp2Mode(gameRef, documentRef), "vigilia");
  assert.equal(body.classList.contains("pt-srr-op2-mode-vigilia"), true);
  assert.equal(body.classList.contains("pt-srr-op2-mode-moderno"), false);
  assert.equal(body.classList.contains("pt-op2-palette-overrides"), false);
  assert.equal(styles.size, 1);
  assert.equal(body.dataset.ptSrrOp2Mode, "vigilia");
  assert.equal(gameRef.settings.get(SYSTEM_ID, "modo"), "moderno");
});

test("ignores retired personal presets and falls back to the world's selected palette", () => {
  const gameRef = makeGame({ mode: "moderno", palette: "custom:retired-preset" });
  const { documentRef, body, styles } = makeDocument();

  assert.equal(applySephralsRollRequestsTheme({ gameRef, documentRef }), true);
  assert.equal(styles.size, 1);
  assert.equal(styles.has(THEME_STYLE_ID), true);
  assert.equal(body.classList.contains("pt-srr-op2-custom-palette"), false);
  assert.equal(body.classList.contains("pt-srr-op2-mode-moderno"), true);
  assert.equal(body.classList.contains("pt-srr-op2-mode-vigilia"), false);
  assert.equal(body.dataset.ptSrrOp2Mode, "moderno");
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
    assert.equal(typeof listeners.get("renderChatMessageHTML"), "function");
    assert.equal(typeof listeners.get("updateChatMessage"), "function");
    assert.equal(typeof listeners.get("sephrals-roll-requests.result"), "function");
    assert.equal(typeof listeners.get("renderApplicationV2"), "function");
    assert.equal(typeof listeners.get("renderApplication"), "function");
    assert.equal(typeof listeners.get("renderChatMessageHTML"), "function");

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

test("reapplies OP2 styling after Sephral redraws card content or the whole chat message", () => {
  let callback;
  let observedRoot;
  let observedOptions;
  const frames = [];
  const message = {
    id: "persisted-card-1",
    flags: {"sephrals-roll-requests": {request: {entries: [], results: {}}}},
  };
  const classes = new Set(["chat-message", "srr-message"]);
  const title = makeFakeTitleElement();
  const card = {
    querySelector: selector => selector === ".srr-card-head strong" ? title.current.tagName === "STRONG" ? title.current : null : null,
    querySelectorAll: () => [],
  };
  const messageElement = {
    dataset: {messageId: message.id},
    classList: {
      contains: name => classes.has(name),
      add: (...names) => names.forEach(name => classes.add(name)),
    },
    querySelector: selector => selector === ".srr-card" ? card : null,
    querySelectorAll: () => [],
    matches: selector => selector === ".chat-message.srr-message",
  };
  const content = {
    parentElement: {
      closest: selector => selector === ".chat-message" ? messageElement : null,
    },
    closest: selector => selector === ".chat-message" ? messageElement : null,
  };
  const insertedCard = {
    nodeType: 1,
    matches: selector => selector === ".srr-card",
    querySelector: () => null,
  };
  const documentRef = {
    body: {},
    defaultView: {
      requestAnimationFrame: fn => frames.push(fn),
      MutationObserver: class {
        constructor(fn) { callback = fn; }
        observe(root, options) { observedRoot = root; observedOptions = options; }
        disconnect() {}
      },
    },
    querySelectorAll: selector => selector === ".chat-message.srr-message" ? [messageElement] : [],
  };
  const gameRef = {messages: {get: id => id === message.id ? message : null}};
  const observer = observeSephralsRollRequestsCardRedraws({gameRef, documentRef});

  assert.ok(observer);
  assert.equal(observedRoot, documentRef.body);
  assert.deepEqual(observedOptions, {childList: true, subtree: true});

  // First path: Sephral replaces message-content.innerHTML without firing a
  // Foundry render hook. The mutation target still belongs to the chat <li>.
  callback([{target: content, addedNodes: [insertedCard]}]);
  assert.equal(frames.length, 1);
  frames.shift()();
  frames.shift()();
  assert.equal(classes.has("op2"), true);
  assert.equal(title.current.tagName, "SPAN");
  assert.equal(title.current.classList.contains("op2-tag"), true);
  assert.equal(title.current.classList.contains("op2-tag--pequena"), true);
  assert.equal(title.current.attributes.find(attribute => attribute.name === "data-roll-title")?.value, "skill");
  assert.equal(title.current.childNodes[0].textContent, "PERSUASÃO");

  // Second path: the whole <li.chat-message> is inserted into the chat log.
  classes.delete("op2");
  const replacementMessage = {
    ...messageElement,
    classList: {
      contains: name => ["chat-message", "srr-message"].includes(name),
      add: (...names) => names.forEach(name => classes.add(name)),
    },
  };
  const wrapper = {
    nodeType: 1,
    matches: () => false,
    querySelector: selector => selector === ".srr-card" ? card : null,
    querySelectorAll: selector => selector === ".chat-message.srr-message" ? [replacementMessage] : [],
  };
  callback([{target: documentRef.body, addedNodes: [wrapper]}]);
  assert.equal(frames.length, 1);
  frames.shift()();
  frames.shift()();
  assert.equal(classes.has("op2"), true);
});

test("reapplies result details after Sephral's Roll Requests updates a card", () => {
  const addedRootClasses = [];
  const title = makeFakeTitleElement();
  const card = {
    querySelector: selector => selector === ".srr-card-head strong" ? title.current.tagName === "STRONG" ? title.current : null : null,
  };
  const root = {
    dataset: {messageId: "request-card-1"},
    classList: {
      contains: name => ["chat-message", "srr-message"].includes(name),
      add: (...names) => addedRootClasses.push(...names),
    },
    querySelector: selector => selector === ".srr-card" ? card : null,
    querySelectorAll: () => [],
  };
  const message = {
    id: "request-card-1",
    flags: {"sephrals-roll-requests": {request: {entries: [], results: {}}}},
  };
  const callbacks = [];
  const gameRef = {messages: {get: id => id === message.id ? message : null}, user: {isGM: false}};
  const documentRef = {querySelectorAll: () => [root]};
  const scheduled = scheduleSephralsRollRequestsResultRefresh(
    {messageId: message.id},
    {gameRef, documentRef, requestFrame: callback => callbacks.push(callback), enqueue: callback => callbacks.push(callback)},
  );

  assert.equal(scheduled, true);
  assert.equal(callbacks.length, 1);
  callbacks.shift()();
  assert.equal(callbacks.length, 1, "the second frame waits for the chat DOM update");
  callbacks.shift()();
  assert.deepEqual(addedRootClasses, ["op2"]);
  assert.equal(title.current.tagName, "SPAN");
  assert.equal(title.current.classList.contains("op2-tag"), true);
  assert.equal(title.current.classList.contains("op2-tag--pequena"), true);
});

test("replaces the SRR strong title with the native OP2 span tag", () => {
  const addedRootClasses = [];
  const title = makeFakeTitleElement();
  const card = {
    querySelector: (selector) => selector === ".srr-card-head strong" ? title.current.tagName === "STRONG" ? title.current : null : null,
  };
  const element = {
    classList: {
      contains: (name) => ["chat-message", "srr-message"].includes(name),
      add: (...names) => addedRootClasses.push(...names),
    },
    querySelector: (selector) => selector === ".srr-card" ? card : null,
  };

  assert.equal(decorateSephralsRollRequestsCard({}, element), true);
  assert.deepEqual(addedRootClasses, ["op2"]);
  assert.equal(title.current.tagName, "SPAN");
  assert.equal(title.current.classList.contains("op2-tag"), true);
  assert.equal(title.current.classList.contains("op2-tag--pequena"), true);
  assert.equal(title.current.attributes.find(attribute => attribute.name === "data-roll-title")?.value, "skill");
  assert.equal(title.current.childNodes[0].textContent, "PERSUASÃO");

  const unrelated = {
    classList: { contains: () => false, add() {} },
    querySelector() { throw new Error("unrelated chat messages must not be queried"); },
  };
  assert.equal(decorateSephralsRollRequestsCard({}, unrelated), false);
});


function makeFakeElement(tagName = "span") {
  const element = {
    tagName,
    className: "",
    textContent: "",
    children: [],
    dataset: {},
    attributes: {},
    removed: false,
    classList: {
      add(...names) {
        const current = new Set(element.className.split(/\s+/).filter(Boolean));
        names.forEach(name => current.add(name));
        element.className = [...current].join(" ");
      },
    },
    append(...nodes) {
      for (const node of nodes) if (node) this.children.push(node);
    },
    remove: () => { element.removed = true; },
    setAttribute(name, value) { element.attributes[name] = value; },
  };
  return element;
}

function makeResultCardDom() {
  const genericIcon = makeFakeElement("i");
  genericIcon.className = "srr-fail";
  const genericText = makeFakeElement("small");
  genericText.textContent = "Failure";
  const outcome = makeFakeElement("span");
  outcome.className = "srr-outcome";
  const total = makeFakeElement("strong");
  total.className = "srr-total";
  total.closest = (selector) => selector === ".srr-outcome" ? outcome : null;
  const cell = {
    children: [outcome],
    append(...nodes) { this.children.push(...nodes); },
    querySelector(selector) {
      if (selector === ".srr-total") return total;
      if (selector === ".srr-outcome") return outcome;
      return null;
    },
    querySelectorAll(selector) {
      if (selector === ".pt-srr-op2-result-details, .pt-srr-op2-outcome") return [];
      if (selector === ".srr-pass, .srr-fail, .srr-outcome > small") return [genericIcon, genericText];
      return [];
    },
  };
  outcome.append = (...nodes) => outcome.children.push(...nodes);
  const row = {
    dataset: {entryId: "entry-1"},
    children: [],
    append(...nodes) { this.children.push(...nodes); },
    querySelectorAll(selector) {
      if (selector === ".pt-srr-op2-result-details") {
        return this.children.filter(child => !child.removed && child.className === "pt-srr-op2-result-details");
      }
      return [];
    },
    querySelector: (selector) => selector === ".srr-entry-result" ? cell : null,
  };
  const root = {
    classList: {contains: (name) => ["chat-message", "srr-message"].includes(name)},
    querySelectorAll: (selector) => selector === ".srr-entry[data-entry-id]" ? [row] : [],
  };
  const documentRef = {
    createElement: makeFakeElement,
    createTextNode: (text) => ({textContent: text, nodeType: 3}),
  };
  return {root, row, cell, outcome, total, genericIcon, genericText, documentRef};
}

test("adds RA/RB while suppressing ordinary success/failure for players under Master Controlled DT", () => {
  const dom = makeResultCardDom();
  const message = {
    flags: {"sephrals-roll-requests": {request: {
      entries: [{id: "entry-1"}],
      results: {"entry-1": {
        total: 14, ra: 6, rb: 2, success: false, degree: "failure",
        hideOutcomeFromPlayers: true,
      }},
    }}},
  };

  assert.equal(decorateSephralsRollRequestsResultDetails(message, dom.root, {
    gameRef: {user: {isGM: false}},
    documentRef: dom.documentRef,
  }), 1);
  assert.equal(dom.genericIcon.removed, true);
  assert.equal(dom.genericText.removed, true);
  const details = dom.row.children.find(child => child.className === "pt-srr-op2-result-details");
  assert.ok(details);
  assert.deepEqual(details.children.map(pair => [
    pair.children[0].textContent,
    pair.children[1].textContent,
  ]), [["RA", "6"], ["RB", "2"]]);
  assert.equal(dom.outcome.children.some(child => child.className?.includes("pt-srr-op2-outcome")), false);

  // A result update/reroll must replace, not duplicate, the second line.
  assert.equal(decorateSephralsRollRequestsResultDetails(message, dom.root, {
    gameRef: {user: {isGM: false}},
    documentRef: dom.documentRef,
  }), 1);
  assert.equal(dom.row.children.filter(child => !child.removed && child.className === "pt-srr-op2-result-details").length, 1);
});

test("shows critical and disaster as outlined icon-and-label tags beside RA/RB", () => {
  for (const [exceptional, expectedClass, expectedIcon, expectedLabel] of [
    [{critical: true, disaster: false, degree: "criticalSuccess"}, "pt-srr-op2-outcome--critical", "fa-solid fa-star", "Crítico"],
    [{critical: false, disaster: true, degree: "criticalFailure"}, "pt-srr-op2-outcome--disaster", "fa-solid fa-skull", "Falha Crítica"],
  ]) {
    const dom = makeResultCardDom();
    const message = {
      flags: {"sephrals-roll-requests": {request: {
        entries: [{id: "entry-1"}],
        results: {"entry-1": {
          total: 18, ra: 8, rb: 6, success: exceptional.critical,
          hideOutcomeFromPlayers: true, ...exceptional,
        }},
      }}},
    };
    assert.equal(decorateSephralsRollRequestsResultDetails(message, dom.root, {
      gameRef: {user: {isGM: false}},
      documentRef: dom.documentRef,
    }), 1);
    assert.equal(dom.genericIcon.removed, true);
    assert.equal(dom.genericText.removed, true);

    const details = dom.row.children.find(child => child.className === "pt-srr-op2-result-details");
    const badge = details.children.find(child => child.className?.includes(expectedClass));
    assert.ok(badge);
    assert.equal(badge.dataset.outcome, exceptional.critical ? "critical" : "disaster");
    assert.equal(badge.children.length, 2, "the outlined tag contains an icon and its label");
    assert.equal(badge.children[0].className, expectedIcon);
    assert.equal(badge.children[1].textContent, " " + expectedLabel);
    assert.equal(badge.attributes["aria-label"], expectedLabel);
    assert.deepEqual(details.children.filter(child => child.tagName === "div").map(pair => [
      pair.children[0].textContent,
      pair.children[1].textContent,
    ]), [["RA", "8"], ["RB", "6"]]);
    assert.equal(dom.outcome.children.some(child => child.className?.includes("pt-srr-op2-outcome")), false,
      "the badge must not be placed beside the total");
  }
});

test("shows ordinary success and failure to the GM even with Master Controlled DT enabled", () => {
  for (const [success, degree, expectedClass, expectedText] of [
    [true, "success", "pt-srr-op2-outcome--success", "Sucesso"],
    [false, "failure", "pt-srr-op2-outcome--failure", "Falha"],
  ]) {
    const dom = makeResultCardDom();
    const message = {
      flags: {"sephrals-roll-requests": {request: {
        entries: [{id: "entry-1"}],
        results: {"entry-1": {
          total: 14, ra: 6, rb: 2, success, degree, hideOutcomeFromPlayers: true,
        }},
      }}},
    };

    assert.equal(decorateSephralsRollRequestsResultDetails(message, dom.root, {
      gameRef: {user: {isGM: true}},
      documentRef: dom.documentRef,
    }), 1);

    const details = dom.row.children.find(child => child.className === "pt-srr-op2-result-details");
    const badge = details.children.find(child => child.className?.includes(expectedClass));
    assert.ok(badge);
    assert.equal(badge.textContent, expectedText);
    assert.equal(badge.children.length, 0, "ordinary outcomes are text-only");
    assert.equal(dom.genericIcon.removed, true);
    assert.equal(dom.genericText.removed, true);
  }
});

test("shows ordinary verdict boxes to the GM when the request DT is hidden", () => {
  for (const [success, degree, expectedClass, expectedText] of [
    [true, "success", "pt-srr-op2-outcome--success", "Sucesso"],
    [false, "failure", "pt-srr-op2-outcome--failure", "Falha"],
  ]) {
    const dom = makeResultCardDom();
    const message = {
      flags: {"sephrals-roll-requests": {request: {
        showDc: false,
        dc: 12,
        entries: [{id: "entry-1"}],
        results: {"entry-1": {
          total: success ? 14 : 8, ra: 6, rb: 2, success, degree,
          hideOutcomeFromPlayers: true,
        }},
      }}},
    };

    assert.equal(decorateSephralsRollRequestsResultDetails(message, dom.root, {
      gameRef: {user: {isGM: true, role: 4}},
      documentRef: dom.documentRef,
    }), 1);
    const details = dom.row.children.find(child => child.className === "pt-srr-op2-result-details");
    const badge = details.children.find(child => child.className?.includes(expectedClass));
    assert.ok(badge);
    assert.equal(badge.textContent, expectedText);
    assert.equal(badge.children.length, 0);
    assert.equal(dom.genericIcon.removed, true);
    assert.equal(dom.genericText.removed, true);
  }
});

test("reconstructs hidden-DT success and failure for the GM when SRR stores only the total", () => {
  for (const [total, expectedClass, expectedText] of [
    [16, "pt-srr-op2-outcome--success", "Sucesso"],
    [8, "pt-srr-op2-outcome--failure", "Falha"],
  ]) {
    const dom = makeResultCardDom();
    const message = {
      flags: {"sephrals-roll-requests": {request: {
        dc: 12,
        showDc: false,
        entries: [{id: "entry-1"}],
        results: {"entry-1": {
          total, ra: 6, rb: 2, hideOutcomeFromPlayers: true,
          messageId: "roll-" + total,
        }},
      }}},
    };
    assert.equal(decorateSephralsRollRequestsResultDetails(message, dom.root, {
      gameRef: {user: {isGM: true, role: 4}},
      documentRef: dom.documentRef,
    }), 1);
    const details = dom.row.children.find(child => child.className === "pt-srr-op2-result-details");
    const badge = details.children.find(child => child.className?.includes(expectedClass));
    assert.ok(badge);
    assert.equal(badge.textContent, expectedText);
  }
});

test("rebuilds all four outcome badges from persisted request flags after a fresh render", () => {
  const cases = [
    {success: true, degree: "success", expectedClass: "pt-srr-op2-outcome--success", expectedText: "Sucesso"},
    {success: false, degree: "failure", expectedClass: "pt-srr-op2-outcome--failure", expectedText: "Falha"},
    {success: true, critical: true, degree: "criticalSuccess", expectedClass: "pt-srr-op2-outcome--critical", expectedIcon: "fa-solid fa-star", expectedText: " Crítico"},
    {success: false, disaster: true, degree: "criticalFailure", expectedClass: "pt-srr-op2-outcome--disaster", expectedIcon: "fa-solid fa-skull", expectedText: " Falha Crítica"},
  ];

  for (const savedResult of cases) {
    // The message flags represent the data that remains after a Foundry reload.
    const message = {
      flags: {"sephrals-roll-requests": {request: {
        entries: [{id: "entry-1"}],
        results: {"entry-1": {
          total: 14, ra: 6, rb: 2, ...savedResult,
        }},
      }}},
    };
    const freshDom = makeResultCardDom();
    assert.equal(decorateSephralsRollRequestsResultDetails(message, freshDom.root, {
      gameRef: {user: {isGM: true}},
      documentRef: freshDom.documentRef,
    }), 1);

    const details = freshDom.row.children.find(child => child.className === "pt-srr-op2-result-details");
    const badge = details.children.find(child => child.className?.includes(savedResult.expectedClass));
    assert.ok(badge, "expected " + savedResult.expectedClass + " to be rebuilt from saved flags");
    if (savedResult.expectedIcon) {
      assert.equal(badge.children.length, 2);
      assert.equal(badge.children[0].className, savedResult.expectedIcon);
      assert.equal(badge.children[1].textContent, savedResult.expectedText);
    } else {
      assert.equal(badge.textContent, savedResult.expectedText);
      assert.equal(badge.children.length, 0);
    }
  }
});

test("does not reveal RA/RB or exceptional outcomes when SRR does not show the total", () => {
  const dom = makeResultCardDom();
  dom.cell.querySelector = () => null;
  const message = {
    flags: {"sephrals-roll-requests": {request: {
      entries: [{id: "entry-1"}],
      results: {"entry-1": {total: 18, ra: 8, rb: 6, critical: true}},
    }}},
  };
  assert.equal(decorateSephralsRollRequestsResultDetails(message, dom.root, {
    gameRef: {user: {isGM: false}},
    documentRef: dom.documentRef,
  }), 0);
  assert.equal(dom.outcome.children.length, 0);
});

test("resolves linked actors and unlinked token actors if only the world collections are available", () => {
  const analyst = {id: "analyst-id", system: {perfil: "analista"}};
  const vigilante = {system: {perfil: "vigilante"}};
  const token = {documentName: "Token", actor: vigilante};
  const gameRef = {
    actors: {get: id => id === "analyst-id" ? analyst : null},
    scenes: {
      get: id => id === "scene-id"
        ? {tokens: {get: tokenId => tokenId === "token-id" ? token : null}}
        : null,
    },
  };

  assert.equal(resolveProfileDocument("Actor.analyst-id", {gameRef, fromUuidSync: null}), analyst);
  assert.equal(
    resolveProfileDocument("Scene.scene-id.Token.token-id", {gameRef, fromUuidSync: null}),
    token,
  );
});

test("Vigília palette clears per-profile markers without relying on the world mode", () => {
  const rows = [
    {dataset: {entryId: "exec", perfil: "executor"}},
    {dataset: {entryId: "analyst", perfil: "analista"}},
    {dataset: {entryId: "vigilante", perfil: "vigilante"}},
  ];
  const root = {
    classList: {contains: name => ["chat-message", "srr-message"].includes(name)},
    querySelectorAll: selector => selector === ".srr-entry[data-entry-id]" ? rows : [],
  };
  const message = {flags: {"sephrals-roll-requests": {request: {
    entries: [
      {id: "exec", actorUuid: "Actor.executor"},
      {id: "analyst", actorUuid: "Actor.analyst"},
      {id: "vigilante", actorUuid: "Actor.vigilante"},
    ],
  }}}};
  const documentRef = {body: {classList: {contains: name => name === "op2-vigilia"}, dataset: {op2Modo: "moderno"}}};
  const gameRef = {settings: {get: (_systemId, key) => {
    if (key === "modo") return "moderno";
    if (key === "op2ColorPalette") return "vigilia";
    return true;
  }}};

  assert.equal(resolveOp2Mode(gameRef, documentRef), "vigilia");
  assert.equal(decorateSephralsRollRequestsProfiles(message, root, {
    gameRef, documentRef,
    resolveUuid: () => { throw new Error("Vigília must not resolve profile colors"); },
  }), 0);
  assert.deepEqual(rows.map(row => row.dataset.perfil), [undefined, undefined, undefined]);
});

test("applies OP2 ghost-button styles to choice and utility buttons, not primary Roll buttons", () => {
  const buttons = Array.from({length: 4}, () => {
    const names = new Set();
    return {
      classList: {
        add: (...values) => values.forEach(value => names.add(value)),
      },
      hasClass: name => names.has(name),
    };
  });
  const card = {
    querySelectorAll: selector => selector === [
      ".srr-choice-row .srr-roll",
      ".srr-rest",
      ".srr-dmg-apply",
      ".srr-dmg-undo",
    ].join(", ") ? buttons : [],
  };

  assert.equal(decorateSephralsRollRequestsButtons(card), 4);
  for (const button of buttons) {
    assert.equal(button.hasClass("op2-botao"), true);
    assert.equal(button.hasClass("op2-botao--pequeno"), true);
    assert.equal(button.hasClass("pt-srr-op2-ghost-button"), true);
  }
});

test("colors each result row from its actor profile, including unlinked tokens", () => {
  const rows = [
    { dataset: { entryId: "exec" } },
    { dataset: { entryId: "analyst" } },
    { dataset: { entryId: "vigilante" } },
    { dataset: { entryId: "npc" } },
  ];
  const card = {
    querySelectorAll: (selector) => selector === ".srr-entry[data-entry-id]" ? rows : [],
  };
  const root = {
    classList: { contains: (name) => ["chat-message", "srr-message"].includes(name) },
    querySelector: (selector) => selector === ".srr-card" ? card : null,
    querySelectorAll: (selector) => card.querySelectorAll(selector),
  };
  const actors = {
    "Actor.exec": { documentName: "Actor", system: { perfil: "executor" } },
    "Actor.analyst": { documentName: "Actor", system: { perfil: "analista" } },
    "Actor.vigilante": { documentName: "Actor", system: { perfil: "vigilante" } },
    "Scene.scene.Token.unlinked": {
      documentName: "Token",
      actor: { system: { perfil: "analista" } },
    },
    "Actor.npc": { documentName: "Actor", system: {} },
  };
  const request = {
    entries: [
      { id: "exec", actorUuid: "Actor.exec", tokenUuid: null },
      { id: "analyst", actorUuid: "Actor.analyst", tokenUuid: null },
      { id: "vigilante", actorUuid: "Actor.vigilante", tokenUuid: null },
      { id: "npc", actorUuid: "Actor.npc", tokenUuid: null },
    ],
  };
  // Replace the second entry with an unlinked token. The token's actor profile wins.
  request.entries[1] = {
    id: "analyst",
    actorUuid: "Actor.exec",
    tokenUuid: "Scene.scene.Token.unlinked",
  };
  const message = { flags: { "sephrals-roll-requests": { request } } };

  assert.equal(decorateSephralsRollRequestsProfiles(message, root, {
    resolveUuid: (uuid) => actors[uuid] ?? null,
  }), 3);
  assert.equal(rows[0].dataset.perfil, "executor");
  assert.equal(rows[1].dataset.perfil, "analista");
  assert.equal(rows[2].dataset.perfil, "vigilante");
  assert.equal(rows[3].dataset.perfil, undefined);
});

test("colors Request Rolls character tiles from the actor or unlinked token profile", () => {
  const tiles = [
    { input: { value: "Actor.executor" }, dataset: {} },
    { input: { value: "Scene.scene.Token.vigilante" }, dataset: {} },
    { input: { value: "Actor.no-profile" }, dataset: {} },
  ];
  const root = {
    querySelectorAll: (selector) => selector === ".srr-tile" ? tiles : [],
  };
  for (const tile of tiles) {
    tile.querySelector = (selector) => selector === 'input[name="actor"]' ? tile.input : null;
  }
  const docs = {
    "Actor.executor": { documentName: "Actor", system: { perfil: "executor" } },
    "Scene.scene.Token.vigilante": {
      documentName: "Token",
      actor: { system: { perfil: "vigilante" } },
    },
    "Actor.no-profile": { documentName: "Actor", system: {} },
  };

  assert.equal(decorateSephralsRollRequestsWindow({id: "srr-request"}, root, {
    resolveUuid: (uuid) => docs[uuid] ?? null,
  }), 2);
  assert.equal(tiles[0].dataset.perfil, "executor");
  assert.equal(tiles[1].dataset.perfil, "vigilante");
  assert.equal(tiles[2].dataset.perfil, undefined);
});

test("applies OP2 profile colors only in Moderno mode", () => {
  for (const profile of ["executor", "analista", "vigilante"]) {
    assert.ok(SEPHRALS_ROLL_REQUESTS_THEME_CSS.includes(
      `body.pt-srr-op2-mode-moderno .srr-entry[data-perfil="${profile}"]`,
    ));
    assert.ok(SEPHRALS_ROLL_REQUESTS_THEME_CSS.includes(
      `body.pt-srr-op2-mode-moderno .srr-tile[data-perfil="${profile}"]`,
    ));
  }
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /body\.pt-srr-op2-mode-moderno \.srr-card \.srr-entry\[data-perfil\] \{\s*border-left-color: var\(--pt-srr-profile-line\)/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /--pt-srr-profile-fill: var\(--op2-perfil-analista\)/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /--pt-srr-profile-line: var\(--op2-perfil-analista-claro\)/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /--pt-srr-profile-fill: var\(--op2-perfil-vigilante\)/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /--pt-srr-profile-fill: var\(--op2-perfil-executor\)/);
  assert.ok(SEPHRALS_ROLL_REQUESTS_THEME_CSS.includes(
    "body.pt-srr-op2-mode-vigilia .srr-card .srr-entry.is-success,"
  ));
  assert.ok(SEPHRALS_ROLL_REQUESTS_THEME_CSS.includes(
    "body.pt-srr-op2-mode-vigilia .srr-card .srr-entry.is-rolled {"
  ));
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /\.srr-card \.pt-srr-op2-result-details \{[\s\S]*?flex-wrap: nowrap;[\s\S]*?width: calc\(100% - 2\.2rem\)/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /\.srr-card \.pt-srr-op2-outcome \{[\s\S]*?min-height: 1\.18rem;[\s\S]*?padding: 0\.015rem 0\.26rem;[\s\S]*?border: 1px solid currentColor;[\s\S]*?background: transparent/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /body\.pt-srr-op2-mode-moderno \.srr-card \.srr-entry\[data-perfil\] \.pt-srr-op2-outcome \{[\s\S]*?border-color: var\(--pt-srr-profile-line\);[\s\S]*?background: transparent;[\s\S]*?color: var\(--pt-srr-profile-line\)/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /body\.pt-srr-op2-mode-vigilia \.srr-card \.pt-srr-op2-outcome \{[\s\S]*?border-color: var\(--srr-accent\);[\s\S]*?background: transparent;[\s\S]*?color: var\(--srr-accent\)/);
  assert.ok(SEPHRALS_ROLL_REQUESTS_THEME_CSS.includes(
    "border-left-color: var(--op2-linha-forte);"
  ));
  assert.doesNotMatch(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /body\.pt-srr-op2-mode-vigilia \.srr-entry\[data-perfil=/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /body\.pt-srr-op2-mode-moderno \.srr-card \.srr-entry\[data-perfil\] \.srr-roll \{[\s\S]*?background: var\(--pt-srr-profile-fill\)/);
  assert.ok(SEPHRALS_ROLL_REQUESTS_THEME_CSS.includes(
    "body.pt-srr-op2-mode-moderno .srr-card .srr-entry[data-perfil] .srr-fail,"
  ));
  assert.ok(SEPHRALS_ROLL_REQUESTS_THEME_CSS.includes(
    "body.pt-srr-op2-mode-moderno .srr-card .srr-entry[data-perfil] .pt-srr-op2-outcome--disaster {"
  ));
  assert.doesNotMatch(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /(?<!pt-srr-op2-mode-moderno )\.srr-card \.srr-entry\[data-perfil\] \.srr-roll/);
  assert.doesNotMatch(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /(?<!pt-srr-op2-mode-moderno )\.srr-app \.srr-tile\[data-perfil\]/);
});

test("themes the Request Rolls window like the OP2 Investigation panel in both modes", () => {
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /body\.pt-srr-op2-mode-moderno \.srr-app \.srr-body \{[\s\S]*?--srr-paper: #0d0908;[\s\S]*?--srr-card: #16100e;[\s\S]*?--srr-field: #1e1614/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /body\.pt-srr-op2-mode-moderno \.srr-app \.window-header \{\s*background: var\(--srr-window-header\)/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /--srr-window-header: #1e1614/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /body\.pt-srr-op2-mode-moderno \.srr-app \.srr-rq \{\s*--srr-line-strong: rgb\(242 237 230 \/ 0\.26\)/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /body\.pt-srr-op2-mode-vigilia \.srr-app \.srr-body \{[\s\S]*?--srr-paper: #0e1315;[\s\S]*?--srr-card: #141b1d;[\s\S]*?--srr-field: #1c2427/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /--srr-window-header: #1c2427/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /body\.pt-srr-op2-mode-vigilia \.srr-app \.srr-rq \{\s*--srr-line-strong: rgb\(212 208 195 \/ 0\.3\)/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /body\.pt-srr-op2-mode-vigilia \.srr-app \.window-header \{\s*background: var\(--srr-window-header\)/);

  // Foundry light theme follows the OP2 Investigation panel surface tokens.
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /:root\[data-theme="light"\] body\.pt-srr-op2-mode-moderno \.srr-app \.srr-body,[\s\S]*?\{[\s\S]*?--srr-paper: #ece7df;[\s\S]*?--srr-card: #f4f0e9;[\s\S]*?--srr-field: #fbf8f3/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /:root\[data-theme="light"\] body\.pt-srr-op2-mode-moderno \.srr-app \.srr-rq \{\s*--srr-line-strong: rgb\(26 21 18 \/ 0\.26\)/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /:root\[data-theme="light"\] body\.pt-srr-op2-mode-vigilia \.srr-app \.srr-body \{[\s\S]*?--srr-paper: #dde4e8;[\s\S]*?--srr-card: #e7ecef;[\s\S]*?--srr-field: #f2f5f7/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /:root\[data-theme="light"\] body\.pt-srr-op2-mode-moderno \.srr-app \.window-content,[\s\S]*?background: #ece7df/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /:root\[data-theme="light"\] body\.pt-srr-op2-mode-vigilia \.srr-app \.window-content,[\s\S]*?background: #dde4e8/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /:root\[data-theme="light"\] body\.pt-srr-op2-mode-moderno \.srr-app \.window-header \.window-title,[\s\S]*?color: var\(--srr-ink\)/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /:root\[data-theme="light"\] body\.pt-srr-op2-mode-vigilia \.srr-app \.window-header \.window-title,[\s\S]*?color: var\(--srr-ink\)/);

  // Group identity is semantic: the OP2 adapter only exposes attributes
  // and skills, so heading colors must not depend on nth-child positions.
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /\.srr-rollgroup\[data-group="attribute"\] h3 > i \{\s*color: var\(--srr-category-attribute\)/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /\.srr-rollgroup\[data-group="skill"\] h3 > i \{\s*color: var\(--srr-category-skill\)/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /\.srr-rollgroup\[data-group="formula"\] h3 > i \{\s*color: var\(--srr-category-formula\)/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /\.srr-rollgroup\[data-group="skill"\] h3 > span \{\s*color: var\(--srr-ink\)/);
  assert.doesNotMatch(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /srr-rollgroup:nth-child\(/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /body\.pt-srr-op2-mode-moderno \.srr-card-head > i,\s*body\.pt-srr-op2-mode-moderno \.srr-rollgroup h3 > i \{\s*color: var\(--srr-accent\)/);
});

test("uses the same RA/RB label and value contrast as native OP2 readings", () => {
  assert.ok(SEPHRALS_ROLL_REQUESTS_THEME_CSS.includes(
    ".srr-card .pt-srr-op2-result-details dt {"
  ));
  assert.ok(SEPHRALS_ROLL_REQUESTS_THEME_CSS.includes(
    "color: var(--op2-texto-fraco);"
  ));
  assert.ok(SEPHRALS_ROLL_REQUESTS_THEME_CSS.includes(
    ".srr-card .pt-srr-op2-result-details dd {"
  ));
  assert.ok(SEPHRALS_ROLL_REQUESTS_THEME_CSS.includes(
    "color: var(--op2-texto);"
  ));
  assert.ok(SEPHRALS_ROLL_REQUESTS_THEME_CSS.includes(
    "font-family: var(--op2-fonte-mono);"
  ));
  assert.doesNotMatch(
    SEPHRALS_ROLL_REQUESTS_THEME_CSS,
    /\.srr-card \.pt-srr-op2-result-details \{[\s\S]*?color: var\(--srr-muted\)/,
  );
});

test("uses the native OP2 base, hover and pressed states for chat buttons", () => {
  assert.ok(SEPHRALS_ROLL_REQUESTS_THEME_CSS.includes(
    ".chat-message.op2 button.op2-botao,"
  ));
  assert.ok(SEPHRALS_ROLL_REQUESTS_THEME_CSS.includes(
    ".chat-message.op2.srr-message .srr-card button.pt-srr-op2-ghost-button {"
  ));
  assert.ok(SEPHRALS_ROLL_REQUESTS_THEME_CSS.includes("border: 1px solid var(--op2-linha-forte);"));
  assert.ok(SEPHRALS_ROLL_REQUESTS_THEME_CSS.includes("background: var(--op2-superficie-alta);"));
  assert.ok(SEPHRALS_ROLL_REQUESTS_THEME_CSS.includes("text-transform: uppercase;"));

  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /button\.op2-botao:hover:not\(:disabled\)[\s\S]*?border-color: var\(--op2-vermelho\);[\s\S]*?color: var\(--op2-vermelho-claro\)/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /button\.op2-botao:active:not\(:disabled\)[\s\S]*?background: var\(--op2-superficie-alta\);[\s\S]*?color: var\(--op2-vermelho-claro\)/);
  assert.doesNotMatch(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /pt-srr-op2-ghost-button:active:not\(:disabled\)[\s\S]*?color-mix/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /button\.op2-botao:focus-visible[\s\S]*?outline: 2px solid var\(--op2-vermelho-claro\)/);
});

test("matches the native OP2 card's left rail", () => {
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /\.chat-message\.op2\.srr-message \.srr-card \{[\s\S]*?border-left: 3px solid var\(--op2-linha-forte\)/);
});

test("reuses the native OP2 chat envelope tokens for Moderno cards", () => {
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /\.chat-message\.op2\.srr-message \.srr-card \{[\s\S]*?--srr-paper: var\(--op2-superficie\);[\s\S]*?--srr-ink: var\(--op2-texto\);[\s\S]*?--srr-muted: var\(--op2-texto-fraco\);/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /--srr-accent: var\(--op2-acento\)/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /--srr-on-accent: var\(--op2-sobre-acento\)/);
  assert.doesNotMatch(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /body\.pt-srr-op2-mode-moderno \.chat-message\.srr-message \{\s*background:/);
  assert.doesNotMatch(
    SEPHRALS_ROLL_REQUESTS_THEME_CSS,
    /\.chat-message\.srr-message \.srr-card-head strong\s*\{/,
    "the Roll Requests theme must not override the native OP2 title tag",
  );
  assert.doesNotMatch(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /--srr-ribbon(?:-text)?/);
});

test("leaves the Vigília title ribbon entirely to the native OP2 .op2-tag rules", () => {
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /body\.pt-srr-op2-mode-vigilia \.srr-card/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /--srr-paper: #0e1315/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /\.chat-message\.op2\.srr-message \.srr-card \{[\s\S]*?--srr-paper: var\(--op2-superficie\)/);
  assert.doesNotMatch(
    SEPHRALS_ROLL_REQUESTS_THEME_CSS,
    /\.chat-message\.srr-message \.srr-card-head strong\s*\{/,
    "Vigília's Celtic ribbon must come from the OP2 system stylesheet, not a copied SRR rule",
  );
  assert.doesNotMatch(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /data:image\/svg\+xml/);
  assert.doesNotMatch(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /--srr-ribbon(?:-text)?/);
  assert.match(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /--srr-accent: #2f5866/);
  assert.doesNotMatch(SEPHRALS_ROLL_REQUESTS_THEME_CSS, /\.chat-message\s*\{/);
});
