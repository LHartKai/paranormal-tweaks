/**
 * World-level settings for optional Paranormal Tweaks features.
 */

export const MODULE_ID = "paranormal-tweaks";
export const SYSTEM_ID = "ordem-paranormal-2e";
export const FEATURE_CHANGED_HOOK = "paranormalTweaksFeatureSettingChanged";

export const FEATURE_SETTINGS = Object.freeze({
  blindFallTableRolls: "blindFallTableRolls",
  tokenActionHud: "enableTokenActionHud",
  masterControlledDt: "masterControlledDt",
});

export function isFeatureEnabled(feature) {
  const key = FEATURE_SETTINGS[feature];
  if (!key) return true;

  try {
    const value = game.settings.get(MODULE_ID, key);
    if (feature === "masterControlledDt") return value === true;
    return value !== false;
  } catch {
    return feature === "masterControlledDt" ? false : true;
  }
}

export function registerParanormalTweaksSettings() {
  if (game.system?.id !== SYSTEM_ID) return;

  game.settings.register(MODULE_ID, FEATURE_SETTINGS.blindFallTableRolls, {
    name: "Rolagens de Lesão e Trauma em Blind Roll",
    hint: "Envia os resultados de Rolar Lesão, Rolar Trauma e Dano Não Letal somente ao mestre. O módulo transmite a animação oculta aos clientes usando a API do Dice So Nice; a opção nativa Show Ghost dice for hidden rolls deve estar em visible to all players para que todos os jogadores vejam os dados fantasma.",
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
  });


  game.settings.register(MODULE_ID, FEATURE_SETTINGS.tokenActionHud, {
    name: "Integração com Token Action HUD",
    hint: "Ativa as ações do Ordem Paranormal 2 no Token Action HUD Core 2.1 ou superior.",
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
    onChange: (enabled) => Hooks.callAll(
      FEATURE_CHANGED_HOOK,
      "tokenActionHud",
      enabled === true,
    ),
  });

  game.settings.register(MODULE_ID, FEATURE_SETTINGS.masterControlledDt, {
    name: "DT Controlada pelo Mestre",
    hint: "Transforma DTs herdadas do padrão do sistema em testes sem DT. DTs próprias de ações continuam ativas, mas seus valores e os resultados comuns de sucesso/falha ficam ocultos para jogadores. Críticos e desastres continuam visíveis. Uma DT digitada manualmente no diálogo mantém o comportamento normal.",
    scope: "world",
    config: true,
    type: Boolean,
    default: false,
    onChange: (enabled) => Hooks.callAll(
      FEATURE_CHANGED_HOOK,
      "masterControlledDt",
      enabled === true,
    ),
  });
}
