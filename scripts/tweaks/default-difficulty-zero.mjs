/**
 * Allow a zero default Difficulty Threshold in the upstream OP2 world setting.
 *
 * Foundry exposes registered setting definitions through game.settings.settings.
 * The OP2 system currently registers dtPadrao with range.min = 2; adjusting only
 * this UI range preserves the system's default, saved setting value, and roll API.
 */

const SYSTEM_ID = "ordem-paranormal-2e";
const SETTING_KEY = "dtPadrao";

/**
 * Lower only the minimum of the registered OP2 default-DT range.
 * @param {Map<string, object>} settingsRegistry
 * @returns {boolean} Whether a matching setting was found and supports a range.
 */
export function allowZeroDefaultDifficulty(settingsRegistry) {
  if (!settingsRegistry || typeof settingsRegistry.values !== "function") return false;

  const setting = settingsRegistry.get?.(`${SYSTEM_ID}.${SETTING_KEY}`)
    ?? [...settingsRegistry.values()].find((entry) =>
      entry?.namespace === SYSTEM_ID && entry?.key === SETTING_KEY
    );

  if (!setting || !setting.range || typeof setting.range !== "object") return false;

  const minimum = Number(setting.range.min);
  if (!Number.isFinite(minimum)) return false;
  if (minimum <= 0) return true;

  setting.range.min = 0;
  return true;
}

/** Register after the system has registered all of its settings during init. */
export function registerDefaultDifficultyZero() {
  Hooks.once("ready", () => {
    if (game.system?.id !== SYSTEM_ID) return;

    const updated = allowZeroDefaultDifficulty(game.settings?.settings);
    if (!updated) {
      console.warn(
        "[paranormal-tweaks] Could not find the registered OP2 dtPadrao range; zero-DT tweak skipped."
      );
      return;
    }

    console.info("[paranormal-tweaks] Default DT setting now allows 0.");
  });
}
