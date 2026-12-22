# Paranormal Tweaks

Independent Foundry VTT module with compatibility fixes and enhancements for the
[Ordem Paranormal 2e system](https://github.com/SergioSJS/ordem-paranormal-2e-fvtt).

This project is a separate module. It does **not** fork, vendor, copy, or modify the system.
It runs alongside it and uses Foundry hooks and narrowly-scoped compatibility adapters.

## Requirements

- Foundry VTT 13+ (verified target: 14)
- [Ordem Paranormal 2e](https://github.com/SergioSJS/ordem-paranormal-2e-fvtt) 0.11.2+
- Status Icon Counters is optional; it displays the Pavor die level as a stack count on its mapped status icon.
- Dice So Nice is optional; Blind Roll cards remain GM-only without it, while Ghost Dice requires Dice So Nice 5.0 or newer.

## Included tweaks

## Modular feature settings

The GM can open **Configurar funcionalidades** in the module settings. The window groups independent world-level switches into three tabs:

- **Efeitos Visuais:** Blind Roll with Ghost Dice for injury/trauma/nonlethal rolls; the duplicate-animation fix for hideout tests; visual dice for the character's saved bonus pool below canvas tokens.
- **Efeitos Sonoros:** delay the critical-success bell and critical-failure/disaster sound until Dice So Nice completes. This controls timing only; the OP2 sound settings still determine whether sounds play.
- **Tweaks:** OP2/Foundry Status Effect synchronization, OP2 form layout normalization (including the FÍSICO/MENTE/EMOÇÃO card-header correction), Prontidão chat-card identification and independently configurable Dice So Nice re-roll animation, PV/PD bar dragging and relative-value entry, preservation of original creature names in action scenes, DT Controlada pelo Mestre, and Token Action HUD integration.

Each switch controls only its named feature. The **Sincronização de Condições e Status Effects** switch is also available directly inside both mapping windows (conditions and Pavor/injuries/traumas). Disabling it pauses synchronization in both directions without deleting saved links or removing effects already applied; re-enabling it reconciles the current actors again. Existing setting keys for Blind Roll, Token Action HUD and DT Controlada pelo Mestre are preserved, so existing worlds retain their saved choices. The OP2 system's own visual/audio settings remain independent of this module's switches.

### Original creature names in action scenes

The **Preservar nomes originais nas Cenas de Ação** switch prevents the OP2 system from appending sequential numbers (1, 2, 3...) to duplicate creatures created for an action scene. It restores the source actor name on both canvas tokens and no-canvas actor copies, and only touches documents carrying the action-scene flags. Ordinary actor and token names are unchanged.

Nik's Token Tags currently assigns its letter overlays to native Foundry Combatants. OP2 action scenes keep their participants in a custom scene actor and create tokens directly, without adding native Combatants. This switch therefore removes the OP2 numeric suffixes, but does not by itself make Nik's Token Tags assign letter overlays inside action scenes; that requires support for this custom participant flow in Nik's module.

### Critical and disaster sound timing

When Dice So Nice is active, the OP2 critical-success bell and critical-failure/disaster dissonant sound wait until the corresponding 3D roll animation has completed. The system's visual effects still appear at their normal time. Other sounds—including Pavor, damage and scene sounds—keep their existing timing. Playback reuses the system's own exported sound function, so the OP2 client settings for sound effects and volume remain authoritative. Without Dice So Nice, the system's original immediate sound behavior is preserved.

### PV/PD resource bar dragging

On editable Ordem Paranormal 2 character and NPC sheets, PV and PD keep their existing tally buttons: clicking a pip still sets the value (and clicking the currently selected pip still decreases it by one). A pointer drag across the same pips now previews the new value continuously and writes it once when released. Dragging to the left of the first pip sets the resource to zero. The feature uses the `renderActorSheetV2` hook and updates only `system.recursos.<pv|pd>.value`; it does not alter maximum values or system sheet templates.

### Relative PV/PD entry

On editable Ordem Paranormal 2 character and NPC sheets, the current PV and PD fields also accept signed adjustments. Entering `+5` adds five to the resource's current value; entering `-5` subtracts five. The adjustment is calculated from the latest stored value, then the field returns to displaying the resulting total. Unsigned numbers continue to set an exact value, and maximum PV/PD fields are unchanged. The feature can be disabled independently in **Tweaks**.

### Prontidão: animate re-rolled dice

The module adapts the system's native `OP2Roll.rerrolarDado` method so a Prontidão re-roll is
shown through Dice So Nice. The replacement result is applied to the visible test only after
the Dice So Nice animation promise completes. The chat card's existing title badge also gains
the **PRONTIDÃO** suffix only when the ability was actually used (for example,
`ANIMAIS - PRONTIDÃO`). This suffix has its own **Identificar uso de Prontidão nos cards**
switch under **Tweaks**; disabling it does not disable the Dice So Nice animation. The 3D
animation has a separate **Animação de dados nas rerrolagens de Prontidão** switch in the
same tab, enabled by default. Disabling it keeps the system's native re-roll and result, but
skips the Dice So Nice animation. If Dice So Nice is unavailable or reports an error, the
result flow continues without blocking the test.

### Stored bonus dice below tokens

The **Exibir dados guardados abaixo dos Tokens** visual feature reads the character's native
`system.estado.bonus` array and draws one OP2-shaped die beneath each represented token.
Die shape and typography follow the system's `.op2-dado` styling; the row stays centered
below the token as it moves or changes size. The system remains the only source of truth:
this feature does not add, remove, consume, roll, or persist dice, and it does not change
the character sheet or test behavior. Owners can remove an individual stored die by clicking its overlay badge while holding the
configurable **Remover dado guardado** key (Left Alt by default). Rebind it in Foundry's
**Configure Controls** panel. Clearing that keybinding makes any direct click remove a die;
the pointer changes to a clickable cursor only when the current gesture can remove it. The feature can be disabled
independently in the **Efeitos Visuais** tab.
### OP2 form layout

Normalizes Ordem Paranormal 2 application forms so labels, inputs, help text and fieldset legends do not overlap. This same **Correção de layout** switch also corrects standalone attribute roll card headers, showing **FÍSICO**, **MENTE** or **EMOÇÃO** instead of unresolved localization keys. The correction is part of this layout feature and has no separate toggle. Item sheets use responsive field grids, and the event editor keeps its header, numeric controls and rich-text area within the available window width. The tweak injects scoped CSS only for OP2 application windows; it does not modify system templates or document data.

### Blind injury, trauma and nonlethal table rolls

The world setting **Rolagens de Lesão e Trauma em Blind Roll** applies only to these three Vigília table actions:

- **Rolar Lesão** (1d20)
- **Rolar Trauma** (1d20)
- **Dano Não Letal** (2d20, keeping the highest)

When enabled, the original result card is whispered to GMs and marked as a Blind Roll. Players do not receive the result card. Paranormal Tweaks sends the original evaluated `Roll` to each connected client over its Foundry module socket and calls Dice So Nice's low-level `showForRoll` locally, without synchronization: GMs render normal dice (`ghost: false`), while players render forced Ghost Dice (`ghost: true`). This explicitly overrides Dice So Nice's global **Show Ghost dice for hidden rolls** preference for these three actions only; it does not change anyone's settings.

The chat message keeps the original Roll for the GM's result card, but Paranormal Tweaks sets `dice-so-nice.skip` on that message because the explicit local/socket API calls are the sole animation source. This prevents Dice So Nice from animating the same Roll a second time when the chat card is created. The module does not create a second Roll, calculate a substitute result or implement its own dice renderer. Attacks, stealth tests and unrelated Vigília rolls keep their normal visibility and dice behavior. A client's separate **Dice visibility → Hide all** preference still disables 3D dice on that client.

### DT Controlada pelo Mestre

The world setting **DT Controlada pelo Mestre** is disabled by default. When enabled, the module distinguishes the origin of a DT rather than judging by its numeric value:

- **DT padrão herdada do sistema:** becomes `dt: null`, following the same no-DT mechanics as an opposed test. This includes ordinary reads of `dtPadrao` and the direct inherited-default use in **Salto de Fé**.
- **DT própria de uma ação:** fixed, object/challenge, scene/obstacle, choice-dependent, calculated/progressive, situationally modified and per-information DTs remain active for the roll's mechanics. Their numeric values and ordinary success/failure verdicts are concealed from players.
- **Critical success and critical failure:** remain visible to players for action-owned DT tests.
- **DT entered manually in the generic test dialog:** keeps the system's normal behavior. The field starts blank when it would otherwise inherit the system default; leaving it blank means no DT, while entering a value (including `0`) preserves the entered DT and normal result visibility.

The per-information comparison mechanics of **Examinar** remain intact; the feature only hides the ordinary success/failure verdict where those individual thresholds apply.

The feature does not alter Foundry's selected roll mode or message visibility. Public, Private, Blind and Self rolls continue to follow the mode selected by the user. It does not rewrite `rollMode`, whisper recipients or the Blind flag.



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

### Token Action HUD Core integration

The optional **Token Action HUD Core 2.1+** adapter registers the Ordem Paranormal 2 action groups for supported player characters and NPCs. It uses the system's exposed `game.op2` APIs instead of reimplementing the system's tests, attacks or scene actions.

The HUD organizes available actions into **Geral**, **Habilidades**, **Inventário**, **Investigação**, **Combate**, **Furtividade**, **Perseguição**, **Desafios de Acesso** and **Relações**. Under **Geral → Utilidades**, player characters also get **Guardar Dado**, using the same die and label dialog as the OP2 character sheet. The actions adapt to the current OP2 mode and active action scene, including the modern and beta Vigília combat flows.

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

## Development

Install Node.js 22 and run:

```sh
npm test
```

GitHub Actions validates manifest JSON, JavaScript syntax and unit tests on pushes and pull requests.
The pure matching and flag-merging logic is tested without requiring a running Foundry world.
The in-world animation behavior still needs validation in Foundry with Dice So Nice enabled.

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

