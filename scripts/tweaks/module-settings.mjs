/**
 * World-level, per-feature controls for Paranormal Tweaks.
 */

export const MODULE_ID = "paranormal-tweaks";
export const SYSTEM_ID = "ordem-paranormal-2e";
export const FEATURE_CHANGED_HOOK = "paranormalTweaksFeatureSettingChanged";

export const FEATURE_SETTINGS = Object.freeze({
  blindFallTableRolls: "blindFallTableRolls",
  hideoutDiceFix: "hideoutDiceFix",
  storedDiceTokenOverlay: "storedDiceTokenOverlay",
  deferredCriticalSounds: "deferredCriticalSounds",
  conditionStatusSync: "conditionStatusSync",
  op2FormLayout: "op2FormLayout",
  readinessChatLabel: "readinessChatLabel",
  readinessRerollAnimation: "readinessRerollAnimation",
  resourceBarDrag: "resourceBarDrag",
  resourceValueAdjustment: "resourceValueAdjustment",
  actionSceneOriginalNames: "actionSceneOriginalNames",
  tokenActionHud: "enableTokenActionHud",
  masterControlledDt: "masterControlledDt",
});

export const FEATURE_CATEGORIES = Object.freeze([
  {
    id: "visual",
    label: "Efeitos Visuais",
    description: "Ajustes de animação e apresentação visual das rolagens.",
    features: [
      {
        id: "blindFallTableRolls",
        name: "Blind Roll com Ghost Dice",
        hint: "Oculta os cards de Lesão, Trauma e Dano Não Letal dos jogadores e exibe os dados fantasma por cliente.",
        default: true,
      },
      {
        id: "hideoutDiceFix",
        name: "Corrigir animação duplicada de Furtividade",
        hint: "Impede que o Dice So Nice anime novamente no chat o mesmo teste que o sistema já animou diretamente.",
        default: true,
      },
      {
        id: "storedDiceTokenOverlay",
        name: "Exibir dados guardados abaixo dos Tokens",
        hint: "Representa abaixo do Token os dados de system.estado.bonus. Para remover um dado, segure a hotkey configurada em Configurar Controles (padrão: Alt esquerdo) e clique nele.",
        default: true,
      },
    ],
  },
  {
    id: "audio",
    label: "Efeitos Sonoros",
    description: "Controles para os ajustes de áudio feitos pelo Paranormal Tweaks.",
    features: [
      {
        id: "deferredCriticalSounds",
        name: "Adiar sons de crítico e desastre",
        hint: "Toca o sino de crítico e o som dissonante de desastre depois que a animação do Dice So Nice termina. Não desativa os sons do sistema.",
        default: true,
      },
    ],
  },
  {
    id: "tweaks",
    label: "Tweaks",
    description: "Ative ou desative individualmente as integrações e ajustes de interface.",
    features: [
      {
        id: "conditionStatusSync",
        name: "Sincronização de Condições e Status Effects",
        hint: "Sincroniza condições, Pavor, Lesões e Traumas do OP2 com os Status Effects nativos do Foundry nos dois sentidos.",
        default: true,
      },
      {
        id: "op2FormLayout",
        name: "Correção de layout dos formulários do OP2",
        hint: "Corrige sobreposições de rótulos, campos e editores nas janelas e fichas do sistema, além de exibir FÍSICO, MENTE e EMOÇÃO corretamente nos cabeçalhos dos cards de atributos.",
        default: true,
      },
      {
        id: "readinessChatLabel",
        name: "Identificar uso de Prontidão nos cards",
        hint: "Acrescenta “- PRONTIDÃO” ao título do card quando a habilidade realmente rerrola um dado. Não altera a animação do Dice So Nice.",
        default: true,
      },
      {
        id: "readinessRerollAnimation",
        name: "Animação de dados nas rerrolagens de Prontidão",
        hint: "Ativa ou desativa a animação do Dice So Nice nos dados rerrolados por Prontidão. Desativar a animação não impede a rerrolagem nem altera seu resultado.",
        default: true,
      },
      {
        id: "resourceBarDrag",
        name: "Arrastar barras de PV e PD",
        hint: "Permite ajustar PV e PD arrastando sobre os marcadores, preservando o clique individual.",
        default: true,
      },
      {
        id: "resourceValueAdjustment",
        name: "Ajustes rápidos de PV e PD",
        hint: "Escreva +5 ou -5 no campo atual de PV ou PD para somar ou subtrair esse valor do total atual.",
        default: true,
      },
      {
        id: "actionSceneOriginalNames",
        name: "Preservar nomes originais nas Cenas de Ação",
        hint: "Impede que o OP2 acrescente números sequenciais (1, 2, 3...) aos nomes de criaturas duplicadas, preservando o nome do ator original.",
        default: true,
      },
      {
        id: "masterControlledDt",
        name: "DT Controlada pelo Mestre",
        hint: "Oculta dos jogadores as DTs herdadas do padrão e os resultados comuns de testes com DT própria.",
        default: false,
      },
      {
        id: "tokenActionHud",
        name: "Integração com Token Action HUD",
        hint: "Adiciona grupos de ações e comandos do Ordem Paranormal 2 ao Token Action HUD Core.",
        default: true,
      },
    ],
  },
]);

