/**
 * Repair overlapping OP2 labels and form controls without modifying the system.
 *
 * The system's form rules are declared in a CSS layer. This targeted unlayered
 * normalization restores predictable block/flex/grid flow in OP2 application
 * windows and fixes the native fieldset legend layout used by item sheets.
 */

export const OP2_FORM_LAYOUT_STYLE_ID = "paranormal-tweaks-op2-form-layout";
export const OP2_FORM_LAYOUT_CSS = "/*\n * Paranormal Tweaks — OP2 form layout normalization.\n *\n * The upstream system styles its forms in the \"system\" CSS layer. This stylesheet is\n * injected unlayered so normal Foundry/module/theme form rules cannot accidentally\n * position labels and controls on top of each other. All selectors are scoped to\n * Ordem Paranormal 2 application windows.\n */\n\n.application.op2,\n.application[class*=\"op2-\"] {\n  --pt-op2-form-gap: 0.35rem;\n  --pt-op2-field-gap: 0.7rem;\n}\n\n.application.op2 .window-content,\n.application[class*=\"op2-\"] .window-content {\n  min-width: 0;\n  box-sizing: border-box;\n}\n\n.application.op2 .op2-campo,\n.application[class*=\"op2-\"] .op2-campo {\n  display: flex !important;\n  position: relative !important;\n  flex: 0 1 auto !important;\n  flex-direction: column !important;\n  align-items: stretch !important;\n  justify-content: flex-start !important;\n  gap: var(--pt-op2-form-gap) !important;\n  width: 100% !important;\n  max-width: 100% !important;\n  min-width: 0 !important;\n  min-height: 0 !important;\n  height: auto !important;\n  margin: 0 !important;\n  padding: 0 !important;\n  overflow: visible !important;\n  line-height: 1.35 !important;\n  box-sizing: border-box !important;\n}\n\n.application.op2 .op2-campo > span,\n.application[class*=\"op2-\"] .op2-campo > span {\n  display: block !important;\n  position: static !important;\n  inset: auto !important;\n  float: none !important;\n  transform: none !important;\n  flex: 0 0 auto !important;\n  width: auto !important;\n  max-width: 100% !important;\n  min-width: 0 !important;\n  height: auto !important;\n  min-height: 0 !important;\n  margin: 0 0 0.1rem !important;\n  padding: 0 !important;\n  overflow: visible !important;\n  line-height: 1.25 !important;\n  white-space: normal !important;\n  overflow-wrap: anywhere;\n  box-sizing: border-box !important;\n}\n\n.application.op2 .op2-campo > input:not([type=\"checkbox\"]):not([type=\"radio\"]),\n.application.op2 .op2-campo > select,\n.application.op2 .op2-campo > textarea,\n.application[class*=\"op2-\"] .op2-campo > input:not([type=\"checkbox\"]):not([type=\"radio\"]),\n.application[class*=\"op2-\"] .op2-campo > select,\n.application[class*=\"op2-\"] .op2-campo > textarea {\n  display: block !important;\n  position: static !important;\n  inset: auto !important;\n  transform: none !important;\n  flex: 0 1 auto !important;\n  width: 100% !important;\n  max-width: 100% !important;\n  min-width: 0 !important;\n  height: auto;\n  min-height: 1.9rem;\n  margin: 0 !important;\n  box-sizing: border-box !important;\n} \n\n.application.op2 .op2-campo > prose-mirror,\n.application[class*=\"op2-\"] .op2-campo > prose-mirror,\n.application.op2 .op2-campo prose-mirror,\n.application[class*=\"op2-\"] .op2-campo prose-mirror {\n  display: block !important;\n  position: static !important;\n  inset: auto !important;\n  transform: none !important;\n  width: 100% !important;\n  max-width: 100% !important;\n  min-width: 0 !important;\n  height: auto !important;\n  margin: 0 !important;\n  box-sizing: border-box !important;\n}\n\n.application.op2 .op2-campo > .form-group,\n.application[class*=\"op2-\"] .op2-campo > .form-group {\n  position: static !important;\n  width: 100% !important;\n  max-width: 100% !important;\n  min-width: 0 !important;\n  margin: 0 !important;\n  box-sizing: border-box !important;\n}\n\n.application.op2 .op2-campo--inline,\n.application[class*=\"op2-\"] .op2-campo--inline {\n  flex-direction: row !important;\n  align-items: center !important;\n  justify-content: flex-start !important;\n  gap: 0.5rem !important;\n  width: auto !important;\n  max-width: 100% !important;\n}\n\n.application.op2 .op2-campo--inline > input[type=\"checkbox\"],\n.application.op2 .op2-campo--inline > input[type=\"radio\"],\n.application[class*=\"op2-\"] .op2-campo--inline > input[type=\"checkbox\"],\n.application[class*=\"op2-\"] .op2-campo--inline > input[type=\"radio\"] {\n  display: inline-block !important;\n  position: static !important;\n  flex: 0 0 auto !important;\n  width: auto !important;\n  min-width: 0 !important;\n  height: auto !important;\n  margin: 0 !important;\n}\n\n.application.op2 .op2-campo--inline > span,\n.application[class*=\"op2-\"] .op2-campo--inline > span {\n  display: inline-block !important;\n  flex: 0 1 auto !important;\n  width: auto !important;\n  margin: 0 !important;\n}\n\n.application.op2 .op2-grade-campos,\n.application[class*=\"op2-\"] .op2-grade-campos {\n  display: grid !important;\n  position: relative !important;\n  grid-template-columns: repeat(auto-fit, minmax(min(100%, 12rem), 1fr)) !important;\n  align-items: start !important;\n  align-content: start !important;\n  gap: var(--pt-op2-field-gap) !important;\n  width: 100% !important;\n  max-width: 100% !important;\n  min-width: 0 !important;\n  height: auto !important;\n  margin: 0 !important;\n  padding: 0 !important;\n  overflow: visible !important;\n  box-sizing: border-box !important;\n}\n\n.application.op2 .op2-ajuda,\n.application[class*=\"op2-\"] .op2-ajuda {\n  display: block !important;\n  position: static !important;\n  inset: auto !important;\n  transform: none !important;\n  width: auto !important;\n  max-width: 100% !important;\n  min-width: 0 !important;\n  height: auto !important;\n  min-height: 0 !important;\n  margin: 0.2rem 0 0.45rem !important;\n  padding: 0 !important;\n  overflow: visible !important;\n  line-height: 1.45 !important;\n  white-space: normal !important;\n  overflow-wrap: anywhere;\n  box-sizing: border-box !important;\n}\n\n.application[class*='op2-ficha--'] .op2-item-ficha {\n  display: flex !important;\n  position: static !important;\n  flex: 0 1 auto !important;\n  flex-direction: column !important;\n  align-items: stretch !important;\n  justify-content: flex-start !important;\n  gap: 0.85rem !important;\n  width: 100% !important;\n  max-width: 100% !important;\n  min-width: 0 !important;\n  height: auto !important;\n  min-height: 0 !important;\n  margin: 0 !important;\n  padding: 0 !important;\n  overflow: visible !important;\n  box-sizing: border-box !important;\n}\n\n.application[class*='op2-ficha--'] .op2-item-ficha__topo {\n  display: flex !important;\n  position: relative !important;\n  flex: 0 0 auto !important;\n  flex-direction: row !important;\n  align-items: center !important;\n  gap: 0.75rem !important;\n  width: 100% !important;\n  min-width: 0 !important;\n  height: auto !important;\n  min-height: 3.5rem !important;\n  margin: 0 0 0.35rem !important;\n  padding: 0 0 0.75rem !important;\n  overflow: visible !important;\n  box-sizing: border-box !important;\n}\n\n.application[class*='op2-ficha--'] .op2-item-ficha__topo > img {\n  display: block !important;\n  position: static !important;\n  flex: 0 0 3.5rem !important;\n  width: 3.5rem !important;\n  height: 3.5rem !important;\n  max-width: 3.5rem !important;\n  margin: 0 !important;\n  object-fit: cover;\n}\n\n.application[class*='op2-ficha--'] .op2-item-ficha__topo .op2-nome {\n  display: block !important;\n  position: static !important;\n  flex: 1 1 auto !important;\n  width: 1% !important;\n  max-width: 100% !important;\n  min-width: 0 !important;\n  height: 2.2rem !important;\n  margin: 0 !important;\n  transform: none !important;\n  box-sizing: border-box !important;\n}\n\n.application[class*='op2-ficha--'] .op2-item-ficha fieldset.op2-efeito,\n.application[class*='op2-ficha--'] .op2-item-ficha fieldset.op2-cargas,\n.application[class*='op2-ficha--'] .op2-item-ficha fieldset.op2-desafio-progresso,\n.application[class*='op2-ficha--'] .op2-item-ficha fieldset.op2-desafio-hack {\n  display: block !important;\n  position: relative !important;\n  float: none !important;\n  flex: 0 1 auto !important;\n  width: 100% !important;\n  max-width: 100% !important;\n  min-width: 0 !important;\n  height: auto !important;\n  min-height: 0 !important;\n  margin: 0.35rem 0 !important;\n  padding: 0.75rem !important;\n  overflow: visible !important;\n  box-sizing: border-box !important;\n}\n\n.application[class*='op2-ficha--'] .op2-item-ficha fieldset.op2-efeito > legend,\n.application[class*='op2-ficha--'] .op2-item-ficha fieldset.op2-cargas > legend,\n.application[class*='op2-ficha--'] .op2-item-ficha fieldset.op2-desafio-progresso > legend,\n.application[class*='op2-ficha--'] .op2-item-ficha fieldset.op2-desafio-hack > legend {\n  display: block !important;\n  position: static !important;\n  inset: auto !important;\n  float: none !important;\n  transform: none !important;\n  width: auto !important;\n  max-width: 100% !important;\n  height: auto !important;\n  min-height: 0 !important;\n  margin: 0 0 0.55rem !important;\n  padding: 0 0.4rem !important;\n  line-height: 1.3 !important;\n  white-space: normal !important;\n  box-sizing: border-box !important;\n}\n\n.application[class*='op2-ficha--'] .op2-item-ficha fieldset > .op2-ajuda {\n  margin: 0.2rem 0 0.6rem !important;\n}\n\n.application[class*='op2-ficha--'] .op2-item-ficha fieldset > .op2-campo {\n  margin: 0.65rem 0 0 !important;\n}\n\n.application[class*='op2-ficha--'] .op2-item-ficha fieldset > .op2-grade-campos {\n  margin: 0.65rem 0 0 !important;\n}\n\n.application[class*='op2-ficha--'] .op2-item-ficha > .op2-campo {\n  margin: 0.2rem 0 0 !important;\n}\n\n.application[class*='op2-ficha--'] .op2-item-ficha .op2-item-ficha__topo + .op2-grade-campos {\n  margin-top: 0.1rem !important;\n}\n\n.application[class*='op2-ficha--'] .op2-item-ficha prose-mirror,\n.application[class*='op2-ficha--'] .op2-item-ficha .editor {\n  display: block !important;\n  position: static !important;\n  width: 100% !important;\n  max-width: 100% !important;\n  min-width: 0 !important;\n  box-sizing: border-box !important;\n}\n\n/* Event has a dedicated OP2 sheet class; normalize its custom editor too. */\n.application.op2-ficha--evento .op2-evento-roteiro {\n  display: block !important;\n  position: relative !important;\n  float: none !important;\n  width: 100% !important;\n  max-width: 100% !important;\n  min-width: 0 !important;\n  height: auto !important;\n  min-height: 0 !important;\n  margin: 0.35rem 0 !important;\n  padding: 0.75rem !important;\n  overflow: visible !important;\n  box-sizing: border-box !important;\n}\n\n.application.op2-ficha--evento .op2-evento-roteiro > legend {\n  display: block !important;\n  position: static !important;\n  float: none !important;\n  transform: none !important;\n  width: auto !important;\n  max-width: 100% !important;\n  height: auto !important;\n  margin: 0 0 0.55rem !important;\n  line-height: 1.3 !important;\n  white-space: normal !important;\n}\n\n.application.op2-ficha--evento .op2-evento-editor {\n  display: block !important;\n  position: relative !important;\n  width: 100% !important;\n  max-width: 100% !important;\n  min-width: 0 !important;\n  height: auto !important;\n  min-height: 0 !important;\n  margin: 0.35rem 0 !important;\n  overflow: visible !important;\n  box-sizing: border-box !important;\n}\n\n.application.op2-ficha--evento .op2-evento-editor__topo {\n  display: flex !important;\n  position: relative !important;\n  flex-wrap: wrap !important;\n  align-items: center !important;\n  gap: 0.5rem !important;\n  width: 100% !important;\n  min-width: 0 !important;\n  height: auto !important;\n  overflow: visible !important;\n  box-sizing: border-box !important;\n}\n\n.application.op2-ficha--evento .op2-evento-editor__marca,\n.application.op2-ficha--evento .op2-evento-editor__cena {\n  position: static !important;\n  flex: 0 0 auto !important;\n  max-width: 100% !important;\n  white-space: normal !important;\n}\n\n.application.op2-ficha--evento .op2-evento-editor__resumo {\n  position: static !important;\n  flex: 1 1 8rem !important;\n  min-width: 0 !important;\n  overflow: hidden !important;\n  text-overflow: ellipsis !important;\n  white-space: nowrap !important;\n}\n\n.application.op2-ficha--evento .op2-evento-editor__corpo {\n  display: flex !important;\n  position: static !important;\n  flex: 0 1 auto !important;\n  flex-direction: column !important;\n  align-items: stretch !important;\n  gap: 0.7rem !important;\n  width: 100% !important;\n  max-width: 100% !important;\n  min-width: 0 !important;\n  height: auto !important;\n  min-height: 0 !important;\n  overflow: visible !important;\n  box-sizing: border-box !important;\n}\n\n.application.op2-ficha--evento .op2-evento-editor__campos {\n  display: flex !important;\n  position: relative !important;\n  flex-direction: row !important;\n  flex-wrap: wrap !important;\n  align-items: center !important;\n  justify-content: space-between !important;\n  gap: 0.7rem !important;\n  width: 100% !important;\n  max-width: 100% !important;\n  min-width: 0 !important;\n  height: auto !important;\n  overflow: visible !important;\n  box-sizing: border-box !important;\n}\n\n.application.op2-ficha--evento .op2-evento-editor__campos > .op2-campo--inline {\n  display: flex !important;\n  flex: 1 1 auto !important;\n  flex-direction: row !important;\n  align-items: center !important;\n  justify-content: space-between !important;\n  width: auto !important;\n  max-width: 100% !important;\n  min-width: 0 !important;\n  gap: 0.5rem !important;\n}\n\n.application.op2-ficha--evento .op2-evento-editor__campos .op2-campo--inline > input[type='number'] {\n  display: block !important;\n  position: static !important;\n  flex: 0 0 4.5rem !important;\n  width: 4.5rem !important;\n  max-width: 4.5rem !important;\n  min-width: 0 !important;\n  height: auto !important;\n  margin: 0 !important;\n}\n\n.application.op2-ficha--evento .op2-evento-editor__campos > button {\n  position: static !important;\n  flex: 0 0 auto !important;\n  margin-left: auto !important;\n}\n\n.application.op2-ficha--evento .op2-evento-editor__corpo > .op2-campo {\n  width: 100% !important;\n  max-width: 100% !important;\n  min-width: 0 !important;\n  margin: 0 !important;\n}\n@media (max-width: 36rem) {\n  .application[class*='op2-ficha--'] .op2-grade-campos {\n    grid-template-columns: minmax(0, 1fr) !important;\n  }\n}\n";

