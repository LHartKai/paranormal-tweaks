/**
 * Pure helpers for the hideout Dice So Nice compatibility tweak.
 * Kept separate so the matching and flag preservation can be unit-tested
 * without loading Foundry VTT.
 */

export function isHideoutVigiliaCard({ flags, rolls, systemId, hideoutLabel } = {}) {
  if (!systemId || !hideoutLabel || flags?.[systemId]?.tipo !== "vigilia") return false;
  if (!Array.isArray(rolls)) return false;

  const expectedLabel = String(hideoutLabel).trim();
  if (!expectedLabel) return false;

  return rolls.some((roll) => {
    const label = roll?.options?.rotulo;
    return typeof label === "string" && label.trim() === expectedLabel;
  });
}

/**
 * Return a new flags object, preserving every existing namespace and any
 * Dice So Nice flag besides skip.
 */
export function withDiceSoNiceSkip(flags = {}) {
  const currentFlags = flags && typeof flags === "object" ? flags : {};
  return {
    ...currentFlags,
    "dice-so-nice": {
      ...(currentFlags["dice-so-nice"] ?? {}),
      skip: true,
    },
  };
}
