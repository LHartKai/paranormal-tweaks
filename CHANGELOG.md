# Changelog

## Unreleased

- Preserve native hidden-content placeholders and Ghost Dice for OP2 injury, trauma and nonlethal table rolls when Many Tweaks Private Messages is enabled, without exposing the GM-only result card.

- Add **Unificação estética do chat**, an enabled-by-default world setting that applies the OP2 native mode-aware message envelope to all chat messages (including cards from other modules), following Moderno/Vigília and Foundry light/dark themes without rewriting card internals.

- Add an optional Sephral's Roll Requests adapter for OP2 Attributes, Skills and Aptitudes; execute requests through the native OP2 test API. With DT Controlada pelo Mestre enabled, a GM-selected request DT is treated as an action-owned (not manual) DT, so OP2 hides its threshold and ordinary verdict from players while preserving criticals; requests without a DT leave the native blank/manual field available.
- Add an adaptive Sephral's Roll Requests theme that follows the OP2 world mode, switching the request window and chat cards between the Moderno red/ink palette and the Vigília charcoal/silver/bone identity.
- Match the Sephral's Roll Requests window to the OP2 Investigation panel's mode-dependent surfaces and window header; preserve the existing Moderno category colors for Attributes, Skills and Formula.
- Use the OP2 Vigília light-mode petroleum-blue ribbon color (#4c6874) for Roll Requests card titles while preserving the dark-mode charcoal ribbon.
- Reuse the native OP2 chat-envelope styling for Roll Requests: mark its outer chat message with `.op2` and map the inner card to the inherited OP2 tokens. This aligns Moderno exactly with the official dark card and lets Vigília use the system's own mode-aware dark/light styling.
- Match the native OP2 card's 3px left rail on the Roll Requests inner card using `--op2-linha-forte`.
- Reapply Roll Requests result decorations after each stored answer and recover RA/RB from serialized OP2 dice when a remote client's Roll object does not retain the custom result getter.
- Match the Roll Requests RA/RB line to the native OP2 readings: muted display labels and full-contrast mono values using mode-aware OP2 text tokens instead of Sephral's darker muted color.
- Add the OP2 title band to Roll Requests cards (red torn tag in Moderno, woven knot ribbon in Vigília); Vigília light mode uses its native petroleum-blue ribbon token.
- Restore the Roll Requests scene-control tool when its native registration is missing, while respecting the SRR Scene Control setting and avoiding duplicate controls.
- In Moderno, color Sephral's Roll Requests rows by the official OP2 profile tokens (Executor red, Analista blue, Vigilante green), resolving linked actors and unlinked token actors through UUID/world fallbacks. In Vigília, clear profile markers and force the row rail to the unified silver beta palette for every result state.
- Apply the OP2 secondary-button styling to SRR choice, Roll the rest and damage controls: mode-aware border/text hover, subtle pressed state and no generic filled orange/red hover. Preserve the primary per-character Roll button's Moderno profile fill.
- Show OP2 test totals with RA and RB on Sephral's Roll Requests cards, and add dedicated Crítico/Desastre markers that remain visible with a hidden DT. Ordinary Sucesso/Falha respects DT Controlada pelo Mestre and the manual-DT exception.

- Use a Ponto de Interesse Item's artwork as the Glimpse card image when the map note has no Glimpse image configured; keep an explicitly configured Glimpse image as the priority.
- Make Dice So Nice, Token Action HUD Core and Glimpse integrations optional at runtime. Hide their feature controls while the corresponding module is inactive and skip their adapters without affecting the rest of Paranormal Tweaks.

- Add an optional Glimpse: Map Note Preview integration that reads a POI's player-facing Descrição Básica for unlinked OP2 map markers; preserve native Journal Entry content and all OP2 reveal rules.
- Group Token Action HUD and Glimpse under a dedicated **Integrações** settings tab while preserving the existing Token Action HUD setting key.

- Add **Controle de PV e PD Aprimorados**: use `+N` or `-N` in PV/PD current and maximum fields to add or subtract values, while unsigned numbers continue to set absolute values.

- Extend **Correção de layout dos formulários do OP2** to display localized names (Físico, Mente and Emoção) on standalone attribute-roll cards instead of unresolved `OP2.PERICIAS.*` translation keys; leave paired tests and custom titles unchanged.

- Add **Prontidão Visual Clarity**: animate the replacement die with Dice So Nice and wait for completion before updating the OP2 result; append the localized **- PRONTIDÃO** suffix to the original test title after a successful re-roll.

- Add **Geral → Utilidades → Guardar Dado** to Token Action HUD for player characters, reusing the OP2 stored-bonus format and its d4–d12 selection plus optional label.

- Authenticate Blind Roll Ghost Dice relays with ephemeral active-GM ECDSA signatures, GM-visible message validation and speaker-actor ownership checks, a GM-controlled public verification key, packet freshness checks and per-client replay protection; add multi-client relay and signature regression tests plus a Foundry runtime QA checklist.

- Update GitHub Actions to the Node 24-compatible major releases of checkout and setup-node, removing the deprecated Node 20 runtime warning from CI and release workflows.

- Refresh Active Effect status snapshots on every client before applying origin-client-only synchronization, preventing stale OP2 conditions after remote status changes; remove a duplicate Token Action HUD group declaration.

- Limit scene-change condition reconciliation to actors represented on the new canvas instead of reprocessing every world actor; clean up pointer listeners and timers when an Actor Sheet closes during PV/PD dragging.
- Keep OP2/Foundry Status Effect synchronization outside the modular feature toggles; clarify that DT Controlada pelo Mestre hides only DT values and ordinary verdicts in the normal interface while preserving die results, totals, RA/RB and Dice So Nice animations.

- Preserve original NPC names when the OP2 system creates duplicate creatures for action scenes; leave visual identification to Nik's Token Tags and keep unrelated actor/token names untouched.

- Add a dedicated feature-settings window with tabs for Visual Effects, Sound Effects and Tweaks. The switches cover independently optional features such as layout, resource bars, audio, dice behavior, DT Controlada pelo Mestre and Token Action HUD. OP2/Foundry Status Effect synchronization is configured only through its two mapping windows; there is no separate master toggle, and empty mappings do not synchronize.

- Fix Pavor removal when Status Icon Counters reports a zero stack before its mapped ActiveEffect is disabled/deleted; treat zero as an explicit Pavor clear instead of allowing stale active-status reconciliation to restore d6.

- Defer the OP2 critical-success bell and critical-failure dissonant sound until Dice So Nice finishes the corresponding roll animation. Keep Pavor, damage, and scene sounds on their original timing, and preserve the system's visual effects and sound settings.

- Add continuous drag interaction to the existing PV/PD tally bars while preserving their current individual-click behavior. Dragging across pips previews the value and saves once on release; dragging left of the first pip sets the resource to zero. Works on editable OP2 character and NPC sheets.

- Synchronize native Assign Status Effects changes back to linked OP2 Pavor, permanent injuries and traumas; newly assigned Pavor starts at d6 (counter value 2), while d4 remains supported as counter value 1. Keep counter visibility under Status Icon Counters control, sync an existing Pavor die when its mapped effect is added, and accept manual counter changes in both directions.

- Force Ghost Dice for players on Blind Roll injury, trauma and nonlethal table actions using per-client local playback; GMs see only normal dice, and result cards remain GM-only.

- Package the ZIP with a top-level `paranormal-tweaks/` directory containing the module files, matching the expected Foundry installation layout.

- Publish the manifest asset with the exact `module.json` filename.
- Add a stable raw manifest URL for Foundry installation and update checks.

- Use a fixed `-beta` suffix instead of numbered beta versions.

- Add separate validation and release workflows.
- Add manually triggered semantic versioning and beta prerelease support.
- Package the Foundry module and publish the manifest with GitHub Releases.

## 0.1.1

- Replace the initial ChatMessage.create wrapper with Foundry's preCreateChatMessage hook.
- Restrict Dice So Nice suppression to Vigília cards containing the localized hideout-test roll.
- Preserve existing message flags and add unit tests for matching and flag merging.
- Keep the compatibility module independent from the Ordem Paranormal 2e system.

## 0.1.0

- Initialize the standalone Paranormal Tweaks module.