import { FEATURE_CHANGED_HOOK, isFeatureEnabled } from "./module-settings.mjs";

const SYSTEM_ID = "ordem-paranormal-2e";

const ATTRIBUTE_ROLL_LABEL_PATCH = Symbol.for("paranormal-tweaks.op2-attribute-roll-card-label");
const ATTRIBUTE_LABELS = Object.freeze({
  fisico: "Físico",
  mente: "Mente",
  emocao: "Emoção",
});

/**
 * Resolve the broken i18n title used by OP2 for a test made from a single
 * attribute. The system routes these through a legacy `pericia.<attribute>`
 * component, so this is deliberately limited to that one-component shape.
 *
 * @param {object} roll OP2Roll returned by paraComponentes.
 * @param {Array<object>} components Original components passed to paraComponentes.
 * @param {(key: string) => string} localize Foundry localization function.
 * @returns {boolean} True when a visible or tooltip label was corrected.
 */
export function normalizeStandaloneAttributeRollLabel(
  roll,
  components = roll?.options?.componentes,
  localize = (key) => globalThis.game?.i18n?.localize?.(key),
) {
  if (!roll?.options || typeof roll.options !== "object") return false;
  if (!Array.isArray(components) || components.length !== 1) return false;

  const component = components[0];
  const rawKey = String(component?.chave ?? "").trim();
  const match = rawKey.match(/^(?:(?:pericia|atributo)\\.)?(fisico|mente|emocao)$/i);
  if (!match) return false;

  const componentType = String(component?.tipo ?? "").toLowerCase();
  const isStandaloneAttribute = componentType === "atributo"
    || (componentType === "pericia" && /^pericia\\./i.test(rawKey));
  if (!isStandaloneAttribute) return false;

  const attribute = match[1].toLowerCase();
  const i18nKey = `OP2.Atributo.${attribute}`;
  let localized = "";
  try {
    localized = String(localize?.(i18nKey) ?? "").trim();
  } catch {
    // A missing localization must not break the original test card.
  }
  const label = localized && localized !== i18nKey
    ? localized
    : ATTRIBUTE_LABELS[attribute];

  const needsTranslation = (value) => {
    const text = String(value ?? "").trim();
    return !text || /^OP2\\./i.test(text);
  };

  let changed = false;
  if (needsTranslation(roll.options.rotulo)) {
    roll.options.rotulo = label;
    changed = true;
  }

  // paraComponentes clones the input component array into options.componentes.
  // Update that clone too, so the die tooltip uses the same localized attribute.
  const storedComponents = roll.options.componentes;
  if (Array.isArray(storedComponents) && storedComponents.length === 1) {
    const stored = storedComponents[0];
    if (String(stored?.chave ?? "").toLowerCase() === rawKey.toLowerCase()
      && needsTranslation(stored?.rotulo)) {
      stored.rotulo = label;
      changed = true;
    }
  }

  return changed;
}

