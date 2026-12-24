/**
 * Adaptive visual theme for Sephral's Roll Requests.
 *
 * The OP2 world mode is authoritative: Moderno uses the system's red/ink look,
 * while Vigília uses its charcoal, silver/bone, and editorial type treatment.
 * The body class is local to Paranormal Tweaks so this remains stable even if
 * the system's own UI marker is added later during startup.
 */

import {
  areFeatureDependenciesActive,
  FEATURE_CHANGED_HOOK,
  isFeatureSettingEnabled,
} from "./module-settings.mjs";
import {
  PALETTE_CHANGED_HOOK,
  getPaletteSelection,
  resolvePaletteSelection,
} from "./op2-color-palettes.mjs";

export const SYSTEM_ID = "ordem-paranormal-2e";
export const ROLL_REQUESTS_ID = "sephrals-roll-requests";
export const THEME_FEATURE_ID = "sephralsRollRequestsTheme";
export const THEME_STYLE_ID = "paranormal-tweaks-sephrals-roll-requests-theme";
export const MODE_CLASSES = Object.freeze([
  "pt-srr-op2-mode-moderno",
  "pt-srr-op2-mode-vigilia",
]);

export const SEPHRALS_ROLL_REQUESTS_THEME_CSS = String.raw`
/* Paranormal Tweaks — adaptive Ordem Paranormal 2 theme for Sephral's Roll Requests.
   These selectors only target Roll Requests cards and application windows. */

body.pt-srr-op2-mode-moderno .srr-card,
body.pt-srr-op2-mode-moderno .srr-app .srr-body {
  --srr-paper: #0d0908;
  --srr-card: rgb(242 237 230 / 0.045);
  --srr-ink: #f2ede6;
  --srr-muted: #8a7f79;
  --srr-line: rgb(242 237 230 / 0.12);
  --srr-soft: rgb(242 237 230 / 0.065);
  --srr-field: #16100e;
  --srr-accent: #c8321e;
  --srr-accent-soft: rgb(200 50 30 / 0.18);
  --srr-on-accent: #fff;
  --srr-pass: #6f9a4e;
  --srr-fail: #e0472f;
  --srr-radius: 3px;
  --srr-tint-str: #e0472f;
  --srr-tint-dex: #6ba6ec;
  --srr-tint-con: #86b943;
  --srr-tint-int: #6ba6ec;
  --srr-tint-wis: #6ba6ec;
  --srr-tint-cha: #86b943;
  font-family: "OP2 Corpo", Georgia, serif;
}

body.pt-srr-op2-mode-moderno .srr-card {
  border: 1px solid var(--srr-line);
  border-left: 3px solid var(--srr-accent);
  box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.32);
}

body.pt-srr-op2-mode-moderno .srr-card-head > i,
body.pt-srr-op2-mode-moderno .srr-rollgroup h3 > i {
  color: var(--srr-accent);
}

body.pt-srr-op2-mode-moderno .srr-card-head strong,
body.pt-srr-op2-mode-moderno .srr-app h3 {
  font-family: "OP2 Display", "Oswald", "Arial Narrow", sans-serif;
  letter-spacing: 0.035em;
  text-transform: uppercase;
}

body.pt-srr-op2-mode-moderno .srr-app .srr-rollgroup:nth-child(2) h3 > i {
  color: #6ba6ec;
}

body.pt-srr-op2-mode-moderno .srr-app .srr-rollgroup:nth-child(3) h3 > i {
  color: #86b943;
}

body.pt-srr-op2-mode-moderno .srr-app .srr-rollbtn.is-on,
body.pt-srr-op2-mode-moderno .srr-app .srr-primary,
body.pt-srr-op2-mode-moderno .srr-card .srr-roll {
  color: var(--srr-on-accent);
  background: var(--srr-accent);
  border-color: var(--srr-accent);
}

body.pt-srr-op2-mode-moderno .srr-app .srr-rollbtn.is-on::after {
  color: var(--srr-accent);
  border-color: var(--srr-accent);
}

body.pt-srr-op2-mode-moderno .srr-app .srr-tile.is-checked,
body.pt-srr-op2-mode-moderno .srr-app .srr-dc-chips button.is-on {
  border-color: var(--srr-accent);
  background: var(--srr-accent-soft);
}

body.pt-srr-op2-mode-moderno .srr-app .srr-tabs {
  background: rgb(242 237 230 / 0.075);
}

body.pt-srr-op2-mode-moderno .srr-app .srr-tabs button.is-on {
  color: var(--srr-accent);
  box-shadow: inset 0 0 0 1px var(--srr-accent);
}

body.pt-srr-op2-mode-vigilia .srr-card,
body.pt-srr-op2-mode-moderno .srr-app .srr-rq {
  --srr-line-strong: rgb(242 237 230 / 0.26);
}

body.pt-srr-op2-mode-vigilia .srr-app .srr-rq {
  --srr-line-strong: rgb(212 208 195 / 0.3);
}

body.pt-srr-op2-mode-vigilia .srr-app .srr-body {
  --srr-paper: #0e1315;
  --srr-card: rgb(238 240 236 / 0.045);
  --srr-ink: #eef0ec;
  --srr-muted: #8b9594;
  --srr-line: rgb(212 208 195 / 0.14);
  --srr-soft: rgb(212 208 195 / 0.065);
  --srr-field: #141b1d;
  --srr-accent: #a6a395;
  --srr-accent-soft: rgb(166 163 149 / 0.18);
  --srr-on-accent: #0e1315;
  --srr-pass: #8ca875;
  --srr-fail: #d47a6d;
  --srr-radius: 3px;
  --srr-tint-str: #d4d0c3;
  --srr-tint-dex: #a6a395;
  --srr-tint-con: #a6a395;
  --srr-tint-int: #a6a395;
  --srr-tint-wis: #a6a395;
  --srr-tint-cha: #a6a395;
  font-family: "OP2 Vigilia Corpo", "Barlow", "Helvetica Neue", sans-serif;
}

body.pt-srr-op2-mode-vigilia .srr-card {
  border: 1px solid rgb(212 208 195 / 0.2);
  border-left: 3px double var(--srr-accent);
  box-shadow:
    inset 0 0 0 1px rgb(212 208 195 / 0.09),
    0 0 0 1px rgb(0 0 0 / 0.2);
  background-image:
    radial-gradient(ellipse 60% 40% at 20% 15%, rgb(140 175 175 / 0.045), transparent 70%),
    radial-gradient(ellipse 50% 45% at 85% 70%, rgb(140 175 175 / 0.04), transparent 70%);
}

body.pt-srr-op2-mode-vigilia .srr-card-head > i,
body.pt-srr-op2-mode-vigilia .srr-rollgroup h3 > i,
body.pt-srr-op2-mode-vigilia .srr-chip.is-preset > button:first-child > i {
  color: var(--srr-accent);
}

body.pt-srr-op2-mode-vigilia .srr-card-head strong,
body.pt-srr-op2-mode-vigilia .srr-app h3 {
  font-family: "OP2 Vigilia Titulo", "IM Fell English SC", Georgia, serif;
  font-weight: 400;
  letter-spacing: 0.015em;
  text-transform: none;
}

body.pt-srr-op2-mode-vigilia .srr-app .srr-rollgroup h3 {
  min-height: 27px;
  padding: 0 6px;
  border-block: 1px solid rgb(212 208 195 / 0.22);
  background: linear-gradient(90deg, rgb(166 163 149 / 0.11), transparent);
  color: #d4d0c3;
  font-family: "OP2 Vigilia Corpo", "Barlow", sans-serif;
  letter-spacing: 0.045em;
}

body.pt-srr-op2-mode-vigilia .srr-app .srr-rollbtn.is-on,
body.pt-srr-op2-mode-vigilia .srr-app .srr-primary,
body.pt-srr-op2-mode-vigilia .srr-card .srr-roll {
  color: var(--srr-on-accent);
  background: var(--srr-accent);
  border-color: var(--srr-accent);
}

body.pt-srr-op2-mode-vigilia .srr-app .srr-rollbtn.is-on::after {
  color: var(--srr-accent);
  border-color: var(--srr-accent);
}

body.pt-srr-op2-mode-vigilia .srr-app .srr-tile.is-checked,
body.pt-srr-op2-mode-vigilia .srr-app .srr-dc-chips button.is-on {
  border-color: var(--srr-accent);
  background: var(--srr-accent-soft);
}

body.pt-srr-op2-mode-vigilia .srr-app .srr-tabs {
  background: rgb(212 208 195 / 0.09);
  border: 1px double rgb(212 208 195 / 0.18);
}

body.pt-srr-op2-mode-vigilia .srr-app .srr-tabs button.is-on {
  color: var(--srr-accent);
  box-shadow: inset 0 0 0 1px var(--srr-accent);
}

body.pt-srr-op2-mode-vigilia .srr-app .srr-rq-top,
body.pt-srr-op2-mode-vigilia .srr-app .srr-rq-foot {
  border-color: rgb(212 208 195 / 0.2);
}

/* Request window = OP2 Investigation panel palette.
   Moderno: ink -> panel -> raised panel. Vigília: charcoal-green -> silver surfaces.
   The category icon tints for attribute/skill/formula are intentionally left alone
   in Moderno (the blue/green/red group identity remains the existing one). */
body.pt-srr-op2-mode-moderno .srr-app .srr-body {
  --srr-paper: #0d0908;
  --srr-card: #16100e;
  --srr-field: #1e1614;
  --srr-window-header: #1e1614;
  --srr-ink: #f2ede6;
  --srr-muted: #8a7f79;
  --srr-line: rgb(242 237 230 / 0.12);
  --srr-soft: rgb(242 237 230 / 0.065);
  --srr-accent: #c8321e;
  --srr-accent-soft: rgb(200 50 30 / 0.18);
  --srr-on-accent: #fff;
  --srr-pass: #6f9a4e;
  --srr-fail: #e0472f;
  --srr-radius: 3px;
}

body.pt-srr-op2-mode-vigilia .srr-app .srr-body {
  --srr-paper: #0e1315;
  --srr-card: #141b1d;
  --srr-field: #1c2427;
  --srr-window-header: #1c2427;
  --srr-ink: #eef0ec;
  --srr-muted: #8b9594;
  --srr-line: rgb(212 208 195 / 0.14);
  --srr-soft: rgb(212 208 195 / 0.065);
  --srr-accent: #a6a395;
  --srr-accent-soft: rgb(166 163 149 / 0.18);
  --srr-on-accent: #0e1315;
  --srr-pass: #8ca875;
  --srr-fail: #d47a6d;
  --srr-radius: 3px;
}

body.pt-srr-op2-mode-moderno .srr-app .window-content {
  background: #0d0908;
}

body.pt-srr-op2-mode-moderno .srr-app .window-header {
  background: #1e1614;
  border-bottom: 1px solid rgb(242 237 230 / 0.22);
  color: #f2ede6;
}

body.pt-srr-op2-mode-moderno .srr-app .window-header .window-title,
body.pt-srr-op2-mode-moderno .srr-app .window-header .header-control {
  color: #f2ede6;
}

body.pt-srr-op2-mode-vigilia .srr-app .window-content {
  background: #0e1315;
}

body.pt-srr-op2-mode-vigilia .srr-app .window-header {
  background: #1c2427;
  border-bottom: 1px solid rgb(212 208 195 / 0.22);
  color: #eef0ec;
}

body.pt-srr-op2-mode-vigilia .srr-app .window-header .window-title,
body.pt-srr-op2-mode-vigilia .srr-app .window-header .header-control {
  color: #eef0ec;
}

:root[data-theme="light"] body.pt-srr-op2-mode-moderno .srr-app .srr-body,
body.pt-srr-op2-mode-moderno .srr-app.theme-light .srr-body {
  --srr-paper: #ece7df;
  --srr-card: #f4f0e9;
  --srr-field: #fbf8f3;
  --srr-window-header: #fbf8f3;
  --srr-ink: #1a1512;
  --srr-muted: #6b615a;
  --srr-line: rgb(26 21 18 / 0.14);
  --srr-soft: rgb(26 21 18 / 0.055);
  --srr-accent: #a8281a;
  --srr-accent-soft: rgb(168 40 26 / 0.12);
  --srr-on-accent: #fff;
  --srr-pass: #4f7a30;
  --srr-fail: #a8281a;
}

:root[data-theme="light"] body.pt-srr-op2-mode-moderno .srr-app .window-content,
:root[data-theme="light"] body.pt-srr-op2-mode-moderno .srr-app .window-header {
  background: #ece7df;
  color: #1a1512;
}

:root[data-theme="light"] body.pt-srr-op2-mode-moderno .srr-app .window-header {
  background: #fbf8f3;
  border-color: rgb(26 21 18 / 0.14);
}

:root[data-theme="light"] body.pt-srr-op2-mode-moderno .srr-app .srr-rq {
  --srr-line-strong: rgb(26 21 18 / 0.26);
}

:root[data-theme="light"] body.pt-srr-op2-mode-vigilia .srr-app .srr-rq {
  --srr-line-strong: rgb(27 35 40 / 0.28);
}

:root[data-theme="light"] body.pt-srr-op2-mode-vigilia .srr-app .srr-body {
  --srr-paper: #dde4e8;
  --srr-card: #e7ecef;
  --srr-field: #f2f5f7;
  --srr-window-header: #f2f5f7;
  --srr-ink: #1b2328;
  --srr-muted: #56636b;
  --srr-line: rgb(27 35 40 / 0.14);
  --srr-soft: rgb(27 35 40 / 0.055);
  --srr-accent: #2f5866;
  --srr-accent-soft: rgb(47 88 102 / 0.14);
  --srr-on-accent: #fff;
  --srr-pass: #4f7a30;
  --srr-fail: #a8281a;
}

:root[data-theme="light"] body.pt-srr-op2-mode-vigilia .srr-app .window-content,
:root[data-theme="light"] body.pt-srr-op2-mode-vigilia .srr-app .window-header {
  background: #dde4e8;
  color: #1b2328;
}

:root[data-theme="light"] body.pt-srr-op2-mode-vigilia .srr-app .window-header {
  background: #f2f5f7;
  border-color: rgb(27 35 40 / 0.14);
}

:root[data-theme="light"] body.pt-srr-op2-mode-moderno .srr-app .window-header .window-title,
:root[data-theme="light"] body.pt-srr-op2-mode-moderno .srr-app .window-header .header-control {
  color: #1a1512;
}

:root[data-theme="light"] body.pt-srr-op2-mode-vigilia .srr-app .window-header .window-title,
:root[data-theme="light"] body.pt-srr-op2-mode-vigilia .srr-app .window-header .header-control {
  color: #1b2328;
}

/* Let the OP2 system paint the outer chat envelope.
   Its native chat hook adds .op2 to <li.chat-message> when it contains .op2-card.
   SRR uses .srr-card, so decorateSephralsRollRequestsCard adds the same .op2 marker.
   Reuse the exact OP2 surfaces/text tokens on the inner SRR card too. */
.chat-message.op2.srr-message .srr-card {
  --srr-paper: var(--op2-superficie);
  --srr-card: var(--op2-superficie);
  --srr-ink: var(--op2-texto);
  --srr-muted: var(--op2-texto-fraco);
  --srr-line: var(--op2-linha);
  --srr-soft: color-mix(in srgb, var(--op2-texto) 6%, transparent);
  --srr-field: var(--op2-superficie-alta);
  --srr-accent: var(--op2-acento);
  --srr-accent-soft: color-mix(in srgb, var(--op2-acento) 18%, transparent);
  --srr-on-accent: var(--op2-sobre-acento);
  --srr-pass: var(--op2-sucesso);
  --srr-fail: var(--op2-perigo, var(--op2-vermelho));
  --srr-radius: var(--op2-raio);
}

/* The SRR heading uses the same title-label shape as native OP2 .op2-tag.
   Keep this unlayered and narrowly scoped: Foundry/system CSS layers otherwise
   can win against the layered OP2 tag rules. */
body.pt-srr-op2-mode-moderno .chat-message.srr-message .srr-card-head strong {
  display: inline-block;
  width: fit-content;
  padding: 0.15em 0.55em 0.2em;
  background: #c8321e;
  color: #fff !important;
  font-family: "OP2 Display", "Oswald", "Arial Narrow", sans-serif;
  font-weight: 700;
  font-size: 0.72rem;
  letter-spacing: 0.06em;
  line-height: 1.25;
  text-transform: uppercase;
  clip-path: polygon(0 6%, 100% 0, 99% 88%, 1% 100%);
}

body.pt-srr-op2-mode-vigilia .chat-message.srr-message .srr-card-head strong {
  display: inline-block;
  width: fit-content;
  padding: 0.15em 1.5em 0.2em;
  background:
    linear-gradient(to right, transparent 0 0.9em, #5f5e57 1.6em calc(100% - 1.6em), transparent calc(100% - 0.9em)),
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 28 14' width='28' height='14'%3E%3Cdefs%3E%3CclipPath id='c'%3E%3Crect x='17' y='0' width='8' height='14'/%3E%3C/clipPath%3E%3Cg id='b' fill='none' stroke-linecap='round'%3E%3Cpath d='M0 10C7 10 7 4 14 4S21 10 28 10' stroke='%231a1c1b' stroke-width='3.4'/%3E%3Cpath d='M0 10C7 10 7 4 14 4S21 10 28 10' stroke='%23aaa699' stroke-width='1.6'/%3E%3C/g%3E%3C/defs%3E%3Cuse href='%23b'/%3E%3Cg fill='none' stroke-linecap='round'%3E%3Cpath d='M0 4C7 4 7 10 14 10S21 4 28 4' stroke='%231a1c1b' stroke-width='3.4'/%3E%3Cpath d='M0 4C7 4 7 10 14 10S21 4 28 4' stroke='%23aaa699' stroke-width='1.6'/%3E%3C/g%3E%3Cuse href='%23b' clip-path='url(%23c)'/%3E%3C/svg%3E") repeat-x center / auto 78%,
    #5f5e57;
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.28), inset 0 -1px 0 rgb(0 0 0 / 0.45);
  color: #fff !important;
  font-family: "OP2 Vigilia Corpo", "Barlow", "Arial Narrow", sans-serif;
  font-weight: 800;
  font-size: 0.72rem;
  letter-spacing: 0.04em;
  line-height: 1.25;
  text-transform: uppercase;
  text-shadow: 0 0 2px #000, 0 0 3px #000, 0 1px 0 #000;
  clip-path: polygon(0 12%, 3% 0, 50% 4%, 97% 0, 100% 18%, 98.5% 50%, 100% 84%, 96% 100%, 50% 95%, 4% 100%, 0 86%, 1.5% 50%);
}

/* In Vigília's light palette, the native OP2 label uses the petroleum-blue
   --op2-faixa token (#4c6874), not the dark-mode charcoal (#5f5e57). */
:root[data-theme="light"] body.pt-srr-op2-mode-vigilia .chat-message.srr-message .srr-card-head strong,
body.pt-srr-op2-mode-vigilia .theme-light .chat-message.srr-message .srr-card-head strong,
.theme-light body.pt-srr-op2-mode-vigilia .chat-message.srr-message .srr-card-head strong {
  background:
    linear-gradient(to right, transparent 0 0.9em, #4c6874 1.6em calc(100% - 1.6em), transparent calc(100% - 0.9em)),
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 28 14' width='28' height='14'%3E%3Cdefs%3E%3CclipPath id='c'%3E%3Crect x='17' y='0' width='8' height='14'/%3E%3C/clipPath%3E%3Cg id='b' fill='none' stroke-linecap='round'%3E%3Cpath d='M0 10C7 10 7 4 14 4S21 10 28 10' stroke='%231a1c1b' stroke-width='3.4'/%3E%3Cpath d='M0 10C7 10 7 4 14 4S21 10 28 10' stroke='%23aaa699' stroke-width='1.6'/%3E%3C/g%3E%3C/defs%3E%3Cuse href='%23b'/%3E%3Cg fill='none' stroke-linecap='round'%3E%3Cpath d='M0 4C7 4 7 10 14 10S21 4 28 4' stroke='%231a1c1b' stroke-width='3.4'/%3E%3Cpath d='M0 4C7 4 7 10 14 10S21 4 28 4' stroke='%23aaa699' stroke-width='1.6'/%3E%3C/g%3E%3Cuse href='%23b' clip-path='url(%23c)'/%3E%3C/svg%3E") repeat-x center / auto 78%,
    #4c6874;
}

/* Profile-specific colors belong to Moderno only. Use the official OP2
   profile tokens so Analista stays blue and Vigilante green. */
body.pt-srr-op2-mode-moderno .srr-entry[data-perfil="executor"],
body.pt-srr-op2-mode-moderno .srr-tile[data-perfil="executor"] {
  --pt-srr-profile-fill: var(--op2-perfil-executor);
  --pt-srr-profile-line: var(--op2-perfil-executor-claro);
}
body.pt-srr-op2-mode-moderno .srr-entry[data-perfil="analista"],
body.pt-srr-op2-mode-moderno .srr-tile[data-perfil="analista"] {
  --pt-srr-profile-fill: var(--op2-perfil-analista);
  --pt-srr-profile-line: var(--op2-perfil-analista-claro);
}
body.pt-srr-op2-mode-moderno .srr-entry[data-perfil="vigilante"],
body.pt-srr-op2-mode-moderno .srr-tile[data-perfil="vigilante"] {
  --pt-srr-profile-fill: var(--op2-perfil-vigilante);
  --pt-srr-profile-line: var(--op2-perfil-vigilante-claro);
}

body.pt-srr-op2-mode-moderno .srr-card .srr-entry[data-perfil] {
  border-left-color: var(--pt-srr-profile-line);
}

body.pt-srr-op2-mode-moderno .srr-card .srr-entry[data-perfil] .srr-roll {
  color: #fff;
  background: var(--pt-srr-profile-fill);
  border-color: var(--pt-srr-profile-fill);
}

body.pt-srr-op2-mode-moderno .srr-card .srr-entry[data-perfil] .srr-roll:hover,
body.pt-srr-op2-mode-moderno .srr-card .srr-entry[data-perfil] .srr-roll:focus-visible {
  background: var(--pt-srr-profile-fill);
  border-color: var(--pt-srr-profile-line);
  color: #fff;
  filter: brightness(1.08);
}

body.pt-srr-op2-mode-moderno .srr-card .srr-entry[data-perfil] .srr-fail,
body.pt-srr-op2-mode-moderno .srr-card .srr-entry[data-perfil] .pt-srr-op2-outcome--disaster {
  color: var(--pt-srr-profile-line);
}

body.pt-srr-op2-mode-moderno .srr-app .srr-tile[data-perfil] {
  border-left: 3px solid var(--pt-srr-profile-line);
  padding-left: 5px;
}

/* A row in Vigília never inherits the SRR green success / red failure rail.
   The beta uses one neutral silver rail for every character and result state. */
body.pt-srr-op2-mode-vigilia .srr-card .srr-entry,
body.pt-srr-op2-mode-vigilia .srr-card .srr-entry.is-success,
body.pt-srr-op2-mode-vigilia .srr-card .srr-entry.is-failure,
body.pt-srr-op2-mode-vigilia .srr-card .srr-entry.is-rolled {
  border-left-color: var(--op2-linha-forte);
}

/* Reassert the native OP2 button contract in the chat envelope.
   Unlayered Foundry/SRR button rules can otherwise paint a filled hover state over
   the system's @layer button styles. Cover both native OP2 cards and SRR actions. */
.chat-message.op2 button.op2-botao,
.chat-message.op2.srr-message .srr-card button.pt-srr-op2-ghost-button {
  padding: 0.35em 0.8em;
  border: 1px solid var(--op2-linha-forte);
  border-radius: var(--op2-raio);
  background: var(--op2-superficie-alta);
  color: var(--op2-texto);
  box-shadow: none;
  filter: none;
  font-family: var(--op2-fonte-display);
  font-size: 0.85rem;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  transform: none;
}

.chat-message.op2 button.op2-botao.op2-botao--pequeno,
.chat-message.op2.srr-message .srr-card button.pt-srr-op2-ghost-button {
  padding: 0.25em 0.6em;
  font-size: 0.75rem;
}

.chat-message.op2 button.op2-botao:hover:not(:disabled),
.chat-message.op2.srr-message .srr-card button.pt-srr-op2-ghost-button:hover:not(:disabled),
.chat-message.op2 button.op2-botao:focus-visible,
.chat-message.op2.srr-message .srr-card button.pt-srr-op2-ghost-button:focus-visible {
  border-color: var(--op2-vermelho);
  background: var(--op2-superficie-alta);
  color: var(--op2-vermelho-claro);
  box-shadow: none;
  filter: none;
  transform: none;
}

.chat-message.op2 button.op2-botao:active:not(:disabled),
.chat-message.op2.srr-message .srr-card button.pt-srr-op2-ghost-button:active:not(:disabled) {
  border-color: var(--op2-vermelho);
  background: var(--op2-superficie-alta);
  color: var(--op2-vermelho-claro);
  box-shadow: none;
  filter: none;
  transform: none;
}

.chat-message.op2 button.op2-botao:focus-visible,
.chat-message.op2.srr-message .srr-card button.pt-srr-op2-ghost-button:focus-visible {
  outline: 2px solid var(--op2-vermelho-claro);
  outline-offset: 2px;
}

.chat-message.op2 button.op2-botao:disabled,
.chat-message.op2.srr-message .srr-card button.pt-srr-op2-ghost-button:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}

/* Match the left rail of the native OP2 .op2-card exactly. */
.chat-message.op2.srr-message .srr-card {
  border: 1px solid var(--op2-linha);
  border-left: 3px solid var(--op2-linha-forte);
  border-radius: var(--op2-raio);
}

/* OP2 result details: RA/RB stay visible with the total; exceptional outcomes
   are distinct from ordinary success/failure, whose visibility follows the DT rule. */
/* Match the native .op2-card__leituras hierarchy and contrast exactly:
   muted display labels, readable mono values, with mode-aware OP2 tokens. */
.srr-card .pt-srr-op2-result-details {
  display: flex;
  flex: 0 1 calc(100% - 2.2rem);
  flex-wrap: nowrap;
  align-items: center;
  gap: 0.12rem 0.42rem;
  width: calc(100% - 2.2rem);
  max-width: calc(100% - 2.2rem);
  min-width: 0;
  margin: 0.08rem 0 0 2.2rem;
  padding: 0;
  white-space: nowrap;
}

.srr-card .pt-srr-op2-result-details > div {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: baseline;
  gap: 0.14rem;
  white-space: nowrap;
}

.srr-card .pt-srr-op2-result-details dt {
  margin: 0;
  color: var(--op2-texto-fraco);
  font-family: var(--op2-fonte-display);
  font-size: 0.59rem;
  letter-spacing: 0.055em;
}

.srr-card .pt-srr-op2-result-details dd {
  margin: 0;
  color: var(--op2-texto);
  font-family: var(--op2-fonte-mono);
  font-size: 0.74rem;
}

/* Compact outlined verdicts stay on the same line as RA/RB. */
.srr-card .pt-srr-op2-outcome {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  min-height: 1.18rem;
  padding: 0.015rem 0.26rem;
  border: 1px solid currentColor;
  border-radius: 2px;
  background: transparent;
  color: var(--srr-accent);
  font-family: var(--op2-fonte-display, inherit);
  font-size: 0.63rem;
  font-weight: 700;
  letter-spacing: 0.025em;
  line-height: 1.05;
  text-align: center;
  text-transform: uppercase;
  white-space: nowrap;
  gap: 0.17rem;
}

.srr-card .pt-srr-op2-outcome > i {
  flex: 0 0 auto;
  color: currentColor;
  font-size: 0.82em;
}

/* Moderno follows the character profile accent used by its Roll button/row. */
body.pt-srr-op2-mode-moderno .srr-card .srr-entry[data-perfil] .pt-srr-op2-outcome {
  border-color: var(--pt-srr-profile-line);
  background: transparent;
  color: var(--pt-srr-profile-line);
}

/* Vigília uses the exact accent exposed to the Roll button. */
body.pt-srr-op2-mode-vigilia .srr-card .pt-srr-op2-outcome {
  border-color: var(--srr-accent);
  background: transparent;
  color: var(--srr-accent);
}

/* Keep both the request window AND chat cards coherent with OP2's light mode.
   The chat log may carry .theme-light itself instead of putting data-theme on :root. */
:root[data-theme="light"] body.pt-srr-op2-mode-vigilia .srr-card,
:root[data-theme="light"] body.pt-srr-op2-mode-vigilia .srr-app .srr-body,
body.pt-srr-op2-mode-vigilia .theme-light .srr-card,
body.pt-srr-op2-mode-vigilia .theme-light .srr-app .srr-body,
.theme-light body.pt-srr-op2-mode-vigilia .srr-card,
.theme-light body.pt-srr-op2-mode-vigilia .srr-app .srr-body {
  --srr-paper: #e7ecef;
  --srr-card: #f2f5f7;
  --srr-ink: #1b2328;
  --srr-muted: #56636b;
  --srr-line: rgb(27 35 40 / 0.14);
  --srr-soft: rgb(27 35 40 / 0.055);
  --srr-field: #f2f5f7;
  --srr-accent: #2f5866;
  --srr-accent-soft: rgb(47 88 102 / 0.14);
  --srr-on-accent: #fff;
  --srr-pass: #4f7a30;
  --srr-fail: #a8281a;
  background-image: none;
}

:root[data-theme="light"] body.pt-srr-op2-mode-vigilia .srr-card {
  border-color: rgb(27 35 40 / 0.14);
  border-left-color: #2f5866;
  box-shadow: inset 0 0 0 1px rgb(27 35 40 / 0.035);
}

`;

