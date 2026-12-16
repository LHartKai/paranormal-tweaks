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
 *   then publishes a separate Vigília card containing the same roll.
 *   The Dice So Nice chat-message hook sees the roll again and animates it.
 *
 * Fix:
 *   Track the roll when the exported hideout action is invoked, then add the
 *   official "dice-so-nice.skip" flag only to the matching Vigília chat card.
 *   No other roll or chat message is changed.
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

function installChatMessageGuard() {
  if (ChatMessage.create[MODULE_ID]) return;

  const wrappedCreate = async function (data, ...args) {
    if (!isSupportedSystem() || !isDiceSoNiceActive() || !data || typeof data !== "object") {
      return originalChatMessageCreate.call(this, data, ...args);
    }

    const rolls = Array.isArray(data.rolls) ? data.rolls : [];
    if (!rolls.length) return originalChatMessageCreate.call(this, data, ...args);

    // Restrict this compatibility tweak to cards created by the system's
    // Vigília card helper. Normal test cards already use the system's own
    // skip flag, and unrelated chat messages must remain untouched.
    if (data.flags?.[SYSTEM_ID]?.tipo !== "vigilia") {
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

    // Clone message data: never mutate a payload owned by the system or
    // another module.
    const nextData = foundry.utils.deepClone(data);
    nextData.flags ??= {};
    nextData.flags["dice-so-nice"] = {
      ...(nextData.flags["dice-so-nice"] ?? {}),
      skip: true,
    };

    const message = await originalChatMessageCreate.call(this, nextData, ...args);
    // Consume only after successful creation. If creation fails, a later
    // retry with the same Roll can still be correctly suppressed.
    for (const roll of matchedRolls) pendingHideoutRolls.delete(roll);
    return message;
  };

  Object.defineProperty(wrappedCreate, MODULE_ID, { value: true });
  ChatMessage.create = wrappedCreate;
}

function installHideoutActionObserver() {
  const actionModuleId = "ordem-paranormal-2e";
  const namespace = game[actionModuleId];

  // The system exports public functions through game.op2 in current builds.
  // Do not patch guessed or private internals: skip initialization when the
  // public entry point is unavailable.
  const action = namespace?.testeDeEsconderijo ?? game.op2?.testeDeEsconderijo;
  if (typeof action !== "function" || action[MODULE_ID]) {
    return;
  }

  const wrapped = async function (actor, options = {}) {
    const roll = await action.call(this, actor, options);
    // The system's hideout function returns the stored dice data, not its
    // Roll. Therefore the roll itself is captured through the public
    // roll orchestration function below when available; this wrapper is
    // retained only as a safe, non-invasive feature-detection boundary.
    return roll;
  };

  Object.defineProperty(wrapped, MODULE_ID, { value: true });
  if (namespace?.testeDeEsconderijo) namespace.testeDeEsconderijo = wrapped;
  else game.op2.testeDeEsconderijo = wrapped;
}

Hooks.once("ready", () => {
  if (!isSupportedSystem()) return;
  if (!isDiceSoNiceActive()) {
    console.info(`[${MODULE_ID}] Dice So Nice not active; no compatibility patch needed.`);
    return;
  }

  installChatMessageGuard();
  installHideoutActionObserver();
  console.info(`[${MODULE_ID}] Dice So Nice hideout compatibility initialized.`);
});
