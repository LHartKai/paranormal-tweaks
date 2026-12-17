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
 * Status Icon Counters stores the visible stack amount on the single Pavor effect.
 * d4 is the base icon (no number); higher dice display the corresponding stack:
 * d6=2, d8=3, d10=4, d12=5 and d20=6.
 */
export function pavorCounterPresentation(die) {
  const values = {
    d4: { value: 1, visible: false },
    d6: { value: 2, visible: true },
    d8: { value: 3, visible: true },
    d10: { value: 4, visible: true },
    d12: { value: 5, visible: true },
    d20: { value: 6, visible: true },
  };
  const key = String(die ?? "").trim().toLowerCase();
  return values[key] ? { ...values[key] } : null;
}

export function statusMappingKeysForState({ pavor, lesoes = [], traumas = [] } = {}) {
  const keys = new Set();
  if (pavorCounterPresentation(pavor)) keys.add("pavor");
  for (const injury of toStringSet(lesoes)) keys.add("lesao:" + injury);
  for (const trauma of toStringSet(traumas)) keys.add("trauma:" + trauma);
  return keys;
}

/** Apply a Pavor die size to the selected ActiveEffect through Status Icon Counters. */
export async function setPavorStatusCounter(effect, die, moduleId = "paranormal-tweaks") {
  const counter = effect?.statusCounter;
  if (typeof counter?.setValue !== "function" || typeof effect?.update !== "function") return false;

  const presentation = pavorCounterPresentation(die);
  if (presentation) await counter.setValue(presentation.value);
  await effect.update({
    "flags.statuscounter.visible": presentation?.visible === true,
    [`flags.${moduleId}.pavorCounter`]: true,
  });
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
