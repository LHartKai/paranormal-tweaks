import test from "node:test";
import assert from "node:assert/strict";
import {
  HIDDEN_DT_CSS,
  installHiddenDtStyles,
  isHiddenDefaultDtMode,
  isThresholdFieldName,
  markThresholdResultCards,
  shouldHideThresholdVerdict,
  splitThresholdText,
} from "../scripts/tweaks/hidden-default-dt.mjs";

test("DT 0 activates concealment only for players", () => {
  assert.equal(isHiddenDefaultDtMode(0, false), true);
  assert.equal(isHiddenDefaultDtMode(0, false, false), false);
  assert.equal(isHiddenDefaultDtMode(7, false), false);
  assert.equal(isHiddenDefaultDtMode(0, true), false);
  assert.equal(isHiddenDefaultDtMode(null, false), false);
});

test("recognizes the DT field names used by OP2 sheets and dialogs", () => {
  for (const name of [
    "dt",
    "system.dtObjeto",
    "system.escalar.dtRapido",
    "system.escalar.dtCauteloso",
    "system.sustentar.dt",
    "ordem-paranormal-2e.dtPadrao",
  ]) assert.equal(isThresholdFieldName(name), true, name);

  for (const name of ["system.pontuacaoAlvo", "system.dano", "system.nome", "sustentarDt"]) {
    assert.equal(isThresholdFieldName(name), false, name);
  }
});

test("splits Portuguese and English threshold phrases without losing surrounding text", () => {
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

test("a positive explicit DT still hides the verdict when world default DT is 0", () => {
  assert.equal(shouldHideThresholdVerdict({
    defaultDt: 0, isGM: false, rolls: [{ options: { dt: 9 } }],
  }), true);
  assert.equal(shouldHideThresholdVerdict({
    defaultDt: 0, isGM: false, rolls: [{ options: { dt: 0 } }],
  }), true);
  assert.equal(shouldHideThresholdVerdict({
    defaultDt: 0, isGM: false, featureEnabled: false, rolls: [{ options: { dt: 9 } }],
  }), false);
});

test("does not hide verdicts for GMs, normal default DT, or rolls without a DT", () => {
  assert.equal(shouldHideThresholdVerdict({
    defaultDt: 0, isGM: true, rolls: [{ options: { dt: 9 } }],
  }), false);
  assert.equal(shouldHideThresholdVerdict({
    defaultDt: 7, isGM: false, rolls: [{ options: { dt: 9 } }],
  }), false);
  assert.equal(shouldHideThresholdVerdict({
    defaultDt: 0, isGM: false, rolls: [{ options: { dt: null } }],
  }), false);
  assert.equal(shouldHideThresholdVerdict({
    defaultDt: 0, isGM: false, rolls: [],
  }), false);
});

test("the player stylesheet hides DT fragments, DT fields and DT-based verdicts", () => {
  assert.match(HIDDEN_DT_CSS, /pt-op2-dt-fragment/);
  assert.match(HIDDEN_DT_CSS, /data-pt-op2-dt-field/);
  assert.match(HIDDEN_DT_CSS, /op2-card__desfecho--sucesso/);
  assert.match(HIDDEN_DT_CSS, /op2-card__desfecho--falha/);
  assert.match(HIDDEN_DT_CSS, /border-left-color/);
});

test("installs the concealment stylesheet once", () => {
  const appended = [];
  const documentRef = {
    head: { append: (element) => appended.push(element) },
    createElement: () => ({ id: "", textContent: "" }),
    getElementById: () => null,
  };
  assert.equal(installHiddenDtStyles(documentRef), true);
  assert.equal(appended.length, 1);
  assert.equal(appended[0].id, "paranormal-tweaks-hidden-op2-dt");
  assert.equal(installHiddenDtStyles({
    ...documentRef,
    getElementById: (id) => id === "paranormal-tweaks-hidden-op2-dt" ? {} : null,
  }), false);
  assert.equal(installHiddenDtStyles(null), false);
});

test("marks only cards whose own roll has a defined DT", () => {
  let marked = 0;
  const cardA = { setAttribute: (name) => { if (name === "data-pt-op2-dt-result") marked += 1; } };
  const cardB = { setAttribute: (name) => { if (name === "data-pt-op2-dt-result") marked += 1; } };
  const root = {
    querySelectorAll: () => [cardA, cardB],
    matches: () => false,
  };
  assert.equal(markThresholdResultCards(root, {
    defaultDt: 0, isGM: false, rolls: [{ options: { dt: 10 } }],
  }), 2);
  assert.equal(marked, 2);
  assert.equal(markThresholdResultCards(root, {
    defaultDt: 0, isGM: false, rolls: [{ options: { dt: null } }],
  }), 0);
});
