/**
 * Pure helpers for linking Ordem Paranormal 2 conditions to Foundry Status Effects.
 * No Foundry globals are required here so the behavior can be unit-tested.
 */

export function toStringSet(value) {
  if (value instanceof Set) return new Set([...value].map(String));
  if (Array.isArray(value)) return new Set(value.map(String));
  if (value && typeof value[Symbol.iterator] === "function") {
    return new Set([...value].map(String));
  }
  return new Set();
}

/**
 * Stable mapping keys for actor markers that are not OP2 conditions.
 * These are intentionally namespaced so they cannot collide with condition IDs.
 */
/**
 * Status Icon Counters stores the Pavor die as a numeric stack amount.
 * Counter visibility is intentionally left to Status Icon Counters settings.
 */
export function pavorCounterPresentation(die) {
  const values = { d4: 1, d6: 2, d8: 3, d10: 4, d12: 5 };
  const key = String(die ?? "").trim().toLowerCase();
  return Object.prototype.hasOwnProperty.call(values, key)
    ? { value: values[key] }
    : null;
}

/** Convert a Status Icon Counters stack value back to the matching OP2 Pavor die. */
export function pavorDieFromCounterValue(value) {
  const values = { 1: "d4", 2: "d6", 3: "d8", 4: "d10", 5: "d12" };
  const count = Number(value);
  return Number.isInteger(count) && Object.prototype.hasOwnProperty.call(values, count)
    ? values[count]
    : null;
}

/** Read the counter value from the updateActiveEffect change object. */
export function statusCounterValueFromChange(changed) {
  const dotted = changed?.["flags.statuscounter.value"];
  const nested = changed?.flags?.statuscounter?.value;
  const value = dotted !== undefined ? dotted : nested;
  return value === undefined || value === null || value === "" ? null : Number(value);
}

export function statusMappingKeysForState({ pavor, lesoes = [], traumas = [] } = {}) {
  const keys = new Set();
  if (pavorCounterPresentation(pavor)) keys.add("pavor");
  for (const injury of toStringSet(lesoes)) keys.add("lesao:" + injury);
  for (const trauma of toStringSet(traumas)) keys.add("trauma:" + trauma);
  return keys;
}

/**
 * Build only the actor-state fields changed by a new set of mapped state keys.
 * Pavor is a die step rather than a boolean, so an externally applied Pavor
 * effect starts at d6, matching the native system's first Pavor step.
 */
function stateMarkerPatch(currentState, nextKeys, initialPavorDie = "d6") {
  const updates = {};
  const hasPavor = pavorCounterPresentation(currentState?.pavor) !== null;
  const wantsPavor = nextKeys.has("pavor");
  if (wantsPavor && !hasPavor) updates.pavor = initialPavorDie;
  else if (!wantsPavor && hasPavor) updates.pavor = "";

  for (const [field, prefix] of [["lesoes", "lesao:"], ["traumas", "trauma:"]]) {
    const currentValues = Array.isArray(currentState?.[field])
      ? currentState[field].map(String)
      : [...toStringSet(currentState?.[field])];
    const nextValues = currentValues.filter((value) => nextKeys.has(prefix + value));

    for (const key of nextKeys) {
      if (!key.startsWith(prefix)) continue;
      const value = key.slice(prefix.length);
      if (value && !nextValues.includes(value)) nextValues.push(value);
    }

    if (currentValues.length !== nextValues.length
      || currentValues.some((value, index) => value !== nextValues[index])) {
      updates[field] = nextValues;
    }
  }

  return updates;
}

/**
 * Apply native Status Effect activations/deactivations to mapped OP2 state markers.
 * Unmapped markers are retained. Multiple markers sharing one status follow the
 * same shared-status behavior as ordinary OP2 conditions.
 */
