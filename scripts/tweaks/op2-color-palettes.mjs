/**
 * Independent OP2 visual themes and editable personal color presets.
 * Built-in themes use the system's native CSS; changing one never changes the
 * actual OP2 world mode, rules, skills, or actions.
 */
export const MODULE_ID = "paranormal-tweaks";
export const SYSTEM_ID = "ordem-paranormal-2e";
export const PALETTE_SETTING_KEY = "op2ColorPalette";
export const PRESETS_SETTING_KEY = "op2ColorPresets";
export const PALETTE_CHANGED_HOOK = "paranormalTweaksOp2ColorPaletteChanged";
export const PALETTE_STYLE_ID = "paranormal-tweaks-op2-color-palette";
export const PALETTE_EDITOR_STYLE_ID = "paranormal-tweaks-op2-palette-editor";

export const PALETTE_COLOR_GROUPS = Object.freeze([
  {
    id: "requestRoll",
    label: "Request Roll",
    description: "Toda a janela Request Roll, grupos de rolagem, perfis, resultados e cards enviados ao chat. Alguns tokens de superfície e atributos são compartilhados com o OP2.",
    fields: [
      { id: "paper", label: "Fundo da janela Request Roll" },
      { id: "surface", label: "Superfícies e painéis" },
      { id: "field", label: "Campos e controles" },
      { id: "windowHeader", label: "Cabeçalho da janela" },
      { id: "text", label: "Texto principal" },
      { id: "muted", label: "Texto secundário e metadados" },
      { id: "border", label: "Linhas e bordas" },
      { id: "borderStrong", label: "Bordas de destaque" },
      { id: "windowBorder", label: "Contorno da janela" },
      { id: "attribute", label: "Grupo de atributos" },
      { id: "skill", label: "Grupo de perícias" },
      { id: "formula", label: "Grupo de fórmulas" },
      { id: "physical", label: "Atributo Físico" },
      { id: "mind", label: "Atributo Mente" },
      { id: "emotion", label: "Atributo Emoção" },
      { id: "accent", label: "Destaque principal" },
      { id: "accentLight", label: "Destaque claro" },
      { id: "accentDark", label: "Destaque escuro" },
      { id: "accentText", label: "Texto sobre o destaque" },
      { id: "success", label: "Sucesso" },
      { id: "critical", label: "Crítico" },
      { id: "danger", label: "Falha e perigo" },
      { id: "profileExecutor", label: "Perfil Executor" },
      { id: "profileExecutorLight", label: "Executor — cor clara" },
      { id: "profileExecutorDark", label: "Executor — cor escura" },
      { id: "profileAnalyst", label: "Perfil Analista" },
      { id: "profileAnalystLight", label: "Analista — cor clara" },
      { id: "profileAnalystDark", label: "Analista — cor escura" },
      { id: "profileVigilante", label: "Perfil Vigilante" },
      { id: "profileVigilanteLight", label: "Vigilante — cor clara" },
      { id: "profileVigilanteDark", label: "Vigilante — cor escura" },
      { id: "messageBackground", label: "Fundo externo da mensagem" },
      { id: "messageText", label: "Texto da mensagem" },
      { id: "messageMeta", label: "Autor, horário e metadados da mensagem" },
      { id: "messageBorder", label: "Borda externa da mensagem" },
      { id: "cardBackground", label: "Fundo do card de resultado" },
      { id: "cardBorder", label: "Borda do card" },
      { id: "cardRail", label: "Faixa lateral do card" },
      { id: "ribbon", label: "Fundo de faixas e títulos" },
      { id: "ribbonText", label: "Texto de faixas e títulos" },
      { id: "rowBackground", label: "Fundo das linhas de resultado" },
      { id: "rowText", label: "Texto das linhas de resultado" },
      { id: "rowBorder", label: "Divisórias das linhas" },
      { id: "buttonBackground", label: "Fundo dos botões" },
      { id: "buttonText", label: "Texto dos botões" },
      { id: "buttonBorder", label: "Borda dos botões" },
      { id: "buttonHoverBackground", label: "Fundo dos botões ao passar o mouse" },
      { id: "buttonHoverText", label: "Texto dos botões ao passar o mouse" },
    ],
  },
  {
    id: "sheet",
    label: "Fichas",
    description: "Cabeçalhos, atributos, recursos, perícias e painéis das fichas de personagem.",
    fields: [
      { id: "sheetHeader", label: "Cabeçalho da ficha" },
      { id: "sheetPanel", label: "Painéis da ficha" },
      { id: "sheetField", label: "Campos da ficha" },
      { id: "sheetText", label: "Texto da ficha" },
      { id: "sheetMuted", label: "Texto auxiliar da ficha" },
      { id: "sheetBorder", label: "Bordas da ficha" },
      { id: "sheetPv", label: "Destaque de PV" },
      { id: "sheetPd", label: "Destaque de PD" },
      { id: "defense", label: "Veredito de defesa" },
    ],
  },
  {
    id: "transmission",
    label: "Transmissão e OBS",
    description: "Cards do overlay: identidade, jogador, PV, PD, RA, RB, Pavor e guias de recorte.",
    fields: [
      { id: "transmissionPv", label: "Cor de PV" },
      { id: "transmissionPd", label: "Cor de PD" },
      { id: "transmissionName", label: "Nome do personagem" },
      { id: "transmissionPvText", label: "Texto de PV" },
      { id: "transmissionPdText", label: "Texto de PD" },
      { id: "transmissionPlayer", label: "Nome do jogador" },
      { id: "transmissionRa", label: "Dado de RA" },
      { id: "transmissionRaText", label: "Texto do dado de RA" },
      { id: "transmissionRb", label: "Dado de RB" },
      { id: "transmissionRbText", label: "Texto do dado de RB" },
      { id: "transmissionDice", label: "Dado neutro" },
      { id: "transmissionDiceText", label: "Texto do dado neutro" },
      { id: "transmissionFear", label: "Dado de Pavor" },
      { id: "transmissionFearText", label: "Texto do dado de Pavor" },
      { id: "transmissionGuide", label: "Guias de recorte" },
    ],
  },
]);
const COLOR_FIELD_IDS = PALETTE_COLOR_GROUPS.flatMap((group) => group.fields.map((field) => field.id));
export const PALETTE_PREVIEW_BY_GROUP = Object.freeze({
  requestRoll: "requestRoll",
  sheet: "sheet",
  transmission: "transmission",
});

export function getPalettePreviewForGroup(groupId) {
  return PALETTE_PREVIEW_BY_GROUP[groupId] ?? "requestRoll";
}


// Reference colors used to seed custom presets. Built-in selections use the native OP2 theme CSS below.
const EDITOR_REFERENCE_COLORS = {
  moderno: {
    dark: {
      paper:"#0d0908", surface:"#16100e", field:"#1e1614", windowHeader:"#1e1614",
      text:"#f2ede6", muted:"#8a7f79", border:"#f2ede6", accent:"#c8321e", accentText:"#ffffff",
      success:"#6f9a4e", danger:"#c8321e", ribbon:"#c8321e", ribbonText:"#ffffff",
      attribute:"#e0472f", skill:"#6ba6ec", formula:"#86b943", physical:"#e0472f", mind:"#6ba6ec", emotion:"#86b943", profileExecutor:"#aa271d",
      profileAnalyst:"#367dde", profileVigilante:"#4b7d20",
    },
    light: {
      paper:"#ece7df", surface:"#f4f0e9", field:"#fbf8f3", windowHeader:"#fbf8f3",
      text:"#1a1512", muted:"#6b615a", border:"#1a1512", accent:"#a8281a", accentText:"#ffffff",
      success:"#4f7a30", danger:"#a8281a", ribbon:"#a8281a", ribbonText:"#ffffff",
      attribute:"#a8281a", skill:"#3c76b4", formula:"#5f8d35", physical:"#a8281a", mind:"#3c76b4", emotion:"#5f8d35", profileExecutor:"#a8281a",
      profileAnalyst:"#3c76b4", profileVigilante:"#5f8d35",
    },
  },
  vigilia: {
    dark: {
      paper:"#0e1315", surface:"#141b1d", field:"#1c2427", windowHeader:"#1c2427",
      text:"#eef0ec", muted:"#8b9594", border:"#d4d0c3", accent:"#a6a395", accentText:"#0e1315",
      success:"#6f9a4e", danger:"#c8321e", ribbon:"#5f5e57", ribbonText:"#ffffff",
      attribute:"#d4d0c3", skill:"#a6a395", formula:"#a6a395", physical:"#d4d0c3", mind:"#a6a395", emotion:"#a6a395", profileExecutor:"#a6a395",
      profileAnalyst:"#a6a395", profileVigilante:"#a6a395",
    },
    light: {
      paper:"#dde4e8", surface:"#e7ecef", field:"#f2f5f7", windowHeader:"#f2f5f7",
      text:"#1b2328", muted:"#56636b", border:"#1b2328", accent:"#2f5866", accentText:"#ffffff",
      success:"#4f7a30", danger:"#c8321e", ribbon:"#4c6874", ribbonText:"#ffffff",
      attribute:"#2f5866", skill:"#2f5866", formula:"#2f5866", physical:"#2f5866", mind:"#2f5866", emotion:"#2f5866", profileExecutor:"#2f5866",
      profileAnalyst:"#2f5866", profileVigilante:"#2f5866",
    },
  },
};

const DEFAULT_SYSTEM_COLORS = {
  moderno: {
    dark: {
      borderStrong:"#f2ede6", windowBorder:"#8f2315",
      accentLight:"#e0472f", accentDark:"#8f2315", critical:"#e8b53a", defense:"#5f8fd0",
      profileExecutorLight:"#e0472f", profileExecutorDark:"#aa271d",
      profileAnalystLight:"#6ba6ec", profileAnalystDark:"#367dde",
      profileVigilanteLight:"#86b943", profileVigilanteDark:"#4b7d20",
    },
    light: {
      borderStrong:"#1a1512", windowBorder:"#7a1e12",
      accentLight:"#a8281a", accentDark:"#7a1e12", critical:"#8f6b12", defense:"#3c76b4",
      profileExecutorLight:"#aa271d", profileExecutorDark:"#aa271d",
      profileAnalystLight:"#24589e", profileAnalystDark:"#24589e",
      profileVigilanteLight:"#345818", profileVigilanteDark:"#345818",
    },
  },
  vigilia: {
    dark: {
      borderStrong:"#d4d0c3", windowBorder:"#6c6b62",
      accentLight:"#d4d0c3", accentDark:"#6c6b62", critical:"#e8b53a", defense:"#a6a395",
      profileExecutorLight:"#d4d0c3", profileExecutorDark:"#6c6b62",
      profileAnalystLight:"#d4d0c3", profileAnalystDark:"#6c6b62",
      profileVigilanteLight:"#d4d0c3", profileVigilanteDark:"#6c6b62",
    },
    light: {
      borderStrong:"#1b2328", windowBorder:"#1f3d47",
      accentLight:"#2f5866", accentDark:"#1f3d47", critical:"#8f6b12", defense:"#2f5866",
      profileExecutorLight:"#2f5866", profileExecutorDark:"#1f3d47",
      profileAnalystLight:"#2f5866", profileAnalystDark:"#1f3d47",
      profileVigilanteLight:"#2f5866", profileVigilanteDark:"#1f3d47",
    },
  },
};
const DEFAULT_TRANSMISSION_COLORS = {
  transmissionPv:"#c0392b",
  transmissionPd:"#4f7bbf",
  transmissionName:"#ff6a4d",
  transmissionPvText:"#ff6b5b",
  transmissionPdText:"#7fb2ff",
  transmissionPlayer:"#d6dde3",
  transmissionRa:"#d63a2a",
  transmissionRaText:"#ffffff",
  transmissionRb:"#2f74d0",
  transmissionRbText:"#ffffff",
  transmissionDice:"#e4ddcc",
  transmissionDiceText:"#1b1714",
  transmissionFear:"#4b2a5e",
  transmissionFearText:"#f3e6ff",
  transmissionGuide:"#ff4fd8",
};
for (const mode of Object.keys(EDITOR_REFERENCE_COLORS)) {
  for (const scheme of ["dark", "light"]) {
    const colors = EDITOR_REFERENCE_COLORS[mode][scheme];
    Object.assign(
      colors,
      DEFAULT_SYSTEM_COLORS[mode][scheme],
      DEFAULT_TRANSMISSION_COLORS,
    );
    // Chat surfaces are independently editable. Seed them from the matching
    // system surfaces so old presets remain visually coherent when normalized.
    Object.assign(colors, {
      sheetHeader: colors.windowHeader,
      sheetPanel: colors.surface,
      sheetField: colors.field,
      sheetText: colors.text,
      sheetMuted: colors.muted,
      sheetBorder: colors.border,
      sheetPv: colors.transmissionPv,
      sheetPd: colors.transmissionPd,
      messageBackground: colors.surface,
      messageText: colors.text,
      messageMeta: colors.muted,
      messageBorder: colors.borderStrong,
      cardBackground: colors.surface,
      cardBorder: colors.border,
      cardRail: colors.borderStrong,
      rowBackground: colors.surface,
      rowText: colors.text,
      rowBorder: colors.border,
      buttonBackground: colors.field,
      buttonText: colors.text,
      buttonBorder: colors.borderStrong,
      buttonHoverBackground: colors.accent,
      buttonHoverText: colors.accentText,
    });
  }
}

function safeColor(value, fallback) {
  return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? value.toLowerCase() : fallback;
}
export function defaultPaletteColors(mode = "moderno") {
  const normalizedMode = mode === "vigilia" ? "vigilia" : "moderno";
  const source = EDITOR_REFERENCE_COLORS[normalizedMode];
  const colors = { dark: { ...source.dark }, light: { ...source.light } };
  // The OP2 transmission stylesheet changes only the name color in Vigília.
  if (normalizedMode === "vigilia") {
    colors.dark.transmissionName = "#f0c060";
    colors.light.transmissionName = "#f0c060";
  }
  return colors;
}
function normalizeColors(value, defaults) {
  // Migrate colors from the former six-attribute editor into OP2's actual
  // Físico / Mente / Emoção model without discarding older user presets.
  const legacy = {
    physical: value?.physical ?? value?.strength,
    mind: value?.mind ?? value?.intelligence,
    emotion: value?.emotion ?? value?.charisma ?? value?.wisdom,
  };
  return Object.fromEntries(COLOR_FIELD_IDS.map((field) => [
    field,
    safeColor(value?.[field] ?? legacy[field], defaults[field]),
  ]));
}
function normalizePreset(id, value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const name = typeof value.name === "string" ? value.name.trim().slice(0, 48) : "";
  if (!name) return null;
  const baseMode = value.baseMode === "vigilia" ? "vigilia" : "moderno";
  const defaults = defaultPaletteColors(baseMode);
  return {
    id: String(id), name, baseMode,
    colors: {
      dark: normalizeColors(value.colors?.dark, defaults.dark),
      light: normalizeColors(value.colors?.light, defaults.light),
    },
  };
}
export function readStoredColorPresets(gameRef = globalThis.game) {
  if (typeof gameRef?.settings?.get !== "function") {
    throw new Error("Foundry settings read API is unavailable.");
  }
  const stored = gameRef.settings.get(MODULE_ID, PRESETS_SETTING_KEY);
  if (stored == null) return [];
  if (typeof stored !== "object" || Array.isArray(stored)) {
    throw new Error("The saved color presets setting has an invalid format.");
  }
  return Object.entries(stored).map(([id, value]) => normalizePreset(id, value))
    .filter(Boolean).sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}

