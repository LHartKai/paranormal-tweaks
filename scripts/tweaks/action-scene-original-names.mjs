import { isFeatureEnabled } from "./module-settings.mjs";

export const SYSTEM_ID = "ordem-paranormal-2e";
export const ACTION_SCENE_ORIGINAL_NAMES_FEATURE = "actionSceneOriginalNames";

/**
 * Resolve the source actor name only for documents explicitly created by an
 * OP2 action scene. The daCena flag keeps this adapter away from ordinary NPCs.
 */
export function originalActionSceneActorName(data, getActor) {
  const flags = data?.flags?.[SYSTEM_ID];
  if (!flags?.daCena) return null;

  const modelId = flags.copiaDe ?? data?.actorId;
  if (typeof modelId !== "string" || !modelId) return null;

  const model = getActor?.(modelId);
  return typeof model?.name === "string" ? model.name : null;
}

/** Restore the source name on no-canvas actor copies created for an action scene. */
export function preserveActionSceneActorName(document, data, getActor) {
  const name = originalActionSceneActorName(data, getActor);
  if (name === null || typeof document?.updateSource !== "function") return false;

  const changes = { name };
  if (data?.prototypeToken && typeof data.prototypeToken === "object") {
    changes.prototypeToken = { ...data.prototypeToken, name };
  }
  document.updateSource(changes);
  return true;
}

/** Restore both the token name and its synthetic actor name on canvas action scenes. */
export function preserveActionSceneTokenName(document, data, getActor) {
  const name = originalActionSceneActorName(data, getActor);
  if (name === null || typeof document?.updateSource !== "function") return false;

  document.updateSource({
    name,
    delta: { ...(data?.delta ?? {}), name },
  });
  return true;
}

function getSourceActor(id) {
  return game.actors?.get?.(id)
    ?? game.actors?.find?.((actor) => actor.id === id)
    ?? null;
}

/**
 * The OP2 system appends sequential numbers when it creates duplicate NPCs for
 * an action scene. Restore the model name only for those marked actor/token
 * documents, leaving the rest of the system's creation behavior untouched.
 */
export function registerActionSceneOriginalNames() {
  Hooks.on("preCreateActor", (actor, data) => {
    if (game.system?.id !== SYSTEM_ID) return;
    if (!isFeatureEnabled(ACTION_SCENE_ORIGINAL_NAMES_FEATURE)) return;
    preserveActionSceneActorName(actor, data, getSourceActor);
  });

  Hooks.on("preCreateToken", (token, data) => {
    if (game.system?.id !== SYSTEM_ID) return;
    if (!isFeatureEnabled(ACTION_SCENE_ORIGINAL_NAMES_FEATURE)) return;
    preserveActionSceneTokenName(token, data, getSourceActor);
  });
}
