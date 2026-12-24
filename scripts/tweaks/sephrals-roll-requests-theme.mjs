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

/* Match the outer Foundry chat-message envelope to the OP2 card.
   Sephral's .srr-card is only the inner content; the surrounding <li> keeps
   Foundry's parchment/grey message surface unless it is themed separately. */
body.pt-srr-op2-mode-moderno .chat-message.srr-message {
  background: #0d0908;
  background-image: none;
  border: 1px solid rgb(242 237 230 / 0.12);
  border-left: 3px solid #c8321e;
  color: #f2ede6;
}

body.pt-srr-op2-mode-moderno .chat-message.srr-message .message-header,
body.pt-srr-op2-mode-moderno .chat-message.srr-message .message-sender,
body.pt-srr-op2-mode-moderno .chat-message.srr-message .message-metadata,
body.pt-srr-op2-mode-moderno .chat-message.srr-message .flavor-text {
  color: #b8aea5;
}

body.pt-srr-op2-mode-moderno .chat-message.srr-message .message-content {
  background: transparent;
  background-image: none;
  color: #f2ede6;
}

body.pt-srr-op2-mode-vigilia .chat-message.srr-message {
  background: #141b1d;
  background-image:
    radial-gradient(ellipse 60% 40% at 20% 15%, rgb(140 175 175 / 0.045), transparent 70%),
    radial-gradient(ellipse 50% 45% at 85% 70%, rgb(140 175 175 / 0.04), transparent 70%);
  border: 1px solid rgb(212 208 195 / 0.2);
  border-left: 3px double #a6a395;
  color: #eef0ec;
}

body.pt-srr-op2-mode-vigilia .chat-message.srr-message .message-header,
body.pt-srr-op2-mode-vigilia .chat-message.srr-message .message-sender,
body.pt-srr-op2-mode-vigilia .chat-message.srr-message .message-metadata,
body.pt-srr-op2-mode-vigilia .chat-message.srr-message .flavor-text {
  color: #a6a395;
}

body.pt-srr-op2-mode-vigilia .chat-message.srr-message .message-content {
  background: transparent;
  background-image: none;
  color: #eef0ec;
}

/* Moderno intentionally stays dark even inside Foundry's .theme-light chat log.
   The OP2 character sheet and native Moderno roll card use this same ink surface. */

:root[data-theme="light"] body.pt-srr-op2-mode-vigilia .chat-message.srr-message,
body.pt-srr-op2-mode-vigilia .theme-light .chat-message.srr-message,
.theme-light body.pt-srr-op2-mode-vigilia .chat-message.srr-message {
  background: #e7ecef;
  background-image: none;
  border-color: rgb(27 35 40 / 0.28);
  border-left-color: #2f5866;
  color: #1b2328;
}

:root[data-theme="light"] body.pt-srr-op2-mode-vigilia .chat-message.srr-message .message-header,
:root[data-theme="light"] body.pt-srr-op2-mode-vigilia .chat-message.srr-message .message-sender,
:root[data-theme="light"] body.pt-srr-op2-mode-vigilia .chat-message.srr-message .message-metadata,
:root[data-theme="light"] body.pt-srr-op2-mode-vigilia .chat-message.srr-message .flavor-text,
body.pt-srr-op2-mode-vigilia .theme-light .chat-message.srr-message .message-header,
body.pt-srr-op2-mode-vigilia .theme-light .chat-message.srr-message .message-sender,
body.pt-srr-op2-mode-vigilia .theme-light .chat-message.srr-message .message-metadata,
body.pt-srr-op2-mode-vigilia .theme-light .chat-message.srr-message .flavor-text {
  color: #56636b;
}

:root[data-theme="light"] body.pt-srr-op2-mode-vigilia .chat-message.srr-message .message-content,
body.pt-srr-op2-mode-vigilia .theme-light .chat-message.srr-message .message-content {
  background: transparent;
  background-image: none;
  color: #1b2328;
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

export function resolveOp2Mode(gameRef = globalThis.game) {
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

  const mode = resolveOp2Mode(gameRef);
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
export function decorateSephralsRollRequestsCard(message, html) {
  const element = html?.jquery ? html[0] : html;
  if (!element?.classList?.contains?.("srr-message")) return false;
  const title = element.querySelector?.(".srr-card .srr-card-head strong");
  if (!title?.classList?.add) return false;
  title.classList.add("op2-tag", "op2-tag--pequena");
  return true;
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
  // SRR registers its card renderer during init. This ready-time listener runs
  // after it and can decorate the already-rendered header without replacing card HTML.
  hooks?.on?.("renderChatMessageHTML", decorateSephralsRollRequestsCard);
  return true;
}

