import test from "node:test";
import assert from "node:assert/strict";

import {
  isManyTweaksPrivateMessagesEnabled,
  isParanormalTweaksBlindFallTableMessage,
  registerManyTweaksBlindRollPlaceholderCompatibility,
  withManyTweaksBlindPlaceholder,
} from "../scripts/tweaks/many-tweaks-blind-roll-compat.mjs";

const moduleFlags = {
  "paranormal-tweaks": {
    blindFallTableGhostDice: true,
  },
};

function makeGame({ manyTweaksActive = true, privateMessagesEnabled = true, isGM = false } = {}) {
  return {
    system: { id: "ordem-paranormal-2e" },
    user: { id: "player-1", isGM },
    modules: {
      get(id) {
        return id === "many-tweaks" ? { active: manyTweaksActive } : undefined;
      },
    },
    settings: {
      get(moduleId, key) {
        assert.equal(moduleId, "many-tweaks");
        assert.equal(key, "feature-private-messages");
        return privateMessagesEnabled;
      },
    },
  };
}

function makeBlindMessage(overrides = {}) {
  const message = Object.create({
    get isAuthor() {
      return false;
    },
    get isContentVisible() {
      return false;
    },
  });
  Object.assign(message, {
    blind: true,
    whisper: ["gm-1"],
    flags: moduleFlags,
    _source: {
      blind: true,
      flags: moduleFlags,
    },
    ...overrides,
  });
  return message;
}

test("detects only Blind Rolls carrying the Paranormal Tweaks fall-table marker", () => {
  assert.equal(isParanormalTweaksBlindFallTableMessage(makeBlindMessage()), true);
  assert.equal(isParanormalTweaksBlindFallTableMessage(makeBlindMessage({ blind: false })), false);
  assert.equal(isParanormalTweaksBlindFallTableMessage({
    blind: true,
    flags: { "paranormal-tweaks": {} },
  }), false);
  assert.equal(isParanormalTweaksBlindFallTableMessage({
    blind: true,
    _source: { blind: true, flags: moduleFlags },
  }), true);
});

test("compatibility is active only while Many Tweaks and Private Messages are enabled", () => {
  assert.equal(isManyTweaksPrivateMessagesEnabled(makeGame()), true);
  assert.equal(isManyTweaksPrivateMessagesEnabled(makeGame({ manyTweaksActive: false })), false);
  assert.equal(isManyTweaksPrivateMessagesEnabled(makeGame({ privateMessagesEnabled: false })), false);
});

test("marked Blind Rolls pass the Many Tweaks filter as placeholders, never as visible content", async () => {
  const game = makeGame();
  const message = makeBlindMessage();
  let renderState;

  // Simulate Many Tweaks' rule: a blind message is suppressed for a player
  // unless it is considered the current user's message.
  const manyTweaksPostOne = (candidate) => {
    if (candidate.blind && candidate.isAuthor !== true) return "suppressed";
    return {
      isAuthor: candidate.isAuthor,
      isContentVisible: candidate.isContentVisible,
      blind: candidate.blind,
    };
  };

  const result = await withManyTweaksBlindPlaceholder(message, () => {
    renderState = manyTweaksPostOne(message);
    return renderState;
  }, { gameRef: game });

  assert.deepEqual(result, {
    isAuthor: true,
    isContentVisible: false,
    blind: true,
  });
  assert.deepEqual(renderState, result);
  assert.equal(message.blind, true);
  assert.deepEqual(message.whisper, ["gm-1"]);
  assert.deepEqual(message.flags, moduleFlags);
  assert.equal(message.isAuthor, false, "the native author getter must be restored");
  assert.equal(message.isContentVisible, false, "the native hidden-content getter must be restored");
});

test("the original message data is restored after errors and rejected promises", async () => {
  const game = makeGame();
  const message = makeBlindMessage();

  assert.throws(() => withManyTweaksBlindPlaceholder(message, () => {
    assert.equal(message.isAuthor, true);
    assert.equal(message.isContentVisible, false);
    throw new Error("render failed");
  }, { gameRef: game }), /render failed/);
  assert.equal(message.isAuthor, false);
  assert.equal(message.isContentVisible, false);

  await assert.rejects(withManyTweaksBlindPlaceholder(message, async () => {
    assert.equal(message.isAuthor, true);
    assert.equal(message.isContentVisible, false);
    throw new Error("async render failed");
  }, { gameRef: game }), /async render failed/);
  assert.equal(message.isAuthor, false);
  assert.equal(message.isContentVisible, false);
});

