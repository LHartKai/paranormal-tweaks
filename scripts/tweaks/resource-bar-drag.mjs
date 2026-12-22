/**
 * Adds pointer-drag adjustment to the system's existing PV/PD tally buttons.
 * The original click action remains untouched; a drag commits once on pointerup.
 */

export const RESOURCE_BAR_SELECTOR = ".op2-tracos";
export const RESOURCE_PIP_SELECTOR = ".op2-traco";
export const RESOURCE_DRAG_THRESHOLD = 5;
export const RESOURCE_DRAG_HIT_RADIUS = 18;
import { FEATURE_CHANGED_HOOK, isFeatureEnabled } from "./module-settings.mjs";

const SYSTEM_ID = "ordem-paranormal-2e";

const activeStates = new WeakMap();
const activeElements = new Set();
const savedBarStyles = new WeakMap();

function expandedContains(rect, x, y, padding) {
  return x >= rect.left - padding
    && x <= rect.right + padding
    && y >= rect.top - padding
    && y <= rect.bottom + padding;
}

/**
 * Resolve the nearest tally value under a pointer position.
 * Geometry is supplied explicitly so this behavior can be unit tested without a DOM.
 */
export function resourceValueAtPosition({
  pips,
  barRect,
  x,
  y,
  maxDistance = RESOURCE_DRAG_HIT_RADIUS,
}) {
  if (!Array.isArray(pips) || pips.length === 0 || !barRect) return null;
  if (![x, y, barRect.left, barRect.right, barRect.top, barRect.bottom].every(Number.isFinite)) return null;
  if (!expandedContains(barRect, x, y, maxDistance)) return null;

  const first = pips.reduce((lowest, pip) => (
    Number(pip.value) < Number(lowest.value) ? pip : lowest
  ));
  const firstCenterY = (first.top + first.bottom) / 2;
  // Dragging just to the left of the first tally clears the resource to zero.
  if (x < first.left && Math.abs(y - firstCenterY) <= maxDistance) return 0;

  let nearestValue = null;
  let nearestDistance = maxDistance;
  for (const pip of pips) {
    const centerX = (pip.left + pip.right) / 2;
    const centerY = (pip.top + pip.bottom) / 2;
    const distance = Math.hypot(x - centerX, y - centerY);
    if (distance <= nearestDistance) {
      nearestDistance = distance;
      nearestValue = Number(pip.value);
    }
  }
  return Number.isInteger(nearestValue) ? nearestValue : null;
}

function readPipGeometry(bar) {
  return [...bar.querySelectorAll(RESOURCE_PIP_SELECTOR)].map((button) => {
    const rect = button.getBoundingClientRect();
    return {
      value: Number(button.dataset.valor),
      left: rect.left,
      right: rect.right,
      top: rect.top,
      bottom: rect.bottom,
    };
  }).filter((pip) => Number.isInteger(pip.value));
}

function previewResourceValue(drag, value) {
  for (const button of drag.buttons) {
    button.classList.toggle("op2-traco--cheio", Number(button.dataset.valor) <= value);
  }
  const input = drag.bar.closest(".op2-recurso")?.querySelector(".op2-recurso__valor");
  if (input) input.value = String(value);
}

function clearPreview(drag) {
  previewResourceValue(drag, drag.startValue);
}

function stopTracking(state) {
  if (!state.drag) return null;
  const drag = state.drag;
  document.removeEventListener("pointermove", drag.onMove, true);
  document.removeEventListener("pointerup", drag.onUp, true);
  document.removeEventListener("pointercancel", drag.onCancel, true);
  state.drag = null;
  return drag;
}

function attachDragListeners(state, drag) {
  drag.onMove = (event) => {
    if (event.pointerId !== drag.pointerId) return;
    if (!isFeatureEnabled("resourceBarDrag")) {
      const cancelled = stopTracking(state);
      if (cancelled) {
        cancelled.bar.classList.remove("op2-tracos--arrastando");
        if (cancelled.dragging) clearPreview(cancelled);
      }
      return;
    }

    if (!drag.dragging) {
      const distance = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY);
      if (distance < RESOURCE_DRAG_THRESHOLD) return;
      drag.dragging = true;
      drag.bar.classList.add("op2-tracos--arrastando");
    }

    const value = resourceValueAtPosition({
      pips: readPipGeometry(drag.bar),
      barRect: drag.bar.getBoundingClientRect(),
      x: event.clientX,
      y: event.clientY,
    });
    if (value !== null) {
      drag.value = value;
      previewResourceValue(drag, value);
    }
    event.preventDefault();
  };

  drag.onUp = (event) => {
    if (event.pointerId !== drag.pointerId) return;
    const finished = stopTracking(state);
    if (!finished) return;
    finished.bar.classList.remove("op2-tracos--arrastando");
    if (!isFeatureEnabled("resourceBarDrag")) {
      if (finished.dragging) clearPreview(finished);
      return;
    }

    if (!finished.dragging) return;

    state.suppressNextClick = true;
    state.suppressTimer = globalThis.setTimeout(() => {
      state.suppressNextClick = false;
      state.suppressTimer = null;
    }, 0);

    if (finished.value === finished.startValue) return;

    const path = `system.recursos.${finished.resource}.value`;
    Promise.resolve(state.sheet.actor.update({ [path]: finished.value })).catch((error) => {
      clearPreview(finished);
      console.error("[paranormal-tweaks] Could not update dragged resource bar.", error);
    });
  };

  drag.onCancel = (event) => {
    if (event.pointerId !== drag.pointerId) return;
    const cancelled = stopTracking(state);
    if (!cancelled) return;
    cancelled.bar.classList.remove("op2-tracos--arrastando");
    if (cancelled.dragging) clearPreview(cancelled);
  };

  document.addEventListener("pointermove", drag.onMove, true);
  document.addEventListener("pointerup", drag.onUp, true);
  document.addEventListener("pointercancel", drag.onCancel, true);
}

