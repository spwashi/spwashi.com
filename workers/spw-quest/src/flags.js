// spw.quest's experiments: each one off until a reader turns it on by address
// on the page it changes (?flags=hear, ?flags=-hear; a framed card reads
// #flags=hear). No page lists them: a switch is not a place (2026-11-28). The
// switch and its rules are workers/lib/flags.js; this file is the catalog.
import { flagCss, flagHead } from "../../lib/flags.js";

/** Where this browser keeps the flags it turned on. */
export const FLAG_KEY = "spw.quest.flags/1";

export const QUEST_FLAGS = Object.freeze([
  Object.freeze({
    id: "hear",
    name: "Hear",
    says: "Under a line, the reader's spoken reading of it (potential launch, scene soft, mode beta, …): the line as a tool says it aloud.",
    where: "the guide's starter lines, and the card other pages frame (a host adds #flags=hear to its address)",
    since: "2026-11-28",
  }),
]);

/** The head line every quest page carries: the flags this browser turned on, applied before the page paints. */
export const FLAG_HEAD = flagHead(FLAG_KEY, QUEST_FLAGS);
/** The same for a page that lives in other sites' frames: the fragment only, nothing kept. */
export const FRAMED_FLAG_HEAD = flagHead(FLAG_KEY, QUEST_FLAGS, { persist: false });
export const FLAG_CSS = flagCss(QUEST_FLAGS);
