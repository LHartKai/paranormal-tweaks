import test from "node:test";
import assert from "node:assert/strict";
import {
  POSITION_FLAG,
  MODULE_ID,
  ROLL_REQUESTS_ID,
  SYSTEM_ID,
  applySephralsRollRequestsChatOrder,
  clearCompletedRequestPosition,
  isSephralsRequestComplete,
  persistCompletedRequestPosition,
  positionFromMessage,
  registerSephralsRollRequestsChatOrder,
} from "../scripts/tweaks/sephrals-roll-requests-chat-order.mjs";

function makeElement(messageId, parent) {
  return {
    dataset: {messageId},
    parentElement: parent,
    classList: {contains: name => name === "chat-message"},
    get nextSibling() {
      const index = parent.children.indexOf(this);
      return parent.children[index + 1] ?? null;
    },
  };
}

function makeParent() {
  return {
    children: [],
    appendChild(element) {
      const old = this.children.indexOf(element);
      if (old >= 0) this.children.splice(old, 1);
      this.children.push(element);
      element.parentElement = this;
      return element;
    },
    insertBefore(element, reference) {
      const old = this.children.indexOf(element);
      if (old >= 0) this.children.splice(old, 1);
      const index = reference ? this.children.indexOf(reference) : -1;
      if (index < 0) this.children.push(element);
      else this.children.splice(index, 0, element);
      element.parentElement = this;
      return element;
    },
    querySelectorAll() { return this.children; },
  };
}

function makeMessage(id, request = null, position = null) {
  const flags = {};
  if (request) flags[ROLL_REQUESTS_ID] = {request};
  if (position) flags[MODULE_ID] = {[POSITION_FLAG]: position};
  return {
    id,
    flags,
    updateCalls: [],
    update(patch) {
      this.updateCalls.push(patch);
      for (const [path, value] of Object.entries(patch)) {
        if (path === "flags." + MODULE_ID + "." + POSITION_FLAG) {
          this.flags[MODULE_ID] ??= {};
          this.flags[MODULE_ID][POSITION_FLAG] = value;
        } else if (path === "flags." + MODULE_ID + ".-=" + POSITION_FLAG) {
          delete this.flags[MODULE_ID]?.[POSITION_FLAG];
        }
      }
      return Promise.resolve(this);
    },
  };
}

function makeRequest(entries, results = {}) {
  return {entries: entries.map(id => ({id})), results};
}

test("detects pending and completed requests from the stored entry results", () => {
  assert.equal(isSephralsRequestComplete(makeRequest(["a", "b"], {a: {total: 1}})), false);
  assert.equal(isSephralsRequestComplete(makeRequest(["a", "b"], {a: {}, b: {}})), true);
  assert.equal(isSephralsRequestComplete(makeRequest([])), false);
});

test("moves pending request cards after every newer chat message", () => {
  const parent = makeParent();
  const card = makeMessage("request", makeRequest(["a", "b"], {a: {total: 8}}));
  const oldMessage = makeMessage("old");
  const newMessage = makeMessage("new");
  const nodes = [
    makeElement("request", parent),
    makeElement("old", parent),
    makeElement("new", parent),
  ];
  nodes.forEach(node => parent.appendChild(node));
  const messages = [card, oldMessage, newMessage];
  const documentRef = {querySelectorAll: () => nodes};
  const gameRef = {messages: {
    contents: messages,
    get: id => messages.find(message => message.id === id),
  }};

  assert.equal(applySephralsRollRequestsChatOrder({gameRef, documentRef}), 1);
  assert.deepEqual(parent.children.map(node => node.dataset.messageId), ["old", "new", "request"]);
  assert.equal(applySephralsRollRequestsChatOrder({gameRef, documentRef}), 0);
});

