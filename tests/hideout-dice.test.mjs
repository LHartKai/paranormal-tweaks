import test from "node:test";
import assert from "node:assert/strict";

import {
  isHideoutVigiliaCard,
  withDiceSoNiceSkip,
} from "../scripts/tweaks/hideout-dice.mjs";

const SYSTEM_ID = "ordem-paranormal-2e";
const HIDEOUT_LABEL = "Teste de esconderijo";

function message({ type = "vigilia", label = HIDEOUT_LABEL } = {}) {
  return {
    flags: { [SYSTEM_ID]: { tipo: type } },
    rolls: [{ options: { rotulo: label } }],
  };
}

test("matches the hideout roll inside a Vigília card", () => {
  assert.equal(
    isHideoutVigiliaCard({
      ...message(),
      systemId: SYSTEM_ID,
      hideoutLabel: HIDEOUT_LABEL,
    }),
    true,
  );
});

test("does not match other Vigília rolls", () => {
  assert.equal(
    isHideoutVigiliaCard({
      ...message({ label: "Esconder-se" }),
      systemId: SYSTEM_ID,
      hideoutLabel: HIDEOUT_LABEL,
    }),
    false,
  );
});

test("does not match the same roll label outside a Vigília card", () => {
  assert.equal(
    isHideoutVigiliaCard({
      ...message({ type: "teste" }),
      systemId: SYSTEM_ID,
      hideoutLabel: HIDEOUT_LABEL,
    }),
    false,
  );
});

test("does not match cards without rolls or labels", () => {
  assert.equal(
    isHideoutVigiliaCard({
      flags: { [SYSTEM_ID]: { tipo: "vigilia" } },
      rolls: [],
      systemId: SYSTEM_ID,
      hideoutLabel: HIDEOUT_LABEL,
    }),
    false,
  );
  assert.equal(
    isHideoutVigiliaCard({
      flags: { [SYSTEM_ID]: { tipo: "vigilia" } },
      rolls: [{ options: {} }],
      systemId: SYSTEM_ID,
      hideoutLabel: HIDEOUT_LABEL,
    }),
    false,
  );
});

test("adds dice-so-nice.skip without deleting existing flags", () => {
  const existing = {
    [SYSTEM_ID]: { tipo: "vigilia" },
    "dice-so-nice": { persistent: true, interactive: false },
    otherModule: { value: 42 },
  };

  assert.deepEqual(withDiceSoNiceSkip(existing), {
    [SYSTEM_ID]: { tipo: "vigilia" },
    "dice-so-nice": { persistent: true, interactive: false, skip: true },
    otherModule: { value: 42 },
  });

  // The source object is not mutated.
  assert.equal(existing["dice-so-nice"].skip, undefined);
});
