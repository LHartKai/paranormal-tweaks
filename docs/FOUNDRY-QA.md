# Foundry Runtime QA Checklist

This checklist complements the automated Node.js tests. It is a manual test plan, not a record of tests already executed. Run it in a disposable Foundry world with the target Ordem Paranormal 2e version and at least one GM plus two player clients.

## Test matrix

| Area | Clients | Scenario | Expected result |
|---|---:|---|---|
| Blind Roll / Ghost Dice | 1 GM + 2 players | A player rolls Lesão, Trauma and Dano Não Letal with the feature enabled. | The result card is visible only to GMs. The author sees one Ghost Dice animation, the active GM sees one normal animation, and the other player sees one Ghost Dice animation. |
| Blind Roll / GM origin | 1 GM + 1 player | The GM rolls one of the same tables. | The GM sees one normal animation; the player sees one Ghost Dice animation. No second chat-triggered animation occurs. |
| Blind Roll / signature | 1 GM + 2 players | Send an unsigned or modified test payload on `module.paranormal-tweaks`. | Clients reject it; no dice animation starts. Replaying an already accepted signed payload on the same client has no effect. |
| Blind Roll / reconnect | 1 GM + 2 players | Reload the active GM client, then trigger a new table roll. | A new public verification key is published and the clients accept the new signed packet. The private signing key is never stored in world settings. |
| Condition mappings | 1 GM + 1 player | Apply, change, disable and delete a mapped native Status Effect from the player client. | The mapped OP2 condition or state marker follows the latest status ID and is removed when appropriate. |
| Pavor counter | 1 GM + 1 player | Map Pavor, then use Status Icon Counters to increment, decrement and remove its counter. | Counter values 1–5 map to d4–d12; a zero/removal clears Pavor and is not restored as d6. |
| Scene synthetic actors | 1 GM | Open a scene containing unlinked/synthetic actors, then switch scenes. | Only actors represented on the newly viewed canvas are reconciled on `canvasReady`; unrelated world actors are not repeatedly written. |
| Enhanced PV/PD controls | 1 GM + 1 player | Enter `+5` and `-5` in PV/PD current and maximum fields on a character and NPC sheet; also enter an unsigned value and try reducing a maximum below zero. | Signed values add/subtract from the saved field, unsigned values still set absolute values, and maximum values stop at zero. The form never submits the literal signed text as a NumberField value. |
| PV/PD drag | 1 GM + 1 player | Drag PV and PD bars, click a pip normally, cancel a drag and close a sheet mid-drag. | Drag commits once; ordinary click behavior remains intact; cancelled/closed drags leave no preview or active pointer listeners. |
| Token Action HUD | 1 GM + 1 player | Open the HUD, open Desafios de Acesso, use a resource card, and switch between modern and Vigília combat modes. | Groups are not duplicated, the challenge application renders once, and item use is available only to its author with ownership. |
| DT Controlada pelo Mestre | 1 GM + 1 player | Test inherited DT, action-owned DT, manual DT, opposed tests and critical/disaster outcomes. Repeat with public, private, blind and self roll modes. | DT and ordinary verdicts are concealed from players; die faces, discarded dice, totals, RA/RB and Dice So Nice remain visible. Roll visibility modes are unchanged. |
| Prontidão Visual Clarity | 1 player | Make a test with a character that has Prontidão, then re-roll one eligible die in the post-roll dialog. Repeat with Dice So Nice disabled and with the feature toggle off. | With DSN active, the replacement die animates and the displayed result remains unchanged until the animation ends; the card title becomes (for example) `ANIMAIS - PRONTIDÃO` exactly once. Without DSN, the native re-roll still works and the title is labeled. With the feature off, native behavior and title are unchanged. |
| Glimpse / POI description | 1 GM + 1 player | Hover a revealed OP2 Ponto de Interesse marker with no Journal Entry selected. | The Glimpse card shows only the Item's player-facing Descrição Básica; it does not show Descrição Contextual, investigation rows or tool reactions. The marker must already be visible under OP2's investigation rules. |
| Glimpse / Journal precedence | 1 GM + 1 player | Select a Journal Entry on a POI marker, then hover it; also hover an ordinary note and an Access Challenge marker. | Glimpse keeps its native Journal Entry/page content. Ordinary notes and Access Challenges are unchanged. |
| Glimpse / live update | 1 GM + 1 player | Keep a POI card open while the GM edits and saves Descrição Básica. | The open card refreshes with the new basic description without creating or changing a Journal Entry. |
| Glimpse / optional dependency | 1 GM + 1 player | Repeat with Glimpse inactive and with the Paranormal Tweaks integration toggle disabled. | The adapter does not run; the Glimpse tab entry is hidden while inactive; the rest of Paranormal Tweaks continues working normally. |
| Optional dependencies / all absent | 1 GM | Start a world with Dice So Nice, Token Action HUD Core and Glimpse all uninstalled. Open the module settings and use native OP2 features. | Paranormal Tweaks initializes without exceptions. Dependency-free features appear (Blind Roll without Ghost Dice, Prontidão text label and native tweaks); controls for uninstalled modules are hidden. |
| Optional dependencies / installed but inactive | 1 GM | Install Dice So Nice, Token Action HUD Core and Glimpse, but leave them inactive. Open the module settings and enable their integration switches. | Their controls remain visible with an activation notice. The external integrations do not run until their module is activated; all dependency-free features continue working. Saved switches take effect after the external modules are activated. |
| Optional dependencies / partial installation | 1 GM | Activate only one of the three optional modules, then reopen Configurar funcionalidades. Repeat for each module separately. | Only controls for the active optional module appear. Deactivating it hides the related controls without clearing their saved settings; reactivating restores the saved selection. |
| Critical/disaster sounds | 1 GM + 1 player | Roll critical success and critical failure with Dice So Nice active. Repeat with DSN disabled. | The OP2 critical/disaster sound waits for DSN completion when active; original immediate sound behavior remains when DSN is inactive. |

## Compatibility passes

Run the matrix separately on Foundry V13 and V14, using the same OP2 system build and module versions. At minimum, test Chrome/Chromium with Dice So Nice enabled and disabled. Keep the browser console open and record any deprecation warning, exception or duplicate animation.

## Security notes

- Foundry module sockets broadcast arbitrary client payloads; their listener does not receive a trusted sender identity.
- Blind Roll relays are therefore signed by the active GM with an ephemeral ECDSA P-256 key. The GM signs only a GM-visible Blind Roll message whose author is a GM or owns the actor in the message speaker. The public verification key is stored in a GM-controlled world setting; the private key remains only in the active GM client's memory.
- Receivers reject unsigned/modified packets, stale packets and already-consumed nonces. This protects the relay channel against forged client broadcasts; it is not a general anti-cheat boundary against a malicious GM or an actor owner modifying their own browser or submitting their own forged roll.
