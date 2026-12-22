import test from "node:test";
import assert from "node:assert/strict";

import {
  activeStatusIdsForEffects,
  conditionsAfterNativeStatusChange,
  desiredNativeStatusStates,
  isEffectCurrentlyActive,
  mergeInitialConditionStates,
  mergeInitialStateMarkers,
  nativeStatusChangesFromConditions,
  stateMarkersAfterNativeStatusChange,
  registeredStatusEffectEntries,
  statusIdsForEffect,
  statusMappingKeysForState,
  pavorCounterPresentation,
  pavorDieFromCounterValue,
  clearPavorStatusCounter,
  removedStatusIdsFromMappings,
  statusCounterValueFromChange,
  setPavorStatusCounter,
} from "../scripts/tweaks/condition-sync-core.mjs";

const mappings = {
  caido: "prone",
  agarrado: "restrained",
  atordoado: "stunned",
  defendendo: "guard",
  fintando: "guard",
};

test("reads status IDs from ActiveEffect.statuses and legacy core.statusId", () => {
  assert.deepEqual(
    [...statusIdsForEffect({ statuses: new Set(["prone", "stunned"]), flags: { core: { statusId: "prone" } } })].sort(),
    ["prone", "stunned"],
  );
  assert.deepEqual([...statusIdsForEffect({ flags: { core: { statusId: "restrained" } } })], ["restrained"]);
});

test("finds only status IDs removed from the full mapping set", () => {
  assert.deepEqual(
    removedStatusIdsFromMappings(
      { caido: "prone", agarrado: "restrained", pavor: "frightened" },
      { caido: "restrained", agarrado: "restrained", pavor: "frightened" },
    ),
    ["prone"],
  );
});

test("clears the Pavor counter value without disabling a shared ActiveEffect", async () => {
  const updates = [];
  const effect = {
    disabled: false,
    flags: {
      statuscounter: { value: 4 },
      "paranormal-tweaks": { pavorCounter: true },
    },
    statusCounter: { dataSource: "flags.statuscounter.value" },
    async update(changes) {
      updates.push(changes);
      for (const [path, value] of Object.entries(changes)) {
        const parts = path.split(".");
        let target = this;
        for (const part of parts.slice(0, -1)) target = target[part] ??= {};
        const leaf = parts.at(-1);
        if (leaf.startsWith("-=")) delete target[leaf.slice(2)];
        else target[leaf] = value;
      }
    },
  };

  assert.equal(await clearPavorStatusCounter(effect), true);
  assert.equal(effect.disabled, false);
  assert.equal(effect.flags.statuscounter.value, undefined);
  assert.equal(effect.flags["paranormal-tweaks"].pavorCounter, undefined);
  assert.equal(updates.length, 1);
});

test("does not treat disabled, suppressed or inactive effects as active", () => {
  const effects = [
    { id: "active", statuses: ["prone"] },
    { id: "disabled", statuses: ["restrained"], disabled: true },
    { id: "suppressed", statuses: ["stunned"], isSuppressed: true },
    { id: "inactive", statuses: ["guard"], active: false },
  ];
  assert.equal(isEffectCurrentlyActive(effects[0]), true);
  assert.deepEqual([...activeStatusIdsForEffects(effects)], ["prone"]);
});

test("can exclude a deleted effect while checking for another effect with the same status", () => {
  const effects = [
    { id: "one", statuses: ["prone"] },
    { id: "two", statuses: ["prone"] },
  ];
  assert.deepEqual([...activeStatusIdsForEffects(effects, { excludeEffectId: "one" })], ["prone"]);
  assert.deepEqual([...activeStatusIdsForEffects(effects, { excludeEffectId: "two" })], ["prone"]);
  assert.deepEqual([...activeStatusIdsForEffects([effects[0]], { excludeEffectId: "one" })], []);
});

test("native status activation adds all linked OP2 conditions and preserves unmapped conditions", () => {
  const next = conditionsAfterNativeStatusChange(
    ["moribundo", "empurrado"],
    mappings,
    ["prone", "guard"],
    ["prone", "guard"],
  );
  assert.deepEqual([...next].sort(), ["caido", "defendendo", "empurrado", "fintando", "moribundo"]);
});

test("native status deactivation removes only conditions linked to that status", () => {
  const next = conditionsAfterNativeStatusChange(
    ["caido", "agarrado", "empurrado", "moribundo"],
    mappings,
    ["prone", "restrained"],
    [],
  );
  assert.deepEqual([...next].sort(), ["empurrado", "moribundo"]);
});

