import { FEATURE_CHANGED_HOOK, FEATURE_SETTINGS, isFeatureEnabled } from "./module-settings.mjs";

import {
  activeStatusIdsForEffects,
  clearPavorStatusCounter,
  isEffectCurrentlyActive,
  conditionsAfterNativeStatusChange,
  mergeInitialConditionStates,
  mergeInitialStateMarkers,
  nativeStatusChangesFromConditions,
  stateMarkersAfterNativeStatusChange,
  registeredStatusEffectEntries,
  statusIdsForEffect,
  statusMappingKeysForState,
  pavorDieFromCounterValue,
  removedStatusIdsFromMappings,
  statusCounterValueFromChange,
  setPavorStatusCounter,
  toStringSet,
} from "./condition-sync-core.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

const MODULE_ID = "paranormal-tweaks";
const SYSTEM_ID = "ordem-paranormal-2e";
const SETTING_KEY = "conditionStatusMapping";
const STATE_SETTING_KEY = "stateStatusMapping";
const STATE_INJURY_KEYS = [
  "laceracao", "semOlho", "semMao", "semPe", "tendao",
  "musculo", "orgaoInterno", "orgaoSensorial", "cicatriz",
];
const STATE_TRAUMA_KEYS = ["estresse", "cognitiva", "macula", "chaga", "retracao"];
const FALLBACK_CONDITIONS = [
  "caido", "agarrado", "atordoado", "inconsciente", "moribundo",
  "coberturaLeve", "coberturaTotal", "ocultacaoLeve", "ocultacaoTotal",
  "atrapalhado", "apressado", "defendendo", "fintando", "mirando", "empurrado",
];

const effectSnapshots = new Map();
const actorQueues = new Map();
let lastKnownConditionMappings = null;
let lastKnownStateMappings = null;

function isTargetSystem() {
  return game.system?.id === SYSTEM_ID;
}

function isSupportedActor(actor) {
  return Boolean(actor)
    && ["personagem", "npc"].includes(actor.type)
    && actor.system?.estado?.condicoes !== undefined;
}

function getMappings() {
  try {
    const value = game.settings.get(MODULE_ID, SETTING_KEY);
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return Object.fromEntries(
      Object.entries(value).filter(([conditionId, statusId]) =>
        typeof conditionId === "string" && typeof statusId === "string" && statusId.length > 0),
    );
  } catch {
    return {};
  }
}

function getStateMappings() {
  try {
    const value = game.settings.get(MODULE_ID, STATE_SETTING_KEY);
    if (!value || typeof value !== "object" || Array.isArray(value)) return {};
    return Object.fromEntries(
      Object.entries(value).filter(([stateId, statusId]) =>
        typeof stateId === "string" && typeof statusId === "string" && statusId.length > 0),
    );
  } catch {
    return {};
  }
}

function localizedStateName(key, fallback) {
  const value = game.i18n.localize(key);
  return value && value !== key ? value : fallback;
}

function stateMappingDefinitions() {
  return [
    {
      id: "pavor",
      label: localizedStateName("OP2.Pavor.Titulo", "Pavor"),
    },
    ...STATE_INJURY_KEYS.map((key) => ({
      id: "lesao:" + key,
      label: localizedStateName("OP2.Lesao." + key + ".nome", key) + " (Lesão)",
    })),
    ...STATE_TRAUMA_KEYS.map((key) => ({
      id: "trauma:" + key,
      label: localizedStateName("OP2.TraumaBeta." + key + ".nome", key) + " (Trauma)",
    })),
  ];
}

function getRegisteredStatusEffects() {
  return registeredStatusEffectEntries(CONFIG.statusEffects);
}

function getRegisteredStatusIds() {
  return new Set(getRegisteredStatusEffects().map(({ id }) => id));
}

function getConditionIds() {
  const translated = game.i18n.translations?.OP2?.Condicao;
  if (translated && typeof translated === "object") {
    const ids = Object.keys(translated).filter((id) => id && typeof translated[id] === "string");
    if (ids.length) return ids;
  }
  return [...FALLBACK_CONDITIONS];
}

function conditionLabel(conditionId) {
  const key = `OP2.Condicao.${conditionId}`;
  const label = game.i18n.localize(key);
  if (label && label !== key) return label;
  return conditionId
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/^./, (letter) => letter.toUpperCase());
}

function statusEffectLabel(config, id) {
  const key = config?.name ?? config?.label;
  if (typeof key === "string" && key.length) {
    const label = game.i18n.localize(key);
    if (label && label !== key) return label;
    return key;
  }
  return id;
}

function getActorFromEffect(effect) {
  const parent = effect?.parent;
  if (parent?.documentName === "Actor" || parent?.system?.estado?.condicoes !== undefined) return parent;
  if (parent?.actor) return parent.actor;
  return null;
}