/**
 * Attach to a rendered ActorSheetV2 element. Called by the renderActorSheetV2 hook.
 */
export function enableResourceBarDrag(sheet, element) {
  if (!isFeatureEnabled("resourceBarDrag")) return false;
  if (game.system?.id !== SYSTEM_ID || !sheet?.actor || sheet.isEditable !== true) return false;
  if (!element?.querySelector?.(`${RESOURCE_BAR_SELECTOR} ${RESOURCE_PIP_SELECTOR}[data-recurso]`)) return false;
  if (activeStates.has(element)) return false;

  const state = { sheet, drag: null, suppressNextClick: false, suppressTimer: null };
  activeStates.set(element, state);
  activeElements.add(element);

  element.addEventListener("pointerdown", (event) => {
    if (!isFeatureEnabled("resourceBarDrag") || !event.isPrimary || event.button !== 0 || state.drag) return;
    const button = event.target?.closest?.(RESOURCE_PIP_SELECTOR);
    const bar = button?.closest(RESOURCE_BAR_SELECTOR);
    if (!button || !bar || !element.contains(bar) || button.disabled) return;

    const resource = button.dataset.recurso;
    const value = Number(button.dataset.valor);
    const startValue = Number(sheet.actor.system?.recursos?.[resource]?.value);
    if (!["pv", "pd"].includes(resource) || !Number.isInteger(value) || !Number.isFinite(startValue)) return;

    if (state.suppressTimer !== null) globalThis.clearTimeout(state.suppressTimer);
    state.suppressTimer = null;
    state.suppressNextClick = false;

    const drag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      resource,
      startValue,
      value,
      bar,
      buttons: [...bar.querySelectorAll(RESOURCE_PIP_SELECTOR)],
      dragging: false,
    };
    state.drag = drag;
    attachDragListeners(state, drag);
  });

  // A drag is committed on pointerup; suppress the synthetic click that follows it.
  // A normal press/release never sets this flag, so the system's original click action
  // (including its "click the current pip to decrease by one" behavior) is preserved.
  element.addEventListener("click", (event) => {
    if (!state.suppressNextClick || !event.target?.closest?.(RESOURCE_BAR_SELECTOR)) return;
    state.suppressNextClick = false;
    if (state.suppressTimer !== null) globalThis.clearTimeout(state.suppressTimer);
    state.suppressTimer = null;
    event.preventDefault();
    event.stopImmediatePropagation();
  }, true);

  updateResourceBarDragAppearance(element, true);
  return true;
}

function updateResourceBarDragAppearance(element, enabled) {
  for (const bar of element?.querySelectorAll?.(RESOURCE_BAR_SELECTOR) ?? []) {
    let saved = savedBarStyles.get(bar);
    const buttons = [...bar.querySelectorAll(RESOURCE_PIP_SELECTOR)];
    if (enabled) {
      if (!saved) {
        saved = {
          touchAction: bar.style.touchAction,
          cursor: bar.style.cursor,
          buttons: buttons.map((button) => ({ button, cursor: button.style.cursor })),
        };
        savedBarStyles.set(bar, saved);
      }
      bar.style.touchAction = "none";
      bar.style.cursor = "ew-resize";
      for (const button of buttons) button.style.cursor = "ew-resize";
    } else if (saved) {
      bar.style.touchAction = saved.touchAction;
      bar.style.cursor = saved.cursor;
      for (const item of saved.buttons) item.button.style.cursor = item.cursor;
      savedBarStyles.delete(bar);
    }
  }
}

function refreshResourceBarDrag(enabled) {
  for (const element of [...activeElements]) {
    if (!element?.isConnected) {
      activeElements.delete(element);
      continue;
    }
    const state = activeStates.get(element);
    if (!enabled && state?.drag) {
      const cancelled = stopTracking(state);
      if (cancelled) {
        cancelled.bar.classList.remove("op2-tracos--arrastando");
        if (cancelled.dragging) clearPreview(cancelled);
      }
    }
    updateResourceBarDragAppearance(element, enabled);
  }

  if (!enabled) return;
  for (const application of Object.values(globalThis.ui?.windows ?? {})) {
    const element = application?.element?.[0] ?? application?.element;
    if (application?.actor && element?.querySelector) enableResourceBarDrag(application, element);
  }
}

export function registerResourceBarDrag() {
  Hooks.on("renderActorSheetV2", (sheet, element) => {
    enableResourceBarDrag(sheet, element);
  });
  Hooks.on(FEATURE_CHANGED_HOOK, (feature, enabled) => {
    if (feature === "resourceBarDrag") refreshResourceBarDrag(enabled === true);
  });
  const onApplicationClose = (application) => {
    const element = application?.element?.[0] ?? application?.element
      ?? [...activeElements].find((candidate) => activeStates.get(candidate)?.sheet === application);
    if (!element) return;

    const state = activeStates.get(element);
    if (state?.drag) {
      const cancelled = stopTracking(state);
      if (cancelled) {
        cancelled.bar.classList.remove("op2-tracos--arrastando");
        if (cancelled.dragging) clearPreview(cancelled);
      }
    }
    if (state?.suppressTimer !== null && state?.suppressTimer !== undefined) {
      globalThis.clearTimeout(state.suppressTimer);
      state.suppressTimer = null;
    }
    if (state) state.suppressNextClick = false;
    updateResourceBarDragAppearance(element, false);
    activeElements.delete(element);
  };
  Hooks.on("closeApplicationV1", onApplicationClose);
  Hooks.on("closeApplicationV2", onApplicationClose);
}
