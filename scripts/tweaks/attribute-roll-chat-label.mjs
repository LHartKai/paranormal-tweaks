/**
 * Corrige o título dos testes de atributo puro no card do chat.
 *
 * O sistema do Sérgio resolve a chave "fisico" como OP2.PERICIA.FISICO
 * em rotuloDePericia(), embora os atributos sejam localizados por
 * OP2.Atributo.fisico. Adaptamos apenas esse rótulo legado no Roll de um
 * único componente atributo; títulos personalizados e testes de perícia
 * + atributo permanecem intactos.
 */
import { isFeatureEnabled } from "./module-settings.mjs";

const SYSTEM_ID = "ordem-paranormal-2e";
const PATCH_MARKER = Symbol.for("paranormal-tweaks.attribute-roll-chat-label");
const ATTRIBUTE_KEYS = new Set(["fisico", "mente", "emocao"]);

export function normalizeAttributeRollLabel(roll, components, localize = (key) => key) {
  if (!roll?.options || !Array.isArray(components) || components.length !== 1) return false;

  const component = components[0];
  // Standalone attribute rolls are routed by OP2 through "pericia.fisico";
  // paired skill + attribute rolls have two components and are excluded above.
  const rawKey = String(component?.chave ?? "");
  const key = rawKey.replace(/^(?:atributo|pericia)\./, "").toLowerCase();
  const isStandaloneAttribute = component?.tipo === "atributo"
    || (component?.tipo === "pericia" && rawKey.startsWith("pericia."));
  if (!isStandaloneAttribute) return false;
  if (!ATTRIBUTE_KEYS.has(key)) return false;

  const currentLabel = String(roll.options.rotulo ?? "").trim();
  if (currentLabel && !/^OP2\.PERICIA\.(FISICO|MENTE|EMOCAO)$/i.test(currentLabel)) return false;

  const localized = localize(`OP2.Atributo.${key}`);
  if (!localized || localized === `OP2.Atributo.${key}`) return false;
  roll.options.rotulo = localized;
  return true;
}

export function installAttributeRollChatLabel(OP2RollClass = globalThis.game?.op2?.OP2Roll) {
  if (globalThis.game?.system?.id !== SYSTEM_ID) return false;
  if (typeof OP2RollClass?.paraComponentes !== "function") return false;
  if (OP2RollClass[PATCH_MARKER]) return false;

  const original = OP2RollClass.paraComponentes;
  Object.defineProperty(OP2RollClass, PATCH_MARKER, {
    configurable: false,
    enumerable: false,
    value: true,
  });

  OP2RollClass.paraComponentes = function paraComponentesComRotuloDeAtributo(components, options = {}) {
    const roll = original.call(this, components, options);
    // This is part of the existing OP2 layout correction, not a separate feature toggle.
    if (isFeatureEnabled("op2FormLayout")) {
      normalizeAttributeRollLabel(roll, components, (key) => globalThis.game?.i18n?.localize?.(key));
    }
    return roll;
  };

  return true;
}

export function registerAttributeRollChatLabel() {
  Hooks.once("ready", () => {
    if (globalThis.game?.system?.id !== SYSTEM_ID) return;
    if (!installAttributeRollChatLabel()) {
      console.warn("[paranormal-tweaks] Could not install the attribute chat-card label fix.");
    }
  });
}