/**
 * Patch the public OP2Roll factory rather than its chat template or message data.
 * The existing Correção de layout setting controls this label fix as well.
 */
export function installStandaloneAttributeRollLabelFix(
  OP2RollClass = globalThis.game?.op2?.OP2Roll,
) {
  if (globalThis.game?.system?.id !== SYSTEM_ID) return false;
  if (typeof OP2RollClass?.paraComponentes !== "function") return false;
  if (OP2RollClass[ATTRIBUTE_ROLL_LABEL_PATCH]) return false;

  const original = OP2RollClass.paraComponentes;
  Object.defineProperty(OP2RollClass, ATTRIBUTE_ROLL_LABEL_PATCH, {
    configurable: false,
    enumerable: false,
    value: true,
  });

  OP2RollClass.paraComponentes = function paraComponentesComRotuloDeAtributo(components, options = {}) {
    const roll = original.call(this, components, options);
    if (isFeatureEnabled("op2FormLayout")) {
      normalizeStandaloneAttributeRollLabel(
        roll,
        components,
        (key) => globalThis.game?.i18n?.localize?.(key),
      );
    }
    return roll;
  };

  return true;
}

/**
 * Install the style once. Exported separately to make the DOM behavior testable.
 * @param {Document} documentRef
 * @returns {boolean} True when a style element was inserted.
 */
