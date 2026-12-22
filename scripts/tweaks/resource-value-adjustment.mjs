/**
 * Allows signed adjustments in the current PV/PD fields on OP2 actor sheets.
 * An input such as +5 or -5 is applied to the latest stored resource value;
 * unsigned input keeps the system's original absolute-value form behavior.
 */

import { FEATURE_CHANGED_HOOK, isFeatureEnabled } from "./module-settings.mjs";

const SYSTEM_ID = "ordem-paranormal-2e";

export const RESOURCE_VALUE_INPUT_SELECTOR = [
  '.op2-recurso__valor[name="system.recursos.pv.value"]',
  '.op2-recurso__valor[name="system.recursos.pd.value"]',
].join(", ");

/**
 * Parse a signed integer adjustment.
 * Returns null for an ordinary absolute value and { valid: false } for malformed signed input.
 */
export function parseRelativeResourceInput(rawValue) {
  const value = String(rawValue ?? "").trim();
  if (!/^[+-]/.test(value)) return null;

  const match = value.match(/^([+-])\s*(\d+)$/);
  if (!match) return { valid: false };

  const amount = Number(match[2]);
  if (!Number.isSafeInteger(amount)) return { valid: false };

  return {
    valid: true,
    delta: match[1] === "+" ? amount : -amount,
  };
}

/** Extract only the native current-PV/current-PD field path; max fields never match. */
export function resourceKeyFromInputName(name) {
  const match = String(name ?? "").match(/^system\.recursos\.(pv|pd)\.value$/);
  return match?.[1] ?? null;
}

/** Calculate an adjustment without imposing a floor; OP2's resource value has no min constraint. */
export function calculateRelativeResourceValue(currentValue, delta) {
  if (!Number.isSafeInteger(currentValue) || !Number.isSafeInteger(delta)) return null;
  const nextValue = currentValue + delta;
  return Number.isSafeInteger(nextValue) ? nextValue : null;
}

function restoreInputAttribute(input, name, value) {
  if (value === null || value === undefined) input.removeAttribute(name);
  else input.setAttribute(name, value);
}

function restoreInputs(state) {
  for (const [input, attributes] of state.savedInputs) {
    restoreInputAttribute(input, "type", attributes.type);
    restoreInputAttribute(input, "inputmode", attributes.inputmode);
  }
  state.savedInputs.clear();
}

function showInvalidInput(input, actor, resource) {
  const current = actor.system?.recursos?.[resource]?.value;
  if (Number.isSafeInteger(Number(current))) input.value = String(current);
  globalThis.ui?.notifications?.warn?.("Use um número inteiro após + ou - para ajustar PV ou PD.");
}

function queueRelativeUpdate(state, input, resource, delta) {
  const requestId = (state.requestIds[resource] ?? 0) + 1;
  state.requestIds[resource] = requestId;

  const previous = state.queues[resource] ?? Promise.resolve();
  state.queues[resource] = Promise.resolve(previous)
    .catch(() => undefined)
    .then(async () => {
      if (!state.enabled || !isFeatureEnabled("resourceValueAdjustment")) return;

      // Read the live document after the previous queued update completes.
      // This keeps rapid +5/-2 entries cumulative and in order.
      const currentValue = Number(state.sheet.actor.system?.recursos?.[resource]?.value);
      if (!Number.isSafeInteger(currentValue)) {
        throw new Error(`Invalid current value for ${resource.toUpperCase()}.`);
      }

      const nextValue = calculateRelativeResourceValue(currentValue, delta);
      if (nextValue === null) throw new Error("The adjusted resource value is outside the supported integer range.");

      await state.sheet.actor.update({
        [`system.recursos.${resource}.value`]: nextValue,
      });

      if (input.isConnected && state.requestIds[resource] === requestId) {
        input.value = String(nextValue);
      }
    })
    .catch((error) => {
      if (input.isConnected && state.requestIds[resource] === requestId) {
        const currentValue = state.sheet.actor.system?.recursos?.[resource]?.value;
        if (Number.isSafeInteger(Number(currentValue))) input.value = String(currentValue);
      }
      console.error("[paranormal-tweaks] Could not apply a relative PV/PD adjustment.", error);
      globalThis.ui?.notifications?.error?.("Não foi possível ajustar PV ou PD.");
    });
}

