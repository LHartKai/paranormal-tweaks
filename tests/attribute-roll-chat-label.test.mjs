import test from "node:test";
import assert from "node:assert/strict";

import {
  installAttributeRollChatLabel,
  normalizeAttributeRollLabel,
} from "../scripts/tweaks/attribute-roll-chat-label.mjs";

test("localizes standalone attribute card labels", () => {
  for (const [key, expected] of [
    ["fisico", "Físico"],
    ["mente", "Mente"],
    ["emocao", "Emoção"],
  ]) {
    const roll = { options: { rotulo: `OP2.PERICIA.${key.toUpperCase()}` } };
    assert.equal(normalizeAttributeRollLabel(
      roll,
      [{ chave: `pericia.${key}`, tipo: "pericia" }],
      (i18nKey) => ({
        "OP2.Atributo.fisico": "Físico",
        "OP2.Atributo.mente": "Mente",
        "OP2.Atributo.emocao": "Emoção",
      })[i18nKey],
    ), true);
    assert.equal(roll.options.rotulo, expected);
  }
});

test("does not change skill + attribute cards or custom titles", () => {
  const localize = (key) => key === "OP2.Atributo.fisico" ? "Físico" : key;
  const pairedRoll = { options: { rotulo: "ANIMAIS" } };
  assert.equal(normalizeAttributeRollLabel(pairedRoll, [
    { chave: "pericia.animais", tipo: "pericia" },
    { chave: "atributo.emocao", tipo: "atributo" },
  ], localize), false);
  assert.equal(pairedRoll.options.rotulo, "ANIMAIS");

  const customRoll = { options: { rotulo: "TESTE ESPECIAL" } };
  assert.equal(normalizeAttributeRollLabel(customRoll, [
    { chave: "pericia.fisico", tipo: "pericia" },
  ], localize), false);
  assert.equal(customRoll.options.rotulo, "TESTE ESPECIAL");
});

test("accepts the explicit attribute component shape as well", () => {
  const roll = { options: { rotulo: "OP2.PERICIA.MENTE" } };
  assert.equal(normalizeAttributeRollLabel(roll, [
    { chave: "atributo.mente", tipo: "atributo" },
  ], () => "Mente"), true);
  assert.equal(roll.options.rotulo, "Mente");
});


test("attribute card label correction follows the existing OP2 layout setting", () => {
  const oldGame = globalThis.game;
  class MockOP2Roll {
    static paraComponentes(_components, options) {
      return { options: { ...options } };
    }
  }
  globalThis.game = {
    system: { id: "ordem-paranormal-2e" },
    settings: { get: (_module, key) => key === "op2FormLayout" ? false : undefined },
    i18n: { localize: (key) => ({
      "OP2.Atributo.fisico": "Físico",
      "OP2.Atributo.mente": "Mente",
      "OP2.Atributo.emocao": "Emoção",
    })[key] ?? key },
  };
  try {
    assert.equal(installAttributeRollChatLabel(MockOP2Roll), true);
    const components = [{ chave: "pericia.fisico", tipo: "pericia" }];
    const disabledRoll = MockOP2Roll.paraComponentes(components, { rotulo: "OP2.PERICIA.FISICO" });
    assert.equal(disabledRoll.options.rotulo, "OP2.PERICIA.FISICO");

    globalThis.game.settings.get = (_module, key) => key === "op2FormLayout" ? true : undefined;
    const enabledRoll = MockOP2Roll.paraComponentes(components, { rotulo: "OP2.PERICIA.FISICO" });
    assert.equal(enabledRoll.options.rotulo, "Físico");

    const skillRoll = MockOP2Roll.paraComponentes([
      { chave: "pericia.animais", tipo: "pericia" },
      { chave: "atributo.emocao", tipo: "atributo" },
    ], { rotulo: "ANIMAIS" });
    assert.equal(skillRoll.options.rotulo, "ANIMAIS");
  } finally {
    if (oldGame === undefined) delete globalThis.game;
    else globalThis.game = oldGame;
  }
});
