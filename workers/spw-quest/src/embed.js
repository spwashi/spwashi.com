// The card another page frames: one line of Spw, painted, and two doors out
// (take it apart here, see it move on factshift.center).
// It is the only spw.quest page a frame may hold, and it holds nothing a frame
// could abuse: no form, no field, every link opening a new tab.
//
// The line rides in the fragment, which no server reads:
//   https://spw.quest/embed#line=garden%5Bcare%5D%7Bseed%2C%20water%7D
//   https://spw.quest/embed#spw64=<base64url>   (the form the canvas takes)
// Experiments ride there too and nothing is kept (flags.js): #…&flags=hear
// shows the line's spoken reading under it.
// The worker renders the card with a default line, carry-rooms.mjs keeps it as
// a file, and the page's module reads the fragment with /parser.js. With
// scripts off the default line shows, painted and said, with its doors.
// Height: the card posts { type: "spw-embed", height, line } to its parent
// on every resize, so a host may size its frame; a fixed height works too.
import { escapeHtml, layout } from "../../lib/shell.js";
import { securityHeaders } from "../../lib/http.js";
import { spokenLine } from "../../../public/js/semantic/spw-workbench-reader.js";
import { FILE_DATA, fileKit, paintFile, readFile } from "./file-reader.js";
import { PAPER_CSS, PAPER_HEAD } from "./paper.js";
import { factshiftScriptHref } from "./build.js";
import { applyFlags } from "../../lib/flags.js";
import { FLAG_CSS, FLAG_KEY, FRAMED_FLAG_HEAD, QUEST_FLAGS } from "./flags.js";

/** The card's line when the address names none. */
export const EMBED_DEFAULT = "~launch(soft)[beta]{waitlist, story, proof}<audience>";
/** A framed line is one line, however long its body: past this it is cut. */
export const EMBED_LIMIT = 600;

/**
 * Anyone may frame the card (frame-ancestors *); it loads only its own script,
 * faces and nothing else, and sends no referrer through its doors.
 */
export const EMBED_CSP = "default-src 'none'; style-src 'unsafe-inline'; font-src 'self'; script-src 'self' 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors *; upgrade-insecure-requests";

export const EMBED_HEADERS = Object.freeze({
  ...securityHeaders({ frame: null, corp: "cross-origin", csp: EMBED_CSP }),
  "Content-Type": "text/html; charset=UTF-8",
  "Cache-Control": "public, max-age=300",
  "X-Robots-Tag": "noindex, nofollow",
});

const buildHref = (line) => `https://spw.quest/build?script=${encodeURIComponent(line)}#build`;
const saidOf = (line) => spokenLine(line.split("\n")[0]).text;

const EMBED_CSS = `html, body { margin: 0; background: transparent; }
    body { font: 15px/1.5 var(--font); color: var(--fg); }
    .card { box-sizing: border-box; display: grid; gap: .45rem; margin: 0; padding: .8rem .95rem .7rem; border: 1px solid var(--edge, var(--line)); border-radius: var(--radius); background: var(--field); box-shadow: var(--shadow); }
    .line { margin: 0; overflow-x: auto; font: 600 1.02rem/1.55 var(--mono); font-variant-ligatures: none; font-feature-settings: "calt" 0, "liga" 0; white-space: pre-wrap; overflow-wrap: anywhere; }
    .hear { margin: 0; color: var(--muted); font-size: .86rem; line-height: 1.45; }
    .hear strong { color: var(--ink-soft, var(--fg)); margin-right: .3rem; }
    .doors { display: flex; flex-wrap: wrap; align-items: center; gap: .3rem .9rem; margin: .1rem 0 0; font-size: .86rem; }
    .doors a { display: inline-flex; align-items: center; min-height: 32px; color: var(--accent); font-weight: 600; text-decoration: none; }
    .doors a:hover, .doors a:focus-visible { text-decoration: underline; }
    .doors .brand { margin-left: auto; color: var(--muted); font: 500 .8rem/1 var(--mono); }
    @media (pointer: coarse) { .doors a { min-height: 44px; } }
    noscript p { margin: 0; color: var(--muted); font-size: .8rem; }`;

