import test from "node:test";
import assert from "node:assert/strict";

import {
  appendReadinessLabel,
  installReadinessRerollDiceAnimation,
} from "../scripts/tweaks/readiness-reroll-dice.mjs";

test("Prontidão waits for Dice So Nice before updating the visible OP2 roll result", async () => {
  const oldGame = globalThis.game;
  const oldRoll = globalThis.Roll;
  const sequence = [];
  let releaseAnimation;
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
  class MockOP2Roll {
    constructor() {
      this.dice = [{ faces: 8, results: [{ result: 2 }] }];
      this.options = { rotulo: "ANIMAIS" };
      this._total = 2;
    }
    get resultado() {
      return { total: this.dice[0].results[0].result };
    }
  }
  MockOP2Roll.prototype.rerrolarDado = async function originalReroll(index) {
    const roll = await new ReplacementRoll(`1d${this.dice[index].faces}`).evaluate();
    this.dice[index].results[0].result = roll.total;
    this._total = this.resultado.total;
    return this;
  };

  globalThis.game = {
    system: { id: "ordem-paranormal-2e" },
    user: { id: "player" },
    dice3d: {
      showForRoll: async (roll, user, synchronize) => {
        sequence.push("animation-start");
        assert.equal(roll.formula, "1d8");
        assert.equal(user.id, "player");
        assert.equal(synchronize, true);
        await new Promise((resolve) => { releaseAnimation = resolve; });
        sequence.push("animation-end");
      },
    },
  };
  globalThis.Roll = ReplacementRoll;

  try {
    assert.equal(installReadinessRerollDiceAnimation(MockOP2Roll), true);
    const roll = new MockOP2Roll();
    const pending = roll.rerrolarDado(0);

    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(roll.dice[0].results[0].result, 2, "the original result must remain until the animation finishes");
    assert.deepEqual(sequence, ["evaluate", "animation-start"]);

    releaseAnimation();
    await pending;
    assert.equal(roll.dice[0].results[0].result, 7);
    assert.equal(roll._total, 7);
    assert.equal(roll.options.rotulo, "ANIMAIS - PRONTIDÃO");
    assert.deepEqual(sequence, ["evaluate", "animation-start", "animation-end"]);
  } finally {
    if (oldGame === undefined) delete globalThis.game;
    else globalThis.game = oldGame;
    if (oldRoll === undefined) delete globalThis.Roll;
    else globalThis.Roll = oldRoll;
  }
});

test("Prontidão still updates the result when Dice So Nice is unavailable", async () => {
  const oldGame = globalThis.game;
  const oldRoll = globalThis.Roll;
  class ReplacementRoll {
    constructor() { this.total = 5; }
    async evaluate() { return this; }
  }
  class MockOP2Roll {
    constructor() {
      this.dice = [{ faces: 6, results: [{ result: 1 }] }];
      this._total = 1;
    }
    get resultado() { return { total: this.dice[0].results[0].result }; }
  }
  MockOP2Roll.prototype.rerrolarDado = async function originalReroll() {
    throw new Error("original method should be replaced");
  };

  globalThis.game = { system: { id: "ordem-paranormal-2e" } };
  globalThis.Roll = ReplacementRoll;
  try {
    assert.equal(installReadinessRerollDiceAnimation(MockOP2Roll), true);
    const roll = new MockOP2Roll();
    await roll.rerrolarDado(0);
    assert.equal(roll.dice[0].results[0].result, 5);
  } finally {
    if (oldGame === undefined) delete globalThis.game;
    else globalThis.game = oldGame;
    if (oldRoll === undefined) delete globalThis.Roll;
    else globalThis.Roll = oldRoll;
  }
});


test("disabling the Prontidão animation preserves the native re-roll and its chat label", async () => {
  const oldGame = globalThis.game;
  const sequence = [];
  class MockOP2Roll {
    constructor() {
      this.dice = [{ faces: 10, results: [{ result: 3 }] }];
      this.options = { rotulo: "ANIMAIS" };
      this._total = 3;
    }
    get resultado() { return { total: this.dice[0].results[0].result }; }
    async rerrolarDado(index) {
      sequence.push("native-reroll");
      this.dice[index].results[0].result = 8;
      this._total = this.resultado.total;
      return this;
    }
  }

  globalThis.game = {
    system: { id: "ordem-paranormal-2e" },
    settings: {
      get: (_module, key) => key === "readinessRerollAnimation" ? false : true,
    },
    dice3d: {
      showForRoll: async () => sequence.push("animation"),
    },
    i18n: { localize: () => "Prontidão", lang: "pt-BR" },
  };

  try {
    assert.equal(installReadinessRerollDiceAnimation(MockOP2Roll), true);
    const roll = new MockOP2Roll();
    await roll.rerrolarDado(0);

    assert.deepEqual(sequence, ["native-reroll"], "Dice So Nice must not animate when the toggle is off");
    assert.equal(roll.dice[0].results[0].result, 8);
    assert.equal(roll._total, 8);
    assert.equal(roll.options.rotulo, "ANIMAIS - PRONTIDÃO", "the independent chat label remains enabled");
  } finally {
    if (oldGame === undefined) delete globalThis.game;
    else globalThis.game = oldGame;
  }
});

test("appends the Prontidão label once without replacing the original roll title", () => {
  const roll = { options: { rotulo: "ANIMAIS" } };
  assert.equal(appendReadinessLabel(roll), true);
  assert.equal(roll.options.rotulo, "ANIMAIS - PRONTIDÃO");
  assert.equal(appendReadinessLabel(roll), true);
  assert.equal(roll.options.rotulo, "ANIMAIS - PRONTIDÃO");
});

test("adds only Prontidão when a roll has no original title", () => {
  const roll = { options: {} };
  assert.equal(appendReadinessLabel(roll), true);
  assert.equal(roll.options.rotulo, "PRONTIDÃO");
});

test("does not alter a roll without mutable OP2 options", () => {
  assert.equal(appendReadinessLabel(null), false);
  assert.equal(appendReadinessLabel({}), false);
});


test("the Prontidão chat label can be disabled without disabling the re-roll", async () => {
  const oldGame = globalThis.game;
  const oldRoll = globalThis.Roll;
  class ReplacementRoll {
    constructor() { this.total = 4; }
    async evaluate() { return this; }
  }
  class MockOP2Roll {
    constructor() {
      this.dice = [{ faces: 6, results: [{ result: 2 }] }];
      this.options = { rotulo: "ANIMAIS" };
    }
    async rerrolarDado() { return this; }
    get resultado() { return { total: this.dice[0].results[0].result }; }
  }

  globalThis.game = {
    system: { id: "ordem-paranormal-2e" },
    settings: { get: (_module, key) => key === "readinessChatLabel" ? false : undefined },
  };
  globalThis.Roll = ReplacementRoll;
  try {
    assert.equal(installReadinessRerollDiceAnimation(MockOP2Roll), true);
    const roll = new MockOP2Roll();
    await roll.rerrolarDado(0);
    assert.equal(roll.dice[0].results[0].result, 4, "the re-roll itself remains enabled");
    assert.equal(roll.options.rotulo, "ANIMAIS", "only the label is disabled");
  } finally {
    if (oldGame === undefined) delete globalThis.game;
    else globalThis.game = oldGame;
    if (oldRoll === undefined) delete globalThis.Roll;
    else globalThis.Roll = oldRoll;
  }
});
