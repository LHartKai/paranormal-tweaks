/**
 * Canvas-only representation of the OP2 character's stored bonus dice.
 *
 * The system remains the source of truth: this adapter only reads
 * actor.system.estado.bonus and never changes actor data or roll behavior.
 */
import { FEATURE_CHANGED_HOOK, isFeatureEnabled } from "./module-settings.mjs";

const MODULE_ID = "paranormal-tweaks";
const SYSTEM_ID = "ordem-paranormal-2e";
export const STORED_DICE_FEATURE = "storedDiceTokenOverlay";
export const STORED_DICE_OVERLAY_KEY = "_ptStoredDiceOverlay";
const STORED_DICE_PATH = "system.estado.bonus";
const DIE_KEYS = new Set(["d4", "d6", "d8", "d10", "d12", "d20"]);
const DIE_STYLE_CACHE = new Map();
const STORED_DICE_REMOVAL_ACTION = "removeStoredDie";
const removalQueues = new WeakMap();
let BASE_DIE_SIZE = null;
let storedDiceRemovalHotkeyPressed = false;

export function isStoredDiceRemovalHotkeyPressed() {
  return storedDiceRemovalHotkeyPressed;
}

/** A cleared keybinding means direct clicks are the removal gesture. */
export function hasConfiguredStoredDiceRemovalHotkey(keybindings = globalThis.game?.keybindings) {
  if (typeof keybindings?.get !== "function") return false;
  try {
    const bindings = keybindings.get(MODULE_ID, STORED_DICE_REMOVAL_ACTION);
    return Array.isArray(bindings) && bindings.length > 0;
  } catch {
    return false;
  }
}

/** Whether this user's pointer click should remove a stored die right now. */
export function canRemoveStoredDie(actor, {
  keybindings = globalThis.game?.keybindings,
  hotkeyPressed = storedDiceRemovalHotkeyPressed,
} = {}) {
  if (actor?.type !== "personagem" || actor.isOwner !== true) return false;
  return !hasConfiguredStoredDiceRemovalHotkey(keybindings) || hotkeyPressed === true;
}

function setStoredDiceRemovalHotkeyPressed(pressed) {
  storedDiceRemovalHotkeyPressed = pressed === true;
  refreshStoredDiceRemovalCursors();
}

function updateStoredDieBadgeCursor(badge, actor) {
  badge.cursor = canRemoveStoredDie(actor) ? "pointer" : "default";
}

function refreshStoredDiceRemovalCursors() {
  for (const token of globalThis.canvas?.tokens?.placeables ?? []) {
    const overlay = token?.[STORED_DICE_OVERLAY_KEY];
    if (!overlay) continue;
    for (const badge of overlay.children ?? []) {
      updateStoredDieBadgeCursor(badge, token.actor);
    }
  }
}

/**
 * Register a configurable hold-to-remove key in Foundry's native Controls menu.
 * The default is Left Alt; users can rebind it through Configure Controls.
 */
export function registerStoredDiceRemovalHotkey(keybindings = globalThis.game?.keybindings) {
  if (typeof keybindings?.register !== "function") return false;

  keybindings.register(MODULE_ID, STORED_DICE_REMOVAL_ACTION, {
    name: "Remover dado guardado",
    hint: "Segure a hotkey configurada e clique no dado guardado. Se nenhuma tecla estiver configurada, clique diretamente no dado para removê-lo.",
    editable: [{ key: "AltLeft", logicalKey: "Alt" }],
    onDown: () => setStoredDiceRemovalHotkeyPressed(true),
    onUp: () => setStoredDiceRemovalHotkeyPressed(false),
    repeat: false,
    restricted: false,
  });

  globalThis.window?.addEventListener?.("blur", () => setStoredDiceRemovalHotkeyPressed(false));
  return true;
}

