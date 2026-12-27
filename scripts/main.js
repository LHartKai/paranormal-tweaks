import { registerConditionStatusSync } from "./tweaks/condition-status-sync.mjs";
import { registerParanormalTweaksSettings } from "./tweaks/module-settings.mjs";
import { registerBlindFallTableRolls } from "./tweaks/fall-table-rolls.mjs";
import { registerMasterControlledDt } from "./tweaks/master-controlled-dt.mjs";
import { registerTokenActionHud } from "./tweaks/token-action-hud.mjs";
import { registerOp2FormLayoutFix } from "./tweaks/op2-form-layout.mjs";
import { registerResourceBarDrag } from "./tweaks/resource-bar-drag.mjs";
import { registerResourceValueAdjustment } from "./tweaks/resource-value-adjustment.mjs";
import { registerActionSceneOriginalNames } from "./tweaks/action-scene-original-names.mjs";
import { registerDeferredCriticalSounds } from "./tweaks/deferred-critical-sounds.mjs";
import { registerReadinessVisualClarity } from "./tweaks/readiness-visual-clarity.mjs";
import { registerGlimpsePoiDescription } from "./tweaks/glimpse-poi-description.mjs";
import { registerSephralsRollRequests } from "./tweaks/sephrals-roll-requests.mjs";
import { registerSephralsRollRequestsTheme } from "./tweaks/sephrals-roll-requests-theme.mjs";
import { registerOp2ColorPaletteSettings } from "./tweaks/op2-color-palettes.mjs";
import { registerManyTweaksBlindRollPlaceholderCompatibility } from "./tweaks/many-tweaks-blind-roll-compat.mjs";

import { registerSephralsRollRequestsSceneControl } from "./tweaks/sephrals-roll-requests-controls.mjs";
import { registerSephralsRollRequestsEntryPointRemoval } from "./tweaks/sephrals-roll-requests-entry-points.mjs";
import { registerSephralsRollRequestsChatOrder } from "./tweaks/sephrals-roll-requests-chat-order.mjs";
import { registerUnifiedChatAesthetics } from "./tweaks/unified-chat-aesthetics.mjs";
import { isFeatureEnabled } from "./tweaks/module-settings.mjs";
import {
  isHideoutVigiliaCard,
  withDiceSoNiceSkip,
} from "./tweaks/hideout-dice.mjs";

const MODULE_ID = "paranormal-tweaks";
const SYSTEM_ID = "ordem-paranormal-2e";
const DICE_SO_NICE_ID = "dice-so-nice";
const HIDEOUT_LABEL_KEY = "OP2.Furtividade.Teste";

Hooks.once("init", registerConditionStatusSync);
Hooks.once("init", registerOp2FormLayoutFix);
Hooks.once("init", registerResourceBarDrag);
Hooks.once("init", registerResourceValueAdjustment);
Hooks.once("init", registerActionSceneOriginalNames);
Hooks.once("init", registerDeferredCriticalSounds);
Hooks.once("init", registerReadinessVisualClarity);
Hooks.once("init", registerGlimpsePoiDescription);
Hooks.once("init", registerParanormalTweaksSettings);
Hooks.once("init", registerOp2ColorPaletteSettings);
Hooks.once("init", registerBlindFallTableRolls);
// Runs after module setup so this adapter wraps Many Tweaks' ChatLog filters.
Hooks.once("ready", () => registerManyTweaksBlindRollPlaceholderCompatibility());
Hooks.once("init", registerMasterControlledDt);
Hooks.once("init", registerTokenActionHud);
Hooks.once("ready", registerSephralsRollRequests);
Hooks.once("ready", registerSephralsRollRequestsTheme);
Hooks.once("ready", registerSephralsRollRequestsSceneControl);
Hooks.once("ready", registerSephralsRollRequestsEntryPointRemoval);
Hooks.once("ready", registerSephralsRollRequestsChatOrder);
Hooks.once("ready", registerUnifiedChatAesthetics);

function isTargetSystem() {
  return game.system?.id === SYSTEM_ID;
}

function isDiceSoNiceActive() {
  return game.modules.get(DICE_SO_NICE_ID)?.active === true;
}

/**
 * The hideout adapter below uses only public Foundry hooks and the system's
 * exposed API. It does not wrap ChatMessage.create, Roll.evaluate, or system functions.
 */
Hooks.once("ready", () => {
  if (!isTargetSystem()) return;

  // Confirm that the installed system build exposes the hideout action we
  // are targeting. If not, fail closed instead of affecting other messages.
  if (typeof game.op2?.vigilia?.testeDeEsconderijo !== "function") {
    console.warn(
      `[${MODULE_ID}] Compatible Ordem Paranormal 2e hideout API not found; tweak disabled.`,
    );
    return;
  }

  if (!isDiceSoNiceActive()) {
    console.info(`[${MODULE_ID}] Dice So Nice is not active; hideout animation tweak skipped.`);
    return;
  }

  Hooks.on("preCreateChatMessage", (message, data, _options, userId) => {
    if (!isFeatureEnabled("hideoutDiceFix")) return;
    // preCreateChatMessage runs only on the client initiating the message.
    // Keep the guard explicit in case another module manually invokes hooks.
    if (userId && userId !== game.user.id) return;

    const flags = data?.flags ?? message.flags ?? {};
    // Depending on Foundry's document preparation stage, the pending Roll may
    // be exposed on the source data, the prepared ChatMessage, or both.
    const rolls = [
      ...(Array.isArray(data?.rolls) ? data.rolls : []),
      ...(Array.isArray(message.rolls) ? message.rolls : []),
    ];

    const hideoutLabel = game.i18n.localize(HIDEOUT_LABEL_KEY);
    if (!isHideoutVigiliaCard({ flags, rolls, systemId: SYSTEM_ID, hideoutLabel })) return;

    // In the system, rolarTeste(..., semCard: true) animates this roll
    // directly through game.dice3d.showForRoll(). cardVigilia then includes
    // that same roll in its message. Skip only this second, chat-triggered
    // animation. Other cards and rolls retain Dice So Nice's default flow.
    const currentFlags = { ...flags, ...(message.flags ?? {}) };
    message.updateSource({ flags: withDiceSoNiceSkip(currentFlags) });
  });

  console.info(`[${MODULE_ID}] Hideout Dice So Nice duplicate-animation fix enabled.`);
});
