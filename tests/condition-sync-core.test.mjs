import test from "node:test";
import assert from "node:assert/strict";

import {
  activeStatusIdsForEffects,
  conditionsAfterNativeStatusChange,
  desiredNativeStatusStates,
  isEffectCurrentlyActive,
  mergeInitialConditionStates,
  nativeStatusChangesFromConditions,
  registeredStatusEffectEntries,
  statusIdsForEffect,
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