/** Remove exactly the clicked native OP2 bonus entry, only for an actor the user owns. */
export async function removeStoredDieFromActor(actor, storedDie) {
  if (actor?.type !== "personagem" || actor.isOwner !== true) return false;
  const bonus = actor.system?.estado?.bonus;
  if (!Array.isArray(bonus)) return false;

  const matches = (entry) => (
    validDie(entry?.dado) === validDie(storedDie?.dado)
    && String(entry?.rotulo ?? "").trim() === String(storedDie?.rotulo ?? "").trim()
  );
  if (!validDie(storedDie?.dado)) return false;

  const previous = removalQueues.get(actor) ?? Promise.resolve();
  const operation = Promise.resolve(previous).catch(() => undefined).then(async () => {
    const current = actor.system?.estado?.bonus;
    if (!Array.isArray(current)) return false;

    let index = Number.isInteger(storedDie.index) ? storedDie.index : -1;
    if (index < 0 || !matches(current[index])) index = current.findIndex(matches);
    if (index < 0) return false;

    const nextBonus = current.filter((_entry, entryIndex) => entryIndex !== index);
    await actor.update({ [STORED_DICE_PATH]: nextBonus });
    return true;
  });

  removalQueues.set(actor, operation);
  try {
    return await operation;
  } finally {
    if (removalQueues.get(actor) === operation) removalQueues.delete(actor);
  }
}

function validDie(value) {
  const die = String(value ?? "").trim().toLowerCase();
  return DIE_KEYS.has(die) ? die : null;
}

/**
 * Read, but never clone into persistent module state, the native OP2 bonus list.
 * Entries intentionally retain their index so the order matches the character sheet.
 */
export function storedDiceFromActor(actor) {
  if (actor?.type !== "personagem") return [];
  const bonus = actor.system?.estado?.bonus;
  if (!Array.isArray(bonus)) return [];

  return bonus.flatMap((entry, index) => {
    const dado = validDie(entry?.dado);
    if (!dado) return [];
    return [{
      dado,
      rotulo: String(entry?.rotulo ?? "").trim(),
      index,
    }];
  });
}

/** Prefer the first integer found in the OP2 label; otherwise show the die size. */
export function storedDieDisplayValue({ dado, rotulo }) {
  const labelNumber = String(rotulo ?? "").match(/\d+/)?.[0];
  return labelNumber ?? String(dado ?? "").replace(/^d/i, "");
}

function storedDiceSignature(dice) {
  return JSON.stringify(dice.map(({ dado, rotulo }) => [dado, rotulo]));
}

/** Recognize Foundry's dotted update payloads and nested update objects. */
export function hasStoredDiceChange(changes) {
  if (!changes || typeof changes !== "object") return false;
  if (Object.keys(changes).some((key) => (
    key === STORED_DICE_PATH || key.startsWith(STORED_DICE_PATH + ".")
  ))) return true;

  const system = changes.system;
  if (!system || typeof system !== "object") return false;
  const estado = system.estado;
  return Boolean(estado && typeof estado === "object"
    && Object.prototype.hasOwnProperty.call(estado, "bonus"));
}

/** Position the dice row below the token and center it horizontally. */
export function storedDiceOverlayPosition({
  tokenX,
  tokenY,
  tokenWidth,
  tokenHeight,
  totalWidth,
  size,
  gap = 3,
  offset = 5,
}) {
  const values = [tokenX, tokenY, tokenWidth, tokenHeight, totalWidth, size, gap, offset];
  if (!values.every(Number.isFinite) || tokenWidth < 0 || tokenHeight < 0 || totalWidth < 0 || size <= 0) {
    return null;
  }
  return {
    x: tokenX + (tokenWidth - totalWidth) / 2,
    y: tokenY + tokenHeight + offset,
  };
}

function createDiceProbe(die = "d4") {
  const holder = globalThis.document.createElement("div");
  holder.className = "op2";
  Object.assign(holder.style, {
    position: "absolute",
    left: "-10000px",
    top: "-10000px",
    visibility: "hidden",
    pointerEvents: "none",
    margin: "0",
  });
  const probe = globalThis.document.createElement("span");
  probe.className = "op2-dado op2-dado--" + die;
  probe.textContent = die.slice(1);
  holder.append(probe);
  (globalThis.document.querySelector(".op2") ?? globalThis.document.body).append(holder);
  return { holder, probe };
}

function baseDieSize() {
  if (Number.isFinite(BASE_DIE_SIZE)) return BASE_DIE_SIZE;
  let context = null;
  let size = 24;
  try {
    context = createDiceProbe("d4");
    const style = globalThis.getComputedStyle(context.probe);
    const rect = context.probe.getBoundingClientRect();
    size = rect.width || Number.parseFloat(style.width) || 24;
  } catch (error) {
    console.warn(`[${MODULE_ID}] Could not measure the OP2 die size; using 24px.`, error);
  } finally {
    context?.holder.remove();
  }
  BASE_DIE_SIZE = size;
  return size;
}