export function installOp2FormLayoutStyles(documentRef) {
  if (!documentRef?.head || typeof documentRef.createElement !== "function") return false;
  if (documentRef.getElementById?.(OP2_FORM_LAYOUT_STYLE_ID)) return false;

  const style = documentRef.createElement("style");
  style.id = OP2_FORM_LAYOUT_STYLE_ID;
  style.textContent = OP2_FORM_LAYOUT_CSS;
  documentRef.head.append(style);
  return true;
}

/** Apply or remove the layout normalization without reloading the world. */
export function setOp2FormLayoutEnabled(enabled, documentRef = globalThis.document) {
  if (enabled === true) return installOp2FormLayoutStyles(documentRef);
  const style = documentRef?.getElementById?.(OP2_FORM_LAYOUT_STYLE_ID);
  if (!style) return false;
  if (typeof style.remove === "function") style.remove();
  else if (style.parentNode?.removeChild) style.parentNode.removeChild(style);
  else if (documentRef.head?.removeChild) documentRef.head.removeChild(style);
  return true;
}

/** Register the layout normalization only in the supported OP2 system. */
export function registerOp2FormLayoutFix() {
  Hooks.once("ready", () => {
    if (game.system?.id !== SYSTEM_ID) return;

    // This card-label correction belongs to the same layout toggle as the form CSS.
    installStandaloneAttributeRollLabelFix(globalThis.game?.op2?.OP2Roll);

    const update = (enabled) => setOp2FormLayoutEnabled(enabled, globalThis.document);
    update(isFeatureEnabled("op2FormLayout"));
    Hooks.on(FEATURE_CHANGED_HOOK, (feature, enabled) => {
      if (feature === "op2FormLayout") update(enabled);
    });
  });
}