export const OP2_PROFILE_IDS = new Set(["executor", "analista", "vigilante"]);

/**
 * Resolve actor/token UUIDs synchronously for render hooks. Some Foundry builds
 * expose fromUuidSync globally; others expose it through foundry.utils. Use the
 * world collections as a final fallback so a missing global never turns every
 * profile into the SRR's semantic success green.
 */
export function resolveProfileDocument(uuid, {
  gameRef = globalThis.game,
  fromUuidSync = globalThis.fromUuidSync ?? globalThis.foundry?.utils?.fromUuidSync,
} = {}) {
  if (!uuid) return null;
  try {
    if (typeof fromUuidSync === "function") {
      const document = fromUuidSync(uuid);
      if (document) return document;
    }
  } catch {
    // Continue through the world collections below.
  }

  const parts = String(uuid).split(".");
  if (parts[0] === "Actor" && parts[1]) {
    return gameRef?.actors?.get?.(parts[1]) ?? null;
  }
  if (parts[0] === "Scene" && parts[1] && parts[2] === "Token" && parts[3]) {
    return gameRef?.scenes?.get?.(parts[1])?.tokens?.get?.(parts[3]) ?? null;
  }
  return null;
}

function actorFromProfileDocument(document) {
  return document?.documentName === "Token" || document?.documentName === "TokenDocument"
    ? document.actor
    : (document?.actor ?? document);
}