test("OP2 conditions activate only mapped native statuses", () => {
  assert.deepEqual(
    desiredNativeStatusStates(["caido", "atordoado", "moribundo"], mappings, new Set(["prone", "stunned", "restrained"])),
    new Map([["prone", true], ["restrained", false], ["stunned", true]]),
  );
});

test("shared native status remains active while any linked OP2 condition is active", () => {
  assert.deepEqual(
    desiredNativeStatusStates(["defendendo"], mappings),
    new Map([["prone", false], ["restrained", false], ["stunned", false], ["guard", true]]),
  );
});

test("native toggles skip IDs that are no longer registered", () => {
  assert.deepEqual(
    nativeStatusChangesFromConditions(["caido", "atordoado"], mappings, [], new Set(["stunned"])),
    [{ statusId: "stunned", active: true }],
  );
});

test("only emits native toggles when current and desired states differ", () => {
  assert.deepEqual(
    nativeStatusChangesFromConditions(
      ["caido", "atordoado"],
      mappings,
      ["prone"],
    ),
    [{ statusId: "stunned", active: true }],
  );
});

test("initial reconciliation merges native and OP2 state without dropping either side", () => {
  const result = mergeInitialConditionStates(
    ["empurrado"],
    mappings,
    ["restrained"],
    new Set(["prone", "restrained", "stunned", "guard"]),
  );
  assert.deepEqual([...result.conditions].sort(), ["agarrado", "empurrado"]);
  assert.deepEqual(result.statuses, new Map([["prone", false], ["restrained", true], ["stunned", false], ["guard", false]]));
});

test("discovers status effects from the live object registry using each registry key as its ID", () => {
  const entries = registeredStatusEffectEntries({
    prone: { name: "Prone", id: "different-id" },
    "condition-lab-custom": { name: "Custom condition" },
  });
  assert.deepEqual(entries.map((entry) => entry.id), ["prone", "condition-lab-custom"]);
});

test("supports Map and array status registries for other supported Foundry versions", () => {
  assert.deepEqual(
    registeredStatusEffectEntries(new Map([["custom", { name: "Custom" }]])).map((entry) => entry.id),
    ["custom"],
  );
  assert.deepEqual(
    registeredStatusEffectEntries([{ id: "array-status", name: "Array status" }]).map((entry) => entry.id),
    ["array-status"],
  );
});


test("Pavor uses one mapped status and displays its die as a Status Icon Counter stack", () => {
  assert.deepEqual(pavorCounterPresentation("d4"), { value: 1 });
  assert.deepEqual(pavorCounterPresentation("d6"), { value: 2 });
  assert.deepEqual(pavorCounterPresentation("d8"), { value: 3 });
  assert.deepEqual(pavorCounterPresentation("d10"), { value: 4 });
  assert.deepEqual(pavorCounterPresentation("d12"), { value: 5 });
  assert.equal(pavorCounterPresentation("d20"), null);
  assert.equal(pavorCounterPresentation(""), null);
  assert.equal(pavorCounterPresentation("d100"), null);
});

test("converts Status Icon Counters values back to native Pavor dice", () => {
  assert.equal(pavorDieFromCounterValue(1), "d4");
  assert.equal(pavorDieFromCounterValue("2"), "d6");
  assert.equal(pavorDieFromCounterValue(3), "d8");
  assert.equal(pavorDieFromCounterValue(4), "d10");
  assert.equal(pavorDieFromCounterValue(5), "d12");
  assert.equal(pavorDieFromCounterValue(0), null);
  assert.equal(pavorDieFromCounterValue(6), null);
  assert.equal(pavorDieFromCounterValue("invalid"), null);
});

test("reads dotted and nested Status Icon Counters value updates", () => {
  assert.equal(statusCounterValueFromChange({ "flags.statuscounter.value": 1 }), 1);
  assert.equal(statusCounterValueFromChange({ flags: { statuscounter: { value: 4 } } }), 4);
  assert.equal(statusCounterValueFromChange({ "flags.statuscounter.config": {} }), null);
  assert.equal(statusCounterValueFromChange({ "flags.statuscounter.value": null }), null);
});

test("state marker keys contain one Pavor entry regardless of its die size", () => {
  assert.deepEqual(
    [...statusMappingKeysForState({
      pavor: "d12",
      lesoes: ["laceracao", "semMao"],
      traumas: ["estresse"],
    })].sort(),
    ["lesao:laceracao", "lesao:semMao", "pavor", "trauma:estresse"],
  );
  assert.deepEqual(
    [...statusMappingKeysForState({ pavor: "d4" })],
    ["pavor"],
  );
  assert.deepEqual(
    [...statusMappingKeysForState({ pavor: "" })],
    [],
  );
});

