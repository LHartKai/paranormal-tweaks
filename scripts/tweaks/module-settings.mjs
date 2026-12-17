/**
 * World-level feature switches for Paranormal Tweaks.
 *
 * Missing settings default to enabled so existing worlds keep their current
 * behavior when upgrading from a version that did not register these switches.
 */

export const MODULE_ID = "paranormal-tweaks";
export const SYSTEM_ID = "ordem-paranormal-2e";
export const FEATURE_CHANGED_HOOK = "paranormalTweaksFeatureSettingChanged";

export const FEATURE_SETTINGS = Object.freeze({
  dtZero: "enableDtZero",
  tokenActionHud: "enableTokenActionHud",
  blindFallTableRolls: "blindFallTableRolls",
});

export function isFeatureEnabled(feature) {
  const key = FEATURE_SETTINGS[feature];
  if (!key) return true;

  try {
    return game.settings.get(MODULE_ID, key) !== false;
  } catch {
    // Preserve legacy behavior if settings have not been registered yet.
    return true;
  }
}

export function registerParanormalTweaksSettings() {
  if (game.system?.id !== SYSTEM_ID) return;

  game.settings.register(MODULE_ID, FEATURE_SETTINGS.dtZero, {
    name: "DT 0 e ocultação de DT",
    hint: "Permite usar DT padrão 0 e ativa os recursos derivados de ocultação de DT para jogadores.",
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
    onChange: (enabled) => Hooks.callAll(FEATURE_CHANGED_HOOK, "dtZero", enabled === true),
  });

  game.settings.register(MODULE_ID, FEATURE_SETTINGS.tokenActionHud, {
    name: "Integração com Token Action HUD",
    hint: "Ativa as ações do Ordem Paranormal 2 no Token Action HUD Core.",
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
    onChange: (enabled) => Hooks.callAll(FEATURE_CHANGED_HOOK, "tokenActionHud", enabled === true),
  });

  game.settings.register(MODULE_ID, FEATURE_SETTINGS.blindFallTableRolls, {
    name: "Rolagens de Lesão e Trauma em Blind Roll",
    hint: "Faz os resultados de Rolar Lesão (1d20), Rolar Trauma (1d20) e Dano Não Letal (2d20, o melhor) serem visíveis somente ao mestre.",
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
  });
}