function normalizedProfileId(actor) {
  const raw = actor?.system?.perfil?.value
    ?? actor?.system?.perfil
    ?? actor?._source?.system?.perfil;
  return typeof raw === "string" ? raw.trim().toLowerCase() : "";
}

function setProfile(element, actor) {
  const profile = normalizedProfileId(actor);
  if (!OP2_PROFILE_IDS.has(profile)) {
    if (element?.dataset) delete element.dataset.perfil;
    return false;
  }
  element.dataset.perfil = profile;
  return true;
}

function clearProfile(element) {
  if (element?.dataset) delete element.dataset.perfil;
}

/**
 * Apply a character's profile to the corresponding Roll Requests result row.
 * Moderno gets the profile colors. Vigília deliberately removes the profile
 * marker entirely and uses its single silver beta palette for every character.
 */
export function decorateSephralsRollRequestsProfiles(message, html, {
  resolveUuid = resolveProfileDocument,
  gameRef = globalThis.game,
  documentRef = globalThis.document,
} = {}) {
  const element = html?.jquery ? html[0] : html;
  const chatMessage = element?.classList?.contains?.("chat-message")
    ? element
    : element?.closest?.(".chat-message");
  if (!chatMessage?.classList?.contains?.("srr-message")) return 0;

  const rows = chatMessage.querySelectorAll?.(".srr-entry[data-entry-id]") ?? [];
  if (resolveOp2Mode(gameRef, documentRef) === "vigilia") {
    for (const row of rows) clearProfile(row);
    return 0;
  }

  const request = message?.flags?.[ROLL_REQUESTS_ID]?.request;
  if (!Array.isArray(request?.entries)) return 0;
  const entries = new Map(request.entries.map(entry => [entry.id, entry]));
  let decorated = 0;

  for (const row of rows) {
    const entry = entries.get(row.dataset.entryId);
    if (!entry) continue;
    const token = entry.tokenUuid ? resolveUuid(entry.tokenUuid, {gameRef}) : null;
    const actorDocument = token?.actor ? token : resolveUuid(entry.actorUuid, {gameRef});
    const actor = actorFromProfileDocument(actorDocument);
    if (setProfile(row, actor)) decorated += 1;
  }
  return decorated;
}

