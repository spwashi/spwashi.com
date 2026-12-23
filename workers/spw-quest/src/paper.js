// spwashi.com's paper material on spw.quest. The tokens, the faces and the
// sigil colors come from workers/lib/peer-kit.js, which scripts/build-peer-kit.mjs
// generates from the site's own CSS, so this file holds only how spw.quest
// sets its elements. The faces are served from spw.quest's own origin
// (/fonts/, workers/lib/peer-assets.js); nothing loads from spwashi.com.
import { PEER_ALIASES, PEER_BRACES, PEER_DARK, PEER_LIGHT, PEER_SIGILS, peerFontFaces, peerFontPreloads, peerTokens } from "../../lib/peer-kit.js";
import { PEER_FONT_BASE } from "../../lib/peer-assets.js";

/** The light material as hex, for /.well-known/autonomous-feedback.json (its validator takes hex). */
export const PAPER_THEME = Object.freeze({ background: "#eee9dd", text: "#202324", accent: "#1b5c5d" });

/** Preload the two faces every page sets above the fold. */
export const PAPER_HEAD = peerFontPreloads(PEER_FONT_BASE);

/** Every token type the paint uses, each in the site's color for it. */
const TYPE_COLORS = [...new Map([...PEER_SIGILS, ...PEER_BRACES.map(({ type, color }) => ({ type: `b-${type}`, color }))]
  .map(({ type, color }) => [type, color])).entries()]
  .map(([type, color]) => `[data-t="${type}"] { color: var(${color}); }`).join("\n    ");

/**
 * The night colors, for something that is dark in a page that may be light. A
 * token that names another token is settled where it is declared, so those are
 * declared again here, after the ones they name.
 */
export const nightTokens = () => [PEER_DARK, ...`${PEER_LIGHT}\n${PEER_ALIASES}`.split("\n").filter((line) => /--[\w-]+:\s*[^;]*var\(--/.test(line) && !PEER_DARK.includes(`${line.trim().split(":")[0]}:`))]
  .join("\n").replace(/\s*\n\s*/g, " ").trim();

export const PAPER_CSS = `${peerFontFaces(PEER_FONT_BASE)}
    ${peerTokens()}
    /* One table and one light: every room lies on the same plaster, lit from the upper left, so a sheet's shadow falls to the lower right. The tile is relief around middle grey, which soft light leaves alone, so it serves day and night. */
    :root { --shadow: 0 0 0 1px rgba(84, 66, 34, .1), .12rem .22rem .4rem -.12rem rgba(84, 66, 34, .26); --radius: .4rem; --pill: 999px; --storm: hsl(342 48% 46%); --sun: rgba(255, 251, 240, .9); }
    @media (prefers-color-scheme: dark) { :root { --shadow: 0 0 0 1px rgba(255, 244, 214, .09), .12rem .3rem .6rem -.12rem rgba(0, 0, 0, .7); --storm: hsl(342 48% 68%); --sun: rgba(74, 86, 92, .34); } }
    body { background: radial-gradient(70rem 40rem at 18% -6rem, var(--sun), transparent) no-repeat, url("/pictures/plaster.webp") 0 0 / 34rem, var(--bg); background-blend-mode: normal, soft-light; color: var(--fg); font-family: var(--font); line-height: 1.6; }
    h1, h2, h3 { font-family: var(--manuscript); font-weight: 600; letter-spacing: -.012em; text-wrap: balance; }
    h1 { font-size: clamp(2.1rem, 5.6vw, 3.4rem); line-height: 1.04; }
    h2 { font-size: clamp(1.55rem, 3.6vw, 2.15rem); line-height: 1.12; margin: 0 0 .5rem; }
    h3 { font-size: 1.12rem; line-height: 1.25; margin: 0 0 .3rem; }
    p, li, dd { text-wrap: pretty; }
    a { color: var(--accent); text-decoration-thickness: 1px; text-underline-offset: .18em; }
    a:hover { text-decoration-thickness: 2px; }
    code, kbd, pre, .codeblock pre, .codeblock figcaption { font-family: var(--mono); }
    .chip { color: var(--accent); background: var(--field); border-color: var(--edge); }
    .codeblock, article, .panel { background: var(--field); box-shadow: var(--shadow); }
    textarea.prompt, textarea.note, select, input:not(.hp):not([type="radio"]):not([type="checkbox"]) { border-color: var(--edge); background: var(--field); }
    .tablist [role="tab"][aria-selected="true"] { background: var(--surface); }
    .skip { background: var(--surface); }
    ${TYPE_COLORS}
    [data-t="s"] { color: var(--ink-mid); }
    [data-t="a"], [data-t="stream"] { color: var(--op-stream-color); }
    [data-t="c"] { color: var(--ink-faint); font-style: italic; }`;