const FEATURE_DEFINITIONS = new Map(
  FEATURE_CATEGORIES.flatMap((category) =>
    category.features.map((feature) => [feature.id, { ...feature, category: category.id }]),
  ),
);

export function isFeatureEnabled(feature) {
  const key = FEATURE_SETTINGS[feature];
  if (!key) return true;

  try {
    const value = game.settings.get(MODULE_ID, key);
    if (typeof value === "boolean") return value;
  } catch {
    // Settings are not available before initialization or in isolated tests.
  }

  return FEATURE_DEFINITIONS.get(feature)?.default ?? true;
}

export function featureSettingsContext(activeTab = "visual") {
  const active = FEATURE_CATEGORIES.some((category) => category.id === activeTab)
    ? activeTab
    : FEATURE_CATEGORIES[0].id;

  return {
    categories: FEATURE_CATEGORIES.map((category) => ({
      ...category,
      active: category.id === active,
      features: category.features.map((feature) => ({
        ...feature,
        enabled: isFeatureEnabled(feature.id),
      })),
    })),
  };
}

export function installFeatureSettingsStyles(documentRef = globalThis.document) {
  if (!documentRef?.head || typeof documentRef.createElement !== "function") return false;
  if (documentRef.getElementById?.("paranormal-tweaks-feature-settings-style")) return false;

  const style = documentRef.createElement("style");
  style.id = "paranormal-tweaks-feature-settings-style";
  style.textContent = `
    .pt-feature-settings { display: flex; flex-direction: column; gap: 0.8rem; min-height: 0; }
    .pt-feature-settings__tabs { display: flex; flex-wrap: wrap; gap: 0.35rem; border-bottom: 1px solid var(--color-border-light-primary); }
    .pt-feature-settings__tab { border: 0; border-bottom: 2px solid transparent; border-radius: 4px 4px 0 0; padding: 0.65rem 0.9rem; background: transparent; color: var(--color-text-primary); font-weight: 600; }
    .pt-feature-settings__tab:hover { background: var(--button-hover-background-color, rgba(255,255,255,0.06)); }
    .pt-feature-settings__tab.is-active { border-bottom-color: var(--color-warm-2, var(--color-border-highlight)); color: var(--color-text-primary); }
    .pt-feature-settings__panels { min-height: 0; overflow-y: auto; }
    .pt-feature-settings__panel.is-hidden { display: none !important; }
    .pt-feature-settings__intro { margin: 0 0 0.75rem; color: var(--color-text-secondary); line-height: 1.4; }
    .pt-feature-settings__list { display: flex; flex-direction: column; gap: 0.45rem; }
    .pt-feature-settings__feature { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 0.75rem 0.85rem; border: 1px solid var(--color-border-light-primary); border-radius: 6px; background: var(--background-color, rgba(0,0,0,0.08)); cursor: pointer; }
    .pt-feature-settings__feature:hover { border-color: var(--color-border-highlight); }
    .pt-feature-settings__copy { display: flex; flex: 1 1 auto; flex-direction: column; gap: 0.2rem; min-width: 0; }
    .pt-feature-settings__name { font-weight: 600; }
    .pt-feature-settings__hint { color: var(--color-text-secondary); font-size: 0.85rem; line-height: 1.35; }
    .pt-feature-settings__feature input[type="checkbox"] { flex: 0 0 auto; width: 1.15rem; height: 1.15rem; margin: 0 0.2rem 0 0; }
    .pt-feature-settings__footer { margin: 0; color: var(--color-text-secondary); font-size: 0.8rem; }
  `;
  documentRef.head.append(style);
  return true;
}