test("nested ChatLog rendering keeps the override until the outer render finishes", async () => {
  const game = makeGame();
  const message = makeBlindMessage();
  const states = [];

  await withManyTweaksBlindPlaceholder(message, async () => {
    states.push([message.isAuthor, message.isContentVisible]);
    await withManyTweaksBlindPlaceholder(message, () => {
      states.push([message.isAuthor, message.isContentVisible]);
    }, { gameRef: game });
    states.push([message.isAuthor, message.isContentVisible]);
  }, { gameRef: game });

  assert.deepEqual(states, [
    [true, false],
    [true, false],
    [true, false],
  ]);
  assert.equal(message.isAuthor, undefined);
  assert.equal(message.isContentVisible, undefined);
});

test("does not override author or content visibility for GMs", () => {
  const game = makeGame({ isGM: true });
  const message = makeBlindMessage();
  const result = withManyTweaksBlindPlaceholder(message, () => ({
    isAuthor: message.isAuthor,
    isContentVisible: message.isContentVisible,
  }), { gameRef: game });

  assert.deepEqual(result, {
    isAuthor: false,
    isContentVisible: false,
  });
});

test("does not override other blind rolls or non-blind messages", () => {
  const game = makeGame();
  const unrelatedBlind = makeBlindMessage({
    flags: { "paranormal-tweaks": { otherFeature: true } },
  });
  const nonBlindMarked = makeBlindMessage({ blind: false });

  for (const message of [unrelatedBlind, nonBlindMarked]) {
    const result = withManyTweaksBlindPlaceholder(message, () => ({
      isAuthor: message.isAuthor,
      isContentVisible: message.isContentVisible,
    }), { gameRef: game });
    assert.deepEqual(result, {
      isAuthor: false,
      isContentVisible: false,
    });
  }
});

test("does not override messages while Many Tweaks Private Messages is inactive", () => {
  const game = makeGame({ privateMessagesEnabled: false });
  const message = makeBlindMessage();
  const result = withManyTweaksBlindPlaceholder(message, () => ({
    isAuthor: message.isAuthor,
    isContentVisible: message.isContentVisible,
  }), { gameRef: game });

  assert.deepEqual(result, {
    isAuthor: false,
    isContentVisible: false,
  });
});

test("installs wrappers outside Many Tweaks ChatLog methods on ready", () => {
  const previous = {
    foundry: globalThis.foundry,
    ui: globalThis.ui,
    game: globalThis.game,
  };
  const calls = [];
  class ChatLog {
    static async renderMessage(message) {
      if (message.blind && message.isAuthor !== true) return "suppressed";
      calls.push(["renderMessage", message.isAuthor, message.isContentVisible]);
      return message.isContentVisible ? "actual-card" : "native-placeholder";
    }

    async postOne(message) {
      if (message.blind && message.isAuthor !== true) return "suppressed";
      calls.push(["postOne", message.isAuthor, message.isContentVisible]);
      return this.constructor.renderMessage(message);
    }

    async updateMessage(message) {
      if (message.blind && message.isAuthor !== true) return "suppressed";
      calls.push(["updateMessage", message.isAuthor, message.isContentVisible]);
      return this.constructor.renderMessage(message);
    }
  }

  const game = makeGame();
  globalThis.game = game;
  globalThis.foundry = { applications: { sidebar: { tabs: { ChatLog } } } };
  globalThis.ui = {};

  try {
    assert.equal(registerManyTweaksBlindRollPlaceholderCompatibility(), true);
    const message = makeBlindMessage();
    const chat = new ChatLog();

    assert.equal(await chat.postOne(message), "native-placeholder");
    assert.equal(await chat.updateMessage(message), "native-placeholder");
    assert.equal(await ChatLog.renderMessage(message), "native-placeholder");

    assert.ok(calls.some(([name, isAuthor, isContentVisible]) =>
      name === "postOne" && isAuthor === true && isContentVisible === false
    ));
    assert.ok(calls.some(([name, isAuthor, isContentVisible]) =>
      name === "renderMessage" && isAuthor === true && isContentVisible === false
    ));
    assert.equal(message.isAuthor, false);
    assert.equal(message.isContentVisible, false);
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete globalThis[key];
      else globalThis[key] = value;
    }
  }
});
