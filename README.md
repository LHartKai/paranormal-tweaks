# Paranormal Tweaks

Independent Foundry VTT module with enhancements and compatibility fixes for the
[Ordem Paranormal 2e system](https://github.com/SergioSJS/ordem-paranormal-2e-fvtt).

This project is a separate module. It does **not** fork, vendor, copy, or modify the system.
It runs alongside it and uses Foundry hooks and narrowly-scoped compatibility adapters.

## Requirements

- Foundry VTT 13+ (verified target: 14)
- [Ordem Paranormal 2e](https://github.com/SergioSJS/ordem-paranormal-2e-fvtt) 0.11.2+
- Token Action HUD Core 2.1+ is optional; its OP2 actions are only available when Core is installed and enabled.
- Dice So Nice is optional; the hideout animation fix activates only when it is enabled.
- Status Icon Counters is optional; when active, it displays the Pavor die level as a stack count on the mapped status icon.

## Module settings

Open **Game Settings → Configure Settings → Module Settings → Paranormal Tweaks**.

Three world settings control optional feature groups. They are enabled by default:

- **DT 0 e ocultação de DT** — enables the zero minimum for the world's default DT and all related per-player DT concealment.
- **Integração com Token Action HUD** — enables the Ordem Paranormal 2 adapter and its actions in Token Action HUD Core.
- **Rolagens de Lesão e Trauma em Blind Roll** — sends injury-table (1d20), trauma-table (1d20) and nonlethal-damage (2d20, keep highest) result cards to GMs as blind rolls.

Disabling the DT 0 option restores the original minimum of the system's `dtPadrao` setting and turns off the concealment layer. The module does not rewrite the world's saved DT value; when a world already has 0 saved, that value remains until the GM changes it.

Disabling Token Action HUD stops the adapter from building or executing its actions. Reopen or refresh the HUD after changing this setting so its displayed action list is rebuilt.

Disabling Blind Roll leaves those three result-card types in the current Foundry chat visibility mode; other Vigília rolls are never forced to blind mode by this feature.

## Included features

### Condition and Active Effect synchronization

Paranormal Tweaks can link Ordem Paranormal 2 conditions to Foundry's native Status Effects.

- The GM can configure which native Status Effect represents each OP2 condition.
- Applying or removing an OP2 condition updates its linked native status.
- Creating, updating, disabling, suppressing or deleting a linked Active Effect updates the corresponding OP2 condition.
- Conditions without a mapping are preserved.
- The initial reconciliation merges existing OP2 conditions and native effects instead of discarding either side.
- World actors and synthetic actors belonging to scene tokens are supported.

The synchronization is bidirectional and uses Foundry's Active Effect and actor/token hooks.

### Pavor, injuries and traumas mapped to Status Effects

A second, independent configuration screen lets the GM link **Pavor**, each permanent **Lesão**, and each permanent **Trauma** to native Foundry Status Effects. These links are stored separately from the condition mappings and are driven by the OP2 character state: adding or removing one of these state markers activates or deactivates its assigned Status Effect.

Pavor uses one mapped Status Effect for every die size. When [Status Icon Counters](https://foundryvtt.com/packages/statuscounter) is active, the module updates that effect's counter instead of creating duplicate effects:

| Pavor die | Display on the selected icon |
|---|---|
| d4 | Plain icon, no number |
| d6 | 2 |
| d8 | 3 |
| d10 | 4 |
| d12 | 5 |
| d20 | 6 |

If Status Icon Counters is not active, the chosen Pavor icon still follows the character's Pavor state, but the numeric stack is not displayed. The status mapping for Pavor is a single entry, not one entry per die size.

### Token Action HUD Core integration

When Token Action HUD Core 2.1+ is active and the module setting is enabled, Paranormal Tweaks registers an OP2 adapter for player characters and NPCs. It delegates rolls and actions to the system's exposed `game.op2` APIs rather than reimplementing system rules or dice formulas.

The HUD is organized into these sections:

- **Geral:** attribute tests, mode-appropriate skill tests, aptidões, injury and trauma tests, and receiving a Pavor die when supported by the actor.
- **Habilidades:** the actor's abilities.
- **Inventário:** equipment and tools.
- **Investigação:** Ajudar, Recapitular and Compartilhar.
- **Combate:** Geral, A Distância and Corpo a Corpo. The beta Vigília flow exposes general and opposed actions, attacks, applicable maneuvers, Analisar, Investigar and release actions. Available actions do not disappear merely because the combat scene is in another phase.
- **Furtividade:** the hideout test before the first roll; afterward, actions configured for the current area and applicable actions such as Esconder-se, Distrair, Chamar Atenção, Ação Chamativa and Usar Runa.
- **Perseguição:** Avançar and the scene-enabled options Recuperar Fôlego, Sacrifício and Avisar da Vala.
- **Desafios de Acesso:** Alcançar (arriscado), Alcançar (seguro), Sustentar and opening the character's Investigation Actions directly on the Desafios tab.
- **Relações:** relations that have a positive degree and have not yet been invoked.

Clicking an ability, equipment item or tool sends its description to chat using the current Foundry roll visibility mode. The generated card has a **Usar** button visible to the player who sent it. That button calls the system's general combat action for using an item, allowing the action to be registered in an active combat scene.

Test rolls honor the system's quick-roll/dialog preference. Modern combat and beta Vigília combat use their respective system APIs.

The companion is optional. Without Token Action HUD Core, the rest of Paranormal Tweaks continues to work normally.

### Default DT 0 and related concealment

When enabled, this feature lowers the registered minimum of the OP2 `dtPadrao` setting to 0 while preserving the system's default (7), maximum (20), step (1) and saved world value.

When the world's default DT is 0, concealment is applied per client:

- Players do not see DT values in OP2 chat cards, item/actor sheets, test dialogs, investigation panels, challenge panels or tooltips.
- The same concealment covers thresholds explicitly configured on Points of Interest and challenges.
- Ordinary success/failure verdicts and their green/red accents are concealed on chat cards backed by a DT roll, including rolls that use an explicit positive DT.
- Critical and critical-failure notices remain visible.
- The GM retains the original view and can inspect and edit every value.

The module does not rewrite actor data, challenge data or the system's roll logic. The concealment is a presentation-layer behavior and can be disabled independently through the module settings.

### Blind injury, trauma and nonlethal table rolls

When enabled, the three Vigília table-result card types — **Rolar Lesão (1d20)**, **Rolar Trauma (1d20)** and **Dano Não Letal (2d20, o melhor)** — are sent as blind rolls visible only to GMs. The module matches the system's Vigília card type, its embedded roll and the localized injury/trauma table-row title. Attacks, stealth tests and unrelated Vigília cards keep their existing chat visibility.

### Bug fixes and compatibility

The following targeted fixes are grouped together because they correct interface or integration problems rather than add player-facing actions:

- **OP2 form layout:** prevents labels, fields, fieldset legends and help text from overlapping in system application windows; keeps item-sheet grids responsive and normalizes the event editor layout. It does not modify upstream templates or document data.
- **Duplicate Dice So Nice hideout animation:** recognizes the system's Vigília hideout-test card and adds the official `dice-so-nice.skip` flag to prevent the same roll from animating a second time. Other cards and rolls keep their normal Dice So Nice behavior.

## Development

Install Node.js 22 and run:

```sh
npm test
```

GitHub Actions validates manifest JSON, JavaScript syntax, unit tests and the Foundry package archive on pushes and pull requests. Unit tests cover the pure mapping and flag logic without requiring a running Foundry world. Behavior that depends on live Foundry windows, active modules and chat interactions still needs in-world validation.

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
The ZIP is validated to contain `module.json` and the module files directly at its root,
without an extra enclosing folder.

No release is created by an ordinary push or merge. This is intentional to prevent accidental
publishing while tweaks are still under development.

## Project boundary

Do not copy files from the upstream system into this repository or commit changes to the
upstream system. All improvements must remain in this independent module.
