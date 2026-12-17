import {
  activeStatusIdsForEffects,
  conditionsAfterNativeStatusChange,
  mergeInitialConditionStates,
  nativeStatusChangesFromConditions,
  registeredStatusEffectEntries,
  statusIdsForEffect,
  toStringSet,
} from "./condition-sync-core.mjs";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

const MODULE_ID = "paranormal-tweaks";
const SYSTEM_ID = "ordem-paranormal-2e";
const SETTING_KEY = "conditionStatusMapping";
const FALLBACK_CONDITIONS = [
  "caido", "agarrado", "atordoado", "inconsciente", "moribundo",
  "coberturaLeve", "coberturaTotal", "ocultacaoLeve", "ocultacaoTotal",
  "atrapalhado", "apressado", "defendendo", "fintando", "mirando", "empurrado",
];

const effectSnapshots = new Map();
const actorQueues = new Map();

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

function currentActorStatusIds(actor, { excludeEffectId = null } = {}) {
  return activeStatusIdsForEffects(actor?.effects ?? [], { excludeEffectId });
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

async function applyOP2ConditionsToNative(actor, mappings = getMappings()) {
  if (!isSupportedActor(actor)) return;
  const changes = nativeStatusChangesFromConditions(
    actor.system.estado.condicoes,
    mappings,
    currentActorStatusIds(actor),
    getRegisteredStatusIds(),
  );
  for (const { statusId, active } of changes) {
    await actor.toggleStatusEffect(statusId, { active });
  }
}

async function applyNativeStatusesToOP2(actor, affectedStatusIds, mappings = getMappings()) {
  if (!isSupportedActor(actor)) return;
  const affected = toStringSet(affectedStatusIds);
  if (!affected.size) return;

  const activeIds = currentActorStatusIds(actor);
  const currentConditions = toStringSet(actor.system.estado.condicoes);
  const nextConditions = conditionsAfterNativeStatusChange(
    currentConditions,
    mappings,
    affected,
    activeIds,
  );
  if (nextConditions.size === currentConditions.size
    && [...nextConditions].every((condition) => currentConditions.has(condition))) return;

  await actor.update({ "system.estado.condicoes": [...nextConditions] });
}

async function reconcileActor(actor, mappings = getMappings()) {
  if (!isSupportedActor(actor)) return;
  const validStatusIds = getRegisteredStatusIds();
  const activeIds = currentActorStatusIds(actor);
  const conditions = toStringSet(actor.system.estado.condicoes);

  // First install or mapping changes merge both representations. Existing state on
  // either side is retained; subsequent user actions follow their source direction.
  const merged = mergeInitialConditionStates(conditions, mappings, activeIds, validStatusIds);
  const mergedConditions = merged.conditions;
  if (mergedConditions.size !== conditions.size
    || [...mergedConditions].some((condition) => !conditions.has(condition))) {
    await actor.update({ "system.estado.condicoes": [...mergedConditions] });
  }
  await applyOP2ConditionsToNative(actor, mappings);
}

async function reconcileAllActors() {
  if (!game.user?.isGM || !isTargetSystem()) return;
  const actors = new Map();
  for (const actor of game.actors ?? []) {
    if (isSupportedActor(actor)) actors.set(actor.uuid, actor);
  }
  // Include synthetic actors for tokens in the currently viewed scene. Their
  // status effects and OP2 data belong to the token delta, not the base Actor.
  for (const token of globalThis.canvas?.tokens?.placeables ?? []) {
    const actor = token.actor;
    if (isSupportedActor(actor)) actors.set(actor.uuid, actor);
  }
  const mappings = getMappings();
  for (const actor of actors.values()) {
    await queueActor(actor, () => reconcileActor(actor, mappings));
  }
}

function userInitiatedHere(userId) {
  return !userId || userId === game.user.id;
}

function rememberEffect(effect) {
  if (!effect?.uuid) return;
  effectSnapshots.set(effect.uuid, statusIdsForEffect(effect));
}

function onCreateActiveEffect(effect, _options, userId) {
  if (!userInitiatedHere(userId)) return;
  const actor = getActorFromEffect(effect);
  if (!isSupportedActor(actor)) return;
  const affected = statusIdsForEffect(effect);
  rememberEffect(effect);
  if (!affected.size) return;
  void queueActor(actor, () => applyNativeStatusesToOP2(actor, affected))
    .catch((error) => console.error(`[${MODULE_ID}] Could not sync a new Active Effect to OP2.`, error));
}

function onUpdateActiveEffect(effect, changed, _options, userId) {
  if (!userInitiatedHere(userId)) return;
  const actor = getActorFromEffect(effect);
  if (!isSupportedActor(actor)) return;

  const previous = effectSnapshots.get(effect.uuid) ?? statusIdsForEffect(effect);
  const current = statusIdsForEffect(effect);
  const affected = new Set([...previous, ...current]);
  rememberEffect(effect);
  if (!affected.size) return;

  void queueActor(actor, () => applyNativeStatusesToOP2(actor, affected))
    .catch((error) => console.error(`[${MODULE_ID}] Could not sync an updated Active Effect to OP2.`, error));
}

function onDeleteActiveEffect(effect, _options, userId) {
  if (!userInitiatedHere(userId)) return;
  const actor = getActorFromEffect(effect);
  if (!isSupportedActor(actor)) return;

  const affected = effectSnapshots.get(effect.uuid) ?? statusIdsForEffect(effect);
  effectSnapshots.delete(effect.uuid);
  if (!affected.size) return;

  void queueActor(actor, () => applyNativeStatusesToOP2(actor, affected))
    .catch((error) => console.error(`[${MODULE_ID}] Could not sync a removed Active Effect to OP2.`, error));
}

function onUpdateActor(actor, changed, _options, userId) {
  if (!userInitiatedHere(userId) || !isSupportedActor(actor) || !hasConditionFieldChanged(changed)) return;
  void queueActor(actor, () => applyOP2ConditionsToNative(actor))
    .catch((error) => console.error(`[${MODULE_ID}] Could not sync OP2 conditions to Foundry.`, error));
}

function onUpdateToken(token, changed, _options, userId) {
  if (!userInitiatedHere(userId)) return;
  const deltaChanged = changed?.delta?.system?.estado
    && Object.prototype.hasOwnProperty.call(changed.delta.system.estado, "condicoes");
  const dottedChanged = Object.keys(changed ?? {}).some((key) =>
    key.startsWith("delta.system.estado.condicoes"));
  if (!deltaChanged && !dottedChanged) return;

  const actor = token?.actor;
  if (!isSupportedActor(actor)) return;
  void queueActor(actor, () => applyOP2ConditionsToNative(actor))
    .catch((error) => console.error(`[${MODULE_ID}] Could not sync token OP2 conditions to Foundry.`, error));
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
      const options = [
        { id: "", label: "— Não vinculado —", selected: selectedId === "" },
        ...registered.map((status) => ({
          ...status,
          selected: status.id === selectedId,
        })),
      ];
      if (selectedId && !registered.some((status) => status.id === selectedId)) {
        options.push({
          id: selectedId,
          label: `Efeito não registrado (${selectedId})`,
          selected: true,
          unavailable: true,
        });
      }
      const label = conditionLabel(id);
      return {
        id,
        label,
        searchText: `${label} ${id}`.toLocaleLowerCase(game.i18n.lang ?? "pt-BR"),
        isLinked: Boolean(selectedId),
        options,
      };
    });

    return {
      rows,
      linkedCount: rows.filter((row) => row.isLinked).length,
      noStatuses: registered.length === 0,
      registeredCount: registered.length,
    };
  }

  async _onRender(context, options) {
    await super._onRender(context, options);

    const root = this.element;
    if (!root) return;

    const refreshInterface = () => {
      const search = root.querySelector("[data-condition-search]");
      const query = search?.value.trim().toLocaleLowerCase(game.i18n.lang ?? "pt-BR") ?? "";
      const rows = [...root.querySelectorAll("[data-condition-row]")];
      let linkedCount = 0;
      let visibleCount = 0;

      for (const row of rows) {
        const select = row.querySelector("select[data-condition-id]");
        const linked = Boolean(select?.value);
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
      root.addEventListener("input", (event) => {
        if (event.target.matches("[data-condition-search]")) refreshInterface();
      });
      root.addEventListener("change", (event) => {
        if (event.target.matches("select[data-condition-id]")) refreshInterface();
      });
    }

    refreshInterface();
  }

  static async #save(_event, _target) {
    const selects = [...this.element.querySelectorAll("select[data-condition-id]")];
    const mappings = {};
    for (const select of selects) {
      const statusId = select.value;
      if (statusId) mappings[select.dataset.conditionId] = statusId;
    }

    await game.settings.set(MODULE_ID, SETTING_KEY, mappings);
    ui.notifications.info("Vínculos de condições salvos; a sincronização foi iniciada.");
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
      if (!game.user?.isGM || !isTargetSystem()) return;
      const safeMappings = mappings && typeof mappings === "object" && !Array.isArray(mappings)
        ? mappings
        : {};
      void reconcileAllActorsWithMappings(safeMappings);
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

  Hooks.once("ready", () => {
    if (!isTargetSystem()) return;
    Hooks.on("updateActor", onUpdateActor);
    Hooks.on("updateToken", onUpdateToken);
    Hooks.on("createActiveEffect", onCreateActiveEffect);
    Hooks.on("updateActiveEffect", onUpdateActiveEffect);
    Hooks.on("deleteActiveEffect", onDeleteActiveEffect);

    // Remember current effects so later updates can remove their previous status IDs.
    for (const actor of game.actors ?? []) {
      for (const effect of actor.effects ?? []) rememberEffect(effect);
    }
    for (const token of globalThis.canvas?.tokens?.placeables ?? []) {
      for (const effect of token.actor?.effects ?? []) rememberEffect(effect);
    }

    if (game.user?.isGM) void reconcileAllActors();
    Hooks.on("canvasReady", () => {
      if (game.user?.isGM) void reconcileAllActors();
    });
    console.info(`[${MODULE_ID}] OP2 / Foundry condition synchronization enabled.`);
  });
}

async function reconcileAllActorsWithMappings(mappings) {
  if (!game.user?.isGM || !isTargetSystem()) return;
  const actors = new Map();
  for (const actor of game.actors ?? []) {
    if (isSupportedActor(actor)) actors.set(actor.uuid, actor);
  }
  for (const token of globalThis.canvas?.tokens?.placeables ?? []) {
    const actor = token.actor;
    if (isSupportedActor(actor)) actors.set(actor.uuid, actor);
  }
  for (const actor of actors.values()) {
    await queueActor(actor, () => reconcileActor(actor, mappings));
  }
}
