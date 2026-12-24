/**
 * Keep unresolved Sephral Roll Requests cards at the end of the chat log.
 *
 * A pending card follows every newly-created message. When it becomes complete,
 * its final position is stored on the card itself (anchored after the latest
 * non-request message). Completed cards are then restored to that position and
 * are no longer moved when future chat messages arrive.
 */

export const SYSTEM_ID = "ordem-paranormal-2e";
export const ROLL_REQUESTS_ID = "sephrals-roll-requests";
export const MODULE_ID = "paranormal-tweaks";
export const POSITION_FLAG = "sephralsRollRequestsPosition";

export function requestFromMessage(message) {
  return message?.flags?.[ROLL_REQUESTS_ID]?.request ?? null;
}

export function isSephralsRequestComplete(request) {
  const entries = request?.entries;
  if (!Array.isArray(entries) || entries.length === 0) return false;
  const results = request?.results ?? {};
  return entries.every(entry => Boolean(results[entry.id]));
}

export function positionFromMessage(message) {
  return message?.flags?.[MODULE_ID]?.[POSITION_FLAG] ?? null;
}

function collectionMessages(gameRef) {
  const contents = gameRef?.messages?.contents;
  if (Array.isArray(contents)) return contents;
  const values = gameRef?.messages?.values?.();
  return values ? [...values] : [];
}

function messageElementId(element) {
  return element?.dataset?.messageId
    ?? element?.getAttribute?.("data-message-id")
    ?? null;
}

function isChatMessageElement(element) {
  return element?.classList?.contains?.("chat-message") === true
    && Boolean(messageElementId(element));
}

function listChildren(parent) {
  if (parent?.children) return [...parent.children].filter(isChatMessageElement);
  return [...(parent?.querySelectorAll?.(".chat-message[data-message-id]") ?? [])];
}

function canWritePosition(gameRef) {
  const user = gameRef?.user;
  if (typeof user?.isActiveGM === "boolean") return user.isActiveGM;
  return user?.isGM === true;
}

function latestNonRequestMessage(gameRef, requestCardId) {
  return collectionMessages(gameRef)
    .filter(message => message?.id !== requestCardId && !requestFromMessage(message))
    .at(-1) ?? null;
}

/**
 * Persist the one-time final placement. The anchor is the latest non-request
 * message that existed when this card finished, so future messages remain after
 * it even after the chat history is re-rendered or Foundry is refreshed.
 */
export function persistCompletedRequestPosition(message, {
  gameRef = globalThis.game,
  now = Date.now,
} = {}) {
  const request = requestFromMessage(message);
  if (!message?.id || !isSephralsRequestComplete(request) || !canWritePosition(gameRef)) return false;
  if (positionFromMessage(message)?.completed === true) return false;

  const anchor = latestNonRequestMessage(gameRef, message.id);
  const position = {
    completed: true,
    afterMessageId: anchor?.id ?? null,
    promotedAt: now(),
  };
  const path = "flags." + MODULE_ID + "." + POSITION_FLAG;
  try {
    const result = message.update?.({[path]: position});
    if (result?.catch) result.catch(error => {
      console.warn("[paranormal-tweaks] Could not persist Sephral request-card position.", error);
    });
    return typeof message.update === "function";
  } catch (error) {
    console.warn("[paranormal-tweaks] Could not persist Sephral request-card position.", error);
    return false;
  }
}

/** Clear a finished marker when a GM resets an entry and the request reopens. */
export function clearCompletedRequestPosition(message, {
  gameRef = globalThis.game,
} = {}) {
  if (!canWritePosition(gameRef) || !positionFromMessage(message)?.completed) return false;
  const path = "flags." + MODULE_ID + ".-=" + POSITION_FLAG;
  try {
    const result = message.update?.({[path]: null});
    if (result?.catch) result.catch(error => {
      console.warn("[paranormal-tweaks] Could not clear Sephral request-card position.", error);
    });
    return typeof message.update === "function";
  } catch (error) {
    console.warn("[paranormal-tweaks] Could not clear Sephral request-card position.", error);
    return false;
  }
}

/**
 * Restore completed cards after their saved anchor, then append all pending
 * cards to the end. Pending cards are kept in their original message order.
 */