export function stateMarkersAfterNativeStatusChange(
  currentState,
  mappings,
  affectedStatusIds,
  activeStatusIds,
  initialPavorDie = "d6",
) {
  const currentKeys = statusMappingKeysForState(currentState);
  const nextKeys = conditionsAfterNativeStatusChange(
    currentKeys,
    mappings,
    affectedStatusIds,
    activeStatusIds,
  );
  return stateMarkerPatch(currentState, nextKeys, initialPavorDie);
}

/**
 * Initial installation or mapping change: merge active native state markers into
 * the OP2 actor without clearing markers that were already present in the ficha.
 */
export function mergeInitialStateMarkers(
  currentState,
  mappings,
  activeStatusIds,
  validStatusIds = null,
  initialPavorDie = "d6",
) {
  const currentKeys = statusMappingKeysForState(currentState);
  const merged = mergeInitialConditionStates(currentKeys, mappings, activeStatusIds, validStatusIds);
  return stateMarkerPatch(currentState, merged.conditions, initialPavorDie);
}

/** Apply a Pavor die size to the selected ActiveEffect through Status Icon Counters. */
export async function setPavorStatusCounter(effect, die, moduleId = "paranormal-tweaks") {
  const counter = effect?.statusCounter;
  const presentation = pavorCounterPresentation(die);
  if (!presentation || typeof counter?.setValue !== "function" || typeof effect?.update !== "function") {
    return false;
  }

  // Counter writes emit updateActiveEffect hooks; skip redundant writes to avoid loops.
  if (Number(counter.displayValue) !== presentation.value) {
    await counter.setValue(presentation.value);
  }

  const isMarked = effect.getFlag?.(moduleId, "pavorCounter")
    ?? effect.flags?.[moduleId]?.pavorCounter;
  if (isMarked !== true) {
    await effect.update({
      [`flags.${moduleId}.pavorCounter`]: true,
    });
  }
  return true;
}

/** Read every status identifier carried by an ActiveEffect. */
export function statusIdsForEffect(effect) {
  const ids = toStringSet(effect?.statuses);
  const coreId = effect?.getFlag?.("core", "statusId") ?? effect?.flags?.core?.statusId;
  if (typeof coreId === "string" && coreId.length) ids.add(coreId);
  return ids;
}

export function isEffectCurrentlyActive(effect) {
  return Boolean(effect)
    && effect.disabled !== true
    && effect.isSuppressed !== true
    && effect.active !== false;
}

/** Status IDs currently represented by active, actor-owned Active Effects. */
export function activeStatusIdsForEffects(effects, { excludeEffectId = null } = {}) {
  const active = new Set();
  for (const effect of effects ?? []) {
    if (excludeEffectId && (effect?.uuid === excludeEffectId || effect?.id === excludeEffectId)) continue;
    if (!isEffectCurrentlyActive(effect)) continue;
    for (const id of statusIdsForEffect(effect)) active.add(id);
  }
  return active;
}

/**
 * Apply native status changes to only the OP2 conditions connected to the affected IDs.
 * Unmapped OP2 conditions are retained.
 */
export function conditionsAfterNativeStatusChange(currentConditions, mappings, affectedStatusIds, activeStatusIds) {
  const next = toStringSet(currentConditions);
  const affected = toStringSet(affectedStatusIds);
  const active = toStringSet(activeStatusIds);

  for (const [conditionId, statusId] of Object.entries(mappings ?? {})) {
    if (!statusId || !affected.has(String(statusId))) continue;
    if (active.has(String(statusId))) next.add(conditionId);
    else next.delete(conditionId);
  }
  return next;
}

/**
 * Determine the native status values required by the OP2 condition set.
 * Multiple OP2 conditions may map to the same native status: it stays active while
 * at least one mapped OP2 condition remains active.
 */