let FeatureSettingsApplication;

function createFeatureSettingsApplication() {
  if (FeatureSettingsApplication) return FeatureSettingsApplication;

  const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

  FeatureSettingsApplication = class extends HandlebarsApplicationMixin(ApplicationV2) {
    static DEFAULT_OPTIONS = {
      id: "paranormal-tweaks-feature-settings",
      classes: ["paranormal-tweaks", "paranormal-tweaks-feature-settings-window"],
      window: {
        title: "Configurações do Paranormal Tweaks",
        icon: "fa-solid fa-sliders",
        resizable: true,
        contentClasses: ["pt-feature-settings-window"],
      },
      position: { width: 650, height: 620 },
    };

    static PARTS = {
      body: {
        template: `modules/${MODULE_ID}/templates/feature-settings.hbs`,
        scrollable: [".pt-feature-settings__panels"],
      },
    };

    async _prepareContext() {
      return featureSettingsContext(this._activeTab);
    }

    async _onRender(context, options) {
      await super._onRender(context, options);
      const root = this.element;
      if (!root || root.dataset.ptFeatureSettingsWired === "true") return;
      root.dataset.ptFeatureSettingsWired = "true";

      root.addEventListener("click", (event) => {
        const tab = event.target?.closest?.("[data-feature-tab]");
        if (!tab || !root.contains(tab)) return;
        event.preventDefault();
        this._activeTab = tab.dataset.featureTab;
        for (const button of root.querySelectorAll("[data-feature-tab]")) {
          const selected = button.dataset.featureTab === this._activeTab;
          button.classList.toggle("is-active", selected);
          button.setAttribute("aria-selected", String(selected));
        }
        for (const panel of root.querySelectorAll("[data-feature-panel]")) {
          panel.classList.toggle("is-hidden", panel.dataset.featurePanel !== this._activeTab);
        }
      });

      root.addEventListener("change", async (event) => {
        const input = event.target?.closest?.("input[data-feature-toggle]");
        if (!input || !root.contains(input)) return;

        const feature = input.dataset.featureToggle;
        const key = FEATURE_SETTINGS[feature];
        if (!key) return;

        const requestedValue = input.checked;
        input.disabled = true;
        try {
          await game.settings.set(MODULE_ID, key, requestedValue);
        } catch (error) {
          input.checked = isFeatureEnabled(feature);
          console.error(`[${MODULE_ID}] Could not update feature setting "${feature}".`, error);
          ui.notifications.error("Não foi possível salvar essa configuração.");
        } finally {
          input.disabled = false;
        }
      });
    }
  };

  return FeatureSettingsApplication;
}

export function registerParanormalTweaksSettings() {
  if (game.system?.id !== SYSTEM_ID) return;

  for (const category of FEATURE_CATEGORIES) {
    for (const feature of category.features) {
      const key = FEATURE_SETTINGS[feature.id];
      game.settings.register(MODULE_ID, key, {
        name: feature.name,
        hint: feature.hint,
        scope: "world",
        config: false,
        type: Boolean,
        default: feature.default,
        onChange: (enabled) => Hooks.callAll(
          FEATURE_CHANGED_HOOK,
          feature.id,
          enabled === true,
        ),
      });
    }
  }

  game.settings.registerMenu(MODULE_ID, "featureSettings", {
    name: "Funcionalidades do Paranormal Tweaks",
    label: "Configurar funcionalidades",
    hint: "Ative ou desative separadamente os efeitos visuais, sonoros e os demais ajustes do módulo.",
    icon: "fa-solid fa-sliders",
    type: createFeatureSettingsApplication(),
    restricted: true,
  });

  installFeatureSettingsStyles();
}
