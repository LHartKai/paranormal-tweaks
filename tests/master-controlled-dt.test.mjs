import test from "node:test";
import assert from "node:assert/strict";
import {
  MASTER_CONTROLLED_DT_CSS,
  installMasterControlledDtReadOverride,
  installMasterControlledDtRollBridge,
  installMasterControlledDtStyles,
  isEditableDefaultTestDialog,
  isManualDtMessage,
  isManualTestMessage,
  isMasterControlledDtMode,
  isSystemDefaultDtRead,
  markManualDtCards,
  markManualDtComponents,
  markManualTestMessage,
  markMasterDtResultCards,
  parseManualDialogDt,
  shouldForceNoDtForBlankInput,
  shouldHideThresholdVerdict,
  splitThresholdText,
  isInheritedDefaultConstantRoll,
} from "../scripts/tweaks/master-controlled-dt.mjs";

const SYSTEM_ID = "ordem-paranormal-2e";
const MODULE_ID = "paranormal-tweaks";

test("the rule applies to player clients, never changing GM presentation", () => {
  assert.equal(isMasterControlledDtMode(false, true), true);
  assert.equal(isMasterControlledDtMode(true, true), false);
  assert.equal(isMasterControlledDtMode(false, false), false);
});

test("only the OP2 system's dtPadrao setting read is considered inherited default", () => {
  const stack = "at lerConfig (systems/ordem-paranormal-2e/module/settings/register.mjs:88:10)";
  assert.equal(isSystemDefaultDtRead({ namespace: SYSTEM_ID, key: "dtPadrao", stack }), true);
  assert.equal(isSystemDefaultDtRead({ namespace: SYSTEM_ID, key: "dtObjeto", stack }), false);
  assert.equal(isSystemDefaultDtRead({ namespace: "another-system", key: "dtPadrao", stack }), false);
  assert.equal(isSystemDefaultDtRead({ namespace: SYSTEM_ID, key: "dtPadrao", stack: "at action (main.mjs:1:1)" }), false);
});

test("the default read override returns null only while enabled and preserves stored settings", () => {
  const calls = [];
  const settings = {
    get(namespace, key) {
      calls.push([namespace, key]);
      return namespace === SYSTEM_ID && key === "dtPadrao" ? 7 : "other-value";
    },
  };
  let enabled = true;
  const stack = () => "at lerConfig (systems/ordem-paranormal-2e/module/settings/register.mjs:88:10)";

  assert.equal(installMasterControlledDtReadOverride(settings, () => enabled, stack), true);
  assert.equal(settings.get(SYSTEM_ID, "dtPadrao"), null);
  assert.equal(settings.get(SYSTEM_ID, "dtObjeto"), "other-value");
  assert.equal(settings.get("another-system", "dtPadrao"), "other-value");
  assert.equal(settings.get("core", "rollMode"), "other-value");

  enabled = false;
  assert.equal(settings.get(SYSTEM_ID, "dtPadrao"), 7);
  assert.equal(installMasterControlledDtReadOverride(settings, () => enabled, stack), false);
  assert.equal(calls.length, 4);
});

test("default-based generic dialogs keep an editable field; explicit no-DT dialogs do not", () => {
  assert.equal(isEditableDefaultTestDialog({ dt: null, oposto: false, semDT: false }), true);
  assert.equal(isEditableDefaultTestDialog({ dt: undefined }), true);
  assert.equal(isEditableDefaultTestDialog({ dt: 8 }), false);
  assert.equal(isEditableDefaultTestDialog({ dt: null, oposto: true }), false);
  assert.equal(isEditableDefaultTestDialog({ dt: null, semDT: true }), false);

  assert.equal(parseManualDialogDt(""), null);
  assert.equal(parseManualDialogDt(null), null);
  assert.equal(parseManualDialogDt("0"), 0);
  assert.equal(parseManualDialogDt("12"), 12);

  assert.equal(shouldForceNoDtForBlankInput(""), true);
  assert.equal(shouldForceNoDtForBlankInput(null), true);
  assert.equal(shouldForceNoDtForBlankInput("0"), false);
  assert.equal(shouldForceNoDtForBlankInput("7"), false);
});

test("DT/DC values are isolated from surrounding descriptive text", () => {
  assert.deepEqual(splitThresholdText("Cofre embutido · DT 9"), [
    { text: "Cofre embutido", hidden: false },
    { text: " · DT 9", hidden: true },
  ]);
  assert.deepEqual(splitThresholdText("Sustentar (DT 6)"), [
    { text: "Sustentar", hidden: false },
    { text: " (DT 6)", hidden: true },
  ]);
  assert.deepEqual(splitThresholdText("Object · DC: 12"), [
    { text: "Object", hidden: false },
    { text: " · DC: 12", hidden: true },
  ]);
  assert.deepEqual(splitThresholdText("DT 7"), [
    { text: "DT 7", hidden: true },
  ]);
});