test("restores a completed request after its final-roll anchor but before later messages", () => {
  const parent = makeParent();
  const card = makeMessage("request", makeRequest(["a"], {a: {total: 11}}), {
    completed: true, afterMessageId: "last-roll", promotedAt: 500,
  });
  const first = makeMessage("first");
  const lastRoll = makeMessage("last-roll");
  const later = makeMessage("later");
  const nodes = ["first", "request", "last-roll", "later"].map(id => makeElement(id, parent));
  nodes.forEach(node => parent.appendChild(node));
  const messages = [card, first, lastRoll, later];
  const documentRef = {querySelectorAll: () => nodes};
  const gameRef = {messages: {
    contents: messages,
    get: id => messages.find(message => message.id === id),
  }};

  applySephralsRollRequestsChatOrder({gameRef, documentRef});
  assert.deepEqual(parent.children.map(node => node.dataset.messageId), ["first", "last-roll", "request", "later"]);
});

test("moves pending cards after completed cards while preserving order among pending requests", () => {
  const parent = makeParent();
  const completed = makeMessage("completed", makeRequest(["a"], {a: {total: 9}}), {
    completed: true, afterMessageId: "roll", promotedAt: 10,
  });
  const pendingA = makeMessage("pending-a", makeRequest(["a", "b"], {a: {total: 5}}));
  const pendingB = makeMessage("pending-b", makeRequest(["a", "b"], {}));
  const roll = makeMessage("roll");
  const other = makeMessage("other");
  const ids = ["completed", "pending-a", "roll", "other", "pending-b"];
  const nodes = ids.map(id => makeElement(id, parent));
  nodes.forEach(node => parent.appendChild(node));
  const messages = [completed, pendingA, roll, other, pendingB];
  const documentRef = {querySelectorAll: () => nodes};
  const gameRef = {messages: {
    contents: messages,
    get: id => messages.find(message => message.id === id),
  }};

  applySephralsRollRequestsChatOrder({gameRef, documentRef});
  assert.deepEqual(parent.children.map(node => node.dataset.messageId), [
    "roll", "completed", "other", "pending-a", "pending-b",
  ]);
});

test("persists the final position after the latest non-request message only once", () => {
  const request = makeMessage("request", makeRequest(["a"], {a: {total: 12}}));
  const roll = makeMessage("roll");
  const later = makeMessage("later");
  const gameRef = {
    user: {isGM: true, isActiveGM: true},
    messages: {contents: [request, roll, later]},
  };

  assert.equal(persistCompletedRequestPosition(request, {gameRef, now: () => 1234}), true);
  const position = positionFromMessage(request);
  assert.deepEqual(position, {completed: true, afterMessageId: "later", promotedAt: 1234});
  assert.equal(request.updateCalls.length, 1);
  assert.equal(persistCompletedRequestPosition(request, {gameRef}), false);
  assert.equal(request.updateCalls.length, 1);
});

test("clears the one-time completed marker when a GM resets the request", () => {
  const request = makeMessage("request", makeRequest(["a", "b"], {a: {total: 12}, b: {total: 9}}), {
    completed: true, afterMessageId: "roll", promotedAt: 1234,
  });
  delete request.flags[ROLL_REQUESTS_ID].request.results.b;
  const gameRef = {user: {isGM: true, isActiveGM: true}};

  assert.equal(clearCompletedRequestPosition(request, {gameRef}), true);
  assert.equal(positionFromMessage(request), null);
});

test("registers the ordering hooks only for OP2 with active Roll Requests", () => {
  const listeners = new Map();
  const hooks = {on: (name, callback) => listeners.set(name, callback)};
  const messages = [];
  const gameRef = {
    system: {id: SYSTEM_ID},
    user: {isGM: true, isActiveGM: true},
    modules: {get: id => id === ROLL_REQUESTS_ID ? {active: true} : null},
    messages: {contents: messages, get: id => messages.find(message => message.id === id)},
  };
  const documentRef = {querySelectorAll: () => []};
  assert.equal(registerSephralsRollRequestsChatOrder({
    gameRef, documentRef, hooks, requestFrame: null, enqueue: () => {},
  }), true);
  for (const name of [
    "createChatMessage",
    "renderChatLog",
    "renderChatMessageHTML",
    "updateChatMessage",
    ROLL_REQUESTS_ID + ".completed",
  ]) assert.equal(typeof listeners.get(name), "function");

  assert.equal(registerSephralsRollRequestsChatOrder({
    gameRef: {system: {id: "other"}, modules: {get: () => ({active: true})}},
    hooks,
  }), false);
});