export function getSavedColorPresets(gameRef = globalThis.game) {
  try {
    return readStoredColorPresets(gameRef);
  } catch {
    // UI choices may gracefully fall back to an empty list. Write operations
    // must use readStoredColorPresets directly so a read failure never
    // masquerades as "there are no presets" and overwrites the saved list.
    return [];
  }
}
export function getPaletteChoices(gameRef = globalThis.game) {
  const choices = {
    system: "Automático — acompanhar o modo do mundo",
    moderno: "Moderna",
    vigilia: "Vigília",
  };
  for (const preset of getSavedColorPresets(gameRef)) {
    choices["custom:" + preset.id] = "Personalizada — " + preset.name;
  }
  return choices;
}
export function getPaletteSelection(gameRef = globalThis.game) {
  try {
    const value = gameRef?.settings?.get?.(MODULE_ID, PALETTE_SETTING_KEY);
    return typeof value === "string" ? value : "system";
  } catch { return "system"; }
}
export function resolvePaletteSelection(selection, gameRef = globalThis.game, fallbackMode = "moderno") {
  const value = typeof selection === "string" ? selection : "system";
  if (value === "moderno" || value === "vigilia") return { mode: value, preset: null, selection: value };
  if (value.startsWith("custom:")) {
    const id = value.slice(7);
    const preset = getSavedColorPresets(gameRef).find((entry) => entry.id === id);
    if (preset) return { mode: preset.baseMode, preset, selection: value };
  }
  return { mode: fallbackMode === "vigilia" ? "vigilia" : "moderno", preset: null, selection: "system" };
}

function paletteDeclarations(colors) {
  return [
    /* Sephral's Roll Requests / shared OP2 UI tokens */
    "--srr-paper: " + colors.paper + ";",
    "--srr-card: " + colors.cardBackground + ";",
    "--srr-field: " + colors.field + ";",
    "--srr-window-header: " + colors.windowHeader + ";",
    "--srr-ink: " + colors.text + ";",
    "--srr-muted: " + colors.muted + ";",
    "--srr-line: color-mix(in srgb, " + colors.border + " 28%, transparent);",
    "--srr-soft: color-mix(in srgb, " + colors.border + " 9%, transparent);",
    "--srr-line-strong: color-mix(in srgb, " + colors.borderStrong + " 48%, transparent);",
    "--srr-message-background: " + colors.messageBackground + ";",
    "--srr-message-text: " + colors.messageText + ";",
    "--srr-message-meta: " + colors.messageMeta + ";",
    "--srr-message-border: " + colors.messageBorder + ";",
    "--srr-chat-card-background: " + colors.cardBackground + ";",
    "--srr-chat-card-border: " + colors.cardBorder + ";",
    "--srr-chat-card-rail: " + colors.cardRail + ";",
    "--srr-chat-row-background: " + colors.rowBackground + ";",
    "--srr-chat-row-text: " + colors.rowText + ";",
    "--srr-chat-row-border: " + colors.rowBorder + ";",
    "--srr-chat-button-background: " + colors.buttonBackground + ";",
    "--srr-chat-button-text: " + colors.buttonText + ";",
    "--srr-chat-button-border: " + colors.buttonBorder + ";",
    "--srr-chat-button-hover-background: " + colors.buttonHoverBackground + ";",
    "--srr-chat-button-hover-text: " + colors.buttonHoverText + ";",
    "--srr-accent: " + colors.accent + ";",
    "--srr-accent-soft: color-mix(in srgb, " + colors.accent + " 18%, transparent);",
    "--srr-on-accent: " + colors.accentText + ";",
    "--srr-pass: " + colors.success + ";",
    "--srr-critical: " + colors.critical + ";",
    "--srr-fail: " + colors.danger + ";",
    "--srr-tint-fisico: " + colors.physical + ";",
    "--srr-tint-mente: " + colors.mind + ";",
    "--srr-tint-emocao: " + colors.emotion + ";",
    "--srr-category-attribute: " + colors.attribute + ";",
    "--srr-category-skill: " + colors.skill + ";",
    "--srr-category-formula: " + colors.formula + ";",
    "--srr-ribbon: " + colors.ribbon + ";",
    "--srr-ribbon-text: " + colors.ribbonText + ";",
    "--srr-profile-executor: " + colors.profileExecutor + ";",
    "--srr-profile-analyst: " + colors.profileAnalyst + ";",
    "--srr-profile-vigilante: " + colors.profileVigilante + ";",
    "--srr-radius: 3px;",

    /* Ordem Paranormal 2 design tokens */
    "--op2-preto: " + colors.paper + ";",
    "--op2-painel: " + colors.surface + ";",
    "--op2-painel-alto: " + colors.field + ";",
    "--op2-vermelho: " + colors.accent + ";",
    "--op2-vermelho-claro: " + colors.accentLight + ";",
    "--op2-vermelho-escuro: " + colors.accentDark + ";",
    "--op2-tinta: " + colors.text + ";",
    "--op2-tinta-fraca: " + colors.muted + ";",
    "--op2-linha: color-mix(in srgb, " + colors.border + " 14%, transparent);",
    "--op2-linha-forte: color-mix(in srgb, " + colors.borderStrong + " 26%, transparent);",
    "--op2-sucesso: " + colors.success + ";",
    "--op2-critico: " + colors.critical + ";",
    "--op2-defesa: " + colors.defense + ";",
    "--op2-perigo: " + colors.danger + ";",
    "--op2-perfil-executor: " + colors.profileExecutor + ";",
    "--op2-perfil-executor-claro: " + colors.profileExecutorLight + ";",
    "--op2-perfil-executor-escuro: " + colors.profileExecutorDark + ";",
    "--op2-perfil-analista: " + colors.profileAnalyst + ";",
    "--op2-perfil-analista-claro: " + colors.profileAnalystLight + ";",
    "--op2-perfil-analista-escuro: " + colors.profileAnalystDark + ";",
    "--op2-perfil-vigilante: " + colors.profileVigilante + ";",
    "--op2-perfil-vigilante-claro: " + colors.profileVigilanteLight + ";",
    "--op2-perfil-vigilante-escuro: " + colors.profileVigilanteDark + ";",
    "--op2-acento: " + colors.accent + ";",
    "--op2-acento-claro: " + colors.accentLight + ";",
    "--op2-sobre-acento: " + colors.accentText + ";",
    "--op2-fundo: " + colors.paper + ";",
    "--op2-superficie: " + colors.surface + ";",
    "--op2-superficie-alta: " + colors.field + ";",
    "--op2-texto: " + colors.text + ";",
    "--op2-texto-fraco: " + colors.muted + ";",
    "--op2-faixa: " + colors.ribbon + ";",
    "--op2-faixa-texto: " + colors.ribbonText + ";",
    "--op2-borda-janela: color-mix(in srgb, " + colors.windowBorder + " 85%, transparent);",
    "--op2-dialog-vinho: color-mix(in srgb, " + colors.accentDark + " 42%, " + colors.paper + ");",
    "--op2-dialog-borda: color-mix(in srgb, " + colors.accent + " 55%, " + colors.paper + ");",

    /* Explicit chat tokens: envelope, inner card, rows and controls */
    "--op2-chat-message-background: " + colors.messageBackground + ";",
    "--op2-chat-message-text: " + colors.messageText + ";",
    "--op2-chat-message-meta: " + colors.messageMeta + ";",
    "--op2-chat-message-border: " + colors.messageBorder + ";",
    "--op2-chat-card-background: " + colors.cardBackground + ";",
    "--op2-chat-card-border: " + colors.cardBorder + ";",
    "--op2-chat-card-rail: " + colors.cardRail + ";",
    "--op2-chat-row-background: " + colors.rowBackground + ";",
    "--op2-chat-row-text: " + colors.rowText + ";",
    "--op2-chat-row-border: " + colors.rowBorder + ";",
    "--op2-chat-button-background: " + colors.buttonBackground + ";",
    "--op2-chat-button-text: " + colors.buttonText + ";",
    "--op2-chat-button-border: " + colors.buttonBorder + ";",
    "--op2-chat-button-hover-background: " + colors.buttonHoverBackground + ";",
    "--op2-chat-button-hover-text: " + colors.buttonHoverText + ";",

    /* Broadcast / OBS overlay */
    "--op2-ficha-cabecalho: " + colors.sheetHeader + ";",
    "--op2-ficha-painel: " + colors.sheetPanel + ";",
    "--op2-ficha-campo: " + colors.sheetField + ";",
    "--op2-ficha-texto: " + colors.sheetText + ";",
    "--op2-ficha-texto-fraco: " + colors.sheetMuted + ";",
    "--op2-ficha-borda: " + colors.sheetBorder + ";",
    "--op2-ficha-pv: " + colors.sheetPv + ";",
    "--op2-ficha-pd: " + colors.sheetPd + ";",
    "--op2-atributo-fisico: " + colors.physical + ";",
    "--op2-atributo-mente: " + colors.mind + ";",
    "--op2-atributo-emocao: " + colors.emotion + ";",
    "--op2-transmissao-pv: " + colors.transmissionPv + ";",
    "--op2-transmissao-pd: " + colors.transmissionPd + ";",
    "--op2-transmissao-nome: " + colors.transmissionName + ";",
    "--op2-transmissao-pv-texto: " + colors.transmissionPvText + ";",
    "--op2-transmissao-pd-texto: " + colors.transmissionPdText + ";",
    "--op2-transmissao-jogador: " + colors.transmissionPlayer + ";",
    "--op2-transmissao-ra: " + colors.transmissionRa + ";",
    "--op2-transmissao-ra-texto: " + colors.transmissionRaText + ";",
    "--op2-transmissao-rb: " + colors.transmissionRb + ";",
    "--op2-transmissao-rb-texto: " + colors.transmissionRbText + ";",
    "--op2-transmissao-dado: " + colors.transmissionDice + ";",
    "--op2-transmissao-dado-texto: " + colors.transmissionDiceText + ";",
    "--op2-transmissao-pavor: " + colors.transmissionFear + ";",
    "--op2-transmissao-pavor-texto: " + colors.transmissionFearText + ";",
    "--op2-guia-rolagem: " + colors.transmissionGuide + ";",
  ].join("\n");
}

export function buildPaletteTokensCss(preset) {
  const normalized = normalizePreset(preset?.id ?? "preview", preset);
  if (!normalized) return "";
  const root = "body.pt-op2-palette-overrides";

  // The OP2 chat is intentionally dark even though Foundry marks its chat-log
  // container with .theme-light. Never infer the chat palette from that class.
  const darkSelectors = [
    root + " .op2",
    root + " .op2-transmissao",
    root + " .srr-app",
    root + " .srr-app .srr-body",
    root + " .srr-app .srr-card",
    root + " .chat-message.op2",
    root + " .chat-message.op2 .op2-card",
    root + " .chat-message.op2.srr-message .srr-card",
  ].join(",\n");

  // Only a real Foundry light-theme root or a theme-light application selects
  // light colors. A descendant .theme-light is not sufficient: chat-log has it
  // permanently, including while the rest of Foundry is in dark mode.
  const lightSelectors = [
    ':root[data-theme="light"] ' + root + " .op2:not(.chat-message.op2):not(.op2-card)",
    ':root[data-theme="light"] ' + root + " .op2-transmissao",
    ':root[data-theme="light"] ' + root + " .srr-app",
    ':root[data-theme="light"] ' + root + " .srr-app .srr-body",
    ':root[data-theme="light"] ' + root + " .srr-app .srr-card",
    root + " .op2.theme-light",
    root + " .op2-transmissao.theme-light",
    root + " .srr-app.theme-light",
    root + " .srr-app.theme-light .srr-body",
    root + " .srr-app.theme-light .srr-card",
  ].join(",\n");

  return [
    darkSelectors + " {\n" + paletteDeclarations(normalized.colors.dark) + "\n}",
    lightSelectors + " {\n" + paletteDeclarations(normalized.colors.light) + "\n}",

    root + " .op2-ficha { --op2-fundo: var(--op2-ficha-painel); --op2-painel: var(--op2-ficha-campo); --op2-tinta: var(--op2-ficha-texto); --op2-tinta-fraca: var(--op2-ficha-texto-fraco); --op2-linha: var(--op2-ficha-borda); }",
    root + " .op2-ficha .op2-cabecalho { background: var(--op2-ficha-cabecalho); color: var(--op2-ficha-texto); }",
    root + ' .op2-ficha .op2-atributo:has(> .op2-atributo__nome[data-chave="fisico"]) { border-color: var(--op2-atributo-fisico); }',
    root + ' .op2-ficha .op2-atributo:has(> .op2-atributo__nome[data-chave="mente"]) { border-color: var(--op2-atributo-mente); }',
    root + ' .op2-ficha .op2-atributo:has(> .op2-atributo__nome[data-chave="emocao"]) { border-color: var(--op2-atributo-emocao); }',
    root + ' .op2-ficha .op2-atributo:has(> .op2-atributo__nome[data-chave="fisico"]) .op2-atributo__nome:hover { color: var(--op2-atributo-fisico); }',
    root + ' .op2-ficha .op2-atributo:has(> .op2-atributo__nome[data-chave="mente"]) .op2-atributo__nome:hover { color: var(--op2-atributo-mente); }',
    root + ' .op2-ficha .op2-atributo:has(> .op2-atributo__nome[data-chave="emocao"]) .op2-atributo__nome:hover { color: var(--op2-atributo-emocao); }',
    root + " .op2-ficha .op2-recursos .op2-recurso:nth-child(1) .op2-recurso__valor { color: var(--op2-ficha-pv); }",
    root + " .op2-ficha .op2-recursos .op2-recurso:nth-child(2) .op2-recurso__valor { color: var(--op2-ficha-pd); }",
    root + " .op2-ficha .op2-traco--cheio { border-color: var(--op2-ficha-pv); background: var(--op2-ficha-pv); }",
    root + " .op2-ficha .op2-recurso:nth-child(2) .op2-traco--cheio { border-color: var(--op2-ficha-pd); background: var(--op2-ficha-pd); }",

    /* Roll Requests group headings: use semantic groups, never sibling order. */
    root + ' .srr-app .srr-rollgroup[data-group="attribute"] h3 > i { color: var(--srr-category-attribute) !important; }',
    root + ' .srr-app .srr-rollgroup[data-group="skill"] h3 > i { color: var(--srr-category-skill) !important; }',
    root + ' .srr-app .srr-rollgroup[data-group="formula"] h3 > i { color: var(--srr-category-formula) !important; }',
    root + ' .srr-app .srr-rollgroup[data-group="skill"] h3 > span { color: var(--srr-ink) !important; }',
    root + " .srr-app .srr-rollgroup h3 { border-color: var(--srr-line-strong); background: linear-gradient(90deg, var(--srr-accent-soft), transparent); color: var(--srr-ink); }",

    /* Native OP2 envelope and inner cards */
    root + " .chat-message.op2 { background: var(--op2-chat-message-background) !important; border: 1px solid var(--op2-chat-message-border) !important; outline: 1px solid color-mix(in srgb, var(--op2-chat-message-border) 24%, transparent) !important; color: var(--op2-chat-message-text) !important; }",
    root + " .chat-message.op2 .message-header, " + root + " .chat-message.op2 .message-sender, " + root + " .chat-message.op2 .message-metadata, " + root + " .chat-message.op2 .flavor-text { color: var(--op2-chat-message-meta) !important; }",
    root + " .chat-message.op2 .message-content { color: var(--op2-chat-message-text) !important; }",
    root + " .chat-message.op2 .op2-card { background-color: var(--op2-chat-card-background) !important; border: 1px solid var(--op2-chat-card-border) !important; color: var(--op2-chat-message-text) !important; }",

    /* Sephral's Roll Requests outer message, inner card, result rows and buttons */
    root + " .chat-message.op2.srr-message .srr-card { background-color: var(--op2-chat-card-background) !important; border: 1px solid var(--op2-chat-card-border) !important; border-left: 3px solid var(--op2-chat-card-rail) !important; color: var(--op2-chat-message-text) !important; }",
    root + " .chat-message.op2.srr-message .srr-card .srr-entry { background-color: var(--op2-chat-row-background) !important; border: 1px solid var(--op2-chat-row-border) !important; color: var(--op2-chat-row-text) !important; }",
    root + " .chat-message.op2.srr-message .srr-card .srr-entry .srr-entry-name, " + root + " .chat-message.op2.srr-message .srr-card .srr-entry .srr-entry-meta { color: var(--op2-chat-row-text); }",
    root + " .chat-message.op2.srr-message .srr-card button.pt-srr-op2-ghost-button, " + root + " .chat-message.op2 button.op2-botao { background: var(--op2-chat-button-background) !important; border: 1px solid var(--op2-chat-button-border) !important; color: var(--op2-chat-button-text) !important; }",
    root + " .chat-message.op2.srr-message .srr-card button.pt-srr-op2-ghost-button:hover, " + root + " .chat-message.op2 button.op2-botao:hover:not(:disabled) { background: var(--op2-chat-button-hover-background) !important; border-color: var(--op2-chat-button-hover-background) !important; color: var(--op2-chat-button-hover-text) !important; }",

    root + " .op2 .op2-tag { color: var(--op2-faixa-texto) !important; }",
    root + " .op2 .op2-tag--perfil select { color: var(--op2-faixa-texto) !important; }",
    root + " .op2-confronto__veredito--defesa { color: var(--op2-defesa); }",
    root + " .op2-palco__figura--alvo .op2-palco__retrato { border-color: var(--op2-critico); box-shadow: 0 0 10px color-mix(in srgb, var(--op2-critico) 60%, transparent); }",
    root + " .op2-palco__mira { color: var(--op2-critico); }",
    root + ' .op2[data-perfil="executor"] { --op2-vermelho: var(--op2-perfil-executor); --op2-vermelho-claro: var(--op2-perfil-executor-claro); --op2-vermelho-escuro: var(--op2-perfil-executor-escuro); --op2-borda-janela: color-mix(in srgb, var(--op2-perfil-executor-escuro) 85%, transparent); }',
    root + ' .op2[data-perfil="analista"] { --op2-vermelho: var(--op2-perfil-analista); --op2-vermelho-claro: var(--op2-perfil-analista-claro); --op2-vermelho-escuro: var(--op2-perfil-analista-escuro); --op2-borda-janela: color-mix(in srgb, var(--op2-perfil-analista-escuro) 85%, transparent); }',
    root + ' .op2[data-perfil="vigilante"] { --op2-vermelho: var(--op2-perfil-vigilante); --op2-vermelho-claro: var(--op2-perfil-vigilante-claro); --op2-vermelho-escuro: var(--op2-perfil-vigilante-escuro); --op2-borda-janela: color-mix(in srgb, var(--op2-perfil-vigilante-escuro) 85%, transparent); }',
    root + ' .op2-transmissao[data-guias="1"] .op2-transmissao__card { outline-color: var(--op2-guia-rolagem); }',
    root + " .op2-transmissao__dado .op2-dado { color: var(--op2-transmissao-dado-texto) !important; }",
    root + " .op2-transmissao__dado--ra .op2-dado { color: var(--op2-transmissao-ra-texto) !important; }",
    root + " .op2-transmissao__dado--rb .op2-dado { color: var(--op2-transmissao-rb-texto) !important; }",
    root + " .op2-transmissao__dado--pavor .op2-dado { color: var(--op2-transmissao-pavor-texto) !important; }",
  ].join("\n");
}

