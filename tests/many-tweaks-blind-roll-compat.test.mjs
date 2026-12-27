import test from "node:test";
import assert from "node:assert/strict";

import {
  isManyTweaksPrivateMessagesEnabled,
  isParanormalTweaksBlindFallTableMessage,
  registerManyTweaksBlindRollPlaceholderCompatibility,
} from "../scripts/tweaks/many-tweaks-blind-roll-compat.mjs";

const moduleFlags = {
  "paranormal-tweaks": {
    blindFallTableGhostDice: true,
  },
};

function makeGame({
  manyTweaksActive = true,
  privateMessagesEnabled = true,
  isGM = false,
} = {}) {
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

function makeChatMessageClass() {
  return class ChatMessage {
    constructor({ blind = true, flags = moduleFlags, whisper = ["gm-1"] } = {}) {
      this.blind = blind;
      this.flags = flags;
      this.whisper = whisper;
      this._source = { blind, flags, whisper };
    }

    get isAuthor() {
      return false;
    }

    get isContentVisible() {
      return true;
    }
  };
}

test("detects only Blind Rolls carrying the Paranormal Tweaks fall-table marker", () => {
  assert.equal(isParanormalTweaksBlindFallTableMessage({
    blind: true,
    flags: moduleFlags,
  }), true);
  assert.equal(isParanormalTweaksBlindFallTableMessage({
    blind: false,
    _source: { blind: true, flags: moduleFlags },
  }), false);
  assert.equal(isParanormalTweaksBlindFallTableMessage({
    blind: true,
    flags: { "paranormal-tweaks": {} },
  }), false);
  assert.equal(isParanormalTweaksBlindFallTableMessage({
    _source: { blind: true, flags: moduleFlags },
  }), true);
});

test("compatibility is enabled only when Many Tweaks and Private Messages are active", () => {
  assert.equal(isManyTweaksPrivateMessagesEnabled(makeGame()), true);
  assert.equal(isManyTweaksPrivateMessagesEnabled(makeGame({ manyTweaksActive: false })), false);
  assert.equal(isManyTweaksPrivateMessagesEnabled(makeGame({ privateMessagesEnabled: false })), false);
});

test("the accessors let only marked Blind Rolls pass as hidden placeholders", () => {
  const game = makeGame();
  const ChatMessage = makeChatMessageClass();

  assert.equal(registerManyTweaksBlindRollPlaceholderCompatibility({
    gameRef: game,
    ChatMessageClass: ChatMessage,
  }), true);

  const marked = new ChatMessage();
  assert.equal(marked.blind, true);
  assert.deepEqual(marked.whisper, ["gm-1"]);
  assert.equal(marked.isAuthor, true, "Many Tweaks must treat the player as involved");
  assert.equal(marked.isContentVisible, false, "Foundry must still hide the actual result content");

  // This is the access decision made by Many Tweaks for a Blind Roll.
  const access = marked.blind
    ? (marked.isAuthor ? "native-placeholder" : "hidden")
    : "content";
  assert.equal(access, "native-placeholder");
});

test("the override follows live Private Messages setting changes without wrapping ChatLog methods", () => {
  let enabled = false;
  const game = makeGame();
  game.settings.get = () => enabled;
  const ChatMessage = makeChatMessageClass();

  assert.equal(registerManyTweaksBlindRollPlaceholderCompatibility({
    gameRef: game,
    ChatMessageClass: ChatMessage,
  }), true);

  const marked = new ChatMessage();
  assert.equal(marked.isAuthor, false);
  assert.equal(marked.isContentVisible, true);

  enabled = true;
  assert.equal(marked.isAuthor, true);
  assert.equal(marked.isContentVisible, false);

  enabled = false;
  assert.equal(marked.isAuthor, false);
  assert.equal(marked.isContentVisible, true);
});

test("does not change unrelated Blind Rolls or non-Blind Paranormal Tweaks messages", () => {
  const game = makeGame();
  const ChatMessage = makeChatMessageClass();
  registerManyTweaksBlindRollPlaceholderCompatibility({
    gameRef: game,
    ChatMessageClass: ChatMessage,
  });

  const unrelated = new ChatMessage({
    flags: { "paranormal-tweaks": { unrelatedFeature: true } },
  });
  const nonBlind = new ChatMessage({ blind: false });

  assert.equal(unrelated.isAuthor, false);
  assert.equal(unrelated.isContentVisible, true);
  assert.equal(nonBlind.isAuthor, false);
  assert.equal(nonBlind.isContentVisible, true);
});

test("does not alter GM visibility", () => {
  const game = makeGame({ isGM: true });
  const ChatMessage = makeChatMessageClass();
  registerManyTweaksBlindRollPlaceholderCompatibility({
    gameRef: game,
    ChatMessageClass: ChatMessage,
  });

  const message = new ChatMessage();
  assert.equal(message.isAuthor, false);
  assert.equal(message.isContentVisible, true);
});

test("does not install the compatibility when Many Tweaks is inactive", () => {
  const game = makeGame({ manyTweaksActive: false });
  const ChatMessage = makeChatMessageClass();
  assert.equal(registerManyTweaksBlindRollPlaceholderCompatibility({
    gameRef: game,
    ChatMessageClass: ChatMessage,
  }), false);

  const message = new ChatMessage();
  assert.equal(message.isAuthor, false);
  assert.equal(message.isContentVisible, true);
});