/**
 * Color-code the character tiles in the Request Rolls window itself.
 * The tile's checkbox value is the actor UUID or unlinked token UUID.
 */
export function decorateSephralsRollRequestsWindow(app, html, {
  resolveUuid = resolveProfileDocument,
  gameRef = globalThis.game,
  documentRef = globalThis.document,
} = {}) {
  const element = html?.jquery ? html[0] : html ?? app?.element;
  if (!element?.querySelectorAll) return 0;
  const tiles = element.querySelectorAll(".srr-tile");
  if (resolveOp2Mode(gameRef, documentRef) === "vigilia") {
    for (const tile of tiles) clearProfile(tile);
    return 0;
  }

  let decorated = 0;
  for (const tile of tiles) {
    const input = tile.querySelector?.('input[name="actor"]');
    const document = resolveUuid(input?.value, {gameRef});
    const actor = actorFromProfileDocument(document);
    if (setProfile(tile, actor)) decorated += 1;
  }
  return decorated;
}

/** Add the native OP2 secondary-button hook to SRR ghost/utility actions. */
export function decorateSephralsRollRequestsButtons(card) {
  if (!card?.querySelectorAll) return 0;
  const selector = [
    ".srr-choice-row .srr-roll",
    ".srr-rest",
    ".srr-dmg-apply",
    ".srr-dmg-undo",
  ].join(", ");
  const buttons = card.querySelectorAll(selector);
  let decorated = 0;
  for (const button of buttons) {
    button.classList?.add?.("op2-botao", "op2-botao--pequeno", "pt-srr-op2-ghost-button");
    decorated += 1;
  }
  return decorated;
}