function hasConditionFieldChanged(changed) {
  if (!changed || typeof changed !== "object") return false;
  if (Object.prototype.hasOwnProperty.call(changed, "system.estado.condicoes")) return true;
  if (changed.system?.estado && Object.prototype.hasOwnProperty.call(changed.system.estado, "condicoes")) return true;
  return Object.keys(changed).some((key) => key.startsWith("system.estado.condicoes."));
}


function hasMappedStateFieldChanged(changed) {
  if (!changed || typeof changed !== "object") return false;
  const fields = ["pavor", "lesoes", "traumas"];
  if (changed.system?.estado && fields.some((field) =>
    Object.prototype.hasOwnProperty.call(changed.system.estado, field))) return true;
  return Object.keys(changed).some((key) => fields.some((field) =>
    key === "system.estado." + field || key.startsWith("system.estado." + field + ".")));
}

function mappedStateKeysForActor(actor) {
  if (actor?.type !== "personagem") return new Set();
  return statusMappingKeysForState(actor.system?.estado ?? {});
}

function currentActorStatusIds(actor, { excludeEffectId = null } = {}) {
  return activeStatusIdsForEffects(actor?.effects ?? [], { excludeEffectId });
}

async function syncPavorStatusCounter(actor, statusId) {
  const counterModuleActive = game.modules?.get?.("statuscounter")?.active === true;
  const effects = [...(actor.effects ?? [])];
  const effect = counterModuleActive && statusId
    ? effects.find((candidate) =>
      candidate && candidate.disabled !== true && candidate.isSuppressed !== true
        && candidate.active !== false && statusIdsForEffect(candidate).has(statusId)
    )
    : null;

  // If the GM changes/removes the Pavor mapping, do not leave an old counter
  // visible on an effect that remains active for some other mapped condition.
  for (const previous of effects) {
    const wasPavor = previous.getFlag?.(MODULE_ID, "pavorCounter")
      ?? previous.flags?.[MODULE_ID]?.pavorCounter;
    if (!wasPavor || previous === effect) continue;
    const cleared = await clearPavorStatusCounter(previous, MODULE_ID);
    if (!cleared) {
      console.warn(
        `[${MODULE_ID}] Could not safely clear a stale Pavor counter on ActiveEffect ${previous.uuid ?? previous.id}.`,
      );
    }
  }

  if (!effect) return;
  await setPavorStatusCounter(effect, actor.system?.estado?.pavor, MODULE_ID);
}

function queueActor(actor, operation) {
  if (!actor?.uuid) return Promise.resolve();
  const previous = actorQueues.get(actor.uuid) ?? Promise.resolve();
  const current = previous
    .catch(() => {})
    .then(operation);
  actorQueues.set(actor.uuid, current);
  current.finally(() => {
    if (actorQueues.get(actor.uuid) === current) actorQueues.delete(actor.uuid);
  }).catch(() => {});
  return current;
}

async function applyOP2ConditionsToNative(
  actor,
  mappings = getMappings(),
  stateMappings = getStateMappings(),
  staleStatusIds = [],
) {
  if (!isFeatureEnabled("conditionStatusSync") || !isSupportedActor(actor)) return;

  // Conditions and permanent state markers are separate data, but both can
  // drive native Status Effects. Keep both mapping collections independent.
  const combinedMappings = { ...mappings, ...stateMappings };
  const activeState = new Set([
    ...toStringSet(actor.system.estado.condicoes),
    ...mappedStateKeysForActor(actor),
  ]);
  const activeIds = currentActorStatusIds(actor);
  const changes = new Map(nativeStatusChangesFromConditions(
    activeState,
    combinedMappings,
    activeIds,
    getRegisteredStatusIds(),
  ).map((change) => [change.statusId, change.active]));

  // A mapping removed from the configuration is no longer represented by OP2.
  // Deactivate its old native status only when no remaining mapping uses it.
  for (const statusId of toStringSet(staleStatusIds)) {
    if (activeIds.has(statusId) && !changes.has(statusId)) {
      changes.set(statusId, false);
    }
  }

  for (const [statusId, active] of changes) {
    await actor.toggleStatusEffect(statusId, { active });
  }

  if (actor.type === "personagem") {
    // Passing null is intentional: it also clears counters left behind when the
    // Pavor mapping is removed entirely.
    await syncPavorStatusCounter(actor, stateMappings.pavor ?? null);
  }
}