export function desiredNativeStatusStates(conditions, mappings, validStatusIds = null) {
  const activeConditions = toStringSet(conditions);
  const desired = new Map();

  for (const [conditionId, rawStatusId] of Object.entries(mappings ?? {})) {
    if (typeof rawStatusId !== "string" || !rawStatusId) continue;
    if (validStatusIds && !validStatusIds.has(rawStatusId)) continue;
    if (!desired.has(rawStatusId)) desired.set(rawStatusId, false);
    if (activeConditions.has(conditionId)) desired.set(rawStatusId, true);
  }
  return desired;
}

/** Return only status toggles which are needed to reach the desired OP2 state. */
export function nativeStatusChangesFromConditions(conditions, mappings, currentStatusIds, validStatusIds = null) {
  const current = toStringSet(currentStatusIds);
  const desired = desiredNativeStatusStates(conditions, mappings, validStatusIds);
  return [...desired.entries()]
    .filter(([statusId, active]) => current.has(statusId) !== active)
    .map(([statusId, active]) => ({ statusId, active }));
}

/**
 * Initial installation or mapping change: merge both existing representations.
 * Neither side is treated as authoritative during this one-time reconciliation.
 */
export function mergeInitialConditionStates(currentConditions, mappings, activeStatusIds, validStatusIds = null) {
  const nextConditions = toStringSet(currentConditions);
  const activeStatuses = toStringSet(activeStatusIds);

  for (const [conditionId, statusId] of Object.entries(mappings ?? {})) {
    if (!statusId || (validStatusIds && !validStatusIds.has(statusId))) continue;
    if (activeStatuses.has(statusId)) nextConditions.add(conditionId);
  }

  const nextStatuses = desiredNativeStatusStates(nextConditions, mappings, validStatusIds);
  return { conditions: nextConditions, statuses: nextStatuses };
}

/** Return status IDs that were mapped before but are not mapped anymore. */
export function removedStatusIdsFromMappings(previousMappings = {}, nextMappings = {}) {
  const previous = new Set(
    Object.values(previousMappings ?? {}).filter((id) => typeof id === "string" && id.length > 0),
  );
  const next = new Set(
    Object.values(nextMappings ?? {}).filter((id) => typeof id === "string" && id.length > 0),
  );
  return [...previous].filter((id) => !next.has(id));
}

/**
 * Remove the Pavor stack written through Status Icon Counters without disabling
 * the underlying ActiveEffect. This matters when the same Status Effect is
 * still used by another mapping after the Pavor link changes.
 */
export async function clearPavorStatusCounter(effect, moduleId = "paranormal-tweaks") {
  if (!effect || typeof effect.update !== "function") return false;
  const counter = effect.statusCounter;
  const dataSource = counter?.dataSource
    ?? (effect.flags?.statuscounter?.value !== undefined ? "flags.statuscounter.value" : null);
  if (typeof dataSource !== "string") return false;

  const parts = dataSource.split(".");
  const root = parts[0];
  const leaf = parts.pop();
  if (!["flags", "system"].includes(root)
    || parts.length === 0
    || !leaf
    || parts.some((part) => !part || part === "__proto__" || part === "prototype" || part === "constructor")
    || ["__proto__", "prototype", "constructor"].includes(leaf)) {
    return false;
  }

  const patch = {
    [parts.join(".") + ".-=" + leaf]: null,
    [`flags.${moduleId}.-=pavorCounter`]: null,
  };
  await effect.update(patch);
  return true;
}

/** Enumerate the live CONFIG.statusEffects registry, preserving its registry IDs. */
export function registeredStatusEffectEntries(registry) {
  if (registry instanceof Map) {
    return [...registry.entries()].map(([id, config]) => ({
      id: String(id),
      config: config ?? {},
    }));
  }
  if (Array.isArray(registry)) {
    return registry.map((config, index) => ({
      id: String(config?.id ?? config?._id ?? index),
      config: config ?? {},
    }));
  }
  if (registry && typeof registry === "object") {
    return Object.entries(registry).map(([id, config]) => ({
      id: String(id),
      config: config ?? {},
    }));
  }
  return [];
}
