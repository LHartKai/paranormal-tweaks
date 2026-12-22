import test from "node:test";
import assert from "node:assert/strict";

import {
  appendReadinessLabel,
  installReadinessVisualClarity,
} from "../scripts/tweaks/readiness-visual-clarity.mjs";

function restoreGlobal(name, value) {
  if (value === undefined) delete globalThis[name];
  else globalThis[name] = value;
}

function makeRollClass({ result = 2, nativeResult = 6 } = {}) {
  class MockOP2Roll {
    constructor() {
      this.dice = [{ faces: 8, results: [{ result }] }];
      this.options = { rotulo: "ANIMAIS" };
      this._total = result;
    }

    get resultado() {
      return { total: this.dice[0].results[0].result };
    }

    async rerrolarDado(indice) {
      this.dice[indice].results[0].result = nativeResult;
      this._total = this.resultado.total;
      return this;
    }
  }

  return MockOP2Roll;
}

test("Prontidão waits for Dice So Nice before changing the visible result", async () => {
  const oldGame = globalThis.game;
  const oldRoll = globalThis.Roll;
  const sequence = [];
  let finishAnimation;

  class ReplacementRoll {
    constructor(formula) {
      this.formula = formula;
      this.total = 7;
    }

    async evaluate() {
      sequence.push("evaluate");
      return this;
    }
  }

  const MockOP2Roll = makeRollClass({ result: 2 });
  globalThis.game = {
    system: { id: "ordem-paranormal-2e" },
    user: { id: "player" },
    modules: { get: (id) => id === "dice-so-nice" ? { active: true } : undefined },
    settings: { get: (_module, key) => key === "readinessVisualClarity" ? true : undefined },
    i18n: { lang: "pt-BR", localize: () => "Prontidão" },
    dice3d: {
      showForRoll: async (roll, user, synchronize) => {
        sequence.push("animation-start");
        assert.equal(roll.formula, "1d8");
        assert.equal(user.id, "player");
        assert.equal(synchronize, true);
        await new Promise((resolve) => { finishAnimation = resolve; });
        sequence.push("animation-end");
      },
    },
  };
  globalThis.Roll = ReplacementRoll;

  try {
    assert.equal(installReadinessVisualClarity(MockOP2Roll), true);
    const roll = new MockOP2Roll();
    const pending = roll.rerrolarDado(0);

    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(roll.dice[0].results[0].result, 2, "the old result must remain while the dice are animating");
    assert.equal(roll.options.rotulo, "ANIMAIS", "the title is not updated before the re-roll finishes");
    assert.deepEqual(sequence, ["evaluate", "animation-start"]);

    finishAnimation();
    await pending;

    assert.equal(roll.dice[0].results[0].result, 7);
    assert.equal(roll._total, 7);
    assert.equal(roll.options.rotulo, "ANIMAIS - PRONTIDÃO");
    assert.deepEqual(sequence, ["evaluate", "animation-start", "animation-end"]);
  } finally {
    restoreGlobal("game", oldGame);
    restoreGlobal("Roll", oldRoll);
  }
});

test("Prontidão preserves the native re-roll and still labels the test when Dice So Nice is unavailable", async () => {
  const oldGame = globalThis.game;
  const oldRoll = globalThis.Roll;
  const MockOP2Roll = makeRollClass({ result: 1, nativeResult: 6 });

  globalThis.game = {
    system: { id: "ordem-paranormal-2e" },
    settings: { get: (_module, key) => key === "readinessVisualClarity" ? true : undefined },
    i18n: { lang: "pt-BR", localize: () => "Prontidão" },
    modules: { get: () => ({ active: false }) },
  };
  delete globalThis.Roll;

  try {
    assert.equal(installReadinessVisualClarity(MockOP2Roll), true);
    const roll = new MockOP2Roll();
    await roll.rerrolarDado(0);

    assert.equal(roll.dice[0].results[0].result, 6);
    assert.equal(roll._total, 6);
    assert.equal(roll.options.rotulo, "ANIMAIS - PRONTIDÃO");
  } finally {
    restoreGlobal("game", oldGame);
    restoreGlobal("Roll", oldRoll);
  }
});