export function buildCustomPaletteCss(preset) {
  const normalized = normalizePreset(preset?.id ?? "preview", preset);
  if (!normalized) return "";
  const root = "body.pt-op2-custom-palette";
  const darkSelectors = [
    root + " .srr-app",
    root + " .srr-app .srr-body",
    root + " .srr-app .srr-card",
    root + " .chat-message.op2.srr-message .srr-card",
  ].join(",\n");
  const lightSelectors = [
    ':root[data-theme="light"] ' + root + " .srr-app",
    ':root[data-theme="light"] ' + root + " .srr-app .srr-body",
    ':root[data-theme="light"] ' + root + " .srr-app .srr-card",
    root + " .srr-app.theme-light",
    root + " .srr-app.theme-light .srr-body",
    root + " .srr-app.theme-light .srr-card",
  ].join(",\n");
  return [
    "/* Custom Roll Requests palette: " + normalized.name.replace(/[^\p{L}\p{N} _-]/gu, "") + " */",
    darkSelectors + " {\n" + paletteDeclarations(normalized.colors.dark) + "\n}",
    lightSelectors + " {\n" + paletteDeclarations(normalized.colors.light) + "\n}",
    root + " .srr-app .srr-card { border-color: var(--srr-chat-card-border); border-left-color: var(--srr-chat-card-rail); background-color: var(--srr-chat-card-background); background-image: radial-gradient(ellipse 60% 40% at 20% 15%, var(--srr-accent-soft), transparent 70%); box-shadow: inset 0 0 0 1px var(--srr-soft); }",
    root + " .chat-message.op2.srr-message .srr-card { background-color: var(--srr-chat-card-background) !important; border-color: var(--srr-chat-card-border) !important; border-left-color: var(--srr-chat-card-rail) !important; color: var(--srr-message-text) !important; }",
    root + " .chat-message.op2 { background: var(--srr-message-background) !important; color: var(--srr-message-text) !important; border-color: var(--srr-message-border) !important; }",
    root + " .chat-message.op2 .message-header, " + root + " .chat-message.op2 .message-sender, " + root + " .chat-message.op2 .message-metadata, " + root + " .chat-message.op2 .flavor-text { color: var(--srr-message-meta) !important; }",
    root + " .srr-card .srr-entry { background-color: var(--srr-chat-row-background); color: var(--srr-chat-row-text); border-color: var(--srr-chat-row-border); }",
    root + " .chat-message.op2.srr-message .srr-card .srr-entry[data-perfil] .srr-roll { background: var(--pt-srr-profile-fill, var(--srr-chat-button-background)); border-color: var(--pt-srr-profile-fill, var(--srr-chat-button-border)); color: var(--srr-chat-button-text); }",
    root + " .srr-card .srr-entry[data-perfil=\"executor\"], " + root + " .srr-app .srr-tile[data-perfil=\"executor\"] { --pt-srr-profile-fill: var(--srr-profile-executor); --pt-srr-profile-line: var(--srr-profile-executor); }",
    root + " .srr-card .srr-entry[data-perfil=\"analista\"], " + root + " .srr-app .srr-tile[data-perfil=\"analista\"] { --pt-srr-profile-fill: var(--srr-profile-analyst); --pt-srr-profile-line: var(--srr-profile-analyst); }",
    root + " .srr-card .srr-entry[data-perfil=\"vigilante\"], " + root + " .srr-app .srr-tile[data-perfil=\"vigilante\"] { --pt-srr-profile-fill: var(--srr-profile-vigilante); --pt-srr-profile-line: var(--srr-profile-vigilante); }",
    root + " .srr-app .window-content { background: var(--srr-paper) !important; color: var(--srr-ink) !important; }",
    root + " .srr-app .window-header { background: var(--srr-window-header) !important; color: var(--srr-ink) !important; border-color: var(--srr-line-strong) !important; }",
    root + " .srr-app .window-header .window-title, " + root + " .srr-app .window-header .header-control { color: var(--srr-ink) !important; }",
    root + ' .srr-app .srr-rollgroup[data-group="attribute"] h3 > i { color: var(--srr-category-attribute) !important; }',
    root + ' .srr-app .srr-rollgroup[data-group="skill"] h3 > i { color: var(--srr-category-skill) !important; }',
    root + ' .srr-app .srr-rollgroup[data-group="formula"] h3 > i { color: var(--srr-category-formula) !important; }',
    root + ' .srr-app .srr-rollgroup[data-group="skill"] h3 > span { color: var(--srr-ink) !important; }',
    root + " .srr-app .srr-rollgroup h3 { border-color: var(--srr-line-strong); background: linear-gradient(90deg, var(--srr-accent-soft), transparent); color: var(--srr-ink); }",
    root + " .srr-app .srr-tabs { background: var(--srr-soft); border-color: var(--srr-line-strong); }",
    root + " .srr-app .srr-tabs button.is-on { color: var(--srr-accent); box-shadow: inset 0 0 0 1px var(--srr-accent); }",
    root + " .srr-app .srr-rq-top, " + root + " .srr-app .srr-rq-foot { border-color: var(--srr-line); }",
    root + " .srr-card .pt-srr-op2-result-details dt { color: var(--srr-muted); }",
    root + " .srr-card .pt-srr-op2-result-details dd { color: var(--srr-ink); }",
    root + " .chat-message.op2.srr-message .srr-card .srr-entry[data-perfil] { border-left-color: var(--srr-chat-row-border); }",
    root + " .chat-message.op2.srr-message .srr-card .srr-entry .srr-roll:hover, " + root + " .chat-message.op2.srr-message .srr-card .srr-entry .srr-roll:focus-visible { filter: brightness(1.08); }",
    root + " .srr-card .pt-srr-op2-outcome { color: var(--srr-accent); border-color: var(--srr-accent); }",
    root + " .srr-card .pt-srr-op2-outcome--success { color: var(--srr-pass); border-color: var(--srr-pass); }",
    root + " .srr-card .pt-srr-op2-outcome--critical { color: var(--srr-critical) !important; border-color: var(--srr-critical) !important; }",
    root + " .srr-card .pt-srr-op2-outcome--failure, " + root + " .srr-card .pt-srr-op2-outcome--disaster { color: var(--srr-fail); border-color: var(--srr-fail); }",
  ].join("\n");
}

export function resolveOp2SystemMode(gameRef = globalThis.game, documentRef = globalThis.document) {
  // The visual selector may temporarily add/remove the native CSS class. Never use
  // that class to infer the world's rules mode: read the real setting first.
  try {
    const configuredMode = gameRef?.settings?.get?.(SYSTEM_ID, "modo");
    if (configuredMode === "vigilia" || configuredMode === "moderno") return configuredMode;
  } catch {
    // Fall through to the mode marker written by the OP2 system during initialization.
  }
  return documentRef?.body?.dataset?.op2Modo === "vigilia" ? "vigilia" : "moderno";
}

export function applyOp2ColorPalette({
  gameRef = globalThis.game,
  documentRef = globalThis.document,
} = {}) {
  if (gameRef?.system?.id !== SYSTEM_ID || !documentRef?.head
    || typeof documentRef.createElement !== "function") return false;

  const systemMode = resolveOp2SystemMode(gameRef, documentRef);
  const palette = resolvePaletteSelection(getPaletteSelection(gameRef), gameRef, systemMode);
  // Built-in palettes use the OP2 system's own visual switch. This changes only
  // the CSS marker, never game.settings("ordem-paranormal-2e", "modo").
  const visualMode = palette.preset?.baseMode ?? palette.mode;
  const isCustom = Boolean(palette.preset);
  const body = documentRef.body;

  if (body?.classList) {
    body.classList.toggle("op2-vigilia", visualMode === "vigilia");
    body.classList.toggle("pt-op2-palette-overrides", isCustom);
    body.classList.toggle("pt-op2-custom-palette", isCustom);
    if (body.dataset) {
      if (palette.preset) body.dataset.ptOp2Palette = palette.preset.id;
      else delete body.dataset.ptOp2Palette;
    }
  }

  let style = documentRef.getElementById?.(PALETTE_STYLE_ID);
  if (palette.preset) {
    if (!style) {
      style = documentRef.createElement("style");
      style.id = PALETTE_STYLE_ID;
      documentRef.head.append(style);
    }
    style.textContent = [
      buildPaletteTokensCss(palette.preset),
      buildCustomPaletteCss(palette.preset),
    ].filter(Boolean).join("\n");
  } else {
    style?.remove?.();
  }
  return true;
}

export function refreshPaletteSettingChoices(gameRef = globalThis.game, documentRef = globalThis.document) {
  const choices = getPaletteChoices(gameRef);
  const registered = gameRef?.settings?.settings?.get?.(MODULE_ID + "." + PALETTE_SETTING_KEY);
  if (registered) registered.choices = choices;
  const input = documentRef?.querySelector?.('[name="' + MODULE_ID + "." + PALETTE_SETTING_KEY + '"]');
  if (input && documentRef?.createElement && typeof input.replaceChildren === "function") {
    const current = input.value;
    const options = Object.entries(choices).map(([value, label]) => {
      const option = documentRef.createElement("option");
      option.value = value;
      option.textContent = label;
      return option;
    });
    input.replaceChildren(...options);
    input.value = Object.prototype.hasOwnProperty.call(choices, current) ? current : "system";
  }
  return choices;
}

function editorGroups(colors, activeGroup = "surfaces") {
  return PALETTE_COLOR_GROUPS.map((group) => ({
    id: group.id,
    label: group.label,
    description: group.description,
    selected: group.id === activeGroup,
    fields: group.fields.map((field) => ({ ...field, value: colors[field.id] })),
  }));
}
function presetsToObject(presets) {
  return Object.fromEntries(presets.map((preset) => [preset.id, preset]));
}

export async function persistSavedColorPreset(preset, existingPresets, {
  gameRef = globalThis.game,
  activate = true,
} = {}) {
  const settings = gameRef?.settings;
  if (typeof settings?.get !== "function" || typeof settings?.set !== "function") {
    throw new Error("Foundry settings API is unavailable.");
  }
  if (!preset || typeof preset.id !== "string" || !preset.id || !Array.isArray(existingPresets)) {
    throw new TypeError("A valid preset and existing preset list are required.");
  }

  // Read the old selection before writing anything so a failed second write
  // can restore both settings to their previous state.
  const rawSelection = activate ? settings.get(MODULE_ID, PALETTE_SETTING_KEY) : null;
  const previousSelection = typeof rawSelection === "string" ? rawSelection : "system";
  const next = existingPresets.filter((entry) => entry.id !== preset.id);
  next.push(preset);

  let presetWriteAttempted = false;
  let selectionWriteAttempted = false;
  try {
    presetWriteAttempted = true;
    await settings.set(MODULE_ID, PRESETS_SETTING_KEY, presetsToObject(next));
    if (activate) {
      selectionWriteAttempted = true;
      await settings.set(MODULE_ID, PALETTE_SETTING_KEY, "custom:" + preset.id);
    }
  } catch (error) {
    const rollbackErrors = [];
    if (selectionWriteAttempted) {
      try {
        await settings.set(MODULE_ID, PALETTE_SETTING_KEY, previousSelection);
      } catch (rollbackError) {
        rollbackErrors.push(rollbackError);
      }
    }
    if (presetWriteAttempted) {
      try {
        await settings.set(MODULE_ID, PRESETS_SETTING_KEY, presetsToObject(existingPresets));
      } catch (rollbackError) {
        rollbackErrors.push(rollbackError);
      }
    }
    if (rollbackErrors.length) {
      console.error("[paranormal-tweaks] Could not fully roll back a failed preset save.", rollbackErrors);
    }
    throw error;
  }

  return { preset, presets: next, previousSelection, activated: activate };
}

export async function deleteSavedColorPreset(id, gameRef = globalThis.game) {
  if (typeof id !== "string" || !id) return { deleted: false, reason: "invalid-id" };
  if (typeof gameRef?.settings?.get !== "function") {
    throw new Error("Foundry settings read API is unavailable.");
  }

  const existing = readStoredColorPresets(gameRef);
  if (!existing.some((preset) => preset.id === id)) {
    return { deleted: false, reason: "not-found" };
  }
  if (typeof gameRef?.settings?.set !== "function") {
    throw new Error("Foundry settings write API is unavailable.");
  }

  const previousSelection = getPaletteSelection(gameRef);
  const resetSelection = previousSelection === "custom:" + id;
  const next = existing.filter((preset) => preset.id !== id);

  try {
    if (resetSelection) {
      await gameRef.settings.set(MODULE_ID, PALETTE_SETTING_KEY, "system");
    }
    await gameRef.settings.set(MODULE_ID, PRESETS_SETTING_KEY, presetsToObject(next));

    const stored = gameRef.settings.get(MODULE_ID, PRESETS_SETTING_KEY);
    if (stored && Object.prototype.hasOwnProperty.call(stored, id)) {
      throw new Error("Foundry still returns the deleted preset after saving.");
    }
  } catch (error) {
    if (resetSelection) {
      try {
        await gameRef.settings.set(MODULE_ID, PALETTE_SETTING_KEY, previousSelection);
      } catch (rollbackError) {
        console.error("[paranormal-tweaks] Could not restore palette selection after failed preset deletion.", rollbackError);
      }
    }
    throw error;
  }

  refreshPaletteSettingChoices(gameRef);
  if (resetSelection) applyOp2ColorPalette({ gameRef });
  globalThis.Hooks?.callAll?.(PALETTE_CHANGED_HOOK, resetSelection ? "system" : previousSelection);
  return { deleted: true, resetSelection, presets: next };
}
function makePresetId(existing) {
  let id;
  do {
    const random = globalThis.foundry?.utils?.randomID?.() ?? Math.random().toString(36).slice(2, 10);
    id = "palette-" + Date.now().toString(36) + "-" + random;
  } while (existing.some((preset) => preset.id === id));
  return id;
}
function notify(type, message) {
  globalThis.ui?.notifications?.[type]?.(message);
}

