import test from "node:test";
import assert from "node:assert/strict";

import {
  deferredCriticalSoundPlan,
  isOp2EffectsMessageHandler,
} from "../scripts/tweaks/deferred-critical-sounds.mjs";

test("critical success is deferred as the OP2 bell sound", () => {
  assert.deepEqual(
    deferredCriticalSoundPlan({
      rolls: [{ critico: true, falhaCritica: false, dados: [] }],
      flags: {},
    }),
    { sounds: ["sino"], immediateSoundCount: 0 },
  );
});

test("critical failure is deferred as the dissonant sound", () => {
  assert.deepEqual(
    deferredCriticalSoundPlan({
      rolls: [{ critico: false, falhaCritica: true, dados: [] }],
      flags: {},
    }),
    { sounds: ["dissonante"], immediateSoundCount: 0 },
  );
});

test("Pavor sound remains immediate before a critical sound", () => {
  assert.deepEqual(
    deferredCriticalSoundPlan({
      rolls: [{ critico: true, falhaCritica: false, dados: [{ pavor: true }] }],
      flags: {},
    }),
    { sounds: ["sino"], immediateSoundCount: 1 },
  );
});

test("the falha-critica card flag defers its sound even when the roll has no failure getter", () => {
  assert.deepEqual(
    deferredCriticalSoundPlan({
      rolls: [{ critico: false, falhaCritica: false, dados: [] }],
      flags: { "ordem-paranormal-2e": { tipo: "falha-critica" } },
    }),
    { sounds: ["dissonante"], immediateSoundCount: 0 },
  );
});

test("a falha-critica card does not duplicate a failure sound already detected on the roll", () => {
  assert.deepEqual(
    deferredCriticalSoundPlan({
      rolls: [{ critico: false, falhaCritica: true, dados: [] }],
      flags: { "ordem-paranormal-2e": { tipo: "falha-critica" } },
    }),
    { sounds: ["dissonante"], immediateSoundCount: 0 },
  );
});

test("ordinary rolls do not receive delayed sounds", () => {
  assert.deepEqual(
    deferredCriticalSoundPlan({
      rolls: [{ critico: false, falhaCritica: false, dados: [] }],
      flags: {},
    }),
    { sounds: [], immediateSoundCount: 0 },
  );
});

test("only the OP2 effects message handler is recognized", () => {
  const aoChegarMensagem = function aoChegarMensagem(mensagem) {
    const efeitos = efeitosDaRolagem(mensagem.rolls?.[0]);
    if (efeitos.includes("critico")) tocar("sino");
    if (efeitos.includes("falhaCritica")) tocar("dissonante");
  };
  const unrelated = function aoChegarMensagem() {
    console.log("unrelated");
  };

  assert.equal(isOp2EffectsMessageHandler(aoChegarMensagem), true);
  assert.equal(isOp2EffectsMessageHandler(unrelated), false);
  assert.equal(isOp2EffectsMessageHandler(null), false);
});