export function applySephralsRollRequestsChatOrder({
  gameRef = globalThis.game,
  documentRef = globalThis.document,
} = {}) {
  const elements = [...(documentRef?.querySelectorAll?.(".chat-message[data-message-id]") ?? [])]
    .filter(isChatMessageElement);
  const containers = new Set(elements.map(element => element.parentElement).filter(Boolean));
  const messages = collectionMessages(gameRef);
  const messageOrder = new Map(messages.map((message, index) => [message.id, index]));
  let moved = 0;

  for (const parent of containers) {
    const children = listChildren(parent);
    const elementsById = new Map(children.map(element => [messageElementId(element), element]));
    const cards = children.map(element => {
      const messageId = messageElementId(element);
      const message = gameRef?.messages?.get?.(messageId)
        ?? messages.find(item => item?.id === messageId);
      const request = requestFromMessage(message);
      return request ? {element, message, request, position: positionFromMessage(message)} : null;
    }).filter(Boolean);

    const completedGroups = new Map();
    for (const card of cards) {
      if (!isSephralsRequestComplete(card.request) || card.position?.completed !== true) continue;
      const anchorId = card.position.afterMessageId;
      if (!anchorId || !elementsById.has(anchorId)) continue;
      if (!completedGroups.has(anchorId)) completedGroups.set(anchorId, []);
      completedGroups.get(anchorId).push(card);
    }

    for (const [anchorId, group] of completedGroups) {
      const anchor = elementsById.get(anchorId);
      group.sort((a, b) => Number(a.position.promotedAt ?? 0) - Number(b.position.promotedAt ?? 0));
      let previous = anchor;
      for (const card of group) {
        const reference = previous.nextSibling;
        if (reference !== card.element) {
          parent.insertBefore(card.element, reference ?? null);
          moved += 1;
        }
        previous = card.element;
      }
    }

    const pending = cards
      .filter(card => !isSephralsRequestComplete(card.request))
      .sort((a, b) => {
        const ai = messageOrder.get(cardId(a)) ?? Number.MAX_SAFE_INTEGER;
        const bi = messageOrder.get(cardId(b)) ?? Number.MAX_SAFE_INTEGER;
        return ai - bi;
      });
    for (const card of pending) {
      const childrenBefore = listChildren(parent);
      if (childrenBefore.at(-1) === card.element) continue;
      parent.appendChild(card.element);
      moved += 1;
    }
  }
  return moved;
}

function cardId(card) {
  return card?.message?.id ?? messageElementId(card?.element) ?? "";
}

function isRequestCard(message) {
  return Boolean(requestFromMessage(message));
}

export function registerSephralsRollRequestsChatOrder({
  gameRef = globalThis.game,
  documentRef = globalThis.document,
  hooks = globalThis.Hooks,
  requestFrame = documentRef?.defaultView?.requestAnimationFrame?.bind(documentRef.defaultView)
    ?? globalThis.requestAnimationFrame,
  enqueue = globalThis.queueMicrotask,
} = {}) {
  if (gameRef?.system?.id !== SYSTEM_ID) return false;
  if (gameRef?.modules?.get?.(ROLL_REQUESTS_ID)?.active !== true) return false;
  if (typeof hooks?.on !== "function") return false;

  let scheduled = false;
  const schedule = () => {
    if (scheduled) return;
    scheduled = true;
    const apply = () => {
      scheduled = false;
      applySephralsRollRequestsChatOrder({gameRef, documentRef});
    };
    if (typeof requestFrame === "function") requestFrame(() => requestFrame(apply));
    else if (typeof enqueue === "function") enqueue(apply);
    else apply();
  };

  hooks.on("createChatMessage", () => schedule());
  hooks.on("renderChatLog", () => schedule());
  hooks.on("renderChatMessageHTML", () => schedule());
  hooks.on("updateChatMessage", (message) => {
    if (!isRequestCard(message)) {
      schedule();
      return;
    }

    if (isSephralsRequestComplete(requestFromMessage(message))) {
      persistCompletedRequestPosition(message, {gameRef});
    } else {
      clearCompletedRequestPosition(message, {gameRef});
    }
    schedule();
  });
  hooks.on(ROLL_REQUESTS_ID + ".completed", (summary) => {
    const message = gameRef?.messages?.get?.(summary?.messageId);
    if (message) persistCompletedRequestPosition(message, {gameRef});
    schedule();
  });

  schedule();
  return true;
}
