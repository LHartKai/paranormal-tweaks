import test from "node:test";
import assert from "node:assert/strict";
import { hideDefaultDtVerdict, isHiddenDefaultDtTest } from "../scripts/tweaks/hidden-default-dt.mjs";

const SYSTEM_ID = "ordem-paranormal-2e";

function card(result) {
  return '<div class="op2 op2-card op2-card--' + result + '">'
    + '<header class="op2-card__topo"><span class="op2-tag op2-tag--pequena">Atletismo</span></header>'
    + '<div class="op2-card__dados"><span class="op2-card__total">12</span></div>'
    + '<p class="op2-card__desfecho op2-card__desfecho--' + result + '">' + result + '</p>'
    + '<dl class="op2-card__leituras"><dd>RA 8 / RB 4</dd></dl></div>';
}

test("hidden default DT applies only to ordinary OP2 test cards rolled at DT 0", () => {
  assert.equal(isHiddenDefaultDtTest({
    flags: { [SYSTEM_ID]: { tipo: "teste" } },
    rolls: [{ options: { dt: 0 } }],
    defaultDt: 0,
  }), true);
});

test("does not hide a test with an explicitly selected positive DT", () => {
  assert.equal(isHiddenDefaultDtTest({
    flags: { [SYSTEM_ID]: { tipo: "teste" } },
    rolls: [{ options: { dt: 12 } }],
    defaultDt: 0,
  }), false);
});

test("does not affect other cards, no-DT rolls or worlds with a normal default DT", () => {
  const rolls = [{ options: { dt: 0 } }];
  assert.equal(isHiddenDefaultDtTest({ flags: { [SYSTEM_ID]: { tipo: "ataque" } }, rolls, defaultDt: 0 }), false);
  assert.equal(isHiddenDefaultDtTest({ flags: { [SYSTEM_ID]: { tipo: "teste" } }, rolls: [{ options: { dt: null } }], defaultDt: 0 }), false);
  assert.equal(isHiddenDefaultDtTest({ flags: { [SYSTEM_ID]: { tipo: "teste" } }, rolls, defaultDt: 7 }), false);
});

test("removes only the normal success/failure verdict and neutralizes result tint", () => {
  const hidden = hideDefaultDtVerdict(card("sucesso"));
  assert.doesNotMatch(hidden, /op2-card__desfecho--sucesso/);
  assert.match(hidden, /op2-card--indefinido/);
  assert.match(hidden, /op2-card__total/);
  assert.match(hidden, /op2-card__leituras/);
  assert.match(hidden, /op2-tag--pequena/);
});

test("hides ordinary failure as well as ordinary success", () => {
  const hidden = hideDefaultDtVerdict(card("falha"));
  assert.doesNotMatch(hidden, /op2-card__desfecho--falha"/);
  assert.match(hidden, /op2-card--indefinido/);
});

test("preserves critical verdicts and all unrelated card content", () => {
  const critical = card("critico");
  assert.equal(hideDefaultDtVerdict(critical), critical);
  const fumble = card("falha-critica");
  assert.equal(hideDefaultDtVerdict(fumble), fumble);
});

test("does not alter arbitrary HTML without an ordinary success/failure verdict", () => {
  const html = '<div class="op2 op2-card op2-card--indefinido"><p>Sem desfecho</p></div>';
  assert.equal(hideDefaultDtVerdict(html), html);
});