async function applyNativeStatusesToOP2(
  actor,
  affectedStatusIds,
  mappings = getMappings(),
  stateMappings = getStateMappings(),
) {
  if (!isFeatureEnabled("conditionStatusSync") || !isSupportedActor(actor)) return;
  const affected = toStringSet(affectedStatusIds);
  if (!affected.size) return;

  const activeIds = currentActorStatusIds(actor);
  const changes = {};
  const currentConditions = toStringSet(actor.system.estado.condicoes);
  const nextConditions = conditionsAfterNativeStatusChange(
    currentConditions,
    mappings,
    affected,
    activeIds,
  );
  if (nextConditions.size !== currentConditions.size
    || [...nextConditions].some((condition) => !currentConditions.has(condition))) {
    changes["system.estado.condicoes"] = [...nextConditions];
  }

  // The state mapper is independent from conditionStatusMapping, but it must
  // synchronize in both directions just like the ordinary condition mapper.
  if (actor.type === "personagem") {
    const stateChanges = stateMarkersAfterNativeStatusChange(
      actor.system.estado,
      stateMappings,
      affected,
      activeIds,
    );
    for (const [field, value] of Object.entries(stateChanges)) {
      changes["system.estado." + field] = value;
    }
  }

  if (Object.keys(changes).length) {
    await actor.update(changes);
  } else if (actor.type === "personagem" && stateMappings.pavor
    && affected.has(stateMappings.pavor)) {
    // The ficha already has a Pavor die, so no actor update fires to refresh the counter.
    await syncPavorStatusCounter(actor, stateMappings.pavor);
  }
}

async function reconcileActor(actor, mappings = getMappings(), stateMappings = getStateMappings(), staleStatusIds = []) {
  if (!isFeatureEnabled("conditionStatusSync") || !isSupportedActor(actor)) return;
  const validStatusIds = getRegisteredStatusIds();
  const activeIds = currentActorStatusIds(actor);
  const conditions = toStringSet(actor.system.estado.condicoes);

  // Preserve the existing one-time merge for OP2 conditions and state markers.
  const merged = mergeInitialConditionStates(conditions, mappings, activeIds, validStatusIds);
  const mergedConditions = merged.conditions;
  const initialChanges = {};
  if (mergedConditions.size !== conditions.size
    || [...mergedConditions].some((condition) => !conditions.has(condition))) {
    initialChanges["system.estado.condicoes"] = [...mergedConditions];
  }

  if (actor.type === "personagem") {
    const stateChanges = mergeInitialStateMarkers(
      actor.system.estado,
      stateMappings,
      activeIds,
      validStatusIds,
    );
    for (const [field, value] of Object.entries(stateChanges)) {
      initialChanges["system.estado." + field] = value;
    }
  }

  if (Object.keys(initialChanges).length) await actor.update(initialChanges);
  await applyOP2ConditionsToNative(actor, mappings, stateMappings, staleStatusIds);
}

async function reconcileAllActors() {
  if (!isFeatureEnabled("conditionStatusSync") || !game.user?.isGM || !isTargetSystem()) return;
  const actors = new Map();
  for (const actor of game.actors ?? []) {
    if (isSupportedActor(actor)) actors.set(actor.uuid, actor);
  }
  // Include synthetic actors for tokens in the currently viewed scene.
  for (const token of globalThis.canvas?.tokens?.placeables ?? []) {
    const actor = token.actor;
    if (isSupportedActor(actor)) actors.set(actor.uuid, actor);
  }
  const mappings = getMappings();
  const stateMappings = getStateMappings();
  for (const actor of actors.values()) {
    await queueActor(actor, () => reconcileActor(actor, mappings, stateMappings));
  }
}

function userInitiatedHere(userId) {
  return !userId || userId === game.user.id;
}

function rememberEffect(effect) {
  if (!effect?.uuid) return;
  effectSnapshots.set(effect.uuid, statusIdsForEffect(effect));
}

function rememberAllEffects() {
  effectSnapshots.clear();
  for (const actor of game.actors ?? []) {
    for (const effect of actor.effects ?? []) rememberEffect(effect);
  }
  for (const token of globalThis.canvas?.tokens?.placeables ?? []) {
    for (const effect of token.actor?.effects ?? []) rememberEffect(effect);
  }
}

function onCreateActiveEffect(effect, _options, userId) {
  if (!isFeatureEnabled("conditionStatusSync") || !userInitiatedHere(userId)) return;
  const actor = getActorFromEffect(effect);
  if (!isSupportedActor(actor)) return;
  const affected = statusIdsForEffect(effect);
  rememberEffect(effect);
  if (!affected.size) return;
  void queueActor(actor, () => applyNativeStatusesToOP2(actor, affected))
    .catch((error) => console.error(`[${MODULE_ID}] Could not sync a new Active Effect to OP2.`, error));
}