export function resolveOp2Mode(gameRef = globalThis.game, documentRef = globalThis.document) {
  // The OP2 system itself marks Vigília on <body> and reloads when the mode
  // changes. Prefer that authoritative marker over a possibly stale setting read.
  if (documentRef?.body?.classList?.contains?.("op2-vigilia")) return "vigilia";
  try {
    const mode = gameRef?.settings?.get?.(SYSTEM_ID, "modo");
    return mode === "vigilia" ? "vigilia" : "moderno";
  } catch {
    return "moderno";
  }
}

function setBodyModeClass(documentRef, mode) {
  const body = documentRef?.body;
  if (!body?.classList) return false;
  for (const className of MODE_CLASSES) body.classList.remove(className);
  body.classList.add(`pt-srr-op2-mode-${mode}`);
  body.dataset.ptSrrOp2Mode = mode;
  return true;
}

function removeBodyModeClass(documentRef) {
  const body = documentRef?.body;
  if (!body?.classList) return;
  for (const className of MODE_CLASSES) body.classList.remove(className);
  if (body.dataset) delete body.dataset.ptSrrOp2Mode;
}

export function applySephralsRollRequestsTheme({
  enabled = true,
  gameRef = globalThis.game,
  documentRef = globalThis.document,
} = {}) {
  if (!enabled || gameRef?.system?.id !== SYSTEM_ID
    || gameRef?.modules?.get?.(ROLL_REQUESTS_ID)?.active !== true) {
    documentRef?.getElementById?.(THEME_STYLE_ID)?.remove?.();
    removeBodyModeClass(documentRef);
    return false;
  }

  const systemMode = resolveOp2Mode(gameRef, documentRef);
  const palette = resolvePaletteSelection(getPaletteSelection(gameRef), gameRef, systemMode);
  const mode = palette.mode;
  if (!documentRef?.head || typeof documentRef.createElement !== "function") return false;

  let style = documentRef.getElementById?.(THEME_STYLE_ID);
  if (!style) {
    style = documentRef.createElement("style");
    style.id = THEME_STYLE_ID;
    style.textContent = SEPHRALS_ROLL_REQUESTS_THEME_CSS;
    documentRef.head.append(style);
  }

  setBodyModeClass(documentRef, mode);
  return true;
}