/** Runs in the card: reads the fragment, paints and says the line, sets the doors, and tells the parent its height. */
export function embedClient(kitSource, data, defaults, flags) {
  return `<script type="module">
import { parse, spokenLine } from "/parser.js";
const kit = (${kitSource})(${JSON.stringify(data)});
const { fallback, limit } = ${JSON.stringify(defaults)};
const quiet = (text) => parse(text, { eventPolicy: "none" });
const fromFragment = () => {
  const hash = new URLSearchParams(location.hash.slice(1));
  const coded = hash.get("spw64");
  if (coded) {
    try {
      const base = coded.replace(/-/g, "+").replace(/_/g, "/");
      const binary = atob(base + "=".repeat((4 - (base.length % 4)) % 4));
      return new TextDecoder().decode(Uint8Array.from(binary, (c) => c.charCodeAt(0)));
    } catch { return ""; }
  }
  return hash.get("line") || "";
};
const toSpw64 = (text) => {
  let binary = "";
  new TextEncoder().encode(text).forEach((byte) => (binary += String.fromCharCode(byte)));
  return btoa(binary).replace(/\\+/g, "-").replace(/\\//g, "_").replace(/=+$/, "");
};
const show = () => {
  const line = (fromFragment().trim() || fallback).slice(0, limit);
  const code = document.querySelector("[data-embed-line]");
  code.innerHTML = kit.paint(line, kit.read(quiet, line).tokens);
  code.closest("pre").setAttribute("aria-label", "Spw: " + line);
  const said = spokenLine(line.split("\\n")[0]);
  document.querySelector("[data-embed-said]").textContent = said.text || line;
  document.querySelector("[data-embed-build]").href = "https://spw.quest/build?script=" + encodeURIComponent(line) + "#build";
  document.querySelector("[data-embed-canvas]").href = "https://factshift.center/#spw64=" + toSpw64(line);
  tell(line);
};
const tell = (line) => {
  if (parent === window) return;
  parent.postMessage({ type: "spw-embed", height: Math.ceil(document.documentElement.getBoundingClientRect().height), line }, "*");
};
show();
addEventListener("hashchange", () => {
  (${flags.apply})(${JSON.stringify(flags.key)}, ${JSON.stringify(flags.ids)}, false);
  show();
});
new ResizeObserver(() => tell()).observe(document.documentElement);
</script>`;
}

/** The card, rendered with the default line so it reads with scripts off. */
export function renderEmbed() {
  const line = EMBED_DEFAULT;
  const painted = paintFile({ text: line, tokens: readFile(line).tokens });
  return layout({
    title: "spw.quest — a line of Spw",
    description: "One line of Spw, painted, with a way to take it apart and a way to see it move.",
    canonical: "https://spw.quest/embed",
    head: `${PAPER_HEAD}\n  ${FRAMED_FLAG_HEAD}`,
    embed: true,
    themeCss: `${PAPER_CSS}
    ${EMBED_CSS}
    ${FLAG_CSS}`,
    script: "",
    body: `<figure class="card">
  <pre class="line" aria-label="Spw: ${escapeHtml(line)}"><code data-embed-line>${painted}</code></pre>
  <figcaption class="hear" data-flag="hear"><strong>Hear</strong><span data-embed-said>${escapeHtml(saidOf(line))}</span></figcaption>
  <p class="doors"><a data-embed-build href="${escapeHtml(buildHref(line))}" target="_blank" rel="noopener">Take it apart ↗</a><a data-embed-canvas href="${escapeHtml(factshiftScriptHref(line))}" target="_blank" rel="noopener">See it move ↗</a><a class="brand" href="https://spw.quest/" target="_blank" rel="noopener">spw.quest</a></p>
  <noscript><p>This card shows its own line with scripts off; the line in the address shows with scripts on.</p></noscript>
</figure>
${embedClient(fileKit.toString(), FILE_DATA, { fallback: EMBED_DEFAULT, limit: EMBED_LIMIT }, { apply: applyFlags.toString(), key: FLAG_KEY, ids: QUEST_FLAGS.map((flag) => flag.id) })}`,
  });
}

/** The card as the worker answers it: the only spw.quest page a frame may hold. */
export function embedResponse() {
  return new Response(renderEmbed(), { headers: EMBED_HEADERS });
}
