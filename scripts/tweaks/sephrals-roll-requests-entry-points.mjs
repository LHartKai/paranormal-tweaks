/**
 * Remove Sephral's convenience entry points from the actor context menu and
 * Token HUD. Roll Requests remains available through its normal request UI.
 */

export const SYSTEM_ID = "ordem-paranormal-2e";
export const ROLL_REQUESTS_ID = "sephrals-roll-requests";
export const ACTOR_CONTEXT_HOOK = "getActorContextOptions";
export const TOKEN_HUD_RENDER_HOOK = "renderTokenHUD";
export const ACTOR_CONTEXT_ENTRY_NAME = "SRR.Hud.entry";
export const TOKEN_HUD_BUTTON_SELECTOR = ".srr-hud-button";

/** Remove only Sephral's "Ask for a roll" action; preserve all other entries. */
export function removeSephralsActorContextEntry(entries) {
  if (!Array.isArray(entries)) return 0;
  let removed = 0;
  for (let index = entries.length - 1; index >= 0; index -= 1) {
    const entry = entries[index];
    if (entry?.name !== ACTOR_CONTEXT_ENTRY_NAME && entry?.label !== ACTOR_CONTEXT_ENTRY_NAME) continue;
    entries.splice(index, 1);
    removed += 1;
  }
  return removed;
}

/** Remove the button Sephral appends to the selected token's HUD. */
export function removeSephralsTokenHudButton(_hud, html) {
  const root = html?.jquery ? html[0] : html;
  if (!root?.querySelectorAll) return 0;

  const buttons = [...root.querySelectorAll(TOKEN_HUD_BUTTON_SELECTOR)];
  if (root.matches?.(TOKEN_HUD_BUTTON_SELECTOR)) buttons.unshift(root);
  for (const button of new Set(buttons)) button.remove?.();
  return new Set(buttons).size;
}

export function registerSephralsRollRequestsEntryPointRemoval({
  gameRef = globalThis.game,
  documentRef = globalThis.document,
  hooks = globalThis.Hooks,
} = {}) {
  if (gameRef?.system?.id !== SYSTEM_ID) return false;
  if (gameRef?.modules?.get?.(ROLL_REQUESTS_ID)?.active !== true) return false;
  if (typeof hooks?.on !== "function") return false;

  // Registered at ready, after Sephral installs its init-time context/HUD hooks.
  hooks.on(ACTOR_CONTEXT_HOOK, (_app, entries) => {
    removeSephralsActorContextEntry(entries);
  });
  hooks.on(TOKEN_HUD_RENDER_HOOK, removeSephralsTokenHudButton);

  // Also clear a HUD that was already open when Paranormal Tweaks reached ready.
  for (const root of documentRef?.querySelectorAll?.(".token-hud") ?? []) {
    removeSephralsTokenHudButton(null, root);
  }
  return true;
}
