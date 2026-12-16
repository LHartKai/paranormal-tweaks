# Paranormal Tweaks

Independent Foundry VTT module with opt-in compatibility fixes and enhancements for the
[Ordem Paranormal 2e system](https://github.com/SergioSJS/ordem-paranormal-2e-fvtt).

This project does **not** fork, vendor, copy, or modify the system. It runs alongside it
and uses Foundry hooks and narrowly-scoped compatibility adapters.

## Requirements

- Foundry VTT 13+
- [Ordem Paranormal 2e](https://github.com/SergioSJS/ordem-paranormal-2e-fvtt) 0.11.2+
- Dice So Nice is optional; tweaks that integrate with it activate only when installed.

## Included tweaks

### Hideout rolls: prevent duplicate Dice So Nice animations

The system's hideout test animates the roll directly before opening its Vigília card.
The card includes the same Roll again, which can cause Dice So Nice to animate it a second
time. The intended compatibility fix adds the official `dice-so-nice.skip` flag only to
that already-animated hideout card.

The implementation is intentionally narrow and does not suppress ordinary rolls.

## Development

The module is kept separate from the game system. Do not copy files from the system into
this repository or commit changes to the upstream system.
