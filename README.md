# Paranormal Tweaks

Independent Foundry VTT module with compatibility fixes and enhancements for the
[Ordem Paranormal 2e system](https://github.com/SergioSJS/ordem-paranormal-2e-fvtt).

This project is a separate module. It does **not** fork, vendor, copy, or modify the system.
It runs alongside it and uses Foundry hooks and narrowly-scoped compatibility adapters.

## Requirements

- Foundry VTT 13+ (verified target: 14)
- [Ordem Paranormal 2e](https://github.com/SergioSJS/ordem-paranormal-2e-fvtt) 0.11.2+
- Status Icon Counters is optional; it displays the Pavor die level as a stack count on its mapped status icon.
- Dice So Nice is optional. **Blind Roll** remains available without it (the setting is labelled “Blind Roll (sem Ghost Dice)”); its Ghost Dice animation is used when Dice So Nice 5.0+ is active. Prontidão keeps its text label and native re-roll without Dice So Nice, adding the 3D animation when available. The hideout duplicate-animation fix and deferred critical/disaster sounds are shown only while Dice So Nice is active.
- Token Action HUD Core is optional. Its OP2 action groups and resource-use integration appear only while Token Action HUD Core is active.
- Glimpse: Map Note Preview is optional. Its POI description/image integration appears only while Glimpse is active (Glimpse currently targets Foundry V14+).
- Sephral's Roll Requests is optional. When active, its request window can offer OP2 Attributes, Skills and Aptitudes while each roll still runs through the system's native test API and dialog. Its optional adaptive theme follows the world's Moderno/Vigília mode automatically.
- None of Dice So Nice, Token Action HUD Core, Glimpse or Sephral's Roll Requests is a required module dependency. Controls for an integration are hidden only when its module is not installed. If the module is installed but inactive, the control remains visible with an activation notice; the integration itself stays inactive until the external module is enabled. The remaining Paranormal Tweaks features continue to work either way.

## Included tweaks

## Modular feature settings

The GM can open **Configurar funcionalidades** in the module settings. The window groups independent world-level switches into up to four tabs. Tabs and controls for optional integrations appear when their corresponding module is installed; empty tabs are hidden. An installed-but-inactive module leaves its control visible with an activation notice, but the integration itself is inert. Previously saved choices are retained if an optional module is deactivated and become effective again when it is reactivated.

- **Efeitos Visuais:** Unificação estética do chat; Blind Roll for injury/trauma/nonlethal rolls (with Ghost Dice animation when Dice So Nice is active); the optional hideout duplicate-animation fix; and Prontidão Visual Clarity, which labels re-rolls and adds the 3D animation when Dice So Nice is active.
- **Efeitos Sonoros:** delay the critical-success bell and critical-failure/disaster sound until Dice So Nice completes. This controls timing only; the OP2 sound settings still determine whether sounds play.
- **Integrações:** Token Action HUD; the optional Glimpse: Map Note Preview adapter, which uses a POI’s player-facing Descrição Básica when its OP2 map marker has no Journal Entry; and Sephral's Roll Requests, including its separately configurable adaptive OP2 theme.
- **Tweaks:** OP2 form layout normalization, PV/PD bar dragging, **Controle de PV e PD Aprimorados**, preservation of original creature names in action scenes, and DT Controlada pelo Mestre.

The two GM-only Status Effect mapping windows are configured separately from these switches: **Vincular condições OP2 e Status Effects** and **Vincular Pavor, Lesões e Traumas**. Only entries that have an assigned native Status Effect synchronize; leaving a mapping empty means that entry does not synchronize. There is intentionally no master toggle for this integration. Existing setting keys for Blind Roll, Token Action HUD and DT Controlada pelo Mestre are preserved, so existing worlds retain their saved choices. The OP2 system's own visual/audio settings remain independent of this module's switches.

### Unificação estética do chat

The **Unificação estética do chat** world setting applies the OP2 system's native `.op2` marker to every chat message envelope, not only OP2 or Sephral's Roll Requests cards. The system's own chat stylesheet then supplies the message background, border, sender/metadata typography and inherited text color. Because the OP2 tokens are mode-aware, all chat envelopes follow **Moderno** or **Vigília** automatically, including the matching Foundry light/dark palette.

The setting affects the outer message envelope; it does not rewrite another module's card HTML or replace its inner controls. Native OP2 cards and the Roll Requests integration keep their own internal rendering. The setting is enabled by default and can be switched off from **Configurar funcionalidades → Efeitos Visuais**. Turning it off removes only the `.op2` class added by this setting; native OP2/Sephral envelope markers are preserved.

### Original creature names in action scenes

The **Preservar nomes originais nas Cenas de Ação** switch prevents the OP2 system from appending sequential numbers (1, 2, 3...) to duplicate creatures created for an action scene. It restores the source actor name on both canvas tokens and no-canvas actor copies, and only touches documents carrying the action-scene flags. Ordinary actor and token names are unchanged.

Nik's Token Tags currently assigns its letter overlays to native Foundry Combatants. OP2 action scenes keep their participants in a custom scene actor and create tokens directly, without adding native Combatants. This switch therefore removes the OP2 numeric suffixes, but does not by itself make Nik's Token Tags assign letter overlays inside action scenes; that requires support for this custom participant flow in Nik's module.

### Critical and disaster sound timing

When Dice So Nice is active, the OP2 critical-success bell and critical-failure/disaster dissonant sound wait until the corresponding 3D roll animation has completed. The system's visual effects still appear at their normal time. Other sounds—including Pavor, damage and scene sounds—keep their existing timing. Playback reuses the system's own exported sound function, so the OP2 client settings for sound effects and volume remain authoritative. Without Dice So Nice, the system's original immediate sound behavior is preserved.

### PV/PD resource bar dragging

On editable Ordem Paranormal 2 character and NPC sheets, PV and PD keep their existing tally buttons: clicking a pip still sets the value (and clicking the currently selected pip still decreases it by one). A pointer drag across the same pips now previews the new value continuously and writes it once when released. Dragging to the left of the first pip sets the resource to zero. The feature uses the `renderActorSheetV2` hook and updates only `system.recursos.<pv|pd>.value`; it does not alter maximum values or system sheet templates.

### Enhanced PV/PD controls

The GM can enable **Controle de PV e PD Aprimorados** under **Configurar funcionalidades → Tweaks**. On editable character and NPC sheets, all four resource inputs accept signed adjustments: enter `+5` to add five or `-5` to subtract five from **PV Atual**, **PV Máximo**, **PD Atual** or **PD Máximo**. An unsigned number (for example, `15`) retains the system's normal behavior and sets the field to that absolute value. Maximum values are never reduced below zero. The setting is independent from PV/PD bar dragging, which continues to work as before.

### OP2 form layout

Normalizes Ordem Paranormal 2 application forms so labels, inputs, help text and fieldset legends do not overlap. Item sheets use responsive field grids, and the event editor keeps its header, numeric controls and rich-text area within the available window width. It also corrects standalone attribute-roll cards: when OP2 leaves an unresolved `OP2.PERICIAS.*`/`OP2.Pericia.*` key in the title, the card and die tooltip use the localized attribute name (**Físico**, **Mente** or **Emoção**). Paired skill + attribute tests and custom roll titles are left unchanged. The tweak injects scoped CSS and applies the narrow card-label adapter only while the existing **Correção de layout dos formulários do OP2** setting is enabled; it does not modify system templates or document data.

### Blind injury, trauma and nonlethal table rolls

The world setting **Rolagens de Lesão e Trauma em Blind Roll** applies only to these three Vigília table actions:

- **Rolar Lesão** (1d20)
- **Rolar Trauma** (1d20)
- **Dano Não Letal** (2d20, keeping the highest)

When enabled, the original result card is whispered to GMs and marked as a Blind Roll. Players do not receive the result card. The originating client plays its own local animation; the active GM then verifies the actual GM-visible ChatMessage and relays the evaluated `Roll` with an ephemeral ECDSA P-256 signature. Each client verifies the signature, packet age and one-time nonce before calling Dice So Nice's low-level `showForRoll` locally, without synchronization: GMs render normal dice (`ghost: false`), while players render forced Ghost Dice (`ghost: true`). The GM signs only a GM-visible Blind Roll message authored by a GM or by a user who owns the actor in the message speaker. The private signing key remains in the active GM client's memory; only its public verification key is stored in a GM-controlled world setting. This explicitly overrides Dice So Nice's global **Show Ghost dice for hidden rolls** preference for these three actions only; it does not change anyone's settings.

The chat message keeps the original Roll for the GM's result card, but Paranormal Tweaks sets `dice-so-nice.skip` on that message because the explicit local animations and GM-signed relay are the sole animation source. Unsigned or modified module-socket packets, stale packets and repeated nonces are rejected. This prevents Dice So Nice from animating the same Roll a second time when the chat card is created. The module does not create a second Roll, calculate a substitute result or implement its own dice renderer. Attacks, stealth tests and unrelated Vigília rolls keep their normal visibility and dice behavior. A client's separate **Dice visibility → Hide all** preference still disables 3D dice on that client.

When **Many Tweaks → Private Messages** is also enabled, Paranormal Tweaks keeps these three marked Blind Rolls eligible for Foundry's native hidden-message placeholder. The compatibility does not change the Blind flag, GM whisper recipients or Roll data, and it forces `isContentVisible` to remain false for players. Players therefore receive only the native hidden-content placeholder needed alongside the separately relayed Ghost Dice animation; the result card remains GM-only. Other Blind Rolls continue to follow Many Tweaks' normal filtering.

### DT Controlada pelo Mestre

The world setting **DT Controlada pelo Mestre** is disabled by default. When enabled, the module distinguishes the origin of a DT rather than judging by its numeric value:

- **DT padrão herdada do sistema:** becomes `dt: null`, following the same no-DT mechanics as an opposed test. This includes ordinary reads of `dtPadrao` and the direct inherited-default use in **Salto de Fé**.
- **DT própria de uma ação:** fixed, object/challenge, scene/obstacle, choice-dependent, calculated/progressive, situationally modified and per-information DTs remain active for the roll's mechanics. Their numeric values and ordinary success/failure verdicts are concealed from players.
- **Critical success and critical failure:** remain visible to players for action-owned DT tests.
- **DT entered manually in the generic test dialog:** keeps the system's normal behavior. The field starts blank when it would otherwise inherit the system default; leaving it blank means no DT, while entering a value (including `0`) preserves the entered DT and normal result visibility.

The per-information comparison mechanics of **Examinar** remain intact; the feature only hides the ordinary success/failure verdict where those individual thresholds apply.

**Dice remain fully visible:** the values rolled on each die, discarded dice, the total, RA/RB and the Dice So Nice 3D animation are not hidden or modified. This feature only conceals DT labels/values and ordinary success/failure verdicts in the player-facing interface.

The feature does not alter Foundry's selected roll mode or message visibility. Public, Private, Blind and Self rolls continue to follow the mode selected by the user. It does not rewrite `rollMode`, whisper recipients or the Blind flag.

**Technical visibility limitation:** action-owned DT values remain in the underlying ChatMessage data delivered to clients. They are hidden during normal play, but a user deliberately inspecting browser data or network traffic can recover them. This is a presentation/GM-guidance feature, not server-side secrecy. The dice results themselves are intentionally public and remain visible.



### Pavor, injuries and traumas mapped to Status Effects

A second, independent configuration screen lets the GM link **Pavor**, each permanent **Lesão**, and each permanent **Trauma** to native Foundry Status Effects. These links are stored separately from the condition mappings and work in both directions: changing OP2 state activates/deactivates the assigned native Status Effect, while applying, disabling or removing a linked effect through Foundry's **Assign Status Effects** menu updates the corresponding OP2 state. Assigning the linked Pavor Status Effect while the character has none starts it at **d6 (2)**, matching the native system. The d4 remains a valid lower step and maps to counter value 1 when the character already has that die.

Pavor uses one mapped Status Effect for every die size. When [Status Icon Counters](https://foundryvtt.com/packages/statuscounter) is active, the module updates that effect's counter instead of creating duplicate effects:

| Pavor die | Display on the selected icon |
|---|---|
| d4 | 1 |
| d6 | 2 |
| d8 | 3 |
| d10 | 4 |
| d12 | 5 |

The module synchronizes the numeric stack in both directions: changes to the Pavor die update the counter, and manual counter increments/decrements update the ficha's Pavor die. Counter visibility is entirely controlled by Status Icon Counters and its settings. If Status Icon Counters is not active, the chosen Pavor icon still follows the character's Pavor state, but the numeric stack is not displayed. The status mapping for Pavor is a single entry, not one entry per die size.

### Sephral's Roll Requests integration

When **Sephral's Roll Requests** is active and its switch is enabled, the request window offers the OP2 **Atributos**, **Perícias** and **Aptidões** available to the current game mode. The adapter also includes actor-specific NPC skills and custom Aptidões when the selected actors are shown in the request window. Player-character scopes include OP2 character actors; selected NPCs can be asked to roll as well.

Every requested test is executed through the system's own `game.op2.rolarTeste` API. Players keep the native OP2 test dialog, including paired attributes, conditions, Pavor, stored dice and other system choices. NPC auto-rolls and GM quick rolls use the system's quick configuration. Roll Requests collects the resulting totals and applies its group, contest and visibility rules. Formula requests remain available through Roll Requests' generic formula adapter.

A DT selected by the GM in the Roll Requests window is treated as an **action-owned DT**, not as a manually entered DT. It is passed explicitly to the native OP2 test, never tagged with the manual-origin marker, and therefore follows **DT Controlada pelo Mestre**: players do not see the threshold or ordinary success/failure in either the OP2 roll card or the Roll Requests card, while the GM retains the requested value and result. Critical successes and critical failures remain visible according to OP2's rules. With Master Controlled DT disabled, a hidden Roll Requests DT continues to use the existing native **sem DT** path.

When the request has no DT, the adapter leaves the OP2 default dialog blank under Master Controlled DT. A DT the player then types into that native dialog is genuinely manual and retains the feature's manual-DT exception. Advantage/disadvantage and saving-throw damage controls are not offered because OP2 does not define those generic Roll Requests categories.

The integration is optional and adds no hard dependency. Since Roll Requests does not currently expose a public adapter-registration API, Paranormal Tweaks adds its OP2 adapter to the module's exported adapter registry at runtime. This is guarded by checks for the expected exports; if a future Roll Requests version changes that internal shape, the bridge is skipped safely and normal OP2 rolls continue to work.

The separate **Tema adaptativo OP2 para Sephral's Roll Requests** switch styles the request window and Roll Requests chat cards. The request window follows the same surface palette as the OP2 Investigation panel: the Moderno mode uses ink, dark panel and raised-panel surfaces with its red accent; Vigília uses charcoal-green, silver/bone and the beta typography. The window header follows the panel's raised surface, and the main window content follows the panel background. When Foundry is in its light theme, the request window uses the matching OP2 light surfaces. The existing Moderno category colors for **Attributes, Skills and Formula** (including their blue/green/red identities) are preserved.

The chat card uses the same envelope treatment as native OP2 messages: its outer Foundry chat element receives the `.op2` marker when it contains a Roll Requests card, so the system's own chat stylesheet controls the message background, border, sender, timestamp and metadata. The inner SRR card maps its surface and text variables to the inherited OP2 tokens, rather than approximating the system colors. This keeps Moderno on the exact dark card palette even inside Foundry's `.theme-light` log, and makes Vigília follow the beta's own dark/light tokens. The card title receives the OP2 label treatment: the torn red tag in Moderno and the woven knot ribbon in Vigília. In Vigília's light palette, that ribbon uses the system's petroleum-blue `--op2-faixa` color (`#4c6874`); the darker charcoal (`#5f5e57`) is retained only for Vigília dark mode. The inner card also uses the native OP2 left rail: a 3px line in `--op2-linha-forte`, matching `.op2-card` instead of Sephral's default 1px border.

The SRR card is re-decorated after every stored response (not just on its initial render), so its derived result details appear as soon as the roll is recorded. RA/RB are read from the live OP2 result or reconstructed from serialized OP2 dice for remote clients, including the Pavor/discarded-die rules.

The RA/RB line now mirrors the official OP2 `.op2-card__leituras`: labels use the muted display-text token, while the numeric values use the full-strength OP2 text token and mono typeface. This avoids inheriting Sephral's darker `--srr-muted` color for both labels and values, especially in Moderno.

For OP2 test results, the card shows the **total, RA and RB** for every viewer already allowed to see that total. The OP2 **Crítico** and **Desastre** outcomes receive their own labels and remain visible under DT Controlada pelo Mestre, even when the DT itself is hidden. Ordinary **Sucesso/Falha** follows the feature's visibility rules: the GM retains the complete verdict, while players do not see the ordinary verdict when the default/action-owned DT is controlled by the GM; a genuinely manual DT keeps its existing exception. Blind/silent requests continue to obey Roll Requests' total-visibility rules.

In **Moderno**, each character's **Perfil** colors their own row in the Roll Requests card and their tile in the request window. **Executor** keeps the current red Roll button (`#c8321e`), **Analista** uses the OP2 blue (`#367dde`) and **Vigilante** the OP2 green (`#4b7d20`). The same profile color is used for the row's left indicator bar and failure marker. Linked actors and unlinked tokens both resolve their own actor's profile; actors without an OP2 profile keep the standard Roll Requests styling.

In **Vigília**, profile-specific colors are deliberately disabled: all characters use the same colors from the Vigília palette for the Roll button, left indicator bar and failure/disaster marker.

The integration also checks the Roll Requests scene-control tool. If the external module is active and its **Scene Control** preference is enabled, Paranormal Tweaks restores the **Solicitar rolagem** tool only when the native SRR tool is missing. The fallback supports Foundry's V13 array and V14 record control structures, and avoids duplicate buttons.

### Glimpse: Map Note Preview integration

When **Glimpse: Map Note Preview** is active and the Paranormal Tweaks integration is enabled, hovering an Ordem Paranormal 2 map marker linked to a **Ponto de Interesse** displays the item's player-facing **Descrição Básica** as the Glimpse card text if the marker has no Journal Entry selected. When the note has no image configured in Glimpse, the card also uses the POI Item's own artwork (`img`) as its image. An image explicitly configured in Glimpse takes priority. A marker with a Journal Entry continues to use Glimpse's normal journal/page content. Access Challenges and unrelated notes are not adapted.

The adapter reads the marker's OP2 Item UUID and gives Glimpse a transient text-page view of `system.descricaoBasica`. It does not create, link, or modify Journal Entries, map Notes or Items. The GM-only **Descrição Contextual**, investigation information rows and tool reactions are not used. The marker's existing OP2 visibility/reveal rules remain authoritative: the card does not make an unrevealed marker visible. Updating the POI refreshes its currently open Glimpse card.

Glimpse's own note presentation settings (layout, image, excerpt length, discovery and style) remain in control. This adapter only supplies the missing text source for unlinked OP2 POI markers. Since Glimpse's current package targets Foundry V14+, this integration is available on V14 when both modules are active; Paranormal Tweaks remains usable without Glimpse and on its other supported Foundry versions.

### Token Action HUD Core integration

The optional **Token Action HUD Core 2.1+** adapter registers the Ordem Paranormal 2 action groups for supported player characters and NPCs. It uses the system's exposed `game.op2` APIs instead of reimplementing the system's tests, attacks or scene actions.

The HUD organizes available actions into **Geral**, **Habilidades**, **Inventário**, **Investigação**, **Combate**, **Furtividade**, **Perseguição**, **Desafios de Acesso** and **Relações**. The actions adapt to the current OP2 mode and active action scene, including the modern and beta Vigília combat flows. Under **Geral → Utilidades**, characters also get **Guardar Dado**: choose a bonus die from d4 to d12 and optionally label it. The stored die is added to the character's OP2 bonus-dice list and can be selected in a later test.

Test rolls respect the system's quick-roll/dialog preference. Descriptions for abilities, equipment and tools are sent as chat cards using Foundry's current roll visibility mode; the card's **Usar** action is available to its author and delegates item use to the system's combat action.

The world setting **Integração com Token Action HUD** enables or disables the adapter without disabling the rest of Paranormal Tweaks. Token Action HUD Core is optional; the rest of the module works normally when it is not installed.


### Hideout rolls: prevent duplicate Dice So Nice animations

In the system's current hideout flow:

1. `game.op2.vigilia.testeDeEsconderijo` calls `rolarTeste(..., semCard: true)`.
2. The central test roller animates its `OP2Roll` directly with `game.dice3d.showForRoll()`.
3. The hideout action then creates a Vigília card containing that same roll.
4. Dice So Nice sees the roll again in the new chat message and animates it a second time.

The module listens to Foundry's `preCreateChatMessage` hook. It adds the official
`dice-so-nice.skip` flag only when all of these match:

- the active system is `ordem-paranormal-2e`;
- the installed system exposes `game.op2.vigilia.testeDeEsconderijo`;
- the message is a system Vigília card;
- one of the message rolls has the localized hideout-test label;
- Dice So Nice is active.

The hook changes the pending message with Foundry's `updateSource` API. It does not replace
`ChatMessage.create`, patch `Roll`, change the system's functions, or suppress unrelated rolls.

### Prontidão Visual Clarity

The world-level **Prontidão Visual Clarity** switch is available under **Configurações do Paranormal Tweaks → Efeitos Visuais**. When a player uses Prontidão in the OP2 post-roll dialog, the module animates the replacement die through Dice So Nice and waits for that animation promise to finish before updating the visible OP2 roll result. The post-roll dialog and the eventual chat card therefore use the same completed result.

After a successful re-roll, the original test title receives the localized **- PRONTIDÃO** suffix (for example, **ANIMAIS - PRONTIDÃO**). The suffix is added only once and does not replace the original test name. When Dice So Nice is not installed or active, the system's native re-roll is preserved and the card is still labeled. Disabling the feature restores the native re-roll and leaves the card title unchanged.

## Development

Install Node.js 22 and run:

```sh
npm test
```

GitHub Actions validates manifest JSON, JavaScript syntax and unit tests on pushes and pull requests.
The Blind Roll signing/verification and a simulated player → active GM → player relay are covered by automated tests without requiring a running Foundry world. The in-world behavior still requires a manual multiplayer pass with Dice So Nice enabled; use the [Foundry runtime QA checklist](docs/FOUNDRY-QA.md) and record the results separately.

## Releases

Stable and beta releases are created manually from GitHub Actions:

1. Open **Actions → Create Paranormal Tweaks Release**.
2. Select patch, minor or major.
3. Enable prerelease for a beta build.
4. Run the workflow from `main`.

Beta releases use the fixed suffix `-beta`, without numbered beta iterations.
Each new beta advances the patch version (for example, `0.2.0` → `0.2.1-beta`
→ `0.2.2-beta`). To promote the current beta to stable, disable prerelease and choose
**patch** (for example, `0.2.2-beta` → `0.2.2`). Choosing **minor** or **major**
starts a new version line.

For installation, use the stable manifest URL:
`https://raw.githubusercontent.com/LHartKai/paranormal-tweaks/main/module.json`.
The release also publishes a `module.json` asset with that exact filename so the
`releases/latest/download/module.json` URL remains available.

The workflow updates the version and download URL in `module.json`, packages the module,
and publishes a GitHub Release containing `paranormal-tweaks.zip` and a release manifest.
The ZIP is validated to contain one top-level `paranormal-tweaks/` directory, with
`module.json` and all module files inside that directory.

No release is created by an ordinary push or merge. This is intentional to prevent accidental
publishing while tweaks are still under development.

## Project boundary

Do not copy files from the upstream system into this repository or commit changes to the
upstream system. All improvements must remain in this independent module.

### Original creature names in action scenes

The **Preservar nomes originais nas Cenas de Ação** switch prevents the OP2 system from appending sequential numbers (1, 2, 3...) to duplicate creatures created for an action scene. It restores the source actor name on both canvas tokens and no-canvas actor copies, and only touches documents carrying the action-scene flags. Ordinary actor and token names are unchanged.

Nik's Token Tags currently assigns its letter overlays to native Foundry Combatants. OP2 action scenes keep their participants in a custom scene actor and create tokens directly, without adding native Combatants. This switch therefore removes the OP2 numeric suffixes, but does not by itself make Nik's Token Tags assign letter overlays inside action scenes; that requires support for this custom participant flow in Nik's module.

### Critical and disaster sound timing

When Dice So Nice is active, the OP2 critical-success bell and critical-failure/disaster dissonant sound wait until the corresponding 3D roll animation has completed. The system's visual effects still appear at their normal time. Other sounds—including Pavor, damage and scene sounds—keep their existing timing. Playback reuses the system's own exported sound function, so the OP2 client settings for sound effects and volume remain authoritative. Without Dice So Nice, the system's original immediate sound behavior is preserved.

### PV/PD resource bar dragging

On editable Ordem Paranormal 2 character and NPC sheets, PV and PD keep their existing tally buttons: clicking a pip still sets the value (and clicking the currently selected pip still decreases it by one). A pointer drag across the same pips now previews the new value continuously and writes it once when released. Dragging to the left of the first pip sets the resource to zero. The feature uses the `renderActorSheetV2` hook and updates only `system.recursos.<pv|pd>.value`; it does not alter maximum values or system sheet templates.

### Enhanced PV/PD controls

The GM can enable **Controle de PV e PD Aprimorados** under **Configurar funcionalidades → Tweaks**. On editable character and NPC sheets, all four resource inputs accept signed adjustments: enter `+5` to add five or `-5` to subtract five from **PV Atual**, **PV Máximo**, **PD Atual** or **PD Máximo**. An unsigned number (for example, `15`) retains the system's normal behavior and sets the field to that absolute value. Maximum values are never reduced below zero. The setting is independent from PV/PD bar dragging, which continues to work as before.

### OP2 form layout

Normalizes Ordem Paranormal 2 application forms so labels, inputs, help text and fieldset legends do not overlap. Item sheets use responsive field grids, and the event editor keeps its header, numeric controls and rich-text area within the available window width. It also corrects standalone attribute-roll cards: when OP2 leaves an unresolved `OP2.PERICIAS.*`/`OP2.Pericia.*` key in the title, the card and die tooltip use the localized attribute name (**Físico**, **Mente** or **Emoção**). Paired skill + attribute tests and custom roll titles are left unchanged. The tweak injects scoped CSS and applies the narrow card-label adapter only while the existing **Correção de layout dos formulários do OP2** setting is enabled; it does not modify system templates or document data.

### Blind injury, trauma and nonlethal table rolls

The world setting **Rolagens de Lesão e Trauma em Blind Roll** applies only to these three Vigília table actions:

- **Rolar Lesão** (1d20)
- **Rolar Trauma** (1d20)
- **Dano Não Letal** (2d20, keeping the highest)

When enabled, the original result card is whispered to GMs and marked as a Blind Roll. Players do not receive the result card. The originating client plays its own local animation; the active GM then verifies the actual GM-visible ChatMessage and relays the evaluated `Roll` with an ephemeral ECDSA P-256 signature. Each client verifies the signature, packet age and one-time nonce before calling Dice So Nice's low-level `showForRoll` locally, without synchronization: GMs render normal dice (`ghost: false`), while players render forced Ghost Dice (`ghost: true`). The GM signs only a GM-visible Blind Roll message authored by a GM or by a user who owns the actor in the message speaker. The private signing key remains in the active GM client's memory; only its public verification key is stored in a GM-controlled world setting. This explicitly overrides Dice So Nice's global **Show Ghost dice for hidden rolls** preference for these three actions only; it does not change anyone's settings.

The chat message keeps the original Roll for the GM's result card, but Paranormal Tweaks sets `dice-so-nice.skip` on that message because the explicit local animations and GM-signed relay are the sole animation source. Unsigned or modified module-socket packets, stale packets and repeated nonces are rejected. This prevents Dice So Nice from animating the same Roll a second time when the chat card is created. The module does not create a second Roll, calculate a substitute result or implement its own dice renderer. Attacks, stealth tests and unrelated Vigília rolls keep their normal visibility and dice behavior. A client's separate **Dice visibility → Hide all** preference still disables 3D dice on that client.

### DT Controlada pelo Mestre

The world setting **DT Controlada pelo Mestre** is disabled by default. When enabled, the module distinguishes the origin of a DT rather than judging by its numeric value:

- **DT padrão herdada do sistema:** becomes `dt: null`, following the same no-DT mechanics as an opposed test. This includes ordinary reads of `dtPadrao` and the direct inherited-default use in **Salto de Fé**.
- **DT própria de uma ação:** fixed, object/challenge, scene/obstacle, choice-dependent, calculated/progressive, situationally modified and per-information DTs remain active for the roll's mechanics. Their numeric values and ordinary success/failure verdicts are concealed from players.
- **Critical success and critical failure:** remain visible to players for action-owned DT tests.
- **DT entered manually in the generic test dialog:** keeps the system's normal behavior. The field starts blank when it would otherwise inherit the system default; leaving it blank means no DT, while entering a value (including `0`) preserves the entered DT and normal result visibility.

The per-information comparison mechanics of **Examinar** remain intact; the feature only hides the ordinary success/failure verdict where those individual thresholds apply.

**Dice remain fully visible:** the values rolled on each die, discarded dice, the total, RA/RB and the Dice So Nice 3D animation are not hidden or modified. This feature only conceals DT labels/values and ordinary success/failure verdicts in the player-facing interface.

The feature does not alter Foundry's selected roll mode or message visibility. Public, Private, Blind and Self rolls continue to follow the mode selected by the user. It does not rewrite `rollMode`, whisper recipients or the Blind flag.

**Technical visibility limitation:** action-owned DT values remain in the underlying ChatMessage data delivered to clients. They are hidden during normal play, but a user deliberately inspecting browser data or network traffic can recover them. This is a presentation/GM-guidance feature, not server-side secrecy. The dice results themselves are intentionally public and remain visible.



### Pavor, injuries and traumas mapped to Status Effects

A second, independent configuration screen lets the GM link **Pavor**, each permanent **Lesão**, and each permanent **Trauma** to native Foundry Status Effects. These links are stored separately from the condition mappings and work in both directions: changing OP2 state activates/deactivates the assigned native Status Effect, while applying, disabling or removing a linked effect through Foundry's **Assign Status Effects** menu updates the corresponding OP2 state. Assigning the linked Pavor Status Effect while the character has none starts it at **d6 (2)**, matching the native system. The d4 remains a valid lower step and maps to counter value 1 when the character already has that die.

Pavor uses one mapped Status Effect for every die size. When [Status Icon Counters](https://foundryvtt.com/packages/statuscounter) is active, the module updates that effect's counter instead of creating duplicate effects:

| Pavor die | Display on the selected icon |
|---|---|
| d4 | 1 |
| d6 | 2 |
| d8 | 3 |
| d10 | 4 |
| d12 | 5 |

The module synchronizes the numeric stack in both directions: changes to the Pavor die update the counter, and manual counter increments/decrements update the ficha's Pavor die. Counter visibility is entirely controlled by Status Icon Counters and its settings. If Status Icon Counters is not active, the chosen Pavor icon still follows the character's Pavor state, but the numeric stack is not displayed. The status mapping for Pavor is a single entry, not one entry per die size.

### Sephral's Roll Requests integration

When **Sephral's Roll Requests** is active and its switch is enabled, the request window offers the OP2 **Atributos**, **Perícias** and **Aptidões** available to the current game mode. The adapter also includes actor-specific NPC skills and custom Aptidões when the selected actors are shown in the request window. Player-character scopes include OP2 character actors; selected NPCs can be asked to roll as well.

Every requested test is executed through the system's own `game.op2.rolarTeste` API. Players keep the native OP2 test dialog, including paired attributes, conditions, Pavor, stored dice and other system choices. NPC auto-rolls and GM quick rolls use the system's quick configuration. Roll Requests collects the resulting totals and applies its group, contest and visibility rules. Formula requests remain available through Roll Requests' generic formula adapter.

A DT selected by the GM in the Roll Requests window is treated as an **action-owned DT**, not as a manually entered DT. It is passed explicitly to the native OP2 test, never tagged with the manual-origin marker, and therefore follows **DT Controlada pelo Mestre**: players do not see the threshold or ordinary success/failure in either the OP2 roll card or the Roll Requests card, while the GM retains the requested value and result. Critical successes and critical failures remain visible according to OP2's rules. With Master Controlled DT disabled, a hidden Roll Requests DT continues to use the existing native **sem DT** path.

When the request has no DT, the adapter leaves the OP2 default dialog blank under Master Controlled DT. A DT the player then types into that native dialog is genuinely manual and retains the feature's manual-DT exception. Advantage/disadvantage and saving-throw damage controls are not offered because OP2 does not define those generic Roll Requests categories.

The integration is optional and adds no hard dependency. Since Roll Requests does not currently expose a public adapter-registration API, Paranormal Tweaks adds its OP2 adapter to the module's exported adapter registry at runtime. This is guarded by checks for the expected exports; if a future Roll Requests version changes that internal shape, the bridge is skipped safely and normal OP2 rolls continue to work.

The separate **Tema adaptativo OP2 para Sephral's Roll Requests** switch styles the request window and Roll Requests chat cards. The request window follows the same surface palette as the OP2 Investigation panel: the Moderno mode uses ink, dark panel and raised-panel surfaces with its red accent; Vigília uses charcoal-green, silver/bone and the beta typography. The window header follows the panel's raised surface, and the main window content follows the panel background. When Foundry is in its light theme, the request window uses the matching OP2 light surfaces. The existing Moderno category colors for **Attributes, Skills and Formula** (including their blue/green/red identities) are preserved.

The chat card uses the same envelope treatment as native OP2 messages: its outer Foundry chat element receives the `.op2` marker when it contains a Roll Requests card, so the system's own chat stylesheet controls the message background, border, sender, timestamp and metadata. The inner SRR card maps its surface and text variables to the inherited OP2 tokens, rather than approximating the system colors. This keeps Moderno on the exact dark card palette even inside Foundry's `.theme-light` log, and makes Vigília follow the beta's own dark/light tokens. The card title receives the OP2 label treatment: the torn red tag in Moderno and the woven knot ribbon in Vigília. In Vigília's light palette, that ribbon uses the system's petroleum-blue `--op2-faixa` color (`#4c6874`); the darker charcoal (`#5f5e57`) is retained only for Vigília dark mode. The inner card also uses the native OP2 left rail: a 3px line in `--op2-linha-forte`, matching `.op2-card` instead of Sephral's default 1px border.

The SRR card is re-decorated after every stored response (not just on its initial render), so its derived result details appear as soon as the roll is recorded. RA/RB are read from the live OP2 result or reconstructed from serialized OP2 dice for remote clients, including the Pavor/discarded-die rules.

For OP2 test results, the card shows the **total, RA and RB** for every viewer already allowed to see that total. The OP2 **Crítico** and **Desastre** outcomes receive their own labels and remain visible under DT Controlada pelo Mestre, even when the DT itself is hidden. Ordinary **Sucesso/Falha** follows the feature's visibility rules: the GM retains the complete verdict, while players do not see the ordinary verdict when the default/action-owned DT is controlled by the GM; a genuinely manual DT keeps its existing exception. Blind/silent requests continue to obey Roll Requests' total-visibility rules.

In **Moderno**, each character's **Perfil** colors their own row in the Roll Requests card and their tile in the request window. The colors use the OP2 profile tokens directly: **Executor** red, **Analista** blue and **Vigilante** green. The same profile color is used for the row's left indicator bar and failure marker. Actor UUIDs are resolved through Foundry's UUID API or world collections, including unlinked token actors, so an unresolved actor does not fall back to another profile's color.

In **Vigília**, profile-specific colors are deliberately disabled. The row's left indicator is forced to the beta's neutral silver rail for pending, successful, failed and already-rolled states; all characters use the unified Vigília palette regardless of their Perfil.

The secondary action buttons inside chat cards (choice buttons such as **DANO RA/RB**, **Roll the rest**, and damage apply/undo actions) use the native OP2 button treatment: the base surface and border follow the active mode, hover changes the border and text without an unwanted colored fill, and pressed/focus states use the mode's own red/steel/blue accent. The primary per-character **Roll** button remains filled and keeps the Moderno profile color, while Vigília keeps its unified beta accent.

The integration also checks the Roll Requests scene-control tool. If the external module is active and its **Scene Control** preference is enabled, Paranormal Tweaks restores the **Solicitar rolagem** tool only when the native SRR tool is missing. The fallback supports Foundry's V13 array and V14 record control structures, and avoids duplicate buttons.

### Glimpse: Map Note Preview integration

When **Glimpse: Map Note Preview** is active and the Paranormal Tweaks integration is enabled, hovering an Ordem Paranormal 2 map marker linked to a **Ponto de Interesse** displays the item's player-facing **Descrição Básica** as the Glimpse card text if the marker has no Journal Entry selected. When the note has no image configured in Glimpse, the card also uses the POI Item's own artwork (`img`) as its image. An image explicitly configured in Glimpse takes priority. A marker with a Journal Entry continues to use Glimpse's normal journal/page content. Access Challenges and unrelated notes are not adapted.

The adapter reads the marker's OP2 Item UUID and gives Glimpse a transient text-page view of `system.descricaoBasica`. It does not create, link, or modify Journal Entries, map Notes or Items. The GM-only **Descrição Contextual**, investigation information rows and tool reactions are not used. The marker's existing OP2 visibility/reveal rules remain authoritative: the card does not make an unrevealed marker visible. Updating the POI refreshes its currently open Glimpse card.

Glimpse's own note presentation settings (layout, image, excerpt length, discovery and style) remain in control. This adapter only supplies the missing text source for unlinked OP2 POI markers. Since Glimpse's current package targets Foundry V14+, this integration is available on V14 when both modules are active; Paranormal Tweaks remains usable without Glimpse and on its other supported Foundry versions.

### Token Action HUD Core integration

The optional **Token Action HUD Core 2.1+** adapter registers the Ordem Paranormal 2 action groups for supported player characters and NPCs. It uses the system's exposed `game.op2` APIs instead of reimplementing the system's tests, attacks or scene actions.

The HUD organizes available actions into **Geral**, **Habilidades**, **Inventário**, **Investigação**, **Combate**, **Furtividade**, **Perseguição**, **Desafios de Acesso** and **Relações**. The actions adapt to the current OP2 mode and active action scene, including the modern and beta Vigília combat flows. Under **Geral → Utilidades**, characters also get **Guardar Dado**: choose a bonus die from d4 to d12 and optionally label it. The stored die is added to the character's OP2 bonus-dice list and can be selected in a later test.

Test rolls respect the system's quick-roll/dialog preference. Descriptions for abilities, equipment and tools are sent as chat cards using Foundry's current roll visibility mode; the card's **Usar** action is available to its author and delegates item use to the system's combat action.

The world setting **Integração com Token Action HUD** enables or disables the adapter without disabling the rest of Paranormal Tweaks. Token Action HUD Core is optional; the rest of the module works normally when it is not installed.


### Hideout rolls: prevent duplicate Dice So Nice animations

In the system's current hideout flow:

1. `game.op2.vigilia.testeDeEsconderijo` calls `rolarTeste(..., semCard: true)`.
2. The central test roller animates its `OP2Roll` directly with `game.dice3d.showForRoll()`.
3. The hideout action then creates a Vigília card containing that same roll.
4. Dice So Nice sees the roll again in the new chat message and animates it a second time.

The module listens to Foundry's `preCreateChatMessage` hook. It adds the official
`dice-so-nice.skip` flag only when all of these match:

- the active system is `ordem-paranormal-2e`;
- the installed system exposes `game.op2.vigilia.testeDeEsconderijo`;
- the message is a system Vigília card;
- one of the message rolls has the localized hideout-test label;
- Dice So Nice is active.

The hook changes the pending message with Foundry's `updateSource` API. It does not replace
`ChatMessage.create`, patch `Roll`, change the system's functions, or suppress unrelated rolls.

### Prontidão Visual Clarity

The world-level **Prontidão Visual Clarity** switch is available under **Configurações do Paranormal Tweaks → Efeitos Visuais**. When a player uses Prontidão in the OP2 post-roll dialog, the module animates the replacement die through Dice So Nice and waits for that animation promise to finish before updating the visible OP2 roll result. The post-roll dialog and the eventual chat card therefore use the same completed result.

After a successful re-roll, the original test title receives the localized **- PRONTIDÃO** suffix (for example, **ANIMAIS - PRONTIDÃO**). The suffix is added only once and does not replace the original test name. When Dice So Nice is not installed or active, the system's native re-roll is preserved and the card is still labeled. Disabling the feature restores the native re-roll and leaves the card title unchanged.

## Development

Install Node.js 22 and run:

```sh
npm test
```

GitHub Actions validates manifest JSON, JavaScript syntax and unit tests on pushes and pull requests.
The Blind Roll signing/verification and a simulated player → active GM → player relay are covered by automated tests without requiring a running Foundry world. The in-world behavior still requires a manual multiplayer pass with Dice So Nice enabled; use the [Foundry runtime QA checklist](docs/FOUNDRY-QA.md) and record the results separately.

## Releases

Stable and beta releases are created manually from GitHub Actions:

1. Open **Actions → Create Paranormal Tweaks Release**.
2. Select patch, minor or major.
3. Enable prerelease for a beta build.
4. Run the workflow from `main`.

Beta releases use the fixed suffix `-beta`, without numbered beta iterations.
Each new beta advances the patch version (for example, `0.2.0` → `0.2.1-beta`
→ `0.2.2-beta`). To promote the current beta to stable, disable prerelease and choose
**patch** (for example, `0.2.2-beta` → `0.2.2`). Choosing **minor** or **major**
starts a new version line.

For installation, use the stable manifest URL:
`https://raw.githubusercontent.com/LHartKai/paranormal-tweaks/main/module.json`.
The release also publishes a `module.json` asset with that exact filename so the
`releases/latest/download/module.json` URL remains available.

The workflow updates the version and download URL in `module.json`, packages the module,
and publishes a GitHub Release containing `paranormal-tweaks.zip` and a release manifest.
The ZIP is validated to contain one top-level `paranormal-tweaks/` directory, with
`module.json` and all module files inside that directory.

No release is created by an ordinary push or merge. This is intentional to prevent accidental
publishing while tweaks are still under development.

## Project boundary

Do not copy files from the upstream system into this repository or commit changes to the
upstream system. All improvements must remain in this independent module.
