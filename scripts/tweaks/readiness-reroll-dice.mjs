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