function fallbackPolygon(die, size) {
  const points = {
    d4: [[0.5, 0.02], [0.98, 0.94], [0.02, 0.94]],
    d6: [[0.04, 0.04], [0.96, 0.04], [0.96, 0.96], [0.04, 0.96]],
    d8: [[0.5, 0], [1, 0.5], [0.5, 1], [0, 0.5]],
    d10: [[0.5, 0], [0.98, 0.36], [0.8, 0.98], [0.2, 0.98], [0.02, 0.36]],
    d12: [[0.3, 0.02], [0.7, 0.02], [0.98, 0.3], [0.98, 0.7], [0.7, 0.98], [0.3, 0.98], [0.02, 0.7], [0.02, 0.3]],
  };
  return (points[die] ?? points.d4).flatMap(([x, y]) => [x * size, y * size]);
}

function polygonFromCss(clipPath, size, scale) {
  const match = String(clipPath ?? "").match(/^polygon\((.*)\)$/i);
  if (!match) return null;
  const points = match[1].split(",").flatMap((part) => {
    const pair = part.trim().match(/^(-?\d*\.?\d+%?)\s+(-?\d*\.?\d+%?)$/);
    if (!pair) return [];
    return pair.slice(1).map((value) => {
      const number = Number.parseFloat(value);
      return value.endsWith("%") ? (number / 100) * size : number * scale;
    });
  });
  return points.length >= 6 && points.length % 2 === 0 ? points : null;
}

/** Read the system's actual .op2-dado class instead of maintaining a second style. */
function dieStyle(die, size) {
  if (DIE_STYLE_CACHE.has(die)) return DIE_STYLE_CACHE.get(die);
  let result = null;
  let context = null;
  try {
    context = createDiceProbe(die);
    const computed = globalThis.getComputedStyle(context.probe);
    const rect = context.probe.getBoundingClientRect();
    const baseWidth = rect.width || Number.parseFloat(computed.width) || 24;
    const scale = size / baseWidth;
    const clipPath = computed.clipPath || computed.webkitClipPath || "none";
    result = {
      points: polygonFromCss(clipPath, size, scale),
      isCircle: computed.borderRadius === "50%",
      fontFamily: computed.fontFamily || "Oswald, Arial Narrow, sans-serif",
      fontWeight: computed.fontWeight || "700",
      fontSize: (Number.parseFloat(computed.fontSize) || 13.12) * scale,
    };
  } catch (error) {
    console.warn(`[${MODULE_ID}] Could not read the OP2 die style; using its matching silhouette.`, error);
  } finally {
    context?.holder.remove();
  }

  result ??= {
    points: fallbackPolygon(die, size),
    isCircle: die === "d20",
    fontFamily: "Oswald, Arial Narrow, sans-serif",
    fontWeight: "700",
    fontSize: size * (die === "d4" ? 0.48 : 0.52),
  };
  result.points ??= fallbackPolygon(die, size);
  DIE_STYLE_CACHE.set(die, result);
  return result;
}

function playerColor(actor) {
  const ownerLevel = globalThis.CONST?.DOCUMENT_OWNERSHIP_LEVELS?.OWNER ?? 3;
  const users = Array.from(globalThis.game?.users ?? []);
  const owner = users.find((user) => {
    if (user.isGM || typeof actor?.testUserPermission !== "function") return false;
    try {
      return actor.testUserPermission(user, ownerLevel);
    } catch {
      return false;
    }
  });
  const raw = owner?.color?.css ?? owner?.color ?? "";
  const color = String(raw || "").trim();
  return /^#[0-9a-f]{3,8}$/i.test(color) ? color : "#9b3d48";
}