test("Assign Status Effects starts mapped Pavor at d6 and applies linked injuries and traumas", () => {
  const current = {
    pavor: "",
    lesoes: ["semMao"],
    traumas: [],
  };
  const mappings = {
    pavor: "frightened",
    "lesao:laceracao": "scarred",
    "trauma:estresse": "shaken",
  };
  const changes = stateMarkersAfterNativeStatusChange(
    current,
    mappings,
    ["frightened", "scarred", "shaken"],
    ["frightened", "scarred", "shaken"],
  );

  assert.deepEqual(changes, {
    pavor: "d6",
    lesoes: ["semMao", "laceracao"],
    traumas: ["estresse"],
  });
});

test("removing a mapped native status removes only its linked OP2 state marker", () => {
  const current = {
    pavor: "d10",
    lesoes: ["laceracao", "semMao"],
    traumas: ["estresse", "macula"],
  };
  const mappings = {
    pavor: "frightened",
    "lesao:laceracao": "scarred",
    "trauma:estresse": "shaken",
  };
  const changes = stateMarkersAfterNativeStatusChange(
    current,
    mappings,
    ["frightened", "scarred", "shaken"],
    [],
  );

  assert.deepEqual(changes, {
    pavor: "",
    lesoes: ["semMao"],
    traumas: ["macula"],
  });
});

test("initial reconciliation imports active mapped state effects without clearing existing OP2 markers", () => {
  const current = {
    pavor: "d8",
    lesoes: ["semMao"],
    traumas: [],
  };
  const mappings = {
    pavor: "frightened",
    "lesao:laceracao": "scarred",
    "trauma:estresse": "shaken",
  };
  const changes = mergeInitialStateMarkers(
    current,
    mappings,
    ["scarred", "shaken"],
    new Set(["frightened", "scarred", "shaken"]),
  );
  assert.deepEqual(changes, {
    lesoes: ["semMao", "laceracao"],
    traumas: ["estresse"],
  });
});


test("clears a Pavor counter stored in a configured custom flag data source", async () => {
  const effect = {
    disabled: false,
    flags: {
      "paranormal-tweaks": { pavorCounter: true },
      customCounters: { pavorStack: 3 },
    },
    statusCounter: { dataSource: "flags.customCounters.pavorStack" },
    async update(changes) {
      for (const [path, value] of Object.entries(changes)) {
        const parts = path.split(".");
        let target = this;
        for (const part of parts.slice(0, -1)) target = target[part] ??= {};
        const leaf = parts.at(-1);
        if (leaf.startsWith("-=")) delete target[leaf.slice(2)];
        else target[leaf] = value;
      }
    },
  };

  assert.equal(await clearPavorStatusCounter(effect), true);
  assert.equal(effect.flags.customCounters.pavorStack, undefined);
  assert.equal(effect.flags["paranormal-tweaks"].pavorCounter, undefined);
  assert.equal(effect.disabled, false);
});

test("writes the Pavor stack value without changing Status Icon Counters visibility", async () => {
  const values = [];
  const updates = [];
  const effect = {
    flags: {},
    statusCounter: {
      displayValue: 0,
      setValue: async (value) => {
        values.push(value);
        effect.statusCounter.displayValue = value;
      },
    },
    update: async (data) => {
      updates.push(data);
      for (const [path, value] of Object.entries(data)) {
        const parts = path.split(".");
        let target = effect;
        for (const part of parts.slice(0, -1)) target = target[part] ??= {};
        target[parts.at(-1)] = value;
      }
    },
  };

  assert.equal(await setPavorStatusCounter(effect, "d4"), true);
  assert.deepEqual(values, [1]);
  assert.deepEqual(updates, [{ "flags.paranormal-tweaks.pavorCounter": true }]);
  assert.equal(effect.flags.statuscounter, undefined);

  values.length = 0;
  updates.length = 0;
  assert.equal(await setPavorStatusCounter(effect, "d8"), true);
  assert.deepEqual(values, [3]);
  assert.deepEqual(updates, []);
  assert.equal(effect.flags.statuscounter, undefined);
});

test("does not mutate a status effect when Status Icon Counters is not providing its API", async () => {
  const effect = { update: async () => { throw new Error("should not update"); } };
  assert.equal(await setPavorStatusCounter(effect, "d6"), false);
});


test("keeps d4 when an already-active, temporarily reduced Pavor is mapped", () => {
  const changes = stateMarkersAfterNativeStatusChange(
    { pavor: "d4", lesoes: [], traumas: [] },
    { pavor: "frightened" },
    ["frightened"],
    ["frightened"],
  );
  assert.deepEqual(changes, {});
});