let PaletteEditorApplication;

function paletteEditorMethods(Base) {
  return class extends Base {
    _preparePaletteEditorContext() {
      const presets = getSavedColorPresets();
      const selected = getPaletteSelection();
      const activeId = selected.startsWith("custom:") ? selected.slice(7) : "";
      const activePreset = presets.find((preset) => preset.id === activeId) ?? null;
      const baseMode = activePreset?.baseMode
        ?? (selected === "moderno" || selected === "vigilia" ? selected : resolveOp2SystemMode());
      const colors = activePreset?.colors ?? defaultPaletteColors(baseMode);

      this._activePaletteGroup = PALETTE_COLOR_GROUPS.some((group) => group.id === this._activePaletteGroup)
        ? this._activePaletteGroup : "requestRoll";
      this._activePaletteScheme = this._activePaletteScheme === "light" ? "light" : "dark";
      this._loadedPresetId = activePreset?.id ?? null;
      const activeGroupDefinition = PALETTE_COLOR_GROUPS.find((group) => group.id === this._activePaletteGroup)
        ?? PALETTE_COLOR_GROUPS[0];
      const previewType = getPalettePreviewForGroup(this._activePaletteGroup);

      return {
        presets: presets.map((preset) => ({
          id: preset.id,
          name: preset.name,
          selected: preset.id === activePreset?.id,
        })),
        presetName: activePreset?.name ?? "",
        baseMode,
        baseIsModerno: baseMode === "moderno",
        baseIsVigilia: baseMode === "vigilia",
        canUpdate: Boolean(activePreset),
        paletteGroups: PALETTE_COLOR_GROUPS.map((group) => ({
          id: group.id,
          label: group.label,
          description: group.description,
          selected: group.id === this._activePaletteGroup,
        })),
        activeGroup: this._activePaletteGroup,
        activeScheme: this._activePaletteScheme,
        activeSchemeDark: this._activePaletteScheme === "dark",
        activeSchemeLight: this._activePaletteScheme === "light",
        activeGroupLabel: activeGroupDefinition.label,
        darkGroups: editorGroups(colors.dark, this._activePaletteGroup),
        lightGroups: editorGroups(colors.light, this._activePaletteGroup),
      };
    }

    _syncEditorView(root) {
      const group = this._activePaletteGroup ?? "requestRoll";
      const scheme = this._activePaletteScheme === "light" ? "light" : "dark";
      const previewType = getPalettePreviewForGroup(group);
      const activeGroupDefinition = PALETTE_COLOR_GROUPS.find((entry) => entry.id === group)
        ?? PALETTE_COLOR_GROUPS[0];

      for (const tab of root.querySelectorAll("[data-palette-group-tab]")) {
        const active = tab.dataset.paletteGroupTab === group;
        tab.classList.toggle("is-active", active);
        tab.setAttribute("aria-selected", String(active));
      }
      for (const panel of root.querySelectorAll("[data-palette-scheme-panel]")) {
        panel.hidden = panel.dataset.paletteSchemePanel !== scheme;
      }
      for (const panel of root.querySelectorAll("[data-palette-group-panel]")) {
        panel.hidden = panel.dataset.paletteGroupPanel !== group;
      }
      for (const panel of root.querySelectorAll("[data-palette-preview-panel]")) {
        panel.hidden = panel.dataset.palettePreviewPanel !== previewType;
      }

      const schemeSelect = root.querySelector("[data-palette-scheme]");
      if (schemeSelect) schemeSelect.value = scheme;
      const previewTitle = root.querySelector("[data-preview-title]");
      if (previewTitle) previewTitle.textContent = "Prévia — " + activeGroupDefinition.label;
      const previewDescription = root.querySelector("[data-preview-description]");
      if (previewDescription) previewDescription.textContent = activeGroupDefinition.description;
      this._updatePreview(root);
    }

    _activatePaletteEditorListeners(root) {
      if (!root || root.dataset.ptPaletteEditorWired === "true") return;
      root.dataset.ptPaletteEditorWired = "true";

      root.addEventListener("click", async (event) => {
        const copyButton = event.target?.closest?.("[data-copy-color]");
        if (copyButton && root.contains(copyButton)) {
          event.preventDefault();
          const key = copyButton.dataset.copyColor;
          const scheme = copyButton.dataset.colorScheme === "light" ? "light" : "dark";
          const hexInput = root.querySelector('[data-color-hex="' + key + '"][data-color-scheme="' + scheme + '"]');
          const value = hexInput?.value?.trim();
          if (!/^#[0-9a-f]{6}$/i.test(value ?? "")) {
            notify("warn", "Insira um código HEX válido antes de copiar.");
            return;
          }
          try {
            let copied = false;
            if (globalThis.navigator?.clipboard?.writeText) {
              try {
                await globalThis.navigator.clipboard.writeText(value.toUpperCase());
                copied = true;
              } catch (clipboardError) {
                // Foundry may expose Clipboard API without granting permission
                // to an embedded window. Fall through to the selection fallback.
                console.debug("[paranormal-tweaks] Clipboard API unavailable; using selection fallback.", clipboardError);
              }
            }
            if (!copied && hexInput && globalThis.document?.execCommand) {
              const previousFocus = globalThis.document.activeElement;
              hexInput.focus();
              hexInput.select();
              copied = globalThis.document.execCommand("copy");
              if (previousFocus?.focus) previousFocus.focus();
            }
            if (!copied) throw new Error("Clipboard copy is unavailable.");
            notify("info", "Código HEX copiado: " + value.toUpperCase());
          } catch (error) {
            console.warn("[paranormal-tweaks] Could not copy palette color.", error);
            notify("error", "Não foi possível copiar o código HEX.");
          }
          return;
        }

        const tab = event.target?.closest?.("[data-palette-group-tab]");
        if (tab && root.contains(tab)) {
          event.preventDefault();
          this._activePaletteGroup = tab.dataset.paletteGroupTab;
          const viewport = root.querySelector("[data-palette-scroll-viewport]");
          if (viewport) viewport.scrollTop = 0;
          this._syncEditorView(root);
          return;
        }

        const button = event.target?.closest?.("[data-palette-action]");
        if (!button || !root.contains(button)) return;
        event.preventDefault();
        const action = button.dataset.paletteAction;
        if (action === "reset") this._resetToBase(root, {preservePreset: Boolean(this._loadedPresetId)});
        if (action === "save-new") await this._savePreset(root, false);
        if (action === "update") await this._savePreset(root, true);
        if (action === "delete") await this._deletePreset(root);
      });

      root.addEventListener("change", (event) => {
        const load = event.target?.closest?.("[data-palette-load]");
        if (load && root.contains(load)) {
          const preset = getSavedColorPresets().find((entry) => entry.id === load.value);
          if (preset) this._loadPreset(root, preset);
          else this._resetToBase(root, {clearName: true});
          return;
        }

        const base = event.target?.closest?.("[data-palette-base]");
        if (base && root.contains(base)) {
          this._resetToBase(root, {preservePreset: Boolean(this._loadedPresetId)});
          return;
        }

        const scheme = event.target?.closest?.("[data-palette-scheme]");
        if (scheme && root.contains(scheme)) {
          this._activePaletteScheme = scheme.value === "light" ? "light" : "dark";
          const viewport = root.querySelector("[data-palette-scroll-viewport]");
          if (viewport) viewport.scrollTop = 0;
          this._syncEditorView(root);
          return;
        }

        this._updatePreview(root);
      });

      root.addEventListener("input", (event) => {
        const target = event.target;
        if (target?.matches?.("[data-color-key]")) {
          const key = target.dataset.colorKey;
          const scheme = target.dataset.colorScheme === "light" ? "light" : "dark";
          const hexInput = root.querySelector('[data-color-hex="' + key + '"][data-color-scheme="' + scheme + '"]');
          if (hexInput) hexInput.value = target.value.toUpperCase();
          this._updatePreview(root);
          return;
        }

        if (target?.matches?.("[data-color-hex]")) {
          const key = target.dataset.colorHex;
          const scheme = target.dataset.colorScheme === "light" ? "light" : "dark";
          const colorInput = root.querySelector('[data-color-key="' + key + '"][data-color-scheme="' + scheme + '"]');
          if (/^#[0-9a-f]{6}$/i.test(target.value.trim()) && colorInput) {
            target.value = target.value.trim().toUpperCase();
            colorInput.value = target.value;
            this._updatePreview(root);
          }
        }
      });

      root.addEventListener("change", (event) => {
        const target = event.target;
        if (target?.matches?.("[data-color-hex]")) {
          const key = target.dataset.colorHex;
          const scheme = target.dataset.colorScheme === "light" ? "light" : "dark";
          const colorInput = root.querySelector('[data-color-key="' + key + '"][data-color-scheme="' + scheme + '"]');
          const value = target.value.trim();
          if (!/^#[0-9a-f]{6}$/i.test(value)) {
            target.value = colorInput?.value?.toUpperCase() ?? "#000000";
          } else {
            target.value = value.toUpperCase();
            if (colorInput) colorInput.value = target.value;
          }
          this._updatePreview(root);
        }
      });

      this._syncEditorView(root);
    }

    _collectDraft(root) {
      const colors = { dark: {}, light: {} };
      const base = root.querySelector("[data-palette-base]")?.value === "vigilia" ? "vigilia" : "moderno";
      const defaults = defaultPaletteColors(base);
      for (const scheme of ["dark", "light"]) {
        for (const field of COLOR_FIELD_IDS) {
          const input = root.querySelector('[data-color-key="' + field + '"][data-color-scheme="' + scheme + '"]');
          colors[scheme][field] = safeColor(input?.value, defaults[scheme][field]);
        }
      }
      return {
        name: root.querySelector("[data-palette-name]")?.value?.trim() ?? "",
        baseMode: base,
        colors,
      };
    }

    _setDraft(root, preset) {
      const name = root.querySelector("[data-palette-name]");
      const base = root.querySelector("[data-palette-base]");
      const load = root.querySelector("[data-palette-load]");
      if (name) name.value = preset.name ?? "";
      if (base) base.value = preset.baseMode;
      if (load) load.value = preset.id ?? "";
      for (const scheme of ["dark", "light"]) {
        for (const field of COLOR_FIELD_IDS) {
          const input = root.querySelector('[data-color-key="' + field + '"][data-color-scheme="' + scheme + '"]');
          if (input) input.value = preset.colors[scheme][field];
          const hexInput = root.querySelector('[data-color-hex="' + field + '"][data-color-scheme="' + scheme + '"]');
          if (hexInput) hexInput.value = preset.colors[scheme][field].toUpperCase();
        }
      }
      this._syncEditorView(root);
    }

    _loadPreset(root, preset) {
      this._loadedPresetId = preset.id;
      this._setDraft(root, preset);
      const update = root.querySelector('[data-palette-action="update"]');
      const remove = root.querySelector('[data-palette-action="delete"]');
      if (update) update.disabled = false;
      if (remove) remove.disabled = false;
    }

    _resetToBase(root, {preservePreset = false, clearName = false} = {}) {
      const baseMode = root.querySelector("[data-palette-base]")?.value === "vigilia" ? "vigilia" : "moderno";
      const name = clearName ? "" : (root.querySelector("[data-palette-name]")?.value ?? "");
      const keepId = preservePreset ? this._loadedPresetId : null;
      this._setDraft(root, {
        id: keepId ?? "",
        name,
        baseMode,
        colors: defaultPaletteColors(baseMode),
      });
      const viewport = root.querySelector("[data-palette-scroll-viewport]");
      if (viewport) viewport.scrollTop = 0;
      this._loadedPresetId = keepId;
      const update = root.querySelector('[data-palette-action="update"]');
      const remove = root.querySelector('[data-palette-action="delete"]');
      if (update) update.disabled = !keepId;
      if (remove) remove.disabled = !keepId;
      const load = root.querySelector("[data-palette-load]");
      if (load && !keepId) load.value = "";
    }

    _updatePreview(root) {
      const preview = root.querySelector("[data-palette-preview]");
      if (!preview) return;
      const scheme = this._activePaletteScheme === "light" ? "light" : "dark";
      const colors = this._collectDraft(root).colors[scheme];
      const previewType = getPalettePreviewForGroup(this._activePaletteGroup);

      const previewVariables = {
        "--pt-preview-paper": colors.paper,
        "--pt-preview-surface": colors.surface,
        "--pt-preview-field": colors.field,
        "--pt-preview-window-header": colors.windowHeader,
        "--pt-preview-text": colors.text,
        "--pt-preview-muted": colors.muted,
        "--pt-preview-border": colors.border,
        "--pt-preview-border-strong": colors.borderStrong,
        "--pt-preview-message-background": colors.messageBackground,
        "--pt-preview-message-text": colors.messageText,
        "--pt-preview-message-meta": colors.messageMeta,
        "--pt-preview-message-border": colors.messageBorder,
        "--pt-preview-card-background": colors.cardBackground,
        "--pt-preview-card-border": colors.cardBorder,
        "--pt-preview-card-rail": colors.cardRail,
        "--pt-preview-ribbon": colors.ribbon,
        "--pt-preview-ribbon-text": colors.ribbonText,
        "--pt-preview-row-background": colors.rowBackground,
        "--pt-preview-row-text": colors.rowText,
        "--pt-preview-row-border": colors.rowBorder,
        "--pt-preview-button-background": colors.buttonBackground,
        "--pt-preview-button-text": colors.buttonText,
        "--pt-preview-button-border": colors.buttonBorder,
        "--pt-preview-success": colors.success,
        "--pt-preview-critical": colors.critical,
        "--pt-preview-danger": colors.danger,
        "--pt-preview-accent": colors.accent,
        "--pt-preview-sheet-header": colors.sheetHeader,
        "--pt-preview-sheet-panel": colors.sheetPanel,
        "--pt-preview-sheet-field": colors.sheetField,
        "--pt-preview-sheet-text": colors.sheetText,
        "--pt-preview-sheet-muted": colors.sheetMuted,
        "--pt-preview-sheet-border": colors.sheetBorder,
        "--pt-preview-sheet-pv": colors.sheetPv,
        "--pt-preview-sheet-pd": colors.sheetPd,
        "--pt-preview-attribute-physical": colors.physical,
        "--pt-preview-attribute-mind": colors.mind,
        "--pt-preview-attribute-emotion": colors.emotion,
        "--pt-preview-profile-executor": colors.profileExecutor,
        "--pt-preview-profile-analyst": colors.profileAnalyst,
        "--pt-preview-profile-vigilante": colors.profileVigilante,
        "--pt-preview-category-attribute": colors.attribute,
        "--pt-preview-category-skill": colors.skill,
        "--pt-preview-category-formula": colors.formula,
        "--pt-preview-transmission-pv": colors.transmissionPv,
        "--pt-preview-transmission-pd": colors.transmissionPd,
        "--pt-preview-transmission-name": colors.transmissionName,
        "--pt-preview-transmission-player": colors.transmissionPlayer,
      };
      for (const [name, value] of Object.entries(previewVariables)) preview.style.setProperty(name, value);

      const requestTokens = {
        "--srr-paper": colors.paper,
        "--srr-card": colors.cardBackground,
        "--srr-field": colors.field,
        "--srr-window-header": colors.windowHeader,
        "--srr-ink": colors.text,
        "--srr-muted": colors.muted,
        "--srr-line": "color-mix(in srgb, " + colors.border + " 28%, transparent)",
        "--srr-soft": "color-mix(in srgb, " + colors.border + " 9%, transparent)",
        "--srr-line-strong": "color-mix(in srgb, " + colors.borderStrong + " 48%, transparent)",
        "--srr-accent": colors.accent,
        "--srr-accent-soft": "color-mix(in srgb, " + colors.accent + " 18%, transparent)",
        "--srr-on-accent": colors.accentText,
        "--srr-pass": colors.success,
        "--srr-critical": colors.critical,
        "--srr-fail": colors.danger,
        "--srr-tint-fisico": colors.physical,
        "--srr-tint-mente": colors.mind,
        "--srr-tint-emocao": colors.emotion,
        "--srr-category-attribute": colors.attribute,
        "--srr-category-skill": colors.skill,
        "--srr-category-formula": colors.formula,
        "--srr-profile-executor": colors.profileExecutor,
        "--srr-profile-analyst": colors.profileAnalyst,
        "--srr-profile-vigilante": colors.profileVigilante,
        "--srr-message-background": colors.messageBackground,
        "--srr-message-text": colors.messageText,
        "--srr-message-meta": colors.messageMeta,
        "--srr-message-border": colors.messageBorder,
        "--srr-chat-card-background": colors.cardBackground,
        "--srr-chat-card-border": colors.cardBorder,
        "--srr-chat-card-rail": colors.cardRail,
        "--srr-chat-row-background": colors.rowBackground,
        "--srr-chat-row-text": colors.rowText,
        "--srr-chat-row-border": colors.rowBorder,
        "--srr-chat-button-background": colors.buttonBackground,
        "--srr-chat-button-text": colors.buttonText,
        "--srr-chat-button-border": colors.buttonBorder,
        "--srr-chat-button-hover-background": colors.buttonHoverBackground,
        "--srr-chat-button-hover-text": colors.buttonHoverText,
        "--srr-ribbon": colors.ribbon,
        "--srr-ribbon-text": colors.ribbonText,
        "--srr-radius": "6px",
      };
      const requestApp = root.querySelector('[data-palette-preview-panel="requestRoll"] .srr-app');
      const requestRoot = root.querySelector('[data-palette-preview-panel="requestRoll"] .srr-body');
      const requestMessage = root.querySelector('[data-palette-preview-panel="requestRoll"] .srr-output');
      const requestCard = root.querySelector('[data-palette-preview-panel="requestRoll"] .srr-card');
      for (const target of [requestApp, requestRoot, requestMessage, requestCard]) {
        if (!target?.style?.setProperty) continue;
        for (const [name, value] of Object.entries(requestTokens)) target.style.setProperty(name, value);
      }

      const op2Tokens = {
        "--op2-preto": colors.paper,
        "--op2-painel": colors.sheetPanel,
        "--op2-superficie": colors.sheetPanel,
        "--op2-superficie-alta": colors.sheetField,
        "--op2-acento": colors.accent,
        "--op2-acento-claro": colors.accentLight,
        "--op2-sobre-acento": colors.accentText,
        "--op2-fundo": colors.sheetPanel,
        "--op2-painel-alto": colors.sheetField,
        "--op2-tinta": colors.sheetText,
        "--op2-tinta-fraca": colors.sheetMuted,
        "--op2-texto": colors.sheetText,
        "--op2-texto-fraco": colors.sheetMuted,
        "--op2-linha": "color-mix(in srgb, " + colors.sheetBorder + " 22%, transparent)",
        "--op2-linha-forte": "color-mix(in srgb, " + colors.sheetBorder + " 48%, transparent)",
        "--op2-vermelho": colors.profileExecutor,
        "--op2-vermelho-claro": colors.profileExecutorLight,
        "--op2-vermelho-escuro": colors.profileExecutorDark,
        "--op2-sucesso": colors.success,
        "--op2-critico": colors.critical,
        "--op2-defesa": colors.defense,
        "--op2-perigo": colors.danger,
        "--op2-perfil-executor": colors.profileExecutor,
        "--op2-perfil-executor-claro": colors.profileExecutorLight,
        "--op2-perfil-executor-escuro": colors.profileExecutorDark,
        "--op2-perfil-analista": colors.profileAnalyst,
        "--op2-perfil-analista-claro": colors.profileAnalystLight,
        "--op2-perfil-analista-escuro": colors.profileAnalystDark,
        "--op2-perfil-vigilante": colors.profileVigilante,
        "--op2-perfil-vigilante-claro": colors.profileVigilanteLight,
        "--op2-perfil-vigilante-escuro": colors.profileVigilanteDark,
        "--op2-ficha-cabecalho": colors.sheetHeader,
        "--op2-ficha-painel": colors.sheetPanel,
        "--op2-ficha-campo": colors.sheetField,
        "--op2-ficha-texto": colors.sheetText,
        "--op2-ficha-texto-fraco": colors.sheetMuted,
        "--op2-ficha-borda": colors.sheetBorder,
        "--op2-ficha-pv": colors.sheetPv,
        "--op2-ficha-pd": colors.sheetPd,
        "--op2-atributo-fisico": colors.physical,
        "--op2-atributo-mente": colors.mind,
        "--op2-atributo-emocao": colors.emotion,
      };
      const sheetRoot = root.querySelector('[data-palette-preview-panel="sheet"] .op2-ficha');
      if (sheetRoot?.style?.setProperty) {
        for (const [name, value] of Object.entries(op2Tokens)) sheetRoot.style.setProperty(name, value);
      }

      const transmissionTokens = {
        "--op2-transmissao-pv": colors.transmissionPv,
        "--op2-transmissao-pd": colors.transmissionPd,
        "--op2-transmissao-nome": colors.transmissionName,
        "--op2-transmissao-pv-texto": colors.transmissionPvText,
        "--op2-transmissao-pd-texto": colors.transmissionPdText,
        "--op2-transmissao-jogador": colors.transmissionPlayer,
        "--op2-transmissao-ra": colors.transmissionRa,
        "--op2-transmissao-ra-texto": colors.transmissionRaText,
        "--op2-transmissao-rb": colors.transmissionRb,
        "--op2-transmissao-rb-texto": colors.transmissionRbText,
        "--op2-transmissao-dado": colors.transmissionDice,
        "--op2-transmissao-dado-texto": colors.transmissionDiceText,
        "--op2-transmissao-pavor": colors.transmissionFear,
        "--op2-transmissao-pavor-texto": colors.transmissionFearText,
        "--op2-guia-rolagem": colors.transmissionGuide,
      };
      const transmissionRoot = root.querySelector('[data-palette-preview-panel="transmission"] .op2-transmissao');
      if (transmissionRoot?.style?.setProperty) {
        for (const [name, value] of Object.entries(transmissionTokens)) transmissionRoot.style.setProperty(name, value);
      }

      const editorSurfaceVariables = {
        "--pt-editor-paper": colors.paper,
        "--pt-editor-surface": colors.surface,
        "--pt-editor-field": colors.field,
        "--pt-editor-window-header": colors.windowHeader,
        "--pt-editor-text": colors.text,
        "--pt-editor-muted": colors.muted,
        "--pt-editor-border": colors.border,
        "--pt-editor-window-border": colors.windowBorder,
      };
      const dialogFrame = root.closest?.(".pt-op2-palette-editor-dialog") ?? null;
      const editorContent = dialogFrame?.querySelector?.(".pt-op2-palette-editor-window") ?? null;
      for (const target of [dialogFrame, editorContent, root]) {
        if (!target?.style?.setProperty) continue;
        for (const [name, value] of Object.entries(editorSurfaceVariables)) target.style.setProperty(name, value);
      }

      preview.dataset.previewScheme = scheme;
      preview.dataset.previewType = previewType;
    }

    async _savePreset(root, updateExisting) {
      const draft = this._collectDraft(root);
      if (!draft.name) {
        notify("warn", "Dê um nome ao preset antes de salvar.");
        return;
      }
      if (updateExisting && !this._loadedPresetId) return;
      try {
        // Never write on top of a list we could not read. The tolerant reader is
        // intended only for rendering settings choices, not for persistence.
        const existing = readStoredColorPresets();
        const id = updateExisting ? this._loadedPresetId : makePresetId(existing);
        const preset = { id, ...draft };
        const activate = !updateExisting || getPaletteSelection() === "custom:" + id;
        const result = await persistSavedColorPreset(preset, existing, { activate });
        refreshPaletteSettingChoices();
        this._loadedPresetId = id;
        this._refreshPresetOptions(root.querySelector("[data-palette-load]"), result.presets, id);
        this._loadPreset(root, preset);
        notify("info", updateExisting ? "Preset atualizado." : "Preset salvo e ativado.");
      } catch (error) {
        console.error("[paranormal-tweaks] Could not save color preset.", error);
        notify("error", "Não foi possível salvar o preset. O armazenamento não foi alterado caso a leitura dos presets tenha falhado.");
      }
    }

    _refreshPresetOptions(select, presets, selectedId) {
      if (!select) return;
      const empty = document.createElement("option");
      empty.value = "";
      empty.textContent = "Criar um preset novo";
      select.replaceChildren(empty);
      for (const preset of presets.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"))) {
        const option = document.createElement("option");
        option.value = preset.id;
        option.textContent = preset.name;
        select.append(option);
      }
      select.value = selectedId ?? "";
    }

    async _deletePreset(root) {
      if (!this._loadedPresetId) return;
      const id = this._loadedPresetId;
      try {
        const result = await deleteSavedColorPreset(id);
        if (!result.deleted) {
          throw new Error("O preset selecionado não foi encontrado no armazenamento.");
        }
        this._loadedPresetId = null;
        this._refreshPresetOptions(root.querySelector("[data-palette-load]"), result.presets, "");
        this._resetToBase(root);
        notify("info", "Preset excluído permanentemente.");
      } catch (error) {
        console.error("[paranormal-tweaks] Could not delete color preset.", error);
        notify("error", "Não foi possível excluir o preset. Consulte o Console.");
      }
    }
  };
}

