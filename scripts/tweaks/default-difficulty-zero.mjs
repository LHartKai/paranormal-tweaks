/**
 * Allow a zero default Difficulty Threshold in the upstream OP2 world setting.
 *
 * Foundry exposes registered setting definitions through game.settings.settings.
 * The OP2 system currently registers dtPadrao with range.min = 2; adjusting only
 * this UI range preserves the system's default, saved setting value, and roll API.
 */

import { FEATURE_CHANGED_HOOK, isFeatureEnabled } from "./module-settings.mjs";

const SYSTEM_ID = "ordem-paranormal-2e";
const SETTING_KEY = "dtPadrao";
const originalMinimums = new WeakMap();

/**
 * Enable or disable the zero-DT range while preserving the system's original minimum.
 * The saved world value is never rewritten by this adapter.
 * @param {Map<string, object>} settingsRegistry
 * @param {boolean} enabled
 * @returns {boolean} Whether the target setting was found and adjusted.
 */
export function setDefaultDifficultyZeroEnabled(settingsRegistry, enabled) {
  if (!settingsRegistry || typeof settingsRegistry.values !== "function") return false;

  const setting = settingsRegistry.get?.(`${SYSTEM_ID}.${SETTING_KEY}`)
    ?? [...settingsRegistry.values()].find((entry) =>
      entry?.namespace === SYSTEM_ID && entry?.key === SETTING_KEY
    );

  if (!setting || !setting.range || typeof setting.range !== "object") return false;

  const minimum = Number(setting.range.min);
  if (!Number.isFinite(minimum)) return false;
  if (!originalMinimums.has(setting)) originalMinimums.set(setting, minimum);

  setting.range.min = enabled ? 0 : originalMinimums.get(setting);
  return true;
}

/** Backwards-compatible helper used by tests and integrations. */
export function allowZeroDefaultDifficulty(settingsRegistry) {
  return setDefaultDifficultyZeroEnabled(settingsRegistry, true);
}

/** Register after the system has registered all of its settings during init. */
export function registerDefaultDifficultyZero() {
  Hooks.once("ready", () => {
    if (game.system?.id !== SYSTEM_ID) return;

    const applySetting = (enabled) => {
      const updated = setDefaultDifficultyZeroEnabled(game.settings?.settings, enabled);
      if (!updated) {
        console.warn(
          "[paranormal-tweaks] Could not find the registered OP2 dtPadrao range; zero-DT tweak skipped."
        );
      }
      return updated;
    };

    applySetting(isFeatureEnabled("dtZero"));
    Hooks.on?.(FEATURE_CHANGED_HOOK, (feature, enabled) => {
      if (feature === "dtZero") applySetting(enabled === true);
    });

    console.info("[paranormal-tweaks] DT 0 feature setting applied.");
  });
}