test("disabling Prontidão Visual Clarity leaves the native re-roll and title untouched", async () => {
  const oldGame = globalThis.game;
  const oldRoll = globalThis.Roll;
  const MockOP2Roll = makeRollClass({ result: 3, nativeResult: 5 });

  globalThis.game = {
    system: { id: "ordem-paranormal-2e" },
    settings: { get: (_module, key) => key === "readinessVisualClarity" ? false : undefined },
    modules: { get: () => ({ active: true }) },
    dice3d: { showForRoll: async () => { throw new Error("animation must not run"); } },
  };

  try {
    assert.equal(installReadinessVisualClarity(MockOP2Roll), true);
    const roll = new MockOP2Roll();
    await roll.rerrolarDado(0);

    assert.equal(roll.dice[0].results[0].result, 5);
    assert.equal(roll.options.rotulo, "ANIMAIS");
  } finally {
    restoreGlobal("game", oldGame);
    restoreGlobal("Roll", oldRoll);
  }
});

test("a failed Dice So Nice animation does not discard the valid re-roll result", async () => {
  const oldGame = globalThis.game;
  const oldRoll = globalThis.Roll;

  class ReplacementRoll {
    constructor() { this.total = 4; }
    async evaluate() { return this; }
  }

  const MockOP2Roll = makeRollClass({ result: 2 });
  globalThis.game = {
    system: { id: "ordem-paranormal-2e" },
    user: { id: "player" },
    modules: { get: (id) => id === "dice-so-nice" ? { active: true } : undefined },
    settings: { get: (_module, key) => key === "readinessVisualClarity" ? true : undefined },
    i18n: { lang: "pt-BR", localize: () => "Prontidão" },
    dice3d: { showForRoll: async () => { throw new Error("Dice So Nice unavailable"); } },
  };
  globalThis.Roll = ReplacementRoll;

  try {
    assert.equal(installReadinessVisualClarity(MockOP2Roll), true);
    const roll = new MockOP2Roll();
    await roll.rerrolarDado(0);

    assert.equal(roll.dice[0].results[0].result, 4);
    assert.equal(roll._total, 4);
    assert.equal(roll.options.rotulo, "ANIMAIS - PRONTIDÃO");
  } finally {
    restoreGlobal("game", oldGame);
    restoreGlobal("Roll", oldRoll);
  }
});

test("the Prontidão label is appended once and keeps the original test name", () => {
  const oldGame = globalThis.game;
  globalThis.game = {
    settings: { get: (_module, key) => key === "readinessVisualClarity" ? true : undefined },
  };

  try {
    const roll = { options: { rotulo: "ANIMAIS" } };
    assert.equal(appendReadinessLabel(roll, "Prontidão"), true);
    assert.equal(roll.options.rotulo, "ANIMAIS - PRONTIDÃO");
    assert.equal(appendReadinessLabel(roll, "Prontidão"), true);
    assert.equal(roll.options.rotulo, "ANIMAIS - PRONTIDÃO");
  } finally {
    restoreGlobal("game", oldGame);
  }
});

test("the Prontidão label works when the original test has no title", () => {
  const oldGame = globalThis.game;
  globalThis.game = {
    settings: { get: (_module, key) => key === "readinessVisualClarity" ? true : undefined },
  };

  try {
    const roll = { options: {} };
    assert.equal(appendReadinessLabel(roll, "Prontidão"), true);
    assert.equal(roll.options.rotulo, "PRONTIDÃO");
  } finally {
    restoreGlobal("game", oldGame);
  }
});

test("the Prontidão label does not modify rolls without mutable OP2 options", () => {
  assert.equal(appendReadinessLabel(null), false);
  assert.equal(appendReadinessLabel({}), false);
});