let ActivePaletteEditorDialog = null;

function createPaletteEditorApplication() {
  if (PaletteEditorApplication) return PaletteEditorApplication;

  const ApplicationV2 = globalThis.foundry?.applications?.api?.ApplicationV2;
  if (typeof ApplicationV2 !== "function") {
    throw new Error("[paranormal-tweaks] Foundry ApplicationV2 API is unavailable.");
  }

  // The settings submenu only acts as a launcher. The editor itself is opened
  // with DialogV2 directly, avoiding the SettingsConfig submenu render path that
  // was compiling the template without displaying a window for this application.
  const Base = paletteEditorMethods(ApplicationV2);
  PaletteEditorApplication = class extends Base {
    static DEFAULT_OPTIONS = {
      id: "paranormal-tweaks-op2-palette-editor-launcher",
      classes: ["paranormal-tweaks", "paranormal-tweaks-op2-palette-editor-launcher"],
      window: { title: "Editor de paleta OP2" },
    };

    render(_options = {}, _legacyOptions = {}) {
      if (ActivePaletteEditorDialog?.rendered) {
        ActivePaletteEditorDialog.bringToFront?.();
        return Promise.resolve(ActivePaletteEditorDialog);
      }
      const opening = this._openPaletteDialog();
      opening.catch((error) => {
        console.error("[paranormal-tweaks] Could not open the OP2 palette editor dialog.", error);
        notify("error", "Não foi possível abrir o editor de cores. Consulte o Console.");
      });
      return opening;
    }

    async _openPaletteDialog() {
      const DialogV2 = globalThis.foundry?.applications?.api?.DialogV2;
      const renderTemplate = globalThis.foundry?.applications?.handlebars?.renderTemplate
        ?? globalThis.renderTemplate;
      if (typeof DialogV2 !== "function") {
        throw new Error("Foundry DialogV2 API is unavailable.");
      }
      if (typeof renderTemplate !== "function") {
        throw new Error("Foundry Handlebars renderTemplate API is unavailable.");
      }

      const context = this._preparePaletteEditorContext();
      const content = await renderTemplate(
        "modules/" + MODULE_ID + "/templates/op2-palette-editor.hbs",
        context,
      );
      // Size the editor relative to the Foundry viewport. Fixed 820x760
      // nearly fills short desktop windows and clips the editor's footer.
      const viewportWidth = Math.max(360, Number(globalThis.window?.innerWidth) || 1200);
      const viewportHeight = Math.max(480, Number(globalThis.window?.innerHeight) || 900);
      const dialogWidth = Math.min(1320, Math.max(560, Math.floor(viewportWidth * 0.9)));
      const dialogHeight = Math.min(920, Math.max(520, Math.floor(viewportHeight * 0.88)));
      const dialog = new DialogV2({
        classes: ["pt-op2-palette-editor-dialog"],
        window: {
          title: "Personalizar paleta de cores do sistema",
          icon: "fa-solid fa-palette",
          resizable: true,
          contentClasses: ["pt-op2-palette-editor-window"],
        },
        position: { width: dialogWidth, height: dialogHeight },
        content,
        buttons: [{
          action: "close",
          label: "Fechar",
          icon: "fa-solid fa-xmark",
          default: true,
        }],
        // This editor is a floating utility window; keep the Foundry canvas and
        // other applications interactive while it remains open.
        modal: false,
      });

      ActivePaletteEditorDialog = dialog;
      dialog.addEventListener?.("close", () => {
        if (ActivePaletteEditorDialog === dialog) ActivePaletteEditorDialog = null;
      });
      await dialog.render({ force: true });

      const root = dialog.element?.querySelector?.(".pt-op2-palette-editor")
        ?? dialog.element;
      this._activatePaletteEditorListeners(root);
      return dialog;
    }
  };

  return PaletteEditorApplication;
}