function onResourceFieldChange(state, event) {
  if (!state.enabled || !isFeatureEnabled("resourceValueAdjustment")) return;

  const input = event.target?.closest?.(RESOURCE_VALUE_INPUT_SELECTOR);
  if (!input || !state.element.contains(input)) return;

  const resource = resourceKeyFromInputName(input.name);
  if (!resource) return;

  const parsed = parseRelativeResourceInput(input.value);
  if (parsed === null) return;

  // Prevent Foundry's submitOnChange handler from saving an expression as a NumberField.
  event.preventDefault();
  event.stopImmediatePropagation();

  if (!parsed.valid) {
    showInvalidInput(input, state.sheet.actor, resource);
    return;
  }

  queueRelativeUpdate(state, input, resource, parsed.delta);
}

function enableState(state) {
  if (!state.listenerAttached) {
    // Capture before the system's bubbling submitOnChange handler sees the expression.
    state.element.addEventListener("change", state.onChange, true);
    state.listenerAttached = true;
  }

  state.enabled = true;
  for (const input of state.element.querySelectorAll(RESOURCE_VALUE_INPUT_SELECTOR)) {
    if (!state.savedInputs.has(input)) {
      state.savedInputs.set(input, {
        type: input.getAttribute("type"),
        inputmode: input.getAttribute("inputmode"),
      });
    }
    // A number input may normalize the leading + away. Text preserves the signed expression.
    input.setAttribute("type", "text");
    input.setAttribute("inputmode", "text");
  }
}

/** Attach to an editable OP2 ActorSheetV2 element. */
export function enableResourceValueAdjustment(sheet, element) {
  if (!isFeatureEnabled("resourceValueAdjustment")) return false;
  if (globalThis.game?.system?.id !== SYSTEM_ID || !sheet?.actor || sheet.isEditable !== true) return false;
  if (!element?.querySelectorAll?.(RESOURCE_VALUE_INPUT_SELECTOR)?.length) return false;

  let state = activeStates.get(element);
  if (!state) {
    state = {
      sheet,
      element,
      enabled: false,
      listenerAttached: false,
      savedInputs: new Map(),
      queues: {},
      requestIds: {},
      onChange: null,
    };
    state.onChange = (event) => onResourceFieldChange(state, event);
    activeStates.set(element, state);
    activeElements.add(element);
  } else {
    state.sheet = sheet;
  }

  enableState(state);
  return true;
}

const activeStates = new WeakMap();
const activeElements = new Set();

function disableState(state, { closing = false } = {}) {
  state.enabled = false;
  if (state.listenerAttached) {
    state.element.removeEventListener("change", state.onChange, true);
    state.listenerAttached = false;
  }
  restoreInputs(state);

  if (closing) {
    activeElements.delete(state.element);
    activeStates.delete(state.element);
  }
}

function refreshResourceValueAdjustment(enabled) {
  for (const element of [...activeElements]) {
    if (!element?.isConnected) {
      activeElements.delete(element);
      continue;
    }

    const state = activeStates.get(element);
    if (!state) continue;
    if (enabled) enableState(state);
    else disableState(state);
  }

  if (!enabled) return;
  for (const application of Object.values(globalThis.ui?.windows ?? {})) {
    const element = application?.element?.[0] ?? application?.element;
    if (application?.actor && element?.querySelectorAll) {
      enableResourceValueAdjustment(application, element);
    }
  }
}

export function registerResourceValueAdjustment() {
  Hooks.on("renderActorSheetV2", (sheet, element) => {
    enableResourceValueAdjustment(sheet, element);
  });

  Hooks.on(FEATURE_CHANGED_HOOK, (feature, enabled) => {
    if (feature === "resourceValueAdjustment") {
      refreshResourceValueAdjustment(enabled === true);
    }
  });

  Hooks.on("closeApplication", (application) => {
    const element = application?.element?.[0] ?? application?.element;
    if (!element) return;
    const state = activeStates.get(element);
    if (state) disableState(state, { closing: true });
  });
}