/**
 * Reuse the exact OP2 label component for the Roll Requests card title.
 * Moderno receives the torn red tag; Vigília receives the woven knot banner
 * from the system's own .op2-tag rules. Only SRR cards are touched.
 */
function removeAll(root, selector) {
  for (const node of root?.querySelectorAll?.(selector) ?? []) node.remove?.();
}

function localizeOp2(gameRef, key, fallback) {
  try {
    const value = gameRef?.i18n?.localize?.(key);
    if (value && value !== key) return value;
  } catch {
    // Keep the card readable if the system localization is not ready.
  }
  return fallback;
}

/**
 * Add OP2's RA/RB readings and outcome markers to the shared result line.
 * The existing SRR total visibility remains the gate: blind/silent or
 * unauthorized viewers never receive derived readings or outcome details.
 *
 * The source of truth is the persisted request.results object in ChatMessage
 * flags, so a new render (including an F5 reload) reconstructs the same UI.
 */
function isGameMaster(gameRef) {
  const user = gameRef?.user;
  const gmRole = globalThis.CONST?.USER_ROLES?.GAMEMASTER ?? 4;
  return user?.isGM === true || (Number.isFinite(Number(user?.role)) && Number(user.role) >= gmRole);
}

function outcomeForSephralsResult(result, request, {isGM = false} = {}) {
  const degree = String(result?.degree ?? result?.outcome ?? "")
    .replace(/[\s_-]/g, "")
    .toLowerCase();

  if (result?.critical === true || result?.critico === true
    || degree === "criticalsuccess" || degree === "critico") return "critical";
  if (result?.disaster === true || result?.falhaCritica === true
    || degree === "criticalfailure" || degree === "falhacritica") return "disaster";
  if (result?.success === true || degree === "success" || degree === "sucesso") return "success";
  if (result?.success === false || degree === "failure" || degree === "falha") return "failure";

  // Some SRR/OP2 builds serialize only the total for a hidden-DT roll, while
  // the GM still has the action-owned threshold in the request flags.
  // Reconstruct only for the GM: never derive a secret verdict for players.
  const total = Number(result?.total);
  const dc = Number(request?.dc);
  const hasTotal = result?.total !== null && result?.total !== undefined && result?.total !== "";
  const hasDc = request?.dc !== null && request?.dc !== undefined && request?.dc !== "";
  if (isGM && hasTotal && hasDc && Number.isFinite(total) && Number.isFinite(dc)) {
    return total >= dc ? "success" : "failure";
  }
  return null;
}

