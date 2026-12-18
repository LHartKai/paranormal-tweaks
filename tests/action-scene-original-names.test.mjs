import test from "node:test";
import assert from "node:assert/strict";
import {
  ACTION_SCENE_ORIGINAL_NAMES_FEATURE,
  SYSTEM_ID,
  originalActionSceneActorName,
  preserveActionSceneActorName,
  preserveActionSceneTokenName,
  registerActionSceneOriginalNames,
} from "../scripts/tweaks/action-scene-original-names.mjs";

test("restores the model name on actor copies created by an action scene", () => {
  const data = {
    name: "Afogado 2",
    flags: { [SYSTEM_ID]: { copiaDe: "model-1", daCena: "scene-1" } },
    prototypeToken: { name: "Afogado 2", texture: { src: "afogado.webp" } },
  };
  const updates = [];
  const applied = preserveActionSceneActorName(
    { updateSource: (changes) => updates.push(changes) },
    data,
    (id) => (id === "model-1" ? { name: "Afogado" } : null),
  );

  assert.equal(applied, true);
  assert.deepEqual(updates, [{
    name: "Afogado",
    prototypeToken: { name: "Afogado", texture: { src: "afogado.webp" } },
  }]);
});

test("restores both token and synthetic actor names for action-scene tokens", () => {
  const data = {
    name: "Afogado 4",
    actorId: "model-1",
    flags: { [SYSTEM_ID]: { daCena: "scene-1" } },
    delta: { name: "Afogado 4", system: { recursos: { pv: { value: 5 } } } },
  };
  const updates = [];
  const applied = preserveActionSceneTokenName(
    { updateSource: (changes) => updates.push(changes) },
    data,
    (id) => (id === "model-1" ? { name: "Afogado" } : null),
  );

  assert.equal(applied, true);
  assert.deepEqual(updates, [{
    name: "Afogado",
    delta: { name: "Afogado", system: { recursos: { pv: { value: 5 } } } },
  }]);
});

test("does not alter documents that are not marked as action-scene creations", () => {
  const updates = [];
  const document = { updateSource: (changes) => updates.push(changes) };
  const getActor = () => ({ name: "Afogado" });

  assert.equal(originalActionSceneActorName({
    actorId: "model-1",
    flags: { [SYSTEM_ID]: {} },
  }, getActor), null);
  assert.equal(preserveActionSceneActorName(document, {
    name: "Afogado 2",
    flags: {},
  }, getActor), false);
  assert.equal(preserveActionSceneTokenName(document, {
    actorId: "model-1",
    flags: {},
  }, getActor), false);
  assert.deepEqual(updates, []);
});

test("does not alter an action-scene document when its source actor cannot be resolved", () => {
  const updates = [];
  const document = { updateSource: (changes) => updates.push(changes) };
  const data = {
    actorId: "missing",
    flags: { [SYSTEM_ID]: { daCena: "scene-1" } },
  };

  assert.equal(originalActionSceneActorName(data, () => null), null);
  assert.equal(preserveActionSceneTokenName(document, data, () => null), false);
  assert.deepEqual(updates, []);
});

test("the registered hooks honor the modular setting and only run for OP2", () => {
  const previous = {
    Hooks: globalThis.Hooks,
    game: globalThis.game,
  };
  const callbacks = new Map();
  const values = { [ACTION_SCENE_ORIGINAL_NAMES_FEATURE]: true };
  const sourceActors = new Map([["model-1", { id: "model-1", name: "Afogado" }]]);
  const updates = [];

  globalThis.Hooks = {
    on(name, callback) {
      const list = callbacks.get(name) ?? [];
      list.push(callback);
      callbacks.set(name, list);
    },
  };
  globalThis.game = {
    system: { id: SYSTEM_ID },
    settings: { get: (_moduleId, key) => values[key] },
    actors: { get: (id) => sourceActors.get(id) },
  };

  try {
    registerActionSceneOriginalNames();
    assert.equal(callbacks.get("preCreateActor")?.length, 1);
    assert.equal(callbacks.get("preCreateToken")?.length, 1);

    const tokenUpdates = [];
    callbacks.get("preCreateToken")[0](
      { updateSource: (changes) => tokenUpdates.push(changes) },
      {
        name: "Afogado 3",
        actorId: "model-1",
        flags: { [SYSTEM_ID]: { daCena: "scene-1" } },
        delta: { name: "Afogado 3" },
      },
    );
    assert.equal(tokenUpdates[0].name, "Afogado");

    values[ACTION_SCENE_ORIGINAL_NAMES_FEATURE] = false;
    callbacks.get("preCreateToken")[0](
      { updateSource: (changes) => updates.push(changes) },
      {
        name: "Afogado 4",
        actorId: "model-1",
        flags: { [SYSTEM_ID]: { daCena: "scene-1" } },
        delta: { name: "Afogado 4" },
      },
    );
    assert.deepEqual(updates, []);

    values[ACTION_SCENE_ORIGINAL_NAMES_FEATURE] = true;
    globalThis.game.system.id = "another-system";
    callbacks.get("preCreateToken")[0](
      { updateSource: (changes) => updates.push(changes) },
      {
        name: "Afogado 5",
        actorId: "model-1",
        flags: { [SYSTEM_ID]: { daCena: "scene-1" } },
        delta: { name: "Afogado 5" },
      },
    );
    assert.deepEqual(updates, []);
  } finally {
    if (previous.Hooks === undefined) delete globalThis.Hooks;
    else globalThis.Hooks = previous.Hooks;
    if (previous.game === undefined) delete globalThis.game;
    else globalThis.game = previous.game;
  }
});