function onUpdateActiveEffect(effect, changed, _options, userId) {
  if (!isFeatureEnabled("conditionStatusSync") || !userInitiatedHere(userId)) return;
  const actor = getActorFromEffect(effect);
  if (!isSupportedActor(actor)) return;

  const previous = effectSnapshots.get(effect.uuid) ?? statusIdsForEffect(effect);
  const current = statusIdsForEffect(effect);
  const affected = new Set([...previous, ...current]);
  rememberEffect(effect);
  if (!affected.size) return;

  // Status Icon Counters reports manual increments/decrements through
  // flags.statuscounter.value on updateActiveEffect. Convert that stack back
  // into the OP2 die before the normal ficha-to-counter reconciliation runs.
  const counterValue = statusCounterValueFromChange(changed);
  const pavorStatusId = getStateMappings().pavor;
  const isMappedPavorEffect = actor.type === "personagem"
    && Boolean(pavorStatusId)
    && statusIdsForEffect(effect).has(pavorStatusId);
  const isMappedPavor = isMappedPavorEffect && isEffectCurrentlyActive(effect);
  const manualPavorDie = isMappedPavor ? pavorDieFromCounterValue(counterValue) : null;
  // Status Icon Counters can report the zero value before it finishes disabling
  // or deleting the ActiveEffect. Do not run the normal native->OP2 reconciliation
  // for that intermediate state: while the effect still looks active it would
  // immediately recreate Pavor at d6 and write the old counter back.
  const manualPavorRemoval = isMappedPavorEffect
    && counterValue !== null
    && Number.isFinite(counterValue)
    && counterValue <= 0;

  void queueActor(actor, async () => {
    if (!isFeatureEnabled("conditionStatusSync")) return;
    if (manualPavorRemoval) {
      if (actor.system?.estado?.pavor) {
        await actor.update({ "system.estado.pavor": "" });
      }
      return;
    }
    if (manualPavorDie && actor.system?.estado?.pavor !== manualPavorDie) {
      await actor.update({ "system.estado.pavor": manualPavorDie });
    }
    await applyNativeStatusesToOP2(actor, affected);
  }).catch((error) => console.error(`[${MODULE_ID}] Could not sync an updated Active Effect to OP2.`, error));
}

function onDeleteActiveEffect(effect, _options, userId) {
  if (!isFeatureEnabled("conditionStatusSync") || !userInitiatedHere(userId)) return;
  const actor = getActorFromEffect(effect);
  if (!isSupportedActor(actor)) return;

  const affected = effectSnapshots.get(effect.uuid) ?? statusIdsForEffect(effect);
  effectSnapshots.delete(effect.uuid);
  if (!affected.size) return;

  void queueActor(actor, () => applyNativeStatusesToOP2(actor, affected))
    .catch((error) => console.error(`[${MODULE_ID}] Could not sync a removed Active Effect to OP2.`, error));
}

function onUpdateActor(actor, changed, _options, userId) {
  if (!isFeatureEnabled("conditionStatusSync") || !userInitiatedHere(userId) || !isSupportedActor(actor)) return;
  if (!hasConditionFieldChanged(changed) && !hasMappedStateFieldChanged(changed)) return;
  void queueActor(actor, () => applyOP2ConditionsToNative(actor))
    .catch((error) => console.error(`[${MODULE_ID}] Could not sync OP2 conditions and state markers to Foundry.`, error));
}

function onUpdateToken(token, changed, _options, userId) {
  if (!isFeatureEnabled("conditionStatusSync") || !userInitiatedHere(userId)) return;
  const delta = changed?.delta ?? {};
  const nestedCondition = delta.system?.estado
    && Object.prototype.hasOwnProperty.call(delta.system.estado, "condicoes");
  const dottedCondition = Object.keys(changed ?? {}).some((key) =>
    key.startsWith("delta.system.estado.condicoes"));
  const nestedMappedState = delta.system?.estado
    && ["pavor", "lesoes", "traumas"].some((field) =>
      Object.prototype.hasOwnProperty.call(delta.system.estado, field));
  const dottedMappedState = Object.keys(changed ?? {}).some((key) =>
    ["pavor", "lesoes", "traumas"].some((field) =>
      key === "delta.system.estado." + field || key.startsWith("delta.system.estado." + field + ".")));
  if (!nestedCondition && !dottedCondition && !nestedMappedState && !dottedMappedState) return;

  const actor = token?.actor;
  if (!isSupportedActor(actor)) return;
  void queueActor(actor, () => applyOP2ConditionsToNative(actor))
    .catch((error) => console.error(`[${MODULE_ID}] Could not sync token OP2 conditions and state markers to Foundry.`, error));
}

