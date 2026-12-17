/**
 * Treat the world default DT value 0 as a hidden/GM-adjudicated threshold in
 * ordinary OP2 test chat cards. Dice, totals, RA/RB and card styling remain intact.
 */

const SYSTEM_ID = "ordem-paranormal-2e";
const DEFAULT_DT_SETTING = "dtPadrao";
const TEST_MESSAGE_TYPE = "teste";

function hasZeroDt(roll) {
  const dt = roll?.options?.dt;
  return dt !== null && dt !== undefined && Number(dt) === 0;
}

/**
 * True only for a generic OP2 test card rolled at DT 0 while the world default
 * is in hidden-DT mode. A test with a positive DT chosen in its dialog is unchanged.
 */
export function isHiddenDefaultDtTest({ flags, rolls, defaultDt } = {}) {
  if (Number(defaultDt) !== 0) return false;
  if (flags?.[SYSTEM_ID]?.tipo !== TEST_MESSAGE_TYPE) return false;
  return Array.isArray(rolls) && rolls.some(hasZeroDt);
}

/** Remove only the normal success/failure verdict, not the card visual structure. */
export function hideDefaultDtVerdict(content) {
  if (typeof content !== "string" || !content) return content;

  let changed = false;
  const withoutVerdict = content.replace(/<p\b[^>]*>[\s\S]*?<\/p>/gi, (paragraph) => {
    const openingTag = /^<p\b[^>]*>/i.exec(paragraph)?.[0] ?? "";
    const classMatch = /\bclass=(["'])(.*?)\1/i.exec(openingTag);
    const classes = classMatch?.[2]?.split(/\s+/) ?? [];
    const ordinaryVerdict = classes.includes("op2-card__desfecho--sucesso")
      || classes.includes("op2-card__desfecho--falha");
    if (ordinaryVerdict) changed = true;
    return ordinaryVerdict ? "" : paragraph;
  });

  if (!changed) return content;

  // Neutralize only the result tint while retaining the existing card design.
  return withoutVerdict.replace(/<div\b[^>]*>/i, (openingTag) => openingTag.replace(
    /\bclass=(["'])(.*?)\1/i,
    (_match, quote, value) => {
      const classes = value.split(/\s+/).map((name) =>
        name === "op2-card--sucesso" || name === "op2-card--falha"
          ? "op2-card--indefinido"
          : name
      );
      return "class=" + quote + classes.join(" ") + quote;
    }
  ));
}

/** Register the presentation-only adapter on the supported OP2 system. */
export function registerHiddenDefaultDtCards() {
  Hooks.once("ready", () => {
    if (game.system?.id !== SYSTEM_ID) return;

    Hooks.on("preCreateChatMessage", (message, data) => {
      let defaultDt;
      try {
        defaultDt = game.settings.get(SYSTEM_ID, DEFAULT_DT_SETTING);
      } catch {
        return;
      }

      const flags = { ...(message.flags ?? {}), ...(data?.flags ?? {}) };
      flags[SYSTEM_ID] = {
        ...(message.flags?.[SYSTEM_ID] ?? {}),
        ...(data?.flags?.[SYSTEM_ID] ?? {}),
      };
      const rolls = [
        ...(Array.isArray(data?.rolls) ? data.rolls : []),
        ...(Array.isArray(message.rolls) ? message.rolls : []),
      ];
      if (!isHiddenDefaultDtTest({ flags, rolls, defaultDt })) return;

      const content = typeof data?.content === "string" ? data.content : message.content;
      const updatedContent = hideDefaultDtVerdict(content);
      if (updatedContent === content) return;

      flags[SYSTEM_ID] = { ...flags[SYSTEM_ID], desfecho: "indefinido" };
      message.updateSource({ content: updatedContent, flags });
    });
  });
}
