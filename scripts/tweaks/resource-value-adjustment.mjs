/**
 * Allows relative adjustments in the OP2 PV/PD current and maximum fields.
 *
 * Plain numbers keep the native sheet behavior (absolute assignment). A
 * leading + or - applies a delta to the saved value instead. The OP2 sheet
 * fields are temporarily switched from number to text so the browser does
 * not strip the leading plus sign before we can interpret it.
 */

import { FEATURE_CHANGED_HOOK, isFeatureEnabled } from "./module-settings.mjs";

const SYSTEM_ID = "ordem-paranormal-2e";
export const RESOURCE_VALUE_INPUT_SELECTOR = ".op2-recurso__valor, .op2-recurso__max";
export const RESOURCE_VALUE_ADJUSTMENT_HINT =
  "Digite +5 para adicionar, -5 para reduzir ou um número sem sinal para definir o valor.";

const activeStates = new WeakMap();
const activeElements = new Set();

/**
 * Parse a field entry. Only a leading sign makes it relative; unsigned values
 * are left to the OP2 form's original absolute-value submission.
 *
 * @returns {{kind: "absolute"}|{kind: "invalid"}|{kind: "relative", delta: number}}
 */
export function parseResourceAdjustmentInput(value) {
  const input = String(value ?? "").trim();
  if (!input.startsWith("+") && !input.startsWith("-")) return { kind: "absolute" };

  const match = input.match(/^([+-])\s*(\d+)$/);
  if (!match) return { kind: "invalid" };

  const magnitude = Number(match[2]);
  if (!Number.isSafeInteger(magnitude)) return { kind: "invalid" };

  return {
    kind: "relative",
    delta: match[1] === "+" ? magnitude : -magnitude,
  };
}

/**
 * Apply a signed delta to a resource field. Maximum values follow the OP2
 * schema's min: 0; current values keep the schema's existing unrestricted floor.
 */
export function calculateAdjustedResourceValue(currentValue, delta, field) {
  const current = Number(currentValue);
  if (!Number.isSafeInteger(current) || !Number.isSafeInteger(delta)) return null;

  const next = current + delta;
  if (!Number.isSafeInteger(next)) return null;
  return field === "max" ? Math.max(0, next) : next;
}

function resourceFieldFromInput(input) {
  const name = String(input?.name ?? input?.getAttribute?.("name") ?? "");
  const match = name.match(/^system\.recursos\.(pv|pd)\.(value|max)$/);
  if (!match) return null;
  return { resource: match[1], field: match[2], path: name };
}

/**
 * Process one PV/PD field. Returns handled:false for ordinary absolute input.
 * This helper is exported so the delta behavior can be tested without Foundry.
 */
export async function applyRelativeResourceInput(sheet, input) {
  const descriptor = resourceFieldFromInput(input);
  if (!descriptor) return { handled: false };

  const parsed = parseResourceAdjustmentInput(input?.value);
  if (parsed.kind === "absolute") return { handled: false };

  const currentValue = sheet?.actor?.system?.recursos?.[descriptor.resource]?.[descriptor.field];
  const current = Number(currentValue);

  if (parsed.kind === "invalid") {
    return { handled: true, success: false, value: currentValue, reason: "invalid-input" };
  }

  const nextValue = calculateAdjustedResourceValue(current, parsed.delta, descriptor.field);
  if (nextValue === null) {
    return { handled: true, success: false, value: currentValue, reason: "invalid-result" };
  }

  const previousInput = input.value;
  input.value = String(nextValue);
  try {
    await sheet.actor.update({ [descriptor.path]: nextValue });
    return { handled: true, success: true, value: nextValue, path: descriptor.path };
  } catch (error) {
    input.value = previousInput;
    return { handled: true, success: false, value: currentValue, reason: "update-failed", error };
  }
}

function saveInputState(input) {
  return {
    type: input.type,
    inputMode: input.inputMode,
    autocomplete: input.autocomplete,
    title: input.title,
  };
}

function enableRelativeTextInput(input, state) {
  if (!state.inputStates.has(input)) {
    state.inputStates.set(input, saveInputState(input));
  }

  // type=number may sanitize a leading + before the change handler receives it.
  input.type = "text";
  input.inputMode = "text";
  input.autocomplete = "off";
  input.title = RESOURCE_VALUE_ADJUSTMENT_HINT;
}

function restoreRelativeTextInput(input, original) {
  if (!input || !original) return;
  input.type = original.type;
  input.inputMode = original.inputMode;
  input.autocomplete = original.autocomplete;
  input.title = original.title;
}