class ConditionStatusMappingApp extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: "paranormal-tweaks-condition-status-mapping",
    classes: ["paranormal-tweaks", "paranormal-tweaks-condition-mapping"],
    window: {
      title: "Vincular condições do OP2 aos Status Effects do Foundry",
      icon: "fa-solid fa-link",
      resizable: true,
      contentClasses: ["pt-condition-status-mapping-window"],
    },
    position: { width: 880, height: 780 },
    actions: {
      save: ConditionStatusMappingApp.#save,
    },
  };

  static PARTS = {
    body: {
      template: `modules/${MODULE_ID}/templates/condition-status-mapping.hbs`,
      scrollable: [".pt-condition-status-mapping__list"],
    },
  };

  async _prepareContext() {
    const mappings = getMappings();
    const registered = getRegisteredStatusEffects()
      .map(({ id, config }) => ({
        id,
        label: statusEffectLabel(config, id),
        unavailable: false,
      }))
      .sort((a, b) => a.label.localeCompare(b.label, game.i18n.lang ?? "pt-BR"));

    const rows = getConditionIds().map((id) => {
      const selectedId = mappings[id] ?? "";
      const statusOptions = [...registered];
      const selectedStatus = registered.find((status) => status.id === selectedId);
      const selectedLabel = selectedStatus?.label
        ?? (selectedId ? `Efeito não registrado (${selectedId})` : "");
      if (selectedId && !selectedStatus) {
        statusOptions.push({
          id: selectedId,
          label: selectedLabel,
          unavailable: true,
        });
      }

      const label = conditionLabel(id);
      return {
        id,
        label,
        searchText: `${label} ${id}`.toLocaleLowerCase(game.i18n.lang ?? "pt-BR"),
        isLinked: Boolean(selectedId),
        selectedId,
        selectedLabel,
        statusOptions: statusOptions.map((status) => ({
          ...status,
          selected: status.id === selectedId,
          searchText: `${status.label} ${status.id}`.toLocaleLowerCase(game.i18n.lang ?? "pt-BR"),
        })),
      };
    });

    return {
      rows,
      linkedCount: rows.filter((row) => row.isLinked).length,
      noStatuses: registered.length === 0,
      registeredCount: registered.length,
      syncEnabled: isFeatureEnabled("conditionStatusSync"),
    };
  }

  async _onRender(context, options) {
    await super._onRender(context, options);

    const root = this.element;
    if (!root) return;

    const setComboboxOpen = (combobox, open) => {
      const input = combobox.querySelector("[data-status-search]");
      const list = combobox.querySelector("[data-status-options]");
      if (!input || !list) return;
      combobox.dataset.open = String(open);
      combobox.closest("[data-condition-row]")?.classList.toggle("is-picker-open", open);
      input.setAttribute("aria-expanded", String(open));
      list.hidden = !open;
      if (!open) input.removeAttribute("aria-activedescendant");
    };

    const filterCombobox = (combobox, searchOverride = null) => {
      const input = combobox.querySelector("[data-status-search]");
      const list = combobox.querySelector("[data-status-options]");
      if (!input || !list) return [];

      const mapping = combobox.querySelector("input[type='hidden'][data-condition-id]");
      const selectedLabel = combobox.dataset.selectedLabel ?? "";
      const source = searchOverride === null ? input.value : searchOverride;
      const preserveCurrentSelection = searchOverride === null
        && mapping?.value
        && input.value === selectedLabel;
      const query = preserveCurrentSelection
        ? ""
        : source.trim().toLocaleLowerCase(game.i18n.lang ?? "pt-BR");
      const options = [...list.querySelectorAll("[data-status-option]")];
      const visible = [];

      for (const option of options) {
        const matches = !query || (option.dataset.search ?? "").includes(query);
        option.hidden = !matches || option.disabled;
        option.classList.remove("is-active");
        if (matches && !option.disabled) visible.push(option);
      }

      const empty = list.querySelector("[data-status-empty]");
      if (empty) empty.hidden = visible.length > 0;
      return visible;
    };

    const refreshInterface = () => {
      const conditionSearch = root.querySelector("[data-condition-search]");
      const query = conditionSearch?.value.trim().toLocaleLowerCase(game.i18n.lang ?? "pt-BR") ?? "";
      const rows = [...root.querySelectorAll("[data-condition-row]")];
      let linkedCount = 0;
      let visibleCount = 0;

      for (const row of rows) {
        const mapping = row.querySelector("input[type='hidden'][data-condition-id]");
        const linked = Boolean(mapping?.value);
        if (linked) linkedCount += 1;

        row.classList.toggle("is-linked", linked);
        const state = row.querySelector("[data-link-state]");
        if (state) state.textContent = linked ? "VINCULADO" : "SEM VÍNCULO";

        const matches = !query || (row.dataset.search ?? "").includes(query);
        row.hidden = !matches;
        if (matches) visibleCount += 1;
      }

      const linkedCountElement = root.querySelector("[data-linked-count]");
      if (linkedCountElement) linkedCountElement.textContent = String(linkedCount);

      const results = root.querySelector("[data-search-results]");
      if (results) {
        results.textContent = query
          ? `${visibleCount} resultados`
          : `${rows.length} condições`;
      }

      const empty = root.querySelector("[data-empty-search]");
      if (empty) empty.hidden = visibleCount > 0;
    };

    if (root.dataset.ptConditionMappingUi !== "ready") {
      root.dataset.ptConditionMappingUi = "ready";

      root.addEventListener("change", async (event) => {
        const toggle = event.target?.closest?.("[data-sync-toggle]");
        if (!toggle || !root.contains(toggle)) return;

        const enabled = toggle.checked;
        toggle.disabled = true;
        try {
          await game.settings.set(MODULE_ID, FEATURE_SETTINGS.conditionStatusSync, enabled);
          ui.notifications?.info?.(
            enabled
              ? "Sincronização de condições e Status Effects ativada."
              : "Sincronização pausada. Os vínculos e efeitos existentes foram preservados.",
          );
        } catch (error) {
          toggle.checked = isFeatureEnabled("conditionStatusSync");
          console.error(`[${MODULE_ID}] Could not update condition / Status Effect synchronization.`, error);
          ui.notifications?.error?.("Não foi possível alterar a sincronização.");
        } finally {
          toggle.disabled = false;
        }
      });

      root.addEventListener("input", (event) => {
        const target = event.target;
        if (target.matches("[data-condition-search]")) {
          refreshInterface();
          return;
        }

        if (target.matches("[data-status-search]")) {
          const combobox = target.closest("[data-status-combobox]");
          const mapping = combobox?.querySelector("input[type='hidden'][data-condition-id]");
          if (mapping && target.value !== (combobox.dataset.selectedLabel ?? "")) {
            mapping.value = "";
          }
          if (combobox) {
            setComboboxOpen(combobox, true);
            filterCombobox(combobox);
          }
          refreshInterface();
        }
      });

      root.addEventListener("focusin", (event) => {
        const target = event.target;
        if (!target.matches("[data-status-search]")) return;
        const combobox = target.closest("[data-status-combobox]");
        if (!combobox) return;
        setComboboxOpen(combobox, true);
        filterCombobox(combobox, "");
        if (target.value && combobox.querySelector("input[type='hidden'][data-condition-id]")?.value) {
          target.select();
        }
      });

      root.addEventListener("focusout", (event) => {
        const combobox = event.target.closest("[data-status-combobox]");
        const nextTarget = event.relatedTarget;
        if (!combobox || (nextTarget && combobox.contains(nextTarget))) return;
        setComboboxOpen(combobox, false);
      });

      root.addEventListener("keydown", (event) => {
        const input = event.target;
        if (!input.matches("[data-status-search]")) return;
        const combobox = input.closest("[data-status-combobox]");
        if (!combobox) return;

        const list = combobox.querySelector("[data-status-options]");
        if (!list) return;

        if (event.key === "Escape" || event.key === "Tab") {
          setComboboxOpen(combobox, false);
          return;
        }

        if (event.key !== "ArrowDown" && event.key !== "ArrowUp" && event.key !== "Enter") return;
        event.preventDefault();

        setComboboxOpen(combobox, true);
        const visible = filterCombobox(combobox);
        if (!visible.length) return;

        const currentId = input.getAttribute("aria-activedescendant");
        let index = visible.findIndex((option) => option.id === currentId);
        if (event.key === "ArrowDown") index = (index + 1) % visible.length;
        else if (event.key === "ArrowUp") index = index <= 0 ? visible.length - 1 : index - 1;
        else {
          const active = visible[index < 0 ? 0 : index];
          active?.click();
          return;
        }

        const active = visible[index];
        for (const option of visible) option.classList.toggle("is-active", option === active);
        input.setAttribute("aria-activedescendant", active.id);
        active.scrollIntoView?.({ block: "nearest" });
      });

      root.addEventListener("click", (event) => {
        const option = event.target.closest("[data-status-option]");
        if (option && !option.disabled) {
          const combobox = option.closest("[data-status-combobox]");
          const input = combobox?.querySelector("[data-status-search]");
          const mapping = combobox?.querySelector("input[type='hidden'][data-condition-id]");
          if (combobox && input && mapping) {
            mapping.value = option.dataset.statusId ?? "";
            input.value = option.textContent.trim();
            combobox.dataset.selectedLabel = input.value;
            setComboboxOpen(combobox, false);
            refreshInterface();
          }
          return;
        }

        const clear = event.target.closest("[data-status-clear]");
        if (clear) {
          const combobox = clear.closest("[data-status-combobox]");
          const input = combobox?.querySelector("[data-status-search]");
          const mapping = combobox?.querySelector("input[type='hidden'][data-condition-id]");
          if (combobox && input && mapping) {
            input.value = "";
            mapping.value = "";
            combobox.dataset.selectedLabel = "";
            setComboboxOpen(combobox, false);
            refreshInterface();
          }
          return;
        }

        if (!event.target.closest("[data-status-combobox]")) {
          root.querySelectorAll("[data-status-combobox][data-open='true']")
            .forEach((combobox) => setComboboxOpen(combobox, false));
        }
      });
    }

    refreshInterface();
  }

  static async #save(_event, _target) {
    const mappingsInputs = [...this.element.querySelectorAll("input[type='hidden'][data-condition-id]")];
    const mappings = {};
    for (const input of mappingsInputs) {
      const statusId = input.value;
      if (statusId) mappings[input.dataset.conditionId] = statusId;
    }

    await game.settings.set(MODULE_ID, SETTING_KEY, mappings);
    ui.notifications.info(
      isFeatureEnabled("conditionStatusSync")
        ? "Vínculos de condições salvos; a sincronização foi iniciada."
        : "Vínculos de condições salvos; a sincronização permanece pausada.",
    );
    this.close();
  }
}