test("only explicit action-owned thresholds conceal ordinary verdicts for players", () => {
  assert.equal(shouldHideThresholdVerdict({ isGM: false, rolls: [{ options: { dt: 8 } }] }), true);
  assert.equal(shouldHideThresholdVerdict({ isGM: false, rolls: [{ options: { dt: 0 } }] }), true);
  assert.equal(shouldHideThresholdVerdict({ isGM: false, rolls: [{ options: { dt: null } }] }), false);
  assert.equal(shouldHideThresholdVerdict({ isGM: false, rolls: [{ options: { dt: 8 } }], manualDt: true }), false);
  assert.equal(shouldHideThresholdVerdict({ isGM: false, rolls: [], hasExplicitResult: true }), true);
  assert.equal(shouldHideThresholdVerdict({ isGM: true, rolls: [{ options: { dt: 8 } }] }), false);
  assert.equal(shouldHideThresholdVerdict({
    isGM: false, featureEnabled: false, rolls: [{ options: { dt: 8 } }],
  }), false);
});

test("player CSS hides ordinary success/failure while preserving criticals and disasters", () => {
  assert.match(MASTER_CONTROLLED_DT_CSS, /pt-op2-master-dt-fragment/);
  assert.match(MASTER_CONTROLLED_DT_CSS, /data-pt-op2-master-dt-field/);
  assert.match(MASTER_CONTROLLED_DT_CSS, /op2-card__desfecho--sucesso/);
  assert.match(MASTER_CONTROLLED_DT_CSS, /op2-card__desfecho--falha/);
  assert.match(MASTER_CONTROLLED_DT_CSS, /op2-confronto__veredito--critico/);
  assert.match(MASTER_CONTROLLED_DT_CSS, /op2-confronto__veredito--falha-critica/);
  assert.match(MASTER_CONTROLLED_DT_CSS, /data-pt-op2-master-dt-explicit/);
});

test("the stylesheet is installed only once", () => {
  const appended = [];
  const documentRef = {
    head: { append: (element) => appended.push(element) },
    createElement: () => ({ id: "", textContent: "" }),
    getElementById: () => null,
  };
  assert.equal(installMasterControlledDtStyles(documentRef), true);
  assert.equal(appended.length, 1);
  assert.equal(appended[0].id, "paranormal-tweaks-master-controlled-dt");
  assert.equal(installMasterControlledDtStyles({
    ...documentRef,
    getElementById: (id) => id === "paranormal-tweaks-master-controlled-dt" ? {} : null,
  }), false);
  assert.equal(installMasterControlledDtStyles(null), false);
});

test("cards backed by an action-owned DT are marked; no-DT cards are not", () => {
  let marked = 0;
  const cardA = { setAttribute: (name) => { if (name === "data-pt-op2-master-dt-result") marked += 1; } };
  const cardB = { setAttribute: (name) => { if (name === "data-pt-op2-master-dt-result") marked += 1; } };
  const root = { querySelectorAll: () => [cardA, cardB], matches: () => false };

  assert.equal(markMasterDtResultCards(root, { isGM: false, rolls: [{ options: { dt: 10 } }] }), 2);
  assert.equal(marked, 2);
  assert.equal(markMasterDtResultCards(root, { isGM: false, rolls: [{ options: { dt: null } }] }), 0);
  assert.equal(markMasterDtResultCards(root, { isGM: false, rolls: [{ options: { dt: 10 } }], manualDt: true }), 0);
});

test("manual component origin survives the system's shallow component-array copy", () => {
  const components = [{ chave: "pericia.acrobacia", dado: "d8" }, { chave: "atributo.fisico", dado: "d6" }];
  markManualDtComponents(components);
  const copied = [...components];
  const RollClass = {
    paraComponentes(rollComponents, options) {
      return { components: rollComponents, options: { ...options } };
    },
  };
  installMasterControlledDtRollBridge({ OP2Roll: RollClass }, () => true);
  const roll = RollClass.paraComponentes(copied, { dt: 0, rotulo: "Acrobacia" });

  assert.equal(roll.options.dt, 0);
  assert.equal(roll.options.__ptMasterControlledDtOrigin, "manual");
  assert.equal(isManualTestMessage({
    flags: { [SYSTEM_ID]: { tipo: "teste", atorId: "actor-1" } },
    rolls: [roll],
  }), true);
});

