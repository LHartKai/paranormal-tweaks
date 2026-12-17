import test from "node:test";
import assert from "node:assert/strict";
import {
  blindToGmMessageData,
  fallTableCardTitle,
  fallTableTitleLabels,
  isFallTableResultMessage,
} from "../scripts/tweaks/fall-table-rolls.mjs";

const systemId = "ordem-paranormal-2e";
const labels = fallTableTitleLabels((key) => ({
  "OP2.Lesao.laceracao.nome": "Laceração",
  "OP2.TraumaBeta.panico.nome": "Pânico",
}[key] ?? key));

test("extracts table result title from the standard Vigília card", () => {
  assert.equal(
    fallTableCardTitle('<div class="op2 op2-card"><header><span class="op2-tag op2-tag--pequena">Laceração</span></header></div>'),
    "laceração",
  );
});

test("matches only Vigília result cards with an embedded roll and a known table title", () => {
  const flags = { [systemId]: { tipo: "vigilia" } };
  assert.equal(isFallTableResultMessage({
    flags,
    content: '<span class="op2-tag op2-tag--pequena">Laceração</span>',
    rolls: [{ total: 10 }],
    systemId,
    titleLabels: labels,
  }), true);
  assert.equal(isFallTableResultMessage({
    flags,
    content: '<span class="op2-tag op2-tag--pequena">Ataque</span>',
    rolls: [{ total: 10 }],
    systemId,
    titleLabels: labels,
  }), false);
  assert.equal(isFallTableResultMessage({
    flags: { [systemId]: { tipo: "teste" } },
    content: '<span class="op2-tag op2-tag--pequena">Laceração</span>',
    rolls: [{ total: 10 }],
    systemId,
    titleLabels: labels,
  }), false);
  assert.equal(isFallTableResultMessage({
    flags,
    content: '<span class="op2-tag op2-tag--pequena">Laceração</span>',
    rolls: [],
    systemId,
    titleLabels: labels,
  }), false);
});

test("includes the localized injury and trauma table entries in the matching set", () => {
  assert.ok(labels.includes("laceração"));
  assert.ok(labels.includes("pânico"));
});

test("blind roll data sends the message only to GMs and marks it blind", () => {
  assert.deepEqual(blindToGmMessageData(["gm-a", "gm-b", "gm-a", null]), {
    whisper: ["gm-a", "gm-b"],
    blind: true,
  });
});
