/**
 * World-level, per-feature controls for Paranormal Tweaks.
 */

export const MODULE_ID = "paranormal-tweaks";
export const SYSTEM_ID = "ordem-paranormal-2e";
export const FEATURE_CHANGED_HOOK = "paranormalTweaksFeatureSettingChanged";

export const FEATURE_SETTINGS = Object.freeze({
  blindFallTableRolls: "blindFallTableRolls",
  blindFallTableResultBlind: "blindFallTableResultBlind",
  hideoutDiceFix: "hideoutDiceFix",
  op2InjuryTraumaDiceTiming: "op2InjuryTraumaDiceTiming",
  readinessVisualClarity: "readinessVisualClarity",
  deferredCriticalSounds: "deferredCriticalSounds",
  op2FormLayout: "op2FormLayout",
  resourceBarDrag: "resourceBarDrag",
  resourceValueAdjustment: "resourceValueAdjustment",
  actionSceneOriginalNames: "actionSceneOriginalNames",
  tokenActionHud: "enableTokenActionHud",
  masterControlledDt: "masterControlledDt",
  glimpsePoiDescription: "glimpsePoiDescription",
  sephralsRollRequests: "sephralsRollRequests",
  sephralsRollRequestsTheme: "sephralsRollRequestsTheme",
  unifiedChatAesthetics: "unifiedChatAesthetics",
});