/**
 * Add OP2's RA/RB readings and outcome markers to the shared result line.
 * The existing SRR total visibility remains the gate: blind/silent or
 * unauthorized viewers never receive derived readings or outcome details.
 *
 * The source of truth is the persisted request.results object in ChatMessage
 * flags, so a new render (including an F5 reload) reconstructs the same UI.
 */
export function decorateSephralsRollRequestsResultDetails(message, html, {
  gameRef = globalThis.game,
  documentRef = globalThis.document,
} = {}) {
  const element = html?.jquery ? html[0] : html;
  const chatMessage = element?.classList?.contains?.("chat-message")
    ? element
    : element?.closest?.(".chat-message");
  if (!chatMessage?.classList?.contains?.("srr-message")) return 0;

  const request = message?.flags?.[ROLL_REQUESTS_ID]?.request;
  if (!Array.isArray(request?.entries)) return 0;
  const results = request.results ?? {};
  const isGM = isGameMaster(gameRef);
  const entries = new Map(request.entries.map(entry => [entry.id, entry]));
  let decorated = 0;

  for (const row of chatMessage.querySelectorAll?.(".srr-entry[data-entry-id]") ?? []) {
    const entry = entries.get(row.dataset.entryId);
    const result = results[row.dataset.entryId];
    if (!entry || !result) continue;

    const cell = row.querySelector?.(".srr-entry-result");
    const total = cell?.querySelector?.(".srr-total");
    if (!cell || !total) continue;

    // Rebuilding from flags is idempotent: remove the previous derived row,
    // plus any badge left by an earlier version beside the total.
    removeAll(row, ".pt-srr-op2-result-details");
    removeAll(cell, ".pt-srr-op2-outcome");

    const outcome = outcomeForSephralsResult(result, request, {isGM});

    // Master Controlled DT hides ordinary verdicts only from non-GM viewers.
    // A GM keeps the stored success/failure even while the threshold is hidden.
    const hideOrdinaryOutcome = !isGM
      && result.hideOutcomeFromPlayers === true
      && outcome !== "critical"
      && outcome !== "disaster";
    const showOutcome = Boolean(outcome) && !hideOrdinaryOutcome;

    if (hideOrdinaryOutcome || showOutcome) {
      removeAll(cell, ".srr-pass, .srr-fail, .srr-outcome > small");
    }

    const ra = Number(result.ra);
    const rb = Number(result.rb);
    const readings = [];
    if (result.ra !== null && result.ra !== undefined && result.ra !== "" && Number.isFinite(ra)) {
      readings.push(["RA", ra]);
    }
    if (result.rb !== null && result.rb !== undefined && result.rb !== "" && Number.isFinite(rb)) {
      readings.push(["RB", rb]);
    }

    // Keep the result badge and both readings together, on the line below the
    // total rather than appending a badge to the total's own .srr-outcome cell.
    if (readings.length || showOutcome) {
      const details = documentRef?.createElement?.("dl");
      if (details) {
        details.className = "pt-srr-op2-result-details";
        for (const [label, reading] of readings) {
          const pair = documentRef.createElement("div");
          const term = documentRef.createElement("dt");
          term.textContent = label;
          const value = documentRef.createElement("dd");
          value.textContent = String(reading);
          pair.append(term, value);
          details.append(pair);
        }

        if (showOutcome) {
          const badge = documentRef.createElement("span");
          badge.className = "pt-srr-op2-outcome pt-srr-op2-outcome--" + outcome;
          badge.dataset.outcome = outcome;

          if (outcome === "critical" || outcome === "disaster") {
            const isCritical = outcome === "critical";
            const label = localizeOp2(
              gameRef,
              isCritical ? "OP2.Critico" : "OP2.FalhaCriticaTitulo",
              isCritical ? "Crítico" : "Falha Crítica",
            );
            const icon = documentRef.createElement("i");
            // Reuse the exact star/skull icons already used by native OP2 chat cards.
            icon.className = isCritical ? "fa-solid fa-star" : "fa-solid fa-skull";
            icon.setAttribute?.("aria-hidden", "true");
            badge.setAttribute?.("aria-label", label);
            badge.append(icon, documentRef.createTextNode(" " + label));
          } else {
            badge.textContent = localizeOp2(
              gameRef,
              outcome === "success" ? "OP2.Sucesso" : "OP2.Falha",
              outcome === "success" ? "Sucesso" : "Falha",
            );
          }
          details.append(badge);
        }

        row.append?.(details);
      }
    }
    decorated += 1;
  }
  return decorated;
}

export function decorateSephralsRollRequestsCard(message, html, options = {}) {
  const element = html?.jquery ? html[0] : html;
  const chatMessage = element?.classList?.contains?.("chat-message")
    ? element
    : element?.closest?.(".chat-message");
  if (!chatMessage?.classList?.contains?.("srr-message")) return false;

  const card = chatMessage.querySelector?.(".srr-card");
  if (!card) return false;

  // Match the OP2 system's own teatralizarEnvelope(): the outer <li> receives
  // .op2 so _chat.scss paints its background, border and metadata natively.
  chatMessage.classList.add("op2");

  const title = card.querySelector?.(".srr-card-head strong");
  if (title?.classList?.add) title.classList.add("op2-tag", "op2-tag--pequena");

  decorateSephralsRollRequestsButtons(card);
  decorateSephralsRollRequestsProfiles(message, chatMessage, options);
  decorateSephralsRollRequestsResultDetails(message, chatMessage, options);
  return true;
}

/**
 * SRR writes each answer into the request message's flags after the initial
 * chat render. Refresh our derived RA/RB and exceptional-outcome markup after
 * SRR has processed its result hook and Foundry has updated the chat DOM.
 */