class StateStatusMappingApp extends ConditionStatusMappingApp {
  static DEFAULT_OPTIONS = {
    ...ConditionStatusMappingApp.DEFAULT_OPTIONS,
    id: "paranormal-tweaks-state-status-mapping",
    classes: ["paranormal-tweaks", "paranormal-tweaks-state-mapping"],
    window: {
      ...ConditionStatusMappingApp.DEFAULT_OPTIONS.window,
      title: "Vincular Pavor, Lesões e Traumas aos Status Effects do Foundry",
      contentClasses: ["pt-state-status-mapping-window"],
    },
    actions: {
      save: StateStatusMappingApp.#save,
    },
  };

  static PARTS = {
    body: {
      template: `modules/${MODULE_ID}/templates/state-status-mapping.hbs`,
      scrollable: [".pt-state-status-mapping__list"],
    },
  };

  static ROW_NOUN = "estados";

  async _prepareContext() {
    const mappings = getStateMappings();
    const registered = getRegisteredStatusEffects()
      .map(({ id, config }) => ({
        id,
        label: statusEffectLabel(config, id),
        unavailable: false,
      }))
      .sort((a, b) => a.label.localeCompare(b.label, game.i18n.lang ?? "pt-BR"));

    const rows = stateMappingDefinitions().map(({ id, label }) => {
      const selectedId = mappings[id] ?? "";
      const statusOptions = [...registered];
      const selectedStatus = registered.find((status) => status.id === selectedId);
      const selectedLabel = selectedStatus?.label
        ?? (selectedId ? `Efeito não registrado (${selectedId})` : "");
      if (selectedId && !selectedStatus) {
        statusOptions.push({
          id: selectedId,
          label: selectedLabel,
          unavailable: true,
        });
      }

      return {
        id,
        label,
        searchText: `${label} ${id}`.toLocaleLowerCase(game.i18n.lang ?? "pt-BR"),
        isLinked: Boolean(selectedId),
        selectedId,
        selectedLabel,
        statusOptions: statusOptions.map((status) => ({
          ...status,
          selected: status.id === selectedId,
          searchText: `${status.label} ${status.id}`.toLocaleLowerCase(game.i18n.lang ?? "pt-BR"),
        })),
      };
    });

    return {
      rows,
      linkedCount: rows.filter((row) => row.isLinked).length,
      noStatuses: registered.length === 0,
      registeredCount: registered.length,
      syncEnabled: isFeatureEnabled("conditionStatusSync"),
    };
  }

