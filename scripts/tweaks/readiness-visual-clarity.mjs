import { isFeatureEnabled } from "./module-settings.mjs";

const SYSTEM_ID = "ordem-paranormal-2e";
const DICE_SO_NICE_ID = "dice-so-nice";
const PATCH_MARKER = Symbol.for("paranormal-tweaks.readiness-visual-clarity");

/**
 * Adds the Prontidão marker to the original test title without changing its
 * existing text. The flag is added only after an actual re-roll succeeds.
 */
export function appendReadinessLabel(roll, label = localizedReadinessLabel()) {
  if (!isFeatureEnabled("readinessVisualClarity")) return false;
  if (!roll?.options || typeof roll.options !== "object") return false;

  const current = String(roll.options.rotulo ?? "").trim();
  const suffix = String(label ?? "").trim().toLocaleUpperCase();
  if (!suffix) return false;

  if (!current) {
    roll.options.rotulo = suffix;
    return true;
  }

  const normalizedCurrent = current.toLocaleUpperCase();
  if (normalizedCurrent === suffix || normalizedCurrent.endsWith(` - ${suffix}`)) {
    return true;
  }

  roll.options.rotulo = `${current} - ${suffix}`;
  return true;
}

function localizedReadinessLabel() {
  const gameRef = globalThis.game;
  const key = "OP2.PosRolagem.Prontidao";
  const localized = gameRef?.i18n?.localize?.(key);
  const label = String(localized && localized !== key ? localized : "Prontidão");
  const locale = gameRef?.i18n?.lang;
  return locale ? label.toLocaleUpperCase(locale) : label.toLocaleUpperCase();
}

function isDiceSoNiceAvailable() {
  const gameRef = globalThis.game;
  return gameRef?.modules?.get?.(DICE_SO_NICE_ID)?.active === true
    && typeof gameRef?.dice3d?.showForRoll === "function";
}

/**
 * Adds a Dice So Nice animation to the OP2 Prontidão re-roll.
 *
 * OP2's native rerrolarDado evaluates a replacement Roll and immediately
 * writes its total into the visible OP2Roll. This adapter preserves the
 * system's Roll formula and result, but waits for Dice So Nice to finish
 * before mutating the visible result. The OP2 post-roll dialog and chat card
 * therefore continue using the normal system flow.
 */
export function installReadinessVisualClarity(OP2RollClass = globalThis.game?.op2?.OP2Roll) {
  if (globalThis.game?.system?.id !== SYSTEM_ID) return false;

  const prototype = OP2RollClass?.prototype;
  if (!prototype || typeof prototype.rerrolarDado !== "function") return false;
  if (prototype[PATCH_MARKER]) return false;

  const original = prototype.rerrolarDado;
  Object.defineProperty(prototype, PATCH_MARKER, {
    configurable: false,
    enumerable: false,
    value: true,
  });

  prototype.rerrolarDado = async function rerrolarDadoComProntidaoVisualClarity(indice) {
    if (!isFeatureEnabled("readinessVisualClarity")) {
      return original.call(this, indice);
    }

    const termo = this.dice?.[indice];
    if (!termo?.results?.[0] || !Number.isInteger(termo.faces)) {
      return original.call(this, indice);
    }

    // Keep the native OP2 roll when Dice So Nice is not installed or active.
    // The title still identifies the successful use of Prontidão.
    if (!isDiceSoNiceAvailable() || typeof globalThis.Roll !== "function") {
      const result = await original.call(this, indice);
      appendReadinessLabel(this, localizedReadinessLabel());
      return result;
    }

    // Use the same native Roll formula as OP2, but defer the visible mutation
    // until the 3D animation promise resolves.
    const novo = await new globalThis.Roll(`1d${termo.faces}`).evaluate();
    try {
      await globalThis.game.dice3d.showForRoll(novo, globalThis.game.user, true);
    } catch (error) {
      // A local Dice So Nice failure must not cancel a valid OP2 re-roll.
      console.warn(
        `[${SYSTEM_ID}] Dice So Nice falhou durante Prontidão; aplicando o resultado sem animação.`,
        error,
      );
    }

    termo.results[0].result = novo.total;
    this._total = this.resultado.total;
    appendReadinessLabel(this, localizedReadinessLabel());
    return this;
  };

  return true;
}

export function registerReadinessVisualClarity() {
  Hooks.once("ready", () => {
    if (globalThis.game?.system?.id !== SYSTEM_ID) return;
    if (globalThis.game?.modules?.get?.(DICE_SO_NICE_ID)?.active !== true) return;

    if (!installReadinessVisualClarity()) {
      console.warn("[paranormal-tweaks] Could not install the Prontidão Visual Clarity adapter.");
      return;
    }

    console.info("[paranormal-tweaks] Prontidão Visual Clarity enabled.");
  });
}