export function scheduleSephralsRollRequestsResultRefresh(messageOrSummary, {
  gameRef = globalThis.game,
  documentRef = globalThis.document,
  requestFrame = documentRef?.defaultView?.requestAnimationFrame?.bind(documentRef.defaultView)
    ?? globalThis.requestAnimationFrame,
  enqueue = globalThis.queueMicrotask,
} = {}) {
  const messageId = typeof messageOrSummary === "string"
    ? messageOrSummary
    : (messageOrSummary?.messageId ?? messageOrSummary?.id);
  const message = messageOrSummary?.flags?.[ROLL_REQUESTS_ID]?.request
    ? messageOrSummary
    : gameRef?.messages?.get?.(messageId);
  if (!message?.id) return false;

  const decorate = () => {
    const element = [...(documentRef?.querySelectorAll?.(".chat-message.srr-message") ?? [])]
      .find(node => node.dataset?.messageId === message.id);
    if (!element) return;
    decorateSephralsRollRequestsCard(message, element, { gameRef, documentRef });
  };

  if (typeof requestFrame === "function") {
    requestFrame(() => requestFrame(decorate));
  } else if (typeof enqueue === "function") {
    enqueue(decorate);
  } else {
    decorate();
  }
  return true;
}


/**
 * Sephral redraws existing request cards directly from its ready-time redraw()
 * routine instead of emitting renderChatMessageHTML again. That replaces the
 * card markup after our normal render hook has already decorated it.
 *
 * Watch only for a newly inserted .srr-card, then reapply the OP2 presentation
 * from the persisted ChatMessage flags. Our own derived result row is not an
 * .srr-card, so this observer does not react to its own DOM updates.
 */
let sephralsCardRedrawObserver = null;

export function observeSephralsRollRequestsCardRedraws({
  gameRef = globalThis.game,
  documentRef = globalThis.document,
  MutationObserverClass = documentRef?.defaultView?.MutationObserver ?? globalThis.MutationObserver,
  requestFrame = documentRef?.defaultView?.requestAnimationFrame?.bind(documentRef.defaultView)
    ?? globalThis.requestAnimationFrame,
  enqueue = globalThis.queueMicrotask,
} = {}) {
  const root = documentRef?.body ?? documentRef?.documentElement;
  if (!root || typeof MutationObserverClass !== "function") return null;

  sephralsCardRedrawObserver?.disconnect?.();

  const observer = new MutationObserverClass((mutations) => {
    const messageElements = new Set();

    const containsRequestCard = node => node?.nodeType === 1
      && (node.matches?.(".srr-card") === true || Boolean(node.querySelector?.(".srr-card")));
    const collectMessage = node => {
      if (node?.matches?.(".chat-message.srr-message") && node.querySelector?.(".srr-card")) {
        messageElements.add(node);
      }
      for (const nested of node?.querySelectorAll?.(".chat-message.srr-message") ?? []) {
        if (nested.querySelector?.(".srr-card")) messageElements.add(nested);
      }
    };

    for (const mutation of mutations ?? []) {
      for (const node of mutation.addedNodes ?? []) {
        if (!containsRequestCard(node)) continue;

        // Sephral can replace only message-content.innerHTML, while Foundry or
        // another renderer can replace the entire <li.chat-message>. Cover both.
        const messageElement = mutation.target?.closest?.(".chat-message")
          ?? mutation.target?.parentElement?.closest?.(".chat-message");
        if (messageElement?.classList?.contains?.("srr-message")) {
          messageElements.add(messageElement);
        }
        collectMessage(node);
      }
    }

    for (const messageElement of messageElements) {
      const messageId = messageElement.dataset?.messageId;
      if (!messageId) continue;
      scheduleSephralsRollRequestsResultRefresh(messageId, {
        gameRef,
        documentRef,
        requestFrame,
        enqueue,
      });
    }
  });

  observer.observe(root, {childList: true, subtree: true});
  sephralsCardRedrawObserver = observer;
  return observer;
}

export function registerSephralsRollRequestsTheme({
  gameRef = globalThis.game,
  documentRef = globalThis.document,
  hooks = globalThis.Hooks,
} = {}) {
  if (gameRef?.system?.id !== SYSTEM_ID) return false;
  if (gameRef?.modules?.get?.(ROLL_REQUESTS_ID)?.active !== true) return false;
  if (!areFeatureDependenciesActive(THEME_FEATURE_ID)) return false;

  applySephralsRollRequestsTheme({
    enabled: isFeatureSettingEnabled(THEME_FEATURE_ID),
    gameRef,
    documentRef,
  });

  hooks?.on?.(FEATURE_CHANGED_HOOK, (feature, enabled) => {
    if (feature !== THEME_FEATURE_ID) return;
    applySephralsRollRequestsTheme({ enabled, gameRef, documentRef });
  });
  hooks?.on?.(PALETTE_CHANGED_HOOK, () => {
    applySephralsRollRequestsTheme({
      enabled: isFeatureSettingEnabled(THEME_FEATURE_ID),
      gameRef,
      documentRef,
    });
  });
  // SRR registers its card renderer during init. This ready-time listener runs
  // after it and can decorate the already-rendered header without replacing card HTML.
  hooks?.on?.("renderChatMessageHTML", decorateSephralsRollRequestsCard);
  // Results are stored in the request card's flags after its initial render;
  // listen to SRR's result hook as well as Foundry's document update hook.
  hooks?.on?.(`${ROLL_REQUESTS_ID}.result`, (summary) => {
    scheduleSephralsRollRequestsResultRefresh(summary, { gameRef, documentRef });
  });
  hooks?.on?.("updateChatMessage", (message) => {
    if (message?.flags?.[ROLL_REQUESTS_ID]?.request) {
      scheduleSephralsRollRequestsResultRefresh(message, { gameRef, documentRef });
    }
  });
  hooks?.on?.("renderApplicationV2", decorateSephralsRollRequestsWindow);
  hooks?.on?.("renderApplication", decorateSephralsRollRequestsWindow);

  // Persisted messages may have rendered before the ready hook was registered.
  // Apply the same native OP2 envelope marker to cards already present in the log.
  for (const element of documentRef?.querySelectorAll?.(".chat-message.srr-message") ?? []) {
    const message = gameRef.messages?.get?.(element.dataset?.messageId);
    decorateSephralsRollRequestsCard(message, element);
  }
  for (const appElement of documentRef?.querySelectorAll?.(".srr-app") ?? []) {
    decorateSephralsRollRequestsWindow(null, appElement);
  }

  // The SRR module's ready-time redraw() calls renderCard() directly, bypassing
  // Foundry's renderChatMessageHTML hook. Observe that replacement path too.
  observeSephralsRollRequestsCardRedraws({gameRef, documentRef});
  return true;
}