function colorNumber(color) {
  const value = Number.parseInt(String(color).replace(/^#/, ""), 16);
  return Number.isFinite(value) ? value : 0x9b3d48;
}

function makeStoredDieBadge(die, index, color, size, actor) {
  const badge = new globalThis.PIXI.Container();
  badge.eventMode = actor?.isOwner === true ? "static" : "none";
  badge.position.set(index * (size + 3), 0);
  badge.name = die.rotulo || die.dado;
  badge._ptStoredDie = { dado: die.dado, rotulo: die.rotulo, index };
  updateStoredDieBadgeCursor(badge, actor);
  badge.on("pointerover", () => updateStoredDieBadgeCursor(badge, actor));
  badge.on("pointerout", () => updateStoredDieBadgeCursor(badge, actor));

  if (actor?.isOwner === true) {
    badge.on("pointertap", (event) => {
      if (!canRemoveStoredDie(actor)) return;
      const nativeEvent = event?.nativeEvent ?? event?.originalEvent ?? event?.data?.originalEvent;
      const button = nativeEvent?.button ?? event?.button ?? 0;
      if (button !== 0) return;

      // Consume only the modified click. Ordinary clicks remain available to the canvas.
      event?.stopPropagation?.();
      nativeEvent?.preventDefault?.();
      void removeStoredDieFromActor(actor, die).then((removed) => {
        if (!removed) refreshStoredDiceOverlays(actor);
      }).catch((error) => {
        console.error(`[${MODULE_ID}] Could not remove a stored bonus die.`, {
          actorUuid: actor.uuid,
          die,
          error,
        });
        globalThis.ui?.notifications?.error?.("Não foi possível remover o dado guardado.");
      });
    });
  }

  const GraphicsClass = globalThis.PIXI.LegacyGraphics ?? globalThis.PIXI.Graphics;
  const shape = new GraphicsClass();
  const style = dieStyle(die.dado, size);
  shape.beginFill(colorNumber(color), 1);
  if (style.isCircle) shape.drawCircle(size / 2, size / 2, size / 2);
  else shape.drawPolygon(style.points);
  shape.endFill();
  badge.addChild(shape);

  const displayValue = storedDieDisplayValue(die);
  const fontScale = displayValue.length > 2 ? Math.max(0.65, 2 / displayValue.length) : 1;
  const label = new globalThis.PIXI.Text(displayValue, {
    fontFamily: style.fontFamily,
    fontSize: style.fontSize * fontScale,
    fontWeight: style.fontWeight,
    fill: "#ffffff",
    align: "center",
  });
  const resolution = Number(globalThis.canvas?.app?.renderer?.resolution) || 1;
  label.resolution = Math.max(3, Math.ceil(resolution * 2));
  label.roundPixels = false;
  label.updateText?.();
  label.anchor.set(0.5);
  label.position.set(size / 2, size / 2);
  badge.addChild(label);
  return badge;
}

function removeStoredDiceOverlay(token) {
  const overlay = token?.[STORED_DICE_OVERLAY_KEY];
  if (!overlay) return;
  try {
    overlay.parent?.removeChild(overlay);
    overlay.destroy({ children: true });
  } catch (error) {
    console.warn(`[${MODULE_ID}] Could not remove a stored-dice token overlay.`, error);
  }
  delete token[STORED_DICE_OVERLAY_KEY];
}

function tokenDimensions(token) {
  const gridSize = Number(globalThis.canvas?.grid?.size) || 100;
  return {
    width: Number(token?.w) || (Number(token?.document?.width) || 1) * gridSize,
    height: Number(token?.h) || (Number(token?.document?.height) || 1) * gridSize,
  };
}

export function refreshStoredDiceOverlayPosition(token) {
  const overlay = token?.[STORED_DICE_OVERLAY_KEY];
  const layer = globalThis.canvas?.tokens;
  if (!overlay || !layer?.addChild || !token?.getGlobalPosition) return false;

  const dice = storedDiceFromActor(token.actor);
  if (!dice.length) {
    removeStoredDiceOverlay(token);
    return false;
  }

  const size = baseDieSize();
  const totalWidth = dice.length * size + Math.max(0, dice.length - 1) * 3;
  const dimensions = tokenDimensions(token);
  const globalPosition = token.getGlobalPosition();
  const localPosition = layer.toLocal(globalPosition);
  const position = storedDiceOverlayPosition({
    tokenX: localPosition.x,
    tokenY: localPosition.y,
    tokenWidth: dimensions.width,
    tokenHeight: dimensions.height,
    totalWidth,
    size,
  });
  if (!position) return false;
  overlay.position.set(position.x, position.y);

  // This overlay is attached to the token layer rather than the Token itself,
  // so mirror the Token's own visibility and opacity explicitly. Otherwise a
  // hidden or faded Token could leave its stored dice visible to other users.
  overlay.visible = token.visible !== false && token.isVisible !== false;
  overlay.alpha = Number.isFinite(token.alpha) ? token.alpha : 1;

  if (overlay.parent !== layer) {
    overlay.parent?.removeChild(overlay);
    layer.addChild(overlay);
  }

  // Never reorder the token container from its own refresh hook. Token sorting
  // is owned by Foundry; changing child indices during refresh can trigger a
  // repeated render/sort cycle and interfere with camera initialization.
  overlay.zIndex = 10000;
  for (const badge of overlay.children ?? []) {
    updateStoredDieBadgeCursor(badge, token.actor);
  }
  return true;
}

export function renderStoredDiceOverlay(token) {
  removeStoredDiceOverlay(token);
  const actor = token?.actor;
  if (!actor || globalThis.game?.system?.id !== SYSTEM_ID || !isFeatureEnabled(STORED_DICE_FEATURE)) return false;
  const dice = storedDiceFromActor(actor);
  if (!dice.length || !globalThis.PIXI || !globalThis.canvas?.tokens?.addChild) return false;

  try {
    const size = baseDieSize();
    const color = playerColor(actor);
    const overlay = new globalThis.PIXI.Container();
    overlay.name = "pt-stored-dice-overlay";
    overlay._ptActorUuid = actor.uuid ?? null;
    overlay._ptDiceSignature = storedDiceSignature(dice);
    overlay.eventMode = "passive";
    overlay.interactiveChildren = true;

    dice.forEach((die, index) => {
      overlay.addChild(makeStoredDieBadge(die, index, color, size, actor));
    });

    globalThis.canvas.tokens.addChild(overlay);
    token[STORED_DICE_OVERLAY_KEY] = overlay;
    refreshStoredDiceOverlayPosition(token);
    return true;
  } catch (error) {
    console.error(`[${MODULE_ID}] Could not render stored dice for token.`, {
      actorUuid: actor.uuid,
      error,
    });
    removeStoredDiceOverlay(token);
    return false;
  }
}

function tokenRepresentsActor(token, actor) {
  if (!token || !actor) return false;
  if (token.actor === actor || token.actor?.uuid === actor.uuid) return true;
  return Boolean(
    token.document?.actorLink
    && actor.id
    && token.document.actorId === actor.id
  );
}

export function refreshStoredDiceOverlays(actor = null, { repositionOnly = false } = {}) {
  for (const token of globalThis.canvas?.tokens?.placeables ?? []) {
    if (actor && !tokenRepresentsActor(token, actor)) continue;
    if (repositionOnly && token?.[STORED_DICE_OVERLAY_KEY]) {
      refreshStoredDiceOverlayPosition(token);
    } else if (!repositionOnly) {
      renderStoredDiceOverlay(token);
    }
  }
}

export function registerStoredDiceOverlay() {
  if (globalThis.game?.system?.id !== SYSTEM_ID) return false;

  registerStoredDiceRemovalHotkey();

  Hooks.on("drawToken", (token) => renderStoredDiceOverlay(token));
  Hooks.on("refreshToken", (token) => {
    const overlay = token?.[STORED_DICE_OVERLAY_KEY];
    const actor = token?.actor;
    const dice = storedDiceFromActor(actor);
    const matches = Boolean(
      overlay
      && overlay._ptActorUuid === (actor?.uuid ?? null)
      && overlay._ptDiceSignature === storedDiceSignature(dice)
    );

    // refreshToken is fired very frequently by the canvas renderer. It must be
    // a pure position update when the data is unchanged: do not rebuild PIXI
    // children or modify the layer during ordinary token/camera refreshes.
    if (matches) {
      refreshStoredDiceOverlayPosition(token);
      return;
    }

    renderStoredDiceOverlay(token);
  });
  Hooks.on("destroyToken", (token) => removeStoredDiceOverlay(token));
  Hooks.on("canvasReady", () => refreshStoredDiceOverlays(null, { repositionOnly: true }));
  // Vision/fog updates can change Token#isVisible without rebuilding the Token.
  Hooks.on("visibilityRefresh", () => refreshStoredDiceOverlays(null, { repositionOnly: true }));
  Hooks.on("updateActor", (actor, changes) => {
    if (!isFeatureEnabled(STORED_DICE_FEATURE) || !hasStoredDiceChange(changes)) return;
    refreshStoredDiceOverlays(actor);
  });
  Hooks.on(FEATURE_CHANGED_HOOK, (feature, enabled) => {
    if (feature !== STORED_DICE_FEATURE) return;
    if (enabled) refreshStoredDiceOverlays();
    else {
      for (const token of globalThis.canvas?.tokens?.placeables ?? []) removeStoredDiceOverlay(token);
    }
  });
  return true;
}
