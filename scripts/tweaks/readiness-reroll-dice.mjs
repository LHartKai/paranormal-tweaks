import { isFeatureEnabled } from "./module-settings.mjs";

/**
 * Adds Dice So Nice animation to the OP2 Prontidão re-roll.
 *
 * OP2's native OP2Roll.rerrolarDado evaluates a replacement Roll and updates
 * the stored result directly. We preserve that exact result flow, but await
 * Dice So Nice before mutating the visible OP2Roll so the card never shows
 * the new value before its dice animation completes.
 */

const SYSTEM_ID = "ordem-paranormal-2e";
const PATCH_MARKER = Symbol.for("paranormal-tweaks.readiness-reroll-animation");

/**
 * Mark the existing chat-card title when Prontidão actually re-rolls a die.
 * The OP2 chat template reads roll.options.rotulo for its header badge.
 */
export function appendReadinessLabel(roll, label = "PRONTIDÃO") {
  if (!isFeatureEnabled("readinessChatLabel")) return false;
  if (!roll?.options || typeof roll.options !== "object") return false;

  const current = String(roll.options.rotulo ?? "").trim();
  const suffix = String(label ?? "PRONTIDÃO").trim().toLocaleUpperCase();
  if (!suffix) return false;

  if (!current) {
    roll.options.rotulo = suffix;
    return true;
  }

  const normalizedCurrent = current.toLocaleUpperCase();
  if (normalizedCurrent.endsWith(` - ${suffix}`) || normalizedCurrent === suffix) return true;

  roll.options.rotulo = `${current} - ${suffix}`;
  return true;
}

function localizedReadinessLabel() {
  const label = globalThis.game?.i18n?.localize?.("OP2.PosRolagem.Prontidao");
  return String(label || "Prontidão").toLocaleUpperCase(globalThis.game?.i18n?.lang || undefined);
}

export function installReadinessRerollDiceAnimation(OP2RollClass = globalThis.game?.op2?.OP2Roll) {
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

  prototype.rerrolarDado = async function rerrolarDadoComAnimacao(indice) {
    const termo = this.dice?.[indice];
    if (!termo?.results?.[0] || !Number.isInteger(termo.faces)) {
      return original.call(this, indice);
    }

    // Keep the native system re-roll when only the 3D animation is disabled.
    // The chat-card label remains independently controlled by its own setting.
    if (!isFeatureEnabled("readinessRerollAnimation")) {
      const result = await original.call(this, indice);
      appendReadinessLabel(this, localizedReadinessLabel());
      return result;
    }

    // Keep the system's native random result and Roll class. Only the timing
    // changes: the OP2Roll is not mutated until Dice So Nice resolves.
    const novo = await new Roll(`1d${termo.faces}`).evaluate();
    const dice3d = globalThis.game?.dice3d;
    if (typeof dice3d?.showForRoll === "function") {
      try {
        await dice3d.showForRoll(novo, globalThis.game.user, true);
      } catch (error) {
        console.warn(`${SYSTEM_ID} | Dice So Nice falhou durante Prontidão; seguindo sem animação`, error);
      }
    }

    termo.results[0].result = novo.total;
    this._total = this.resultado.total;
    appendReadinessLabel(this, localizedReadinessLabel());
    return this;
  };

  return true;
}

export function registerReadinessRerollDiceAnimation() {
  Hooks.once("ready", () => {
    if (globalThis.game?.system?.id !== SYSTEM_ID) return;
    if (!installReadinessRerollDiceAnimation()) {
      console.warn("[paranormal-tweaks] Could not install the Prontidão Dice So Nice adapter.");
    }
  });
}