/** Convert relative entries before Foundry's submitOnChange listener sees them. */
function onResourceFieldChange(state, event) {
  const input = event.target?.closest?.(RESOURCE_VALUE_INPUT_SELECTOR);
  if (!input || !state.element.contains(input)) return;
  if (state.pendingInputs.has(input)) {
    event.preventDefault?.();
    event.stopImmediatePropagation?.();
    return;
  }

  const parsed = parseResourceAdjustmentInput(input.value);
  if (parsed.kind === "absolute") return;

  event.preventDefault?.();
  event.stopImmediatePropagation?.();
  state.pendingInputs.add(input);

  const originalValue = state.sheet.actor.system?.recursos?.[
    resourceFieldFromInput(input)?.resource
  ]?.[resourceFieldFromInput(input)?.field];

  applyRelativeResourceInput(state.sheet, input)
    .then((result) => {
      if (input.isConnected === false) return;
      if (result.success) {
        input.value = String(result.value);
        return;
      }

      input.value = String(result.value ?? originalValue ?? "");
      if (result.reason === "invalid-input" || result.reason === "invalid-result") {
        globalThis.ui?.notifications?.warn?.(
          "Use um número inteiro após + ou -, por exemplo +5 ou -5.",
        );
      } else if (result.reason === "update-failed") {
        console.error("[paranormal-tweaks] Could not adjust OP2 PV/PD value.", result.error);
        globalThis.ui?.notifications?.error?.("Não foi possível atualizar esse recurso.");
      }
    })
    .catch((error) => {
      if (input.isConnected !== false) input.value = String(originalValue ?? "");
      console.error("[paranormal-tweaks] Unexpected error adjusting OP2 PV/PD value.", error);
      globalThis.ui?.notifications?.error?.("Não foi possível atualizar esse recurso.");
    })
    .finally(() => state.pendingInputs.delete(input));
}

function activateState(state) {
  const inputs = [...(state.element.querySelectorAll?.(RESOURCE_VALUE_INPUT_SELECTOR) ?? [])];
  if (inputs.length === 0) return;

  for (const input of inputs) enableRelativeTextInput(input, state);
  if (!state.enabled) {
    state.element.addEventListener("change", state.onChange, true);
    state.element.addEventListener("keydown", state.onKeydown, true);
  }
  state.enabled = true;
}

function deactivateState(state) {
  if (!state.enabled) return;
  state.element.removeEventListener("change", state.onChange, true);
  state.element.removeEventListener("keydown", state.onKeydown, true);
  for (const [input, original] of state.inputStates) {
    restoreRelativeTextInput(input, original);
    state.inputStates.delete(input);
  }
  state.enabled = false;
}

/** Attach to an editable OP2 ActorSheetV2 instance. */
export function enableResourceValueAdjustment(sheet, element) {
  if (globalThis.game?.system?.id !== SYSTEM_ID || !sheet?.actor || sheet.isEditable !== true) return false;
  if (!element?.querySelectorAll?.(RESOURCE_VALUE_INPUT_SELECTOR)) return false;

  let state = activeStates.get(element);
  if (!state) {
    state = {
      sheet,
      element,
      enabled: false,
      inputStates: new Map(),
      pendingInputs: new WeakSet(),
      onChange: null,
      onKeydown: null,
    };
    state.onChange = (event) => onResourceFieldChange(state, event);
    // Enter commonly triggers a form submit directly; process signed input on
    // keydown as well so it cannot submit the literal delta into the NumberField.
    state.onKeydown = (event) => {
      if (event.key !== "Enter") return;
      onResourceFieldChange(state, event);
    };
    activeStates.set(element, state);
    activeElements.add(element);
  }

  if (isFeatureEnabled("resourceValueAdjustment")) activateState(state);
  else deactivateState(state);
  return state.enabled;
}

function cleanupResourceValueAdjustment(element) {
  const state = activeStates.get(element);
  if (!state) return;

  deactivateState(state);
  state.element.removeEventListener("change", state.onChange, true);
  state.element.removeEventListener("keydown", state.onKeydown, true);
  activeElements.delete(element);
  activeStates.delete(element);
}

function getApplicationElement(application) {
  const element = application?.element?.[0] ?? application?.element;
  if (element?.querySelectorAll) return element;
  return [...activeElements].find((candidate) => activeStates.get(candidate)?.sheet === application) ?? null;
}

function refreshResourceValueAdjustment(enabled) {
  for (const element of [...activeElements]) {
    if (!element?.isConnected) {
      activeElements.delete(element);
      continue;
    }

    const state = activeStates.get(element);
    if (!state) continue;
    if (enabled) activateState(state);
    else deactivateState(state);
  }

  if (!enabled) return;
  for (const application of Object.values(globalThis.ui?.windows ?? {})) {
    const element = getApplicationElement(application);
    if (application?.actor && element) enableResourceValueAdjustment(application, element);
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

  const onApplicationClose = (application) => {
    const element = getApplicationElement(application);
    if (element) cleanupResourceValueAdjustment(element);
    else {
      const tracked = [...activeElements].find((candidate) => activeStates.get(candidate)?.sheet === application);
      if (tracked) cleanupResourceValueAdjustment(tracked);
    }
  };
  Hooks.on("closeApplicationV1", onApplicationClose);
  Hooks.on("closeApplicationV2", onApplicationClose);

  Hooks.once("ready", () => {
    if (globalThis.game?.system?.id === SYSTEM_ID && isFeatureEnabled("resourceValueAdjustment")) {
      refreshResourceValueAdjustment(true);
    }
  });
}