  static async #save(_event, _target) {
    const mappingsInputs = [...this.element.querySelectorAll("input[type='hidden'][data-condition-id]")];
    const mappings = {};
    for (const input of mappingsInputs) {
      const statusId = input.value;
      if (statusId) mappings[input.dataset.conditionId] = statusId;
    }

    await game.settings.set(MODULE_ID, STATE_SETTING_KEY, mappings);
    ui.notifications.info(
      isFeatureEnabled("conditionStatusSync")
        ? "Vínculos de Pavor, Lesões e Traumas salvos; a sincronização foi iniciada."
        : "Vínculos de Pavor, Lesões e Traumas salvos; a sincronização permanece pausada.",
    );
    this.close();
  }
}

export function registerConditionStatusSync() {
  if (game.system?.id !== SYSTEM_ID) return;

  game.settings.register(MODULE_ID, SETTING_KEY, {
    name: "Vínculos de condições do OP2",
    hint: "Relaciona condições mecânicas do OP2 a Status Effects registrados no Foundry.",
    scope: "world",
    config: false,
    type: Object,
    default: {},
    onChange: (mappings) => {
      if (!game.user?.isGM || !isTargetSystem() || !isFeatureEnabled("conditionStatusSync")) return;
      const safeMappings = mappings && typeof mappings === "object" && !Array.isArray(mappings)
        ? mappings
        : {};
      const previousMappings = lastKnownConditionMappings ?? getMappings();
      const currentStateMappings = lastKnownStateMappings ?? getStateMappings();
      lastKnownConditionMappings = safeMappings;
      const staleStatusIds = removedStatusIdsFromMappings(
        { ...previousMappings, ...currentStateMappings },
        { ...safeMappings, ...currentStateMappings },
      );
      void reconcileAllActorsWithMappings(safeMappings, currentStateMappings, staleStatusIds);
    },
  });

  game.settings.registerMenu(MODULE_ID, SETTING_KEY, {
    name: "Vincular condições OP2 e Status Effects",
    label: "Configurar vínculos",
    hint: "Escolha qual Status Effect do Foundry representa cada condição do Ordem Paranormal 2.",
    icon: "fa-solid fa-link",
    type: ConditionStatusMappingApp,
    restricted: true,
  });

  game.settings.register(MODULE_ID, STATE_SETTING_KEY, {
    name: "Vínculos de Pavor, Lesões e Traumas",
    hint: "Relaciona Pavor e cada Lesão/Trauma permanente a Status Effects independentes dos vínculos de condições.",
    scope: "world",
    config: false,
    type: Object,
    default: {},
    onChange: (mappings) => {
      if (!game.user?.isGM || !isTargetSystem() || !isFeatureEnabled("conditionStatusSync")) return;
      const safeMappings = mappings && typeof mappings === "object" && !Array.isArray(mappings)
        ? mappings
        : {};
      const previousMappings = lastKnownStateMappings ?? getStateMappings();
      const currentConditionMappings = lastKnownConditionMappings ?? getMappings();
      lastKnownStateMappings = safeMappings;
      const staleStatusIds = removedStatusIdsFromMappings(
        { ...currentConditionMappings, ...previousMappings },
        { ...currentConditionMappings, ...safeMappings },
      );
      void reconcileAllActorsWithMappings(currentConditionMappings, safeMappings, staleStatusIds);
    },
  });

  game.settings.registerMenu(MODULE_ID, STATE_SETTING_KEY, {
    name: "Vincular Pavor, Lesões e Traumas",
    label: "Configurar vínculos",
    hint: "Escolha qual Status Effect do Foundry representa Pavor e cada Lesão/Trauma permanente.",
    icon: "fa-solid fa-link",
    type: StateStatusMappingApp,
    restricted: true,
  });

  lastKnownConditionMappings = getMappings();
  lastKnownStateMappings = getStateMappings();

  Hooks.once("ready", () => {
    if (!isTargetSystem()) return;
    Hooks.on("updateActor", onUpdateActor);
    Hooks.on("updateToken", onUpdateToken);
    Hooks.on("createActiveEffect", onCreateActiveEffect);
    Hooks.on("updateActiveEffect", onUpdateActiveEffect);
    Hooks.on("deleteActiveEffect", onDeleteActiveEffect);

    // Remember current effects so later updates can remove their previous status IDs.
    rememberAllEffects();

    if (game.user?.isGM) void reconcileAllActors();
    Hooks.on("canvasReady", () => {
      if (game.user?.isGM) void reconcileAllActors();
    });
    Hooks.on(FEATURE_CHANGED_HOOK, (feature, enabled) => {
      if (feature !== "conditionStatusSync" || enabled !== true) return;
      rememberAllEffects();
      if (!game.user?.isGM) return;
      const currentMappings = getMappings();
      const currentStateMappings = getStateMappings();
      const staleStatusIds = removedStatusIdsFromMappings(
        {
          ...(lastKnownConditionMappings ?? currentMappings),
          ...(lastKnownStateMappings ?? currentStateMappings),
        },
        { ...currentMappings, ...currentStateMappings },
      );
      lastKnownConditionMappings = currentMappings;
      lastKnownStateMappings = currentStateMappings;
      void reconcileAllActorsWithMappings(currentMappings, currentStateMappings, staleStatusIds);
    });
    console.info(`[${MODULE_ID}] OP2 / Foundry condition synchronization hooks registered.`);
  });
}

async function reconcileAllActorsWithMappings(
  mappings = getMappings(),
  stateMappings = getStateMappings(),
  staleStatusIds = [],
) {
  if (!isFeatureEnabled("conditionStatusSync") || !game.user?.isGM || !isTargetSystem()) return;
  const actors = new Map();
  for (const actor of game.actors ?? []) {
    if (isSupportedActor(actor)) actors.set(actor.uuid, actor);
  }
  for (const token of globalThis.canvas?.tokens?.placeables ?? []) {
    const actor = token.actor;
    if (isSupportedActor(actor)) actors.set(actor.uuid, actor);
  }
  for (const actor of actors.values()) {
    await queueActor(actor, () => reconcileActor(actor, mappings, stateMappings, staleStatusIds));
  }
}
