// Postures: the seven stances a picture can take from Spw's operators, shared
// by attention.productions and texture.website so a posture is one word, one
// mark and one reading wherever it is offered. Each mark keeps the reading the
// operator table gives it (public/js/kernel/operator-detection.js): #> the frame
// address, ~ potential, ? the probe, ! action, ^ integration, & the subject a
// relation binds, and <> a concept's two walls with nothing held, a way through.
// Each site writes its own phrase, in its own medium; the mark is never printed
// in a prompt, only the phrase. attention.productions carries this file byte for
// byte as lib/postures.js (scripts/check-workers.mjs holds it so).

/** The postures in the order a dock offers them: the frame, then the operators as a line reads them. */
export const POSTURE_MARKS = Object.freeze({
  frame: Object.freeze({ sigil: "#>", label: "frame", reads: "frame address" }),
  potential: Object.freeze({ sigil: "~", label: "hold", reads: "potential" }),
  probe: Object.freeze({ sigil: "?", label: "probe", reads: "probe" }),
  action: Object.freeze({ sigil: "!", label: "strike", reads: "action" }),
  integration: Object.freeze({ sigil: "^", label: "stack", reads: "integration" }),
  confluence: Object.freeze({ sigil: "&", label: "bind", reads: "subject" }),
  conduit: Object.freeze({ sigil: "<>", label: "pass", reads: "concept walls, open" }),
});

/**
 * A site's postures: every shared mark with the site's own phrase. A site must
 * phrase all seven, so no posture is offered on one site and missing on the next.
 */
export function posturesOf(phrases) {
  return Object.freeze(Object.fromEntries(Object.entries(POSTURE_MARKS).map(([key, mark]) => {
    const phrase = phrases?.[key];
    if (typeof phrase !== "string" || !phrase.trim()) throw new Error(`posture ${key} has no phrase`);
    return [key, Object.freeze({ ...mark, phrase })];
  })));
}
