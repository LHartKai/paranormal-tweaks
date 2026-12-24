/**
 * Compatibility fallback for Sephral's Roll Requests scene-control button.
 *
 * The external module registers the same button itself. We do not replace it:
 * this hook only adds the tool if it is genuinely missing, which protects
 * against differing SceneControls payload shapes across Foundry 13 and 14.
 */

export const SYSTEM_ID = "ordem-paranormal-2e";
export const ROLL_REQUESTS_ID = "sephrals-roll-requests";
export const REQUEST_TOOL_NAME = "srrRequest";
export const REQUEST_CONTROL_HOOK = "getSceneControlButtons";

function isSceneControlEnabled(gameRef) {
  try {
    return gameRef?.settings?.get?.(ROLL_REQUESTS_ID, "sceneControl") !== false;
  } catch {
    // The SRR setting defaults to enabled. A missing read during startup should
    // not prevent the compatibility fallback from restoring the standard tool.
    return true;
  }
}

function tokenControlFrom(controls) {
  if (!controls) return null;
  if (!Array.isArray(controls)) {
    return controls.tokens ?? controls.token ?? null;
  }
  return controls.find((control) => ["tokens", "token"].includes(control?.name)) ?? null;
}

function toolExists(tools) {
  if (!tools) return false;
  if (Array.isArray(tools)) {
    return tools.some((tool) => tool?.name === REQUEST_TOOL_NAME);
  }
  return Boolean(tools[REQUEST_TOOL_NAME])
    || Object.values(tools).some((tool) => tool?.name === REQUEST_TOOL_NAME);
}

function toolCount(tools) {
  return Array.isArray(tools) ? tools.length : Object.keys(tools ?? {}).length;
}

export function ensureSephralsRequestTool(controls, {
  gameRef = globalThis.game,
} = {}) {
  if (gameRef?.system?.id !== SYSTEM_ID || gameRef?.user?.isGM !== true) return false;
  const moduleRecord = gameRef.modules?.get?.(ROLL_REQUESTS_ID);
  if (moduleRecord?.active !== true || !isSceneControlEnabled(gameRef)) return false;

  const tokenControl = tokenControlFrom(controls);
  if (!tokenControl) return false;

  const tools = tokenControl.tools ?? (tokenControl.tools = {});
  if (toolExists(tools)) return false;

  const openRequest = () => {
    const openDialog = gameRef.modules?.get?.(ROLL_REQUESTS_ID)?.api?.openDialog;
    if (typeof openDialog === "function") return openDialog();
    console.warn("[paranormal-tweaks] Sephral's Roll Requests window API is not available.");
    return false;
  };
  const titleKey = "SRR.Request.title";
  const localized = gameRef.i18n?.localize?.(titleKey);
  const tool = {
    name: REQUEST_TOOL_NAME,
    title: localized && localized !== titleKey ? localized : "Solicitar rolagem",
    icon: "fa-solid fa-dice-d20",
    order: toolCount(tools),
    button: true,
    visible: true,
    onChange: openRequest,
    onClick: openRequest,
  };

  if (Array.isArray(tools)) tools.push(tool);
  else tools[REQUEST_TOOL_NAME] = tool;
  return true;
}

export function registerSephralsRollRequestsSceneControl({
  gameRef = globalThis.game,
  hooks = globalThis.Hooks,
} = {}) {
  if (gameRef?.system?.id !== SYSTEM_ID) return false;
  if (gameRef?.modules?.get?.(ROLL_REQUESTS_ID)?.active !== true) return false;
  if (typeof hooks?.on !== "function") return false;

  hooks.on(REQUEST_CONTROL_HOOK, (controls) => {
    ensureSephralsRequestTool(controls, {gameRef});
  });
  return true;
}
