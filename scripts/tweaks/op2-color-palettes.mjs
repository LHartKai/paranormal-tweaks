/**
 * Shared visual palette selector for Ordem Paranormal 2.
 *
 * The selected palette is a world setting, so the GM controls the appearance
 * for every user in the world. "system" follows the OP2 world's actual mode;
 * "moderno" and "vigilia" select the corresponding built-in visual theme.
 * This never changes the system's rules mode or gameplay data.
 */
export const MODULE_ID = "paranormal-tweaks";
export const SYSTEM_ID = "ordem-paranormal-2e";
export const PALETTE_SETTING_KEY = "op2ColorPalette";
export const PALETTE_CHANGED_HOOK = "paranormalTweaksOp2ColorPaletteChanged";
export const PALETTE_STYLE_ID = "paranormal-tweaks-op2-color-palette";

const PALETTE_CHOICES = Object.freeze({
  system: "Automático — acompanhar o modo do mundo",
  moderno: "Moderna",
  vigilia: "Vigília",
});

export function getPaletteChoices() {
  return { ...PALETTE_CHOICES };
}

export function getPaletteSelection(gameRef = globalThis.game) {
  try {
    const value = gameRef?.settings?.get?.(MODULE_ID, PALETTE_SETTING_KEY);
    return Object.hasOwn(PALETTE_CHOICES, value) ? value : "system";
  } catch {
    return "system";
  }
}

export function resolveOp2SystemMode(
  gameRef = globalThis.game,
  documentRef = globalThis.document,
) {
  // The palette selector is visual only. Always read the real OP2 world mode
  // for automatic selection; never infer game rules from a CSS class we set.
  try {
    const configuredMode = gameRef?.settings?.get?.(SYSTEM_ID, "modo");
    if (configuredMode === "vigilia" || configuredMode === "moderno") {
      return configuredMode;
    }
  } catch {
    // Fall back to the marker set by OP2 during initialization.
  }

  return documentRef?.body?.dataset?.op2Modo === "vigilia"
    ? "vigilia"
    : "moderno";
}

export function resolvePaletteSelection(selection, fallbackMode = "moderno") {
  const validSelection = Object.hasOwn(PALETTE_CHOICES, selection)
    ? selection
    : "system";
  const fallback = fallbackMode === "vigilia" ? "vigilia" : "moderno";

  return {
    mode: validSelection === "system" ? fallback : validSelection,
    selection: validSelection,
  };
}

export function applyOp2ColorPalette({
  gameRef = globalThis.game,
  documentRef = globalThis.document,
} = {}) {
  if (gameRef?.system?.id !== SYSTEM_ID || !documentRef?.body?.classList) {
    return false;
  }

  const systemMode = resolveOp2SystemMode(gameRef, documentRef);
  const selection = getPaletteSelection(gameRef);
  const palette = resolvePaletteSelection(selection, systemMode);

  // The built-in OP2 theme is controlled by its native body class.
  documentRef.body.classList.toggle("op2-vigilia", palette.mode === "vigilia");

  // Remove any stylesheet or CSS state left by the retired custom-palette
  // editor, including during a module hot-reload.
  documentRef.getElementById?.(PALETTE_STYLE_ID)?.remove?.();
  documentRef.body.classList.remove?.("pt-op2-palette-overrides", "pt-op2-custom-palette");
  if (documentRef.body.dataset) delete documentRef.body.dataset.ptOp2Palette;

  return true;
}

export function registerOp2ColorPaletteSettings() {
  if (globalThis.game?.system?.id !== SYSTEM_ID) return false;

  game.settings.register(MODULE_ID, PALETTE_SETTING_KEY, {
    name: "Paleta visual do sistema OP2",
    hint: "O Mestre escolhe a paleta compartilhada por todos os usuários deste mundo. Automático acompanha o modo real do mundo; Moderna e Vigília alteram apenas a aparência.",
    scope: "world",
    config: true,
    type: String,
    default: "system",
    choices: getPaletteChoices(),
    onChange: (selection) => {
      Hooks.callAll(PALETTE_CHANGED_HOOK, selection);
    },
  });

  Hooks.on(PALETTE_CHANGED_HOOK, () => applyOp2ColorPalette());
  Hooks.once("ready", () => applyOp2ColorPalette());

  return true;
}
