import test from "node:test";
import assert from "node:assert/strict";
import {
  applyUnifiedChatAesthetics,
  decorateUnifiedChatMessage,
  getChatMessageElement,
  OWNED_MESSAGE_MARKER,
  registerUnifiedChatAesthetics,
} from "../scripts/tweaks/unified-chat-aesthetics.mjs";

const SYSTEM_ID = "ordem-paranormal-2e";

function makeMessage({classes = ["chat-message"], nativeCard = false} = {}) {
  const classNames = new Set(classes);
  const message = {
    dataset: {},
    classList: {
      contains: name => classNames.has(name),
      add: (...names) => names.forEach(name => classNames.add(name)),
      remove: (...names) => names.forEach(name => classNames.delete(name)),
    },
    querySelector: selector => selector === ".op2-card" && nativeCard ? {} : null,
    closest: selector => selector === ".chat-message" ? message : null,
    hasClass: name => classNames.has(name),
  };
  return message;
}

test("applies the native OP2 envelope class to every rendered chat message", () => {
  const message = makeMessage();
  assert.equal(decorateUnifiedChatMessage(message, {enabled: true}), true);
  assert.equal(message.hasClass("op2"), true);
  assert.equal(message.dataset[OWNED_MESSAGE_MARKER], "true");

  // Rendering the same message again is idempotent.
  assert.equal(decorateUnifiedChatMessage(message, {enabled: true}), false);
  assert.equal(message.hasClass("op2"), true);
});

test("supports render hooks that provide a child element instead of the chat li", () => {
  const message = makeMessage();
  const child = {closest: selector => selector === ".chat-message" ? message : null};

  assert.equal(getChatMessageElement(child), message);
  assert.equal(decorateUnifiedChatMessage(child, {enabled: true}), true);
  assert.equal(message.hasClass("op2"), true);
});

test("disabling the setting removes only the class owned by this feature", () => {
  const message = makeMessage();
  decorateUnifiedChatMessage(message, {enabled: true});

  assert.equal(decorateUnifiedChatMessage(message, {enabled: false}), true);
  assert.equal(message.hasClass("op2"), false);
  assert.equal(message.dataset[OWNED_MESSAGE_MARKER], undefined);
});

test("preserves native OP2 cards and Sephral cards when the setting is disabled", () => {
  const native = makeMessage({classes: ["chat-message", "op2"], nativeCard: true});
  const sephrals = makeMessage({classes: ["chat-message", "srr-message", "op2"]});

  assert.equal(decorateUnifiedChatMessage(native, {enabled: true}), false);
  assert.equal(decorateUnifiedChatMessage(native, {enabled: false}), false);
  assert.equal(native.hasClass("op2"), true);

  assert.equal(decorateUnifiedChatMessage(sephrals, {enabled: true}), false);
  assert.equal(decorateUnifiedChatMessage(sephrals, {enabled: false}), false);
  assert.equal(sephrals.hasClass("op2"), true);
});

test("removes the owned marker but preserves OP2 styling if a native OP2 card is added later", () => {
  const message = makeMessage();
  decorateUnifiedChatMessage(message, {enabled: true});
  message.querySelector = selector => selector === ".op2-card" ? {} : null;

  assert.equal(decorateUnifiedChatMessage(message, {enabled: false}), true);
  assert.equal(message.hasClass("op2"), true);
  assert.equal(message.dataset[OWNED_MESSAGE_MARKER], undefined);
});

test("applies the setting to messages already present in the chat log", () => {
  const messages = [makeMessage(), makeMessage(), makeMessage({classes: ["chat-message", "op2"]})];
  const documentRef = {querySelectorAll: selector => selector === ".chat-message" ? messages : []};

  assert.equal(applyUnifiedChatAesthetics(documentRef, {enabled: true}), 2);
  assert.equal(messages.every(message => message.hasClass("op2")), true);

  assert.equal(applyUnifiedChatAesthetics(documentRef, {enabled: false}), 2);
  assert.equal(messages[0].hasClass("op2"), false);
  assert.equal(messages[1].hasClass("op2"), false);
  assert.equal(messages[2].hasClass("op2"), true, "native OP2 marker is not removed");
});

test("registers the render and setting-change hooks and updates existing/future messages", () => {
  let enabled = true;
  const messages = [makeMessage()];
  const documentRef = {querySelectorAll: () => messages};
  const listeners = new Map();
  const hooks = {on: (name, callback) => listeners.set(name, callback)};
  const gameRef = {system: {id: SYSTEM_ID}};

  assert.equal(registerUnifiedChatAesthetics({
    gameRef, documentRef, hooks, isEnabled: () => enabled,
  }), true);
  assert.equal(messages[0].hasClass("op2"), true);
  assert.equal(typeof listeners.get("renderChatMessageHTML"), "function");
  assert.equal(typeof listeners.get("paranormalTweaksFeatureSettingChanged"), "function");

  const futureMessage = makeMessage();
  listeners.get("renderChatMessageHTML")({}, futureMessage);
  assert.equal(futureMessage.hasClass("op2"), true);
  messages.push(futureMessage);

  enabled = false;
  listeners.get("paranormalTweaksFeatureSettingChanged")("anotherFeature", false);
  assert.equal(messages[0].hasClass("op2"), true);

  listeners.get("paranormalTweaksFeatureSettingChanged")("unifiedChatAesthetics", false);
  assert.equal(messages[0].hasClass("op2"), false);
  assert.equal(futureMessage.hasClass("op2"), false);

  const afterDisable = makeMessage();
  listeners.get("renderChatMessageHTML")({}, afterDisable);
  assert.equal(afterDisable.hasClass("op2"), false);
});

test("does not register outside the OP2 system or without a hook API", () => {
  const hooks = {on() { throw new Error("must not register for another system"); }};
  assert.equal(registerUnifiedChatAesthetics({
    gameRef: {system: {id: "other-system"}},
    hooks,
    documentRef: {querySelectorAll: () => []},
  }), false);
  assert.equal(registerUnifiedChatAesthetics({
    gameRef: {system: {id: SYSTEM_ID}},
    hooks: {},
    documentRef: {querySelectorAll: () => []},
  }), false);
});

test("keeps the standard message untouched while the feature is disabled", () => {
  const message = makeMessage();
  assert.equal(decorateUnifiedChatMessage(message, {enabled: false}), false);
  assert.equal(message.hasClass("op2"), false);
  assert.equal(message.dataset[OWNED_MESSAGE_MARKER], undefined);
});
