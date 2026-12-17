# Paranormal Tweaks

Independent Foundry VTT module with compatibility fixes and enhancements for the
[Ordem Paranormal 2e system](https://github.com/SergioSJS/ordem-paranormal-2e-fvtt).

This project is a separate module. It does **not** fork, vendor, copy, or modify the system.
It runs alongside it and uses Foundry hooks and narrowly-scoped compatibility adapters.

## Requirements

- Foundry VTT 13+ (verified target: 14)
- [Ordem Paranormal 2e](https://github.com/SergioSJS/ordem-paranormal-2e-fvtt) 0.11.2+
- Dice So Nice is optional; only the compatibility tweak that needs it activates when it is enabled.
- Token Action HUD Core 2.1+ is optional; the OP2 adapter activates only when Core is installed and enabled.

## Included tweaks

### OP2 form layout normalization

Some application windows can display labels, controls, fieldset legends and help text on top
of one another when generic form styles interfere with the system's compact layout rules.
This tweak adds a narrowly-scoped style normalization for OP2 application windows. It restores
normal document flow for labels and controls, keeps fieldset legends in their own layout row,
and makes item-sheet field grids adapt to narrow windows. It does not alter templates, actor
data, settings, or upstream system files.

### Allow default DT 0

The Ordem Paranormal 2 system registers `dtPadrao` with a range starting at 2. This tweak
adjusts the registered Foundry setting configuration to allow 0 in its slider/input, while
preserving the system's existing default (7), maximum (20), step (1), and saved world value.
When the world default is 0, DT concealment is applied per client: players do not see
DT values in chat cards, item/actor sheets, test dialogs, investigation panels or tooltips,
including thresholds explicitly configured on Points of Interest and challenges. The GM keeps
the original view and can still inspect and edit every value. For chat cards backed by a DT
roll (including an explicit positive DT from a POI), the ordinary success/failure verdict and
its green/red accent are also concealed so the GM adjudicates the result; critical and
critical-failure notices remain visible. Values are never rewritten, and the adapter does not
change the system's roll/challenge logic or any upstream file.

### Token Action HUD Core integration

When Token Action HUD Core 2.1+ is active, Paranormal Tweaks registers a system adapter for
`ordem-paranormal-2e`. It exposes character/NPC attributes and mode-appropriate skills,
aptidões, item sheets, the system's generic "use skill or item" flow, and combat actions.
Test rolls are delegated to `game.op2.rolarTeste`; combat actions use the system's public
`game.op2` API. The adapter does not reproduce dice formulas or patch Token Action HUD Core.

The companion is optional. Without Token Action HUD Core, the rest of Paranormal Tweaks
continues to work normally.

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
The ZIP is validated to contain `module.json` and the module files directly at its root,
without an extra enclosing folder.

No release is created by an ordinary push or merge. This is intentional to prevent accidental
publishing while tweaks are still under development.

## Project boundary

Do not copy files from the upstream system into this repository or commit changes to the
upstream system. All improvements must remain in this independent module.
