# Changelog

## Unreleased

- Synchronize native Assign Status Effects changes back to linked OP2 Pavor, permanent injuries and traumas; newly assigned Pavor starts at d6 (counter value 2); d4 remains supported as counter value 1 when already present. The progression is d6 (2), d8 (3), d10 (4) and d12 (5). Keep counter visibility under Status Icon Counters control, and sync an existing Pavor die when its mapped effect is added.

- Force Ghost Dice for players on Blind Roll injury, trauma and nonlethal table actions, independent of the global Ghost Dice preference; GMs continue to see normal dice and result cards remain GM-only.

- Package ZIP contents at the archive root so Foundry installs files into the correct module directory.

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
