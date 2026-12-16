/**
 * Paranormal Tweaks — Dice So Nice: avoid duplicate hideout roll animations.
 *
 * Independent compatibility module for ordem-paranormal-2e.
 * It never modifies the system files. The system remains responsible for
 * evaluating rolls and displaying its normal chat cards.
 *
 * Root cause:
 *   testeDeEsconderijo() calls rolarTeste(..., semCard: true). rolarTeste()
 *   displays that OP2Roll with game.dice3d.showForRoll(). The hideout action
 *   then publishes a separate Vigília card containing the same Roll.
 *   Dice So Nice sees that roll again in the message and animates it twice.
 *
 * Fix:
 *   Patch only game.op2.rolarTeste while the system is active. Capture a
 *   roll only when it is the "Teste de esconderijo" roll made with semCard.
 *   At the message boundary, mark the matching Vigília card with the official
 *   dice-so-nice.skip flag. Every unrelated roll remains untouched.
 */

const MODULE_ID = "paranormal-tweaks";
const SYSTEM_ID = "ordem-paranormal-2e";
const HIDEOUT_CONTEXT = "teste de esconderijo";
const pendingHideoutRolls = new WeakMap();

const originalChatMessageCreate = ChatMessage.create;

function isSupportedSystem() {
  return game.system?.id === SYSTEM_ID;
}

function isDiceSoNiceActive() {
  return game.modules.get("dice-so-nice")?.active === true;
}

function rollContext(roll) {
  return String(roll?.options?.rotulo ?? "").trim().toLocaleLowerCase("pt-BR");
}

function rememberHideoutRoll(roll, actor) {
  if (!roll || !actor?.id) return;
  pendingHideoutRolls.set(roll, {
    actorId: actor.id,
    userId: game.user.id,
    context: rollContext(roll),
  });
}

function installRollObserver() {
  const api = game.op2;
  if (!api || typeof api.rolarTeste !== "function" || api.rolarTeste[MODULE_ID]) return;

  const original = api.rolarTeste;
  const wrapped = async function (actor, options = {}) {
    const roll = await original.call(this, actor, options);

    if (
      options?.semCard === true
      && rollContext(roll) === HIDEOUT_CONTEXT
    ) {
      rememberHideoutRoll(roll, actor);
    }

    return roll;
  };

  Object.defineProperty(wrapped, MODULE_ID, { value: true });
  api.rolarTeste = wrapped;
}

function installChatMessageGuard() {
  if (ChatMessage.create[MODULE_ID]) return;

  const wrappedCreate = async function (data, ...args) {
    if (!isSupportedSystem() || !isDiceSoNiceActive() || !data || typeof data !== "object") {
      return originalChatMessageCreate.call(this, data, ...args);
    }

    const rolls = Array.isArray(data.rolls) ? data.rolls : [];
    if (!rolls.length || data.flags?.[SYSTEM_ID]?.tipo !== "vigilia") {
      return originalChatMessageCreate.call(this, data, ...args);
    }

    const speakerActorId = data.speaker?.actor;
    const matchedRolls = rolls.filter((roll) => {
      const pending = pendingHideoutRolls.get(roll);
      return pending
        && pending.userId === game.user.id
        && pending.actorId === speakerActorId
        && pending.context === HIDEOUT_CONTEXT;
    });

    if (!matchedRolls.length) {
      return originalChatMessageCreate.call(this, data, ...args);
    }

    // Clone payload so that the original system/card data is never mutated.
    const nextData = foundry.utils.deepClone(data);
    nextData.flags ??= {};
    nextData.flags["dice-so-nice"] = {
      ...(nextData.flags["dice-so-nice"] ?? {}),
      skip: true,
    };

    // Consume only after successful creation.
    const message = await originalChatMessageCreate.call(this, nextData, ...args);
    for (const roll of matchedRolls) pendingHideoutRolls.delete(roll);
    return message;
  };

  Object.defineProperty(wrappedCreate, MODULE_ID, { value: true });
  ChatMessage.create = wrappedCreate;
}

Hooks.once("ready", () => {
  if (!isSupportedSystem()) return;

  // The animation is produced only when Dice So Nice is present. Still
  // install nothing when it is disabled: do not intercept ordinary chat.
  if (!isDiceSoNiceActive()) {
    console.info(`[${MODULE_ID}] Dice So Nice not active; compatibility patch skipped.`);
    return;
  }

  installRollObserver();
  installChatMessageGuard();
  console.info(`[${MODULE_ID}] Hideout Dice So Nice compatibility enabled.`);
});