test("roll-origin bridge nulls only Salto de Fé inherited DT and preserves other actions/modes", () => {
  const calls = [];
  const RollClass = {
    paraComponentes(components, options) {
      const roll = { components, options: { ...options } };
      calls.push(roll);
      return roll;
    },
  };
  assert.equal(installMasterControlledDtRollBridge({ OP2Roll: RollClass }, () => true), true);

  const salto = RollClass.paraComponentes([], {
    dt: 7, rotulo: "Salto de fé", rollMode: "public",
  });
  assert.equal(salto.options.dt, null);
  assert.equal(salto.options.rollMode, "public");

  const actionOwned = RollClass.paraComponentes([], {
    dt: 7, rotulo: "Acrobacia", rollMode: "blind",
  });
  assert.equal(actionOwned.options.dt, 7);
  assert.equal(actionOwned.options.rollMode, "blind");

  const soltarFallback = RollClass.paraComponentes([], {
    dt: 7, rotulo: "Soltar", rollMode: "self",
  });
  assert.equal(soltarFallback.options.dt, 7);
  assert.equal(soltarFallback.options.rollMode, "self");
});

test("manual DT origin takes precedence over numeric values and inherited action labels", () => {
  const RollClass = {
    paraComponentes(components, options) {
      return { components, options: { ...options } };
    },
  };
  installMasterControlledDtRollBridge({ OP2Roll: RollClass }, () => true);
  const components = markManualDtComponents([{ chave: "pericia.acrobacia", dado: "d8" }]);
  const roll = RollClass.paraComponentes(components, {
    dt: 7, rotulo: "Salto de fé", rollMode: "private",
  });
  assert.equal(roll.options.dt, 7);
  assert.equal(roll.options.__ptMasterControlledDtOrigin, "manual");
  assert.equal(roll.options.rollMode, "private");
});

test("manual-origin message flag is attached only to an ordinary OP2 test and consumes its marker", () => {
  const roll = { options: { dt: 0, __ptMasterControlledDtOrigin: "manual" } };
  const message = {
    flags: { [SYSTEM_ID]: { tipo: "teste", atorId: "actor-1" } },
    updateSource(changes) {
      this.flags = changes.flags;
    },
  };
  assert.equal(markManualTestMessage(message, { flags: message.flags, rolls: [roll] }), true);
  assert.equal(message.flags[MODULE_ID].masterControlledDtOrigin, "manual");
  assert.equal(roll.options.__ptMasterControlledDtOrigin, undefined);

  const unrelated = {
    flags: { [SYSTEM_ID]: { tipo: "desafio", atorId: "actor-1" } },
    updateSource(changes) { this.flags = changes.flags; },
  };
  assert.equal(markManualTestMessage(unrelated, {
    flags: unrelated.flags,
    rolls: [{ options: { dt: 0, __ptMasterControlledDtOrigin: "manual" } }],
  }), false);
});

test("manual cards are marked separately so their DT and verdict remain normal", () => {
  const attributes = new Set();
  const card = { setAttribute: (name) => attributes.add(name) };
  const root = { querySelectorAll: () => [card], matches: () => false };
  assert.equal(markManualDtCards(root), 1);
  assert.equal(attributes.has("data-pt-op2-master-dt-manual"), true);
});

test("manual message origin is recognized on every client from the stored module flag", () => {
  assert.equal(isManualDtMessage({
    flags: { [MODULE_ID]: { masterControlledDtOrigin: "manual" } },
  }), true);
});


test("Master Controlled DT preserves die results, totals, RA/RB and Dice So Nice output", () => {
  // These are the rendered roll results, not difficulty or verdict labels.
  // A future CSS change must never conceal these elements or touch Dice So Nice.
  for (const selector of [
    ".op2-card__dados",
    ".op2-card__dado",
    ".op2-card__total",
    ".op2-card__leituras",
  ]) {
    assert.doesNotMatch(MASTER_CONTROLLED_DT_CSS, new RegExp(selector.replaceAll(".", "\\.")));
  }
  assert.doesNotMatch(MASTER_CONTROLLED_DT_CSS, /dice-so-nice|dsn-/i);

  // The feature hides only threshold values and ordinary verdicts; criticals
  // and disasters remain an explicit exception in the confrontation selector.
  assert.match(MASTER_CONTROLLED_DT_CSS, /op2-card__desfecho--sucesso/);
  assert.match(MASTER_CONTROLLED_DT_CSS, /op2-card__desfecho--falha/);
  assert.match(MASTER_CONTROLLED_DT_CSS, /op2-confronto__veredito--critico/);
  assert.match(MASTER_CONTROLLED_DT_CSS, /op2-confronto__veredito--falha-critica/);
});