export const FEATURE_CATEGORIES = Object.freeze([
  {
    id: "visual",
    label: "Efeitos Visuais",
    description: "Ajustes de animação, apresentação das rolagens e identidade visual do chat.",
    features: [
      {
        id: "unifiedChatAesthetics",
        name: "Unificação estética do chat",
        hint: "Aplica a estética do modo OP2 ativo (Moderno ou Vigília) ao envelope de todas as mensagens do chat, incluindo cards de outros módulos. O conteúdo interno dos cards continua sob controle de cada módulo.",
        default: true,
      },
      {
        id: "blindFallTableRolls",
        name: "Blind Roll com Ghost Dice",
        hint: "Oculta os cards de Lesão, Trauma e Dano Não Letal dos jogadores e exibe os dados fantasma por cliente.",
        default: true,
        children: [
          {
            id: "blindFallTableResultBlind",
            name: "Resultado textual visível apenas aos mestres (Blind Roll)",
            hint: "Quando ativado, o segundo card dos Testes de Lesão e Trauma é enviado em modo Blind Roll: somente os mestres veem o texto. Os Ghost Dice da rolagem continuam visíveis aos jogadores.",
            default: false,
          },
        ],
      },
      {
        id: "hideoutDiceFix",
        name: "Corrigir animação duplicada de Furtividade",
        hint: "Impede que o Dice So Nice anime novamente no chat o mesmo teste que o sistema já animou diretamente.",
        default: true,
        requires: ["dice-so-nice"],
      },
      {
        id: "op2InjuryTraumaDiceTiming",
        name: "Aguardar dados em resultados de Lesão e Trauma",
        hint: "Esconde o card com a consequência do Teste de Lesão ou Trauma até o Dice So Nice concluir a animação do card de rolagem.",
        default: true,
        requires: ["dice-so-nice"],
      },
      {
        id: "readinessVisualClarity",
        name: "Prontidão Visual Clarity",
        hint: "Anima o dado rerrolado por Prontidão no Dice So Nice, espera a animação terminar antes de atualizar o teste e identifica o uso no título do card.",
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
        requires: ["dice-so-nice"],
      },
    ],
  },
  {
    id: "integrations",
    label: "Integrações",
    description: "Conexões opcionais com outros módulos do Foundry VTT.",
    features: [
      {
        id: "tokenActionHud",
        name: "Integração com Token Action HUD",
        hint: "Adiciona grupos de ações e comandos do Ordem Paranormal 2 ao Token Action HUD Core.",
        default: true,
        requires: ["token-action-hud-core"],
      },
      {
        id: "glimpsePoiDescription",
        name: "Integração com Glimpse: Map Note Preview",
        hint: "Usa a Descrição Básica do Ponto de Interesse como texto do cartão Glimpse quando o marcador do OP2 não tem Journal Entry selecionado. Não altera notas vinculadas a diários.",
        default: true,
        requires: ["glimpse-map-notes"],
      },
      {
        id: "sephralsRollRequests",
        name: "Integração com Sephral's Roll Requests",
        hint: "Disponibiliza Atributos, Perícias e Aptidões do OP2 na janela de solicitações e executa cada rolagem pela API nativa do sistema, preservando o diálogo, Pavor, condições e dados especiais.",
        default: true,
        requires: ["sephrals-roll-requests"],
      },
      {
        id: "sephralsRollRequestsTheme",
        name: "Tema adaptativo OP2 para Sephral's Roll Requests",
        hint: "Aplica automaticamente o tema do modo Moderno ou Vigília à janela e aos cards do Roll Requests. Acompanha a configuração de modo do mundo.",
        default: true,
        requires: ["sephrals-roll-requests"],
      },
    ],
  },
  {
    id: "tweaks",
    label: "Tweaks",
    description: "Ative ou desative individualmente as integrações e ajustes de interface.",
    features: [
      {
        id: "op2FormLayout",
        name: "Correção de layout dos formulários do OP2",
        hint: "Corrige sobreposições de rótulos, campos e editores e ajusta os cards de rolagem de Atributo para exibir Físico, Mente e Emoção em vez de chaves de tradução.",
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
        name: "Controle de PV e PD Aprimorados",
        hint: "Nos campos de PV/PD atual e máximo, digite +5 para adicionar 5 ou -5 para reduzir 5. Sem sinal, o valor digitado continua sendo absoluto.",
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
    ],
  },
]);

const FEATURE_DEFINITIONS = new Map(
  FEATURE_CATEGORIES.flatMap((category) =>
    category.features.flatMap((feature) => [
      [feature.id, { ...feature, category: category.id }],
      ...(feature.children ?? []).map((child) => [
        child.id,
        { ...child, category: category.id, parent: feature.id },
      ]),
    ]),
  ),
);

export function isFeatureAvailable(feature) {
  const definition = FEATURE_DEFINITIONS.get(feature);
  if (!definition) return true;
  if (definition.parent && !isFeatureAvailable(definition.parent)) return false;
  if (!definition.requires?.length) return true;

  const modules = globalThis.game?.modules;
  // Installed-but-inactive modules still expose a setting so the GM can
  // configure the integration before enabling the external module.
  return definition.requires.every((moduleId) => Boolean(modules?.get?.(moduleId)));
}

export function areFeatureDependenciesActive(feature) {
  const definition = FEATURE_DEFINITIONS.get(feature);
  if (!definition?.requires?.length) return true;

  const modules = globalThis.game?.modules;
  return definition.requires.every((moduleId) => modules?.get?.(moduleId)?.active === true);
}

/** Read the GM's saved switch, independently of runtime dependency availability. */
export function isFeatureSettingEnabled(feature) {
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

/** Runtime guard: a saved switch cannot activate an adapter without its dependency. */
export function isFeatureEnabled(feature) {
  const definition = FEATURE_DEFINITIONS.get(feature);
  if (definition?.parent && !isFeatureEnabled(definition.parent)) return false;
  return areFeatureDependenciesActive(feature) && isFeatureSettingEnabled(feature);
}

export function featureSettingsContext(activeTab = "visual") {
  const categories = FEATURE_CATEGORIES
    .map((category) => ({
      ...category,
      features: category.features
        .filter((feature) => isFeatureAvailable(feature.id))
        .map((feature) => {
          const display = {
            ...feature,
            enabled: isFeatureSettingEnabled(feature.id),
            children: (feature.children ?? [])
              .filter((child) => isFeatureAvailable(child.id))
              .map((child) => ({
                ...child,
                parentId: feature.id,
                enabled: isFeatureSettingEnabled(child.id),
                disabled: !isFeatureSettingEnabled(feature.id),
              })),
          };
          // Blind result visibility is useful without Dice So Nice; only its
          // Ghost Dice presentation is added when that module is active.
          const diceSoNiceActive = globalThis.game?.modules?.get?.("dice-so-nice")?.active === true;
          if (feature.id === "blindFallTableRolls" && !diceSoNiceActive) {
            display.name = "Blind Roll (sem Ghost Dice)";
            display.hint = "Oculta os cards de Lesão, Trauma e Dano Não Letal dos jogadores. A animação Ghost Dice é adicionada quando Dice So Nice estiver ativo.";
          }
          if (feature.id === "readinessVisualClarity" && !diceSoNiceActive) {
            display.hint = "Identifica o uso de Prontidão no título e preserva o rerrol nativo. Com Dice So Nice ativo, também anima o dado substituto e aguarda a animação.";
          }

          const inactiveDependencies = (feature.requires ?? [])
            .filter((moduleId) => globalThis.game?.modules?.get?.(moduleId)?.active !== true);
          if (inactiveDependencies.length) {
            const names = {
              "dice-so-nice": "Dice So Nice",
              "token-action-hud-core": "Token Action HUD Core",
              "glimpse-map-notes": "Glimpse: Map Note Preview",
              "sephrals-roll-requests": "Sephral's Roll Requests",
            };
            const labels = inactiveDependencies.map((moduleId) => names[moduleId] ?? moduleId);
            display.hint += " Para usar esta integração, ative: " + labels.join(", ") + ".";
          }
          return display;
        }),
    }))
    // Do not show empty tabs when all their optional integrations are absent.
    .filter((category) => category.features.length > 0);

  const active = categories.some((category) => category.id === activeTab)
    ? activeTab
    : categories[0]?.id;

  return {
    categories: categories.map((category) => ({
      ...category,
      active: category.id === active,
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
    .pt-feature-settings__group { display: flex; flex-direction: column; gap: 0.35rem; }
    .pt-feature-settings__children { display: flex; flex-direction: column; gap: 0.35rem; margin-left: 1.25rem; padding-left: 0.75rem; border-left: 2px solid var(--color-border-light-primary); }
    .pt-feature-settings__child { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 0.6rem 0.75rem; border: 1px solid var(--color-border-light-primary); border-radius: 6px; background: rgba(0,0,0,0.04); cursor: pointer; }
    .pt-feature-settings__child.is-disabled { opacity: 0.55; cursor: not-allowed; }
    .pt-feature-settings__child input[type="checkbox"] { flex: 0 0 auto; width: 1.05rem; height: 1.05rem; margin: 0 0.2rem 0 0; }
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
          for (const childInput of root.querySelectorAll("input[data-feature-parent]")) {
            if (childInput.dataset.featureParent !== feature) continue;
            childInput.disabled = !input.checked;
            childInput.closest(".pt-feature-settings__child")
              ?.classList.toggle("is-disabled", childInput.disabled);
          }
        }
      });
    }
  };

  return FeatureSettingsApplication;
}

export function registerParanormalTweaksSettings() {
  if (game.system?.id !== SYSTEM_ID) return;

  for (const category of FEATURE_CATEGORIES) {
    for (const parentFeature of category.features) {
      for (const feature of [parentFeature, ...(parentFeature.children ?? [])]) {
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