export function installPaletteEditorStyles(documentRef = globalThis.document) {
  if (!documentRef?.head || typeof documentRef.createElement !== "function") return false;
  if (documentRef.getElementById?.(PALETTE_EDITOR_STYLE_ID)) return false;

  const style = documentRef.createElement("style");
  style.id = PALETTE_EDITOR_STYLE_ID;
  style.textContent = [
    /* The dialog frame keeps Foundry's own measured width and height. */
    ".pt-op2-palette-editor-dialog{max-width:calc(100vw - 1.5rem);max-height:calc(100vh - 1.5rem);background:var(--pt-editor-paper,#0d0908)!important;background-color:var(--pt-editor-paper,#0d0908)!important;background-image:none!important;color:var(--pt-editor-text,#f2ede6)!important;border:1px solid var(--pt-editor-window-border,#8f2315)!important;}",
    ".pt-op2-palette-editor-dialog .window-header{background:var(--pt-editor-window-header,var(--pt-editor-paper,#0d0908))!important;background-color:var(--pt-editor-window-header,var(--pt-editor-paper,#0d0908))!important;background-image:none!important;color:var(--pt-editor-text,#f2ede6)!important;border-bottom:1px solid var(--pt-editor-border,#f2ede6)!important;}",
    ".pt-op2-palette-editor-dialog .window-header .window-title,.pt-op2-palette-editor-dialog .window-header button{color:var(--pt-editor-text,#f2ede6)!important;}",

    ".pt-op2-palette-editor-dialog .window-content.pt-op2-palette-editor-window{display:flex!important;flex:1 1 auto!important;flex-direction:column!important;min-width:0!important;min-height:0!important;width:100%!important;padding:.8rem!important;overflow:hidden!important;box-sizing:border-box!important;background:var(--pt-editor-paper,#0d0908)!important;background-color:var(--pt-editor-paper,#0d0908)!important;background-image:none!important;color:var(--pt-editor-text,#f2ede6)!important;opacity:1!important;}",
    ".pt-op2-palette-editor-dialog .window-content.pt-op2-palette-editor-window>.dialog-content{display:flex!important;flex:1 1 auto!important;flex-direction:column!important;min-width:0!important;min-height:0!important;width:100%!important;padding:0!important;overflow:hidden!important;}",
    ".pt-op2-palette-editor-dialog .window-content.pt-op2-palette-editor-window>.dialog-content>.pt-op2-palette-editor{display:grid!important;grid-template-rows:auto minmax(170px,1fr) minmax(190px,auto)!important;gap:.6rem!important;flex:1 1 auto!important;min-width:0!important;min-height:0!important;width:100%!important;height:100%!important;max-height:100%!important;overflow:hidden!important;box-sizing:border-box!important;}",
    ".pt-op2-palette-editor-dialog .window-content.pt-op2-palette-editor-window>.dialog-content>.pt-op2-palette-editor{background:var(--pt-editor-paper,#0d0908)!important;background-color:var(--pt-editor-paper,#0d0908)!important;background-image:none!important;color:var(--pt-editor-text,#f2ede6)!important;}",
    ".pt-op2-palette-editor-dialog .window-content.pt-op2-palette-editor-window::before,.pt-op2-palette-editor-dialog .window-content.pt-op2-palette-editor-window::after{background:transparent!important;}",

    ".pt-op2-palette-editor-dialog .window-content.pt-op2-palette-editor-window>.dialog-buttons{display:flex!important;flex:0 0 auto!important;align-items:center!important;justify-content:flex-end!important;gap:.3rem!important;min-height:0!important;padding:.2rem .5rem!important;margin:0!important;margin-top:auto!important;border-top:1px solid var(--color-border-light-primary)!important;background:var(--pt-editor-paper,#0d0908)!important;}",
    ".pt-op2-palette-editor-dialog .window-content.pt-op2-palette-editor-window>.dialog-buttons button{min-height:1.65rem!important;height:1.65rem!important;min-width:5rem!important;margin:0!important;padding:.1rem .6rem!important;font-size:.75rem!important;line-height:1.1!important;}",
    ".pt-op2-palette-editor-dialog .dialog-buttons button{min-height:1.65rem!important;height:1.65rem!important;min-width:5rem!important;margin:0!important;padding:.1rem .6rem!important;font-size:.75rem!important;}",

    ".pt-op2-palette-editor__header{display:grid;grid-template-rows:auto auto;gap:.55rem;min-width:0;}",
    ".pt-op2-palette-editor__header-grid{display:grid;grid-template-columns:minmax(170px,1fr) minmax(150px,.82fr) minmax(220px,1.25fr);align-items:end;gap:.65rem;min-width:0;}",
    ".pt-op2-palette-editor__header-grid label{display:flex;min-width:0;flex-direction:column;gap:.28rem;font-size:.8rem;font-weight:700;}",
    ".pt-op2-palette-editor__header-grid label>span{color:var(--color-text-secondary);font-size:.72rem;letter-spacing:.035em;text-transform:uppercase;}",
    ".pt-op2-palette-editor__header-grid input,.pt-op2-palette-editor__header-grid select{width:100%;min-width:0;height:2.45rem;margin:0;padding:.35rem .6rem;border:1px solid var(--color-border-light-primary);border-radius:5px;background:var(--color-cool-5,rgba(0,0,0,.12));}",
    ".pt-op2-palette-editor__actions{display:flex;flex:0 0 auto;align-items:center;justify-content:space-between;gap:.6rem;min-width:0;padding:.48rem .6rem;border:1px solid var(--color-border-light-primary);border-radius:6px;background:var(--color-cool-5,rgba(0,0,0,.1));}",
    ".pt-op2-palette-editor__actions-right{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:.4rem;}",
    ".pt-op2-palette-editor__actions button{min-height:2.15rem;margin:0;padding:.35rem .7rem;white-space:nowrap;}",
    ".pt-op2-palette-editor__actions .pt-op2-palette-editor__primary{border-color:var(--color-warm-2,#a8281a);background:var(--color-warm-2,#a8281a);color:#fff;font-weight:800;}",
    ".pt-op2-palette-editor__actions button:disabled{opacity:.4;cursor:not-allowed;}",
    ".pt-op2-palette-editor__workspace{display:grid;grid-template-rows:auto auto minmax(0,1fr);gap:.55rem;min-width:0;min-height:0;overflow:hidden;}",
    ".pt-op2-palette-editor__group-tabs{display:flex;flex:0 0 auto;align-items:center;gap:.3rem;max-width:100%;min-width:0;overflow-x:auto;overflow-y:hidden;padding:.1rem .05rem .45rem;border-bottom:1px solid var(--color-border-light-primary);scrollbar-width:thin;scrollbar-gutter:stable;}",
    ".pt-op2-palette-editor__group-tabs button{flex:0 0 auto;min-height:2.2rem;margin:0;padding:.4rem .68rem;border:1px solid transparent;border-radius:5px;background:transparent;color:var(--color-text-secondary);font-size:.78rem;font-weight:650;white-space:nowrap;}",
    ".pt-op2-palette-editor__group-tabs button:hover{border-color:var(--color-border-light-primary);background:var(--color-cool-5,rgba(0,0,0,.1));color:var(--color-text-primary);}",
    ".pt-op2-palette-editor__group-tabs button.is-active{border-color:var(--color-border-highlight,var(--color-warm-2));background:var(--color-cool-4,rgba(160,70,50,.16));color:var(--color-text-primary);font-weight:800;box-shadow:inset 0 -2px 0 var(--color-warm-2,#a8281a);}",
    ".pt-op2-palette-editor__scheme-row{display:flex;flex:0 0 auto;align-items:end;gap:.8rem;min-width:0;padding:.05rem .1rem;}",
    ".pt-op2-palette-editor__scheme-row label{display:flex;flex:0 0 205px;flex-direction:column;gap:.22rem;font-size:.78rem;font-weight:700;}",
    ".pt-op2-palette-editor__scheme-row label>span{color:var(--color-text-secondary);font-size:.7rem;text-transform:uppercase;letter-spacing:.035em;}",
    ".pt-op2-palette-editor__scheme-row select{height:2.1rem;margin:0;}",
    ".pt-op2-palette-editor__scheme-row p{margin:0 0 .2rem;overflow:hidden;color:var(--color-text-secondary);font-size:.76rem;text-overflow:ellipsis;white-space:nowrap;}",
    /* Keep the color list as its own constrained scroll region and show its scrollbar at all times. */
    ".pt-op2-palette-editor-dialog .pt-op2-palette-editor__colors-viewport{display:block;align-self:stretch;min-width:0;min-height:0;max-height:100%;width:100%;height:auto;overflow-x:hidden!important;overflow-y:scroll!important;overscroll-behavior:contain;scrollbar-gutter:stable;scrollbar-width:auto!important;scrollbar-color:#c18a55 #29201c!important;padding:.15rem .55rem .65rem .1rem;margin:0;box-sizing:border-box;}",
    ".pt-op2-palette-editor-dialog .pt-op2-palette-editor__colors-viewport::-webkit-scrollbar{display:block!important;width:14px!important;height:14px!important;}",
    ".pt-op2-palette-editor-dialog .pt-op2-palette-editor__colors-viewport::-webkit-scrollbar-track{border:1px solid #493a2f;border-radius:9px;background:#211b18!important;}",
    ".pt-op2-palette-editor-dialog .pt-op2-palette-editor__colors-viewport::-webkit-scrollbar-thumb{min-height:34px;border:3px solid #211b18!important;border-radius:9px;background:#c18a55!important;background-clip:padding-box;}",
    ".pt-op2-palette-editor-dialog .pt-op2-palette-editor__colors-viewport::-webkit-scrollbar-thumb:hover{background:#e0ad70!important;background-clip:padding-box;}",
    ".pt-op2-palette-editor-dialog .pt-op2-palette-editor__colors-viewport::-webkit-scrollbar-corner{background:#211b18;}",
    ".pt-op2-palette-editor__scheme-panel,.pt-op2-palette-editor__group-panel{display:block;min-width:0;}",
    ".pt-op2-palette-editor__scheme-panel[hidden],.pt-op2-palette-editor__group-panel[hidden]{display:none!important;}",
    ".pt-op2-palette-editor__group-intro{display:flex;align-items:baseline;justify-content:space-between;gap:.6rem;margin:0 0 .55rem;padding:.1rem .05rem .45rem;border-bottom:1px solid var(--color-border-light-primary);}",
    ".pt-op2-palette-editor__group-intro h3{margin:0;font-size:1rem;font-weight:800;}",
    ".pt-op2-palette-editor__group-intro p{margin:0;color:var(--color-text-secondary);font-size:.75rem;text-align:right;}",
    ".pt-op2-palette-editor__grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr));gap:.6rem .7rem;}",
    ".pt-op2-palette-editor__color{display:flex;align-items:center;justify-content:space-between;gap:.65rem;min-width:0;min-height:3.15rem;padding:.48rem .7rem;border:1px solid var(--color-border-light-primary);border-radius:6px;background:var(--color-cool-5,rgba(0,0,0,.07));}",
    ".pt-op2-palette-editor__color:hover{border-color:var(--color-border-highlight);background:var(--color-cool-4,rgba(0,0,0,.12));}",
    ".pt-op2-palette-editor__color{display:grid;grid-template-columns:minmax(7.5rem,1fr) auto;align-items:center;justify-content:initial;}",
    ".pt-op2-palette-editor__color-label{display:block;flex:none;min-width:0;width:100%;overflow:visible;color:var(--color-text-primary);font-size:.86rem;font-weight:700;line-height:1.3;text-overflow:clip;white-space:normal;overflow-wrap:break-word;word-break:normal;}",
    ".pt-op2-palette-editor__picker{display:flex;flex:0 0 auto;align-items:center;gap:.3rem;min-width:0;}",
    ".pt-op2-palette-editor__picker input[type=color]{flex:0 0 48px;width:48px;height:32px;margin:0;padding:2px;border:1px solid var(--color-border-highlight,var(--color-border-light-primary));border-radius:5px;background:var(--color-cool-5,rgba(0,0,0,.15));cursor:pointer;}",
    ".pt-op2-palette-editor__picker input[type=text]{width:88px;min-width:0;height:2rem;margin:0;padding:.25rem .35rem;border:1px solid var(--color-border-light-primary);border-radius:4px;background:var(--color-input-bg,var(--color-cool-5,rgba(0,0,0,.12)));color:var(--color-text-primary);font-family:var(--font-monospace,monospace);font-size:.72rem;text-align:center;text-transform:uppercase;}",
    ".pt-op2-palette-editor__picker input[type=text]:focus{border-color:var(--color-border-highlight);box-shadow:0 0 0 1px var(--color-border-highlight);outline:none;}",
    ".pt-op2-palette-editor__picker button{display:grid;flex:0 0 1.9rem;width:1.9rem;height:1.9rem;place-items:center;margin:0;padding:0;border:1px solid var(--color-border-light-primary);border-radius:4px;background:transparent;color:var(--color-text-secondary);}",
    ".pt-op2-palette-editor__picker button:hover{border-color:var(--color-border-highlight);background:var(--color-cool-4,rgba(0,0,0,.12));color:var(--color-text-primary);}",
    ".pt-op2-palette-editor__picker button:focus-visible{outline:2px solid var(--color-border-highlight);outline-offset:1px;}",
    ".pt-op2-palette-editor__preview{display:grid;grid-template-rows:auto minmax(0,1fr);gap:.4rem;min-width:0;min-height:0;max-height:clamp(190px,27vh,285px);overflow:hidden;padding:.45rem .55rem;border:1px solid var(--color-border-light-primary);border-radius:7px;background:var(--color-cool-5,rgba(0,0,0,.1));}",
    /* Request Roll: preview the real request form and its real chat result card. */
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"]{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(250px,.9fr);gap:.5rem;min-width:0;min-height:0;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-app{display:flex;min-width:0;min-height:0;flex-direction:column;overflow:hidden;border:1px solid var(--srr-line-strong);border-radius:5px;background:var(--srr-paper);color:var(--srr-ink);font-size:10px;line-height:1.2;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-app>.window-header{display:flex;align-items:center;justify-content:space-between;min-height:22px;padding:.2rem .45rem;border-bottom:1px solid var(--srr-line);background:var(--srr-window-header);color:var(--srr-ink);font-size:.72rem;font-weight:800;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-window-meta{color:var(--srr-muted);font-size:8px;font-weight:500;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-app>.window-content{min-height:0;padding:0;background:var(--srr-paper);}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-rq{display:flex;min-height:0;flex-direction:column;gap:0;padding:0;background:var(--srr-paper);color:var(--srr-ink);font-size:9px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-rq-top{display:flex;align-items:center;gap:5px;padding:4px 6px;border-bottom:1px solid var(--srr-line);}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-filter{position:relative;flex:0 0 105px;margin:0;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-filter input{width:100%;height:21px;padding:0 5px 0 20px;border:1px solid var(--srr-line-strong);border-radius:4px;background:var(--srr-field);color:var(--srr-ink);font-size:9px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-filter>i{position:absolute;left:6px;top:6px;color:var(--srr-muted);font-size:9px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-quick{display:flex;min-width:0;flex:1;flex-wrap:wrap;gap:3px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-chip{display:inline-flex;max-width:95px;overflow:hidden;border:1px solid var(--srr-line-strong);border-radius:9px;background:var(--srr-field);}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-chip button{height:19px;padding:0 5px;border:0;background:transparent;color:var(--srr-ink);font-size:8px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-rq-panes{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,.95fr);gap:0;min-height:0;max-height:none;flex:1;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-rq-rolls{display:flex;min-width:0;flex-direction:column;gap:4px;overflow:hidden;padding:5px 6px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-rollgroup{display:grid;grid-template-columns:54px minmax(0,1fr);align-items:start;gap:3px;flex:none;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-app .srr-rollgroup h3{display:flex;align-items:center;gap:3px;height:19px;margin:0;border:0;background:transparent;color:var(--srr-muted);font-size:8px;font-weight:700;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-rollgroup h3>i{width:11px;text-align:center;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-rollgroup[data-group="attribute"] h3>i{color:var(--srr-category-attribute);}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-rollgroup[data-group="skill"] h3>i{color:var(--srr-category-skill);}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-rollgroup[data-group="formula"] h3>i{color:var(--srr-category-formula);}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-rollgrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-rollbtn{display:flex;align-items:center;gap:3px;min-width:0;height:19px;padding:0 3px;border:1px solid var(--srr-line);border-radius:3px;background:var(--srr-field);color:var(--srr-ink);font-size:8px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-rollbtn>i{flex:none;width:10px;color:var(--srr-category-attribute);}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-rollbtn span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-formula{display:grid;grid-template-columns:1fr 1fr;gap:3px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-formula input{min-width:0;height:19px;padding:0 4px;border:1px solid var(--srr-line);background:var(--srr-field);color:var(--srr-ink);font-size:8px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-rq-side{display:flex;min-width:0;flex-direction:column;gap:4px;overflow:hidden;padding:5px 6px;border-left:1px solid var(--srr-line);}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-scopes{display:flex;gap:2px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-scopes button,.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-tabs button{min-height:18px;padding:1px 4px;border:1px solid var(--srr-line);border-radius:3px;background:var(--srr-field);color:var(--srr-muted);font-size:7px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-scopes button.is-on,.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-tabs button.is-on{border-color:var(--srr-accent);background:var(--srr-accent-soft);color:var(--srr-ink);}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-who{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2px;max-height:none;overflow:hidden;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-tile{display:flex;min-width:0;align-items:center;border:1px solid var(--srr-accent);border-radius:4px;background:var(--srr-accent-soft);}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-tile label{display:flex;min-width:0;align-items:center;gap:3px;height:19px;padding:0 3px;flex:1;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-tile input{position:absolute;width:1px;height:1px;opacity:0;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-tile img{width:14px;height:14px;flex:none;border:0;border-radius:50%;object-fit:cover;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-tile-name{min-width:0;overflow:hidden;color:var(--srr-ink);font-size:7px;text-overflow:ellipsis;white-space:nowrap;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-dc{display:flex;align-items:center;gap:4px;color:var(--srr-ink);font-size:8px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-dc input{width:32px;height:19px;padding:0 3px;border:1px solid var(--srr-line);background:var(--srr-field);color:var(--srr-ink);font-size:8px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-dc-shown{height:19px;padding:0 4px;border:1px solid var(--srr-line);background:var(--srr-field);color:var(--srr-accent);font-size:7px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-option{display:flex;align-items:center;justify-content:space-between;gap:4px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-option-title{color:var(--srr-muted);font-size:7px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-note{display:flex;align-items:center;gap:4px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-note input{width:100%;height:19px;padding:0 4px;border:1px solid var(--srr-line);background:var(--srr-field);color:var(--srr-ink);font-size:8px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-rq-foot{display:flex;align-items:center;justify-content:space-between;gap:4px;padding:4px 6px;border-top:1px solid var(--srr-line);background:var(--srr-paper);}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-foot-tools,.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-foot-send{display:flex;align-items:center;gap:3px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-rq-foot button{height:20px;padding:0 5px;border:1px solid var(--srr-line);border-radius:3px;background:var(--srr-field);color:var(--srr-ink);font-size:8px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-rq-foot .srr-primary{border-color:var(--srr-accent);background:var(--srr-accent);color:var(--srr-on-accent);font-weight:800;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-rq-recent,.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-rq-planned{display:flex;align-items:center;gap:3px;min-height:17px;padding:2px 6px;border-bottom:1px solid var(--srr-line);background:var(--srr-soft);}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-section-label{color:var(--srr-muted);font-size:7px;font-weight:800;text-transform:uppercase;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-rq-recent .srr-chip,.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-rq-planned .srr-chip{display:inline-flex;align-items:center;gap:3px;padding:1px 5px;border:1px solid var(--srr-line);border-radius:8px;background:var(--srr-field);color:var(--srr-ink);font-size:7px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-rq-side{gap:3px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-rq-side>div{min-width:0;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-more{min-width:0;padding:2px 4px;border:1px solid var(--srr-line);border-radius:3px;background:var(--srr-soft);}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-more>summary{display:flex;align-items:center;gap:4px;color:var(--srr-ink);font-size:7px;font-weight:700;cursor:default;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-contest{padding:3px 0;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-contest-fields,.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-damage-fields{display:grid;grid-template-columns:1fr 1fr;gap:3px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-contest-fields label{display:flex;min-width:0;flex-direction:column;gap:2px;color:var(--srr-muted);font-size:7px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-contest-fields select,.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-damage-fields select,.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-damage-fields input{width:100%;min-width:0;height:18px;padding:0 3px;border:1px solid var(--srr-line);background:var(--srr-field);color:var(--srr-ink);font-size:7px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-damage{padding:2px 0;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-damage-hint{margin:2px 0 0;color:var(--srr-muted);font-size:6px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-check{display:flex;align-items:center;gap:3px;color:var(--srr-muted);font-size:7px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-rq-hint{color:var(--srr-muted);font-size:7px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-output{display:flex;min-width:0;flex-direction:column;gap:.3rem;padding:.5rem;border:1px solid var(--srr-line);border-radius:5px;background:var(--srr-paper);color:var(--srr-ink);font-size:9px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-output .srr-card{padding:.5rem;border:1px solid var(--srr-chat-card-border);border-left:3px solid var(--srr-chat-card-rail);border-radius:4px;background:var(--srr-chat-card-background);color:var(--srr-message-text);}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-card-head{display:flex;align-items:center;gap:5px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-card-head>i{color:var(--srr-accent);font-size:1rem;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-card-meta{color:var(--srr-muted);font-size:8px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-entries{display:grid;gap:3px;margin:.3rem 0 0;padding:0;list-style:none;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-entry{display:flex;align-items:center;gap:5px;min-height:25px;padding:3px 4px;border-left:3px solid var(--srr-pass);border-radius:3px;background:var(--srr-chat-row-background);color:var(--srr-chat-row-text);}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-entry img{width:18px;height:18px;flex:none;border-radius:50%;object-fit:cover;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-entry-name{min-width:0;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-entry-result{color:var(--srr-chat-row-text);font-weight:800;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-entry[data-perfil="executor"]{border-left-color:var(--srr-profile-executor);}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-entry[data-perfil="analista"]{border-left-color:var(--srr-profile-analyst);}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .srr-entry[data-perfil="vigilante"]{border-left-color:var(--srr-profile-vigilante);}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .pt-srr-op2-outcome{display:inline-flex;align-self:flex-start;padding:2px 5px;border:1px solid var(--srr-accent);border-radius:3px;color:var(--srr-accent);font-size:8px;font-weight:800;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .pt-srr-op2-outcome--success{border-color:var(--srr-pass);color:var(--srr-pass);}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .pt-srr-op2-outcome--critical{border-color:var(--srr-critical);color:var(--srr-critical);}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="requestRoll"] .pt-srr-op2-outcome--failure{border-color:var(--srr-fail);color:var(--srr-fail);}',
    /* Native OP2 sheet and OBS markup; keep the components in the preview flow, not at viewport fixed positions. */
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-ficha{display:grid;min-width:0;grid-template-columns:minmax(0,1.4fr) minmax(230px,.8fr);gap:.5rem;padding:.55rem;background:var(--op2-fundo);color:var(--op2-tinta);}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-ficha .window-content{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(220px,.8fr);gap:.45rem;padding:0;background:transparent;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-cabecalho{display:grid;grid-template-columns:58px minmax(0,1fr) minmax(0,1fr);grid-template-areas:"nome nome nome" "retrato identidade atributos" "recursos recursos recursos";gap:5px;padding:.45rem;background:var(--op2-ficha-painel);border:1px solid var(--op2-ficha-borda);}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-cabecalho__nome{grid-area:nome;width:100%;min-width:0;padding:2px 4px;border-bottom:2px solid var(--op2-vermelho);color:var(--op2-tinta);font-size:13px;font-weight:800;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-cabecalho__retrato{grid-area:retrato;display:block;width:58px;height:68px;overflow:hidden;border:1px solid var(--op2-linha-forte);background:var(--op2-fundo);}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-cabecalho__retrato img{width:100%;height:100%;object-fit:cover;object-position:center top;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-cabecalho__identidade{grid-area:identidade;display:flex;min-width:0;flex-direction:column;gap:3px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-tag--perfil{display:inline-flex;align-self:flex-start;padding:2px 5px;background:var(--op2-vermelho);color:#fff;font-size:8px;font-weight:800;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-ocupacao{width:100%;height:18px;padding:0 3px;border:1px solid var(--op2-linha);background:var(--op2-painel-alto);color:var(--op2-tinta);font-size:8px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-identidade__linha{display:flex;gap:7px;color:var(--op2-tinta-fraca);font-size:7px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-nivel{display:flex;gap:3px;align-items:center;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-nivel input{width:25px;height:17px;padding:0;border:1px solid var(--op2-linha);background:var(--op2-painel-alto);color:var(--op2-tinta);text-align:center;font-size:8px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-atributos{grid-area:atributos;display:flex;min-width:0;flex-direction:column;gap:2px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-atributo{display:flex;align-items:center;justify-content:space-between;gap:4px;padding:2px 4px;border:1px solid var(--op2-linha);background:var(--op2-painel-alto);font-size:8px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-atributo__nome{padding:0;border:0;background:transparent;color:var(--op2-tinta);font-size:8px;font-weight:800;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-atributo:has(>.op2-atributo__nome[data-chave="fisico"]){border-color:var(--op2-atributo-fisico);}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-atributo:has(>.op2-atributo__nome[data-chave="mente"]){border-color:var(--op2-atributo-mente);}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-atributo:has(>.op2-atributo__nome[data-chave="emocao"]){border-color:var(--op2-atributo-emocao);}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-recurso--pv .op2-recurso__valor{color:var(--op2-ficha-pv);}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-recurso--pd .op2-recurso__valor{color:var(--op2-ficha-pd);}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-controle-dado{position:relative;display:inline-flex;align-items:center;justify-content:center;min-width:25px;padding:1px 4px;border:1px solid var(--op2-linha-forte);background:var(--op2-painel);color:var(--op2-tinta);font-size:8px;font-weight:800;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-controle-dado__botao{display:flex;align-items:center;gap:3px;padding:0;border:0;background:transparent;color:var(--op2-tinta);font-size:8px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-controle-dado__menu{display:none;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-controle-dado__nativo{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-recursos{grid-area:recursos;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-recurso{display:grid;grid-template-columns:auto auto 1fr;align-items:center;gap:3px;color:var(--op2-tinta);font-size:7px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-recurso input[type=number]{width:24px;min-width:0;height:16px;padding:0;border:0;background:transparent;color:var(--op2-tinta);font-size:7px;font-weight:800;text-align:center;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-recurso__barra-sep{color:var(--op2-tinta-fraca);font-size:7px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-tracos{display:flex;flex-wrap:wrap;gap:1px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-traco{width:5px;height:8px;padding:0;border:1px solid var(--op2-linha-forte);border-radius:0;background:transparent;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-traco--cheio{border-color:var(--op2-vermelho);background:var(--op2-vermelho);}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-recurso__valor{font-weight:800;color:var(--op2-ficha-pv);}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-recurso--pd .op2-recurso__valor{color:var(--op2-ficha-pd);}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-tracos{display:flex;flex-wrap:wrap;gap:1px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-traco{width:4px;height:7px;border:1px solid var(--op2-linha-forte);background:transparent;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-traco--cheio{border-color:var(--op2-vermelho);background:var(--op2-vermelho);}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-dock-pericias{display:flex;min-width:0;flex-direction:column;gap:4px;padding:.45rem;border:1px solid var(--op2-linha);background:var(--op2-painel);}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-dock-pericias__topo{display:flex;align-items:center;justify-content:space-between;gap:4px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-tag--secao{color:var(--op2-vermelho);font-size:8px;font-weight:800;letter-spacing:.04em;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-lista-pericias{display:grid;gap:2px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-pericia{display:grid;grid-template-columns:minmax(0,1fr) auto auto auto;align-items:center;gap:3px;padding:2px 3px;border-bottom:1px solid var(--op2-linha);font-size:7px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-pericia__nome{padding:0;border:0;background:transparent;color:var(--op2-tinta);font-size:7px;text-align:left;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-pericia__atributo-icone,.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-pericia__atributo-nome{color:var(--op2-tinta-fraca);font-size:7px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-abas{display:flex;gap:3px;padding:3px 0;border-bottom:1px solid var(--op2-linha);}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-aba{padding:2px 5px;border:1px solid var(--op2-linha);background:var(--op2-painel-alto);color:var(--op2-tinta-fraca);font-size:7px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="sheet"] .op2-painel{margin-top:4px;padding:.4rem;border:1px solid var(--op2-linha);background:var(--op2-painel);color:var(--op2-tinta);font-size:8px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="transmission"] .op2-transmissao{position:relative!important;display:flex;align-items:flex-start;justify-content:center;gap:12px;min-width:0;margin:0!important;padding:.4rem;background:transparent;color:var(--op2-texto);transform:none!important;z-index:auto!important;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="transmission"] .op2-transmissao__colunas{display:flex;gap:10px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="transmission"] .op2-transmissao__cards{display:flex;flex-direction:column;margin:0;padding:0;list-style:none;gap:6px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="transmission"] .op2-transmissao__card{position:relative;display:grid;grid-template-columns:54px minmax(0,1fr);grid-template-rows:74px 35px;gap:3px 6px;width:225px;height:120px;flex:none;overflow:hidden;padding:5px;border:1px solid var(--op2-linha-forte);border-radius:3px;background:var(--op2-fundo);}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="transmission"] .op2-transmissao__retrato{display:block;width:54px;height:54px;overflow:hidden;border:1px solid var(--op2-linha-forte);}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="transmission"] .op2-transmissao__retrato img{width:100%;height:100%;object-fit:cover;object-position:center top;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="transmission"] .op2-transmissao__dados{display:grid;min-width:0;grid-template-rows:15px 12px 12px 12px 14px;row-gap:1px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="transmission"] .op2-transmissao__nome{overflow:hidden;color:var(--op2-transmissao-nome);font-size:10px;font-weight:800;text-overflow:ellipsis;white-space:nowrap;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="transmission"] .op2-transmissao__jogador{overflow:hidden;color:var(--op2-transmissao-jogador);font-size:7px;text-overflow:ellipsis;white-space:nowrap;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="transmission"] .op2-transmissao__recurso{display:grid;grid-template-columns:15px 1fr auto;align-items:center;gap:2px;font-size:7px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="transmission"] .op2-transmissao__rotulo{color:var(--op2-texto-fraco);font-weight:700;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="transmission"] .op2-transmissao__barra{height:5px;overflow:hidden;background:var(--op2-linha);}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="transmission"] .op2-transmissao__barra>span{display:block;height:100%;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="transmission"] .op2-transmissao__recurso--pv .op2-transmissao__barra>span{background:var(--op2-transmissao-pv);}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="transmission"] .op2-transmissao__recurso--pd .op2-transmissao__barra>span{background:var(--op2-transmissao-pd);}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="transmission"] .op2-transmissao__numero{color:var(--op2-texto);font-weight:800;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="transmission"] .op2-transmissao__estado{display:flex;overflow:hidden;gap:2px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="transmission"] .op2-transmissao__estado>span{padding:0 3px;border:1px solid var(--op2-linha-forte);color:var(--op2-texto-fraco);font-size:6px;white-space:nowrap;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="transmission"] .op2-transmissao__vaga{position:absolute;inset:auto 5px 5px;height:35px;pointer-events:none;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="transmission"] .op2-transmissao__rolagem{display:grid;height:100%;align-items:center;grid-template-columns:auto minmax(0,1fr) auto;grid-template-rows:1fr 1fr;grid-template-areas:"dados titulo total" "dados desfecho total";gap:2px 5px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="transmission"] .op2-transmissao__rolagem-dados{display:flex;grid-area:dados;gap:3px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="transmission"] .op2-transmissao__dado{display:flex;width:20px;flex:none;flex-direction:column;align-items:center;gap:1px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="transmission"] .op2-transmissao__dado .op2-dado{display:flex;width:20px;height:20px;align-items:center;justify-content:center;background:var(--op2-transmissao-dado);color:var(--op2-transmissao-dado-texto);font-size:8px;font-weight:800;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="transmission"] .op2-transmissao__dado--ra .op2-dado{background:var(--op2-transmissao-ra);color:var(--op2-transmissao-ra-texto);}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="transmission"] .op2-transmissao__dado--rb .op2-dado{background:var(--op2-transmissao-rb);color:var(--op2-transmissao-rb-texto);}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="transmission"] .op2-transmissao__dado--pavor .op2-dado{background:var(--op2-transmissao-pavor);color:var(--op2-transmissao-pavor-texto);}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="transmission"] .op2-transmissao__dado small{color:var(--op2-texto-fraco);font-size:5px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="transmission"] .op2-transmissao__total{grid-area:total;color:var(--op2-texto);font-size:19px;font-weight:800;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="transmission"] .op2-transmissao__rolagem-titulo{grid-area:titulo;color:var(--op2-texto-fraco);font-size:6px;}',
    '.pt-op2-palette-editor__preview-panel[data-palette-preview-panel="transmission"] .op2-transmissao__desfecho{grid-area:desfecho;color:var(--op2-sucesso);font-size:7px;font-weight:800;}',
    ".pt-op2-palette-editor__preview-toolbar{display:flex;align-items:center;justify-content:space-between;gap:.6rem;min-width:0;}",
    ".pt-op2-palette-editor__preview-toolbar>div{display:flex;min-width:0;flex-direction:column;gap:.12rem;}",
    ".pt-op2-palette-editor__preview-toolbar>div strong{font-size:.84rem;font-weight:800;}",
    ".pt-op2-palette-editor__preview-toolbar>div span{color:var(--color-text-secondary);font-size:.7rem;}",
    ".pt-op2-palette-editor__preview-panel{display:block;min-width:0;min-height:0;max-height:none;overflow:visible;}",
    ".pt-op2-palette-editor__preview-panel[hidden]{display:none!important;}",
    ".pt-op2-palette-editor__preview-chat-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.45rem;min-width:0;}",
    ".pt-op2-palette-editor__preview-message{display:flex;min-width:0;flex-direction:column;gap:.28rem;padding:.38rem;border:1px solid var(--pt-preview-message-border);border-left:3px solid var(--pt-preview-card-rail);border-radius:5px;background:var(--pt-preview-message-background);color:var(--pt-preview-message-text);}",
    ".pt-op2-palette-editor__preview-message-meta{display:flex;align-items:center;justify-content:space-between;gap:.5rem;font-size:.74rem;}",
    ".pt-op2-palette-editor__preview-message-meta span{color:var(--pt-preview-message-meta);font-size:.65rem;}",
    ".pt-op2-palette-editor__preview-card{display:flex;min-width:0;flex-direction:column;gap:.26rem;padding:.4rem;border:1px solid var(--pt-preview-card-border);border-radius:4px;background:var(--pt-preview-card-background);color:var(--pt-preview-message-text);}",
    ".pt-op2-palette-editor__preview-card-head{display:flex;align-items:center;justify-content:space-between;gap:.4rem;}",
    ".pt-op2-palette-editor__preview-card-head strong{padding:.12rem .42rem;border-radius:3px;background:var(--pt-preview-ribbon);color:var(--pt-preview-ribbon-text);font-size:.65rem;letter-spacing:.035em;}",
    ".pt-op2-palette-editor__preview-card-head>span{color:var(--pt-preview-message-meta);font-size:.65rem;}",
    ".pt-op2-palette-editor__preview-dice{display:flex;align-items:center;gap:.3rem;font-family:var(--op2-fonte-mono,monospace);}",
    ".pt-op2-palette-editor__preview-dice span{display:inline-flex;min-width:1.35rem;height:1.35rem;align-items:center;justify-content:center;border:1px solid var(--pt-preview-card-border);border-radius:3px;background:var(--pt-preview-row-background);color:var(--pt-preview-row-text);font-weight:800;}",
    ".pt-op2-palette-editor__preview-dice b{color:var(--pt-preview-message-text);font-size:.8rem;}",
    ".pt-op2-palette-editor__preview-outcome,.pt-op2-palette-editor__preview-outcomes{display:flex;flex-wrap:wrap;gap:.4rem;font-size:.68rem;font-weight:800;}",
    ".pt-op2-palette-editor__preview-outcome.is-success,.pt-op2-palette-editor__preview-outcomes .is-success{color:var(--pt-preview-success);}",
    ".pt-op2-palette-editor__preview-outcomes .is-critical{color:var(--pt-preview-critical);}",
    ".pt-op2-palette-editor__preview-outcomes .is-danger{color:var(--pt-preview-danger);}",
    ".pt-op2-palette-editor__preview-details{display:flex;flex-wrap:wrap;gap:.7rem;color:var(--pt-preview-message-meta);font-size:.65rem;}",
    ".pt-op2-palette-editor__preview-details b{color:var(--pt-preview-message-text);}",
    ".pt-op2-palette-editor__preview-entry{display:grid;grid-template-columns:1.2rem minmax(0,1fr) auto;align-items:center;gap:.25rem;padding:.2rem .32rem;border:1px solid var(--pt-preview-row-border);border-left:3px solid var(--pt-preview-card-rail);background:var(--pt-preview-row-background);color:var(--pt-preview-row-text);font-size:.65rem;}",
    ".pt-op2-palette-editor__preview-entry>b{font-size:.75rem;}",
    ".pt-op2-palette-editor__preview-entry>em{grid-column:2/4;color:var(--pt-preview-message-meta);font-size:.58rem;font-style:normal;}",
    ".pt-op2-palette-editor__preview-entry>span{display:inline-flex;width:1.05rem;height:1.05rem;align-items:center;justify-content:center;border-radius:50%;color:#fff;font-size:.55rem;font-weight:800;}",
    ".pt-op2-palette-editor__preview-entry .is-executor{background:var(--pt-preview-profile-executor);}",
    ".pt-op2-palette-editor__preview-entry .is-analyst{background:var(--pt-preview-profile-analyst);}",
    ".pt-op2-palette-editor__preview-entry .is-vigilante{background:var(--pt-preview-profile-vigilante);}",
    ".pt-op2-palette-editor__preview-actions{display:flex;flex-wrap:wrap;gap:.25rem;margin-top:.08rem;}",
    ".pt-op2-palette-editor__preview-actions button,.pt-op2-palette-editor__preview-window-actions button{padding:.16rem .35rem;border:1px solid var(--pt-preview-button-border);border-radius:3px;background:var(--pt-preview-button-background);color:var(--pt-preview-button-text);font-size:.61rem;}",
    ".pt-op2-palette-editor__preview-sheet,.pt-op2-palette-editor__preview-window,.pt-op2-palette-editor__preview-transmission{display:flex;flex-direction:column;gap:.38rem;min-width:0;padding:.5rem;border:1px solid var(--pt-preview-sheet-border);border-radius:5px;background:var(--pt-preview-sheet-panel);color:var(--pt-preview-sheet-text);}",
    ".pt-op2-palette-editor__preview-sheet-head,.pt-op2-palette-editor__preview-transmission-person{display:flex;align-items:center;gap:.5rem;padding:.35rem;background:var(--pt-preview-sheet-header);border-bottom:1px solid var(--pt-preview-sheet-border);}",
    ".pt-op2-palette-editor__preview-avatar{display:grid;width:2rem;height:2rem;flex:0 0 auto;place-items:center;border:1px solid var(--pt-preview-sheet-border);background:var(--pt-preview-sheet-field);color:var(--pt-preview-sheet-text);font-weight:800;}",
    ".pt-op2-palette-editor__preview-sheet-head>div:nth-child(2),.pt-op2-palette-editor__preview-transmission-person>div:nth-child(2){display:flex;min-width:0;flex:1;flex-direction:column;}",
    ".pt-op2-palette-editor__preview-sheet-head>div:nth-child(2) span,.pt-op2-palette-editor__preview-transmission-person span{color:var(--pt-preview-sheet-muted);font-size:.65rem;}",
    ".pt-op2-palette-editor__preview-profile{padding:.2rem .35rem;background:var(--pt-preview-ribbon);color:var(--pt-preview-ribbon-text);font-size:.6rem;font-weight:800;}",
    ".pt-op2-palette-editor__preview-attributes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.35rem;}",
    ".pt-op2-palette-editor__preview-attributes>div{display:flex;align-items:center;justify-content:space-between;gap:.25rem;padding:.32rem .4rem;border:1px solid var(--pt-preview-sheet-border);background:var(--pt-preview-sheet-field);font-size:.68rem;}",
    ".pt-op2-palette-editor__preview-attributes [data-attribute=fisico]{border-color:var(--pt-preview-attribute-physical);}",
    ".pt-op2-palette-editor__preview-attributes [data-attribute=mente]{border-color:var(--pt-preview-attribute-mind);}",
    ".pt-op2-palette-editor__preview-attributes [data-attribute=emocao]{border-color:var(--pt-preview-attribute-emotion);}",
    ".pt-op2-palette-editor__preview-roll-groups{display:flex;flex-wrap:wrap;gap:.35rem;}",
    ".pt-op2-palette-editor__preview-roll-groups span{padding:.25rem .5rem;border:1px solid currentColor;border-radius:4px;font-size:.7rem;font-weight:800;}",
    ".pt-op2-palette-editor__preview-roll-groups [data-roll-group=attribute]{color:var(--pt-preview-category-attribute);}",
    ".pt-op2-palette-editor__preview-roll-groups [data-roll-group=skill]{color:var(--pt-preview-category-skill);}",
    ".pt-op2-palette-editor__preview-roll-groups [data-roll-group=formula]{color:var(--pt-preview-category-formula);}",
    ".pt-op2-palette-editor__preview-profiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.45rem;}",
    ".pt-op2-palette-editor__preview-profile-card{display:flex;min-width:0;flex-direction:column;gap:.25rem;padding:.5rem;border:1px solid var(--pt-preview-sheet-border);border-left:4px solid var(--pt-preview-profile-executor);background:var(--pt-preview-sheet-panel);color:var(--pt-preview-sheet-text);}",
    ".pt-op2-palette-editor__preview-profile-card[data-profile=executor]{border-left-color:var(--pt-preview-profile-executor);}",
    ".pt-op2-palette-editor__preview-profile-card[data-profile=analyst]{border-left-color:var(--pt-preview-profile-analyst);}",
    ".pt-op2-palette-editor__preview-profile-card[data-profile=vigilante]{border-left-color:var(--pt-preview-profile-vigilante);}",
    ".pt-op2-palette-editor__preview-profile-card strong{font-size:.75rem;}",
    ".pt-op2-palette-editor__preview-profile-card span{color:var(--pt-preview-sheet-muted);font-size:.65rem;}",
    ".pt-op2-palette-editor__preview-profile-card b{display:inline-block;align-self:flex-start;padding:.18rem .38rem;border-radius:3px;color:#fff;font-size:.62rem;}",
    ".pt-op2-palette-editor__preview-profile-card[data-profile=executor] b{background:var(--pt-preview-profile-executor);}",
    ".pt-op2-palette-editor__preview-profile-card[data-profile=analyst] b{background:var(--pt-preview-profile-analyst);}",
    ".pt-op2-palette-editor__preview-profile-card[data-profile=vigilante] b{background:var(--pt-preview-profile-vigilante);}",
    ".pt-op2-palette-editor__preview-resources,.pt-op2-palette-editor__preview-transmission-bars{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.55rem;}",
    ".pt-op2-palette-editor__preview-resources>div,.pt-op2-palette-editor__preview-transmission-bars>div{display:flex;flex-direction:column;gap:.2rem;font-size:.65rem;}",
    ".pt-op2-palette-editor__preview-resources>div>span,.pt-op2-palette-editor__preview-transmission-bars>div>span{height:.45rem;overflow:hidden;border:1px solid var(--pt-preview-sheet-border);background:var(--pt-preview-sheet-field);}",
    ".pt-op2-palette-editor__preview-resources>div>span i,.pt-op2-palette-editor__preview-transmission-bars>div>span i{display:block;width:72%;height:100%;background:var(--pt-preview-sheet-pv);}",
    ".pt-op2-palette-editor__preview-resources>div:nth-child(2)>span i,.pt-op2-palette-editor__preview-transmission-bars>div:nth-child(2)>span i{width:58%;background:var(--pt-preview-sheet-pd);}",
    ".pt-op2-palette-editor__preview-sheet-foot{display:flex;flex-wrap:wrap;gap:.35rem;color:var(--pt-preview-sheet-muted);font-size:.58rem;letter-spacing:.04em;}",
    ".pt-op2-palette-editor__preview-window>header{display:flex;align-items:center;justify-content:space-between;padding:.35rem .5rem;background:var(--pt-preview-window-header);color:var(--pt-preview-text);}",
    ".pt-op2-palette-editor__preview-window-body{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.4rem;padding:.4rem;}",
    ".pt-op2-palette-editor__preview-window-body>label{display:flex;flex-direction:column;gap:.15rem;color:var(--pt-preview-muted);font-size:.65rem;}",
    ".pt-op2-palette-editor__preview-window-body>label>span{padding:.3rem;border:1px solid var(--pt-preview-border);background:var(--pt-preview-field);color:var(--pt-preview-text);}",
    ".pt-op2-palette-editor__preview-window-actions{grid-column:1/-1;display:flex;justify-content:flex-end;gap:.3rem;}",
    ".pt-op2-palette-editor__preview-transmission{background:transparent;border-color:var(--pt-preview-sheet-border);}",
    ".pt-op2-palette-editor__preview-transmission-person strong{color:var(--pt-preview-transmission-name);}",
    ".pt-op2-palette-editor__preview-transmission-bars label{display:flex;justify-content:space-between;color:var(--pt-preview-sheet-text);}",
    ".pt-op2-palette-editor__preview-transmission-bars>div:first-child>span i{background:var(--pt-preview-transmission-pv);}",
    ".pt-op2-palette-editor__preview-transmission-bars>div:nth-child(2)>span i{background:var(--pt-preview-transmission-pd);}",
    ".pt-op2-palette-editor__preview-transmission-dice{display:flex;flex-wrap:wrap;gap:.35rem;font-size:.65rem;}",
    ".pt-op2-palette-editor__preview-transmission-dice span{padding:.18rem .4rem;border:1px solid var(--pt-preview-sheet-border);background:var(--pt-preview-sheet-field);color:var(--pt-preview-sheet-text);}",
    "@media(max-width:900px){.pt-op2-palette-editor__header-grid{grid-template-columns:repeat(2,minmax(0,1fr));}.pt-op2-palette-editor__name-field{grid-column:1/-1;}.pt-op2-palette-editor__preview-chat-grid{grid-template-columns:1fr;}}",
    "@media(max-width:620px){.pt-op2-palette-editor__header-grid{grid-template-columns:minmax(0,1fr);}.pt-op2-palette-editor__name-field{grid-column:auto;}.pt-op2-palette-editor__actions{align-items:stretch;flex-direction:column;}.pt-op2-palette-editor__actions-right{justify-content:stretch;}.pt-op2-palette-editor__actions-right button{flex:1 1 auto;}.pt-op2-palette-editor__group-intro{align-items:flex-start;flex-direction:column;}.pt-op2-palette-editor__group-intro p{text-align:left;}.pt-op2-palette-editor__color{align-items:flex-start;flex-wrap:wrap;}.pt-op2-palette-editor__color-label{flex:1 1 100%;min-width:0;}.pt-op2-palette-editor__picker{margin-left:auto;}}",
    "@media(max-height:760px){.pt-op2-palette-editor-dialog .window-content.pt-op2-palette-editor-window>.dialog-content>.pt-op2-palette-editor{grid-template-rows:auto minmax(120px,1fr) minmax(120px,auto)!important;}.pt-op2-palette-editor__preview{max-height:175px;}.pt-op2-palette-editor__color{min-height:2.7rem;padding:.3rem .5rem;}.pt-op2-palette-editor__picker input[type=text]{width:76px;}}",
  ].join("\n");

  documentRef.head.append(style);
  return true;
}

export function registerOp2ColorPaletteSettings() {
  if (game.system?.id !== SYSTEM_ID) return false;
  game.settings.register(MODULE_ID, PRESETS_SETTING_KEY, {
    name: "Presets pessoais de cores do OP2",
    scope: "user",
    config: false,
    type: Object,
    default: {},
    onChange: () => {
      refreshPaletteSettingChoices();
      Hooks.callAll(PALETTE_CHANGED_HOOK);
    },
  });
  game.settings.register(MODULE_ID, PALETTE_SETTING_KEY, {
    name: "Paleta visual do sistema OP2",
    hint: "Preferência visual deste usuário. Moderna e Vigília usam os temas nativos completos do OP2, sem alterar o modo, as regras ou as perícias. Automático acompanha o modo do mundo.",
    scope: "user",
    config: true,
    type: String,
    default: "system",
    choices: getPaletteChoices(),
    onChange: (selection) => {
      refreshPaletteSettingChoices();
      Hooks.callAll(PALETTE_CHANGED_HOOK, selection);
    },
  });
  // Match the established Foundry submenu pattern used by the condition mapper:
  // every registerMenu has a backing, non-configurable setting with the same key.
  game.settings.register(MODULE_ID, "op2ColorPaletteEditor", {
    name: "Editor pessoal de paleta do OP2",
    scope: "user",
    config: false,
    type: Object,
    default: {},
  });
  game.settings.registerMenu(MODULE_ID, "op2ColorPaletteEditor", {
    name: "Personalizar a paleta visual do sistema",
    label: "Abrir editor de cores",
    hint: "Crie, edite e salve presets pessoais de cores para o Ordem Paranormal 2.",
    icon: "fa-solid fa-palette",
    type: createPaletteEditorApplication(),
    restricted: false,
  });
  installPaletteEditorStyles();
  Hooks.on?.(PALETTE_CHANGED_HOOK, () => applyOp2ColorPalette());
  Hooks.once?.("ready", () => {
    refreshPaletteSettingChoices();
    applyOp2ColorPalette();
  });
  return true;
}
