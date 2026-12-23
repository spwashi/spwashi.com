// The guide's opening: put a mark on an acorn and see what the mark does.
//
// Four pictures a mark, and the caption under each is Spw: the word, the mark on
// the word, the mark alone, and the mark on something larger. The pictures are
// the creator's strips, four squares to a file (assets/pictures/<mark>.webp;
// pictures.spw says where they came from), so a mark is one request and only
// the mark in hand is asked for: a background on something not shown is never
// fetched.
//
// It works before any script does. The keys are radio buttons, so arrows walk
// the twelve, and :has() shows the one that is pressed. The script only keeps
// the address in step (?mark=action), so a mark can be linked.
import { PEER_SIGILS } from "../../lib/peer-kit.js";
import { figureSvg } from "../../lib/mark-figures.js";
import { OPERATORS } from "./guide.js";
import { nightTokens } from "./paper.js";

/** What the four pictures of each mark are captioned, and what they show. */
export const ACORNS = Object.freeze({
  potential: { lines: ["acorn", "~acorn", "~", "~lake"], light: "#2f6f6c", shows: "An acorn on still water. Faint acorns along a wave. The wave alone. A moonlit lake with the same swell." },
  wonder: { lines: ["acorn", "?acorn", "?", "?forest"], light: "#6b4a78", shows: "An acorn seen through a half-open iris. Light spreading in rings. The iris alone. A keyhole with a forest behind it." },
  action: { lines: ["acorn", "!acorn", "!", "!curtain"], light: "#8a4a22", shows: "A hammer over an acorn. The acorn in flight. Its arc alone. A curtain thrown open along the same arc." },
  value: { lines: ["grains", "*acorn", "*", "*mountain"], light: "#8b6a2c", shows: "Gold grains falling in a flask. The grains settled as an acorn. The lattice alone. A gold mountain above the mist." },
  ground: { lines: ["acorn", ".acorn", ".", ".home"], light: "#5f7a64", shows: "An acorn at rest in a bowl. The traces of its rocking. The curve and its lowest point. A small house lit at the bottom of a valley." },
  ascension: { lines: ["acorns", "^acorns", "^", "^oaks"], light: "#6d7a2e", shows: "Loose acorns. Acorns rising into an arch. The arch and its keystone. Oaks grown into one long arch." },
  vibration: { lines: ["acorn", "#acorn", "#", "#city"], light: "#6d3c66", shows: "An acorn on a plate of scattered sand. The sand drawn into a flower. The flower alone. A night city on the same plan, one window lit." },
  perspective: { lines: ["acorn", "squirrel@acorn", "@", "lighthouse@sea"], light: "#3f7f7a", shows: "A squirrel and an acorn. The acorn from above, level and below. Sight lines from one point. A lighthouse over the sea." },
  subject: { lines: ["acorn", "acorn & acorn", "&", "hill & hill"], light: "#a0565a", shows: "Two acorns on one stem. A glow they share. Two orbits that overlap. Two hills joined by a bridge of lanterns." },
  configuration: { lines: ["acorn", "=acorn", "=", "=north"], light: "#6e5a34", shows: "An acorn pinned in a box. The acorn sharp while everything else moves. Two axes and one fixed point. Stars turning around one that stays." },
  measure: { lines: ["acorns", "%acorns", "%", "%hills"], light: "#a5672f", shows: "Acorns in order of size on a ruler. The same row from cool to warm. Contour lines. Hills in bands of color." },
  substrate: { lines: ["acorn", "$acorn", "$", "$town"], light: "#a8662a", shows: "An acorn hanging in amber. Rings passing through the amber. The grain alone. A town in the same light." },
});

const INKS = new Map(PEER_SIGILS.map(({ sigil, type }) => [sigil, type]));
const MARKS = OPERATORS.map((op) => ({ ...op, ...ACORNS[op.name], ink: INKS.get(op.sigil) || "" }));

/** A caption with its mark set in the mark's ink. */
const paint = (line, op, escapeHtml) => line.split(op.sigil).map((part) => escapeHtml(part)).join(`<b data-t="${op.ink}">${escapeHtml(op.sigil)}</b>`);

export function acornStage(escapeHtml, { editHref, canvasHref }) {
  const stories = MARKS.map((op) => `<div class="story" data-mark="${op.name}">
      <ol class="pictures" role="img" aria-label="${escapeHtml(op.shows)}">
        ${op.lines.map((line) => `<li><span class="picture"></span><code>${paint(line, op, escapeHtml)}</code></li>`).join("")}
      </ol>
      <p class="says"><a class="name" href="#op-${op.name}"><b data-t="${op.ink}">${escapeHtml(op.sigil)}</b> ${op.name}</a> <span>${escapeHtml(op.cue)}</span> <span class="ways"><a href="${escapeHtml(editHref(op.lines[1]))}">Take it apart</a> <a href="${escapeHtml(canvasHref(op.lines[1]))}" target="_blank" rel="noopener">On the canvas</a></span></p>
    </div>`).join("\n    ");
  const keys = MARKS.map((op, i) => `<label class="key" data-t="${op.ink}"><input type="radio" name="mark" value="${op.name}" autocomplete="off"${i ? "" : " checked"}>${figureSvg(op.name, { size: 34, stroke: 1.4 })}<b aria-hidden="true">${escapeHtml(op.sigil)}</b><span class="sr-only">${op.name}: </span><small>${escapeHtml(op.plain)}</small></label>`).join("\n      ");
  return `<fieldset class="acorn">
    <legend class="sr-only">Put a mark on the acorn</legend>
    ${stories}
    <div class="keys">
      ${keys}
    </div>
  </fieldset>`;
}

/** Keeps the address in step with the key that is down, and opens on the mark the address names. */
export function acornAddress() {
  const keys = [...document.querySelectorAll('.acorn input[name="mark"]')];
  const press = () => {
    const asked = new URLSearchParams(location.search).get("mark");
    const key = keys.find((one) => one.value === asked);
    if (key) key.checked = true;
  };
  press();
  addEventListener("popstate", press);
  document.querySelector(".acorn")?.addEventListener("change", (event) => {
    if (event.target.name !== "mark") return;
    const url = new URL(location.href);
    url.searchParams.set("mark", event.target.value);
    if (url.hash === "#pictures") url.hash = "";
    history.replaceState(history.state, "", url);
  });
}

export const ACORN_CSS = `.acorn { ${nightTokens()}
      min-width: 0; margin: 1.4rem 0 0; padding: clamp(.55rem, 1.6vw, 1rem); border: 0; border-radius: .7rem; color: var(--fg);
      background: linear-gradient(180deg, color-mix(in srgb, var(--light, #2f6f6c) 34%, #101918), #0e1615 72%); box-shadow: inset 0 0 0 1px rgba(255, 244, 214, .09), 0 1px 0 rgba(255, 255, 255, .5), 0 .9rem 1.6rem -1rem rgba(24, 20, 12, .6); }
    .acorn .story { display: none; }
    /* Without :has() the keys cannot turn the page, so the first mark stands. */
    @supports not selector(:has(*)) { .acorn .story:first-of-type { display: block; } .acorn .keys { display: none; } }
    ${MARKS.map((op) => `.acorn:has([value="${op.name}"]:checked) { --light: ${op.light}; }
    .acorn:has([value="${op.name}"]:checked) .story[data-mark="${op.name}"] { display: block; }
    .acorn .story[data-mark="${op.name}"] .picture { background-image: url("/pictures/${op.name}.webp"); }`).join("\n    ")}
    .acorn .pictures { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: clamp(.35rem, .8vw, .6rem); margin: 0; padding: 0; list-style: none; }
    .acorn .pictures li { min-width: 0; margin: 0; text-align: center; }
    .acorn .picture { display: block; aspect-ratio: 1; border-radius: .3rem; background: #18211f 0 0 / 400% 100% no-repeat; box-shadow: 0 0 0 1px rgba(255, 244, 214, .14), 0 .35rem .7rem -.3rem rgba(0, 0, 0, .7); }
    .acorn .pictures li:nth-child(2) .picture { background-position-x: 33.3333%; }
    .acorn .pictures li:nth-child(3) .picture { background-position-x: 66.6667%; }
    .acorn .pictures li:nth-child(4) .picture { background-position-x: 100%; }
    .acorn .pictures code { display: block; padding: .5rem 0 0; color: #f3ead6; font: 500 clamp(.92rem, 1.7vw, 1.2rem)/1.3 var(--mono); white-space: nowrap; }
    .acorn .pictures b { font-weight: 700; }
    .acorn .says { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: center; gap: .1rem .9rem; min-height: 1.6em; margin: .8rem 0 .9rem; font-size: 1.02rem; line-height: 1.5; text-align: center; }
    .acorn .says .name { color: #f3ead6; font: 600 1.25rem/1.3 var(--manuscript); text-decoration: none; }
    .acorn .says .name:hover, .acorn .says .name:focus-visible { text-decoration: underline; }
    .acorn .says .name b { margin-right: .15rem; font-family: var(--mono); }
    .acorn .ways { display: inline-flex; gap: 1rem; }
    .acorn .ways a { color: #e8d5a6; font-size: .92rem; }
    .acorn .keys { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: .35rem; }
    .acorn .key { position: relative; display: grid; grid-template-columns: auto auto; place-content: start center; align-items: center; gap: .1rem .4rem; min-height: 4.6rem; margin: 0; padding: .55rem .2rem .3rem; border-radius: .4rem; background: rgba(255, 244, 214, .055); box-shadow: inset 0 0 0 1px rgba(255, 244, 214, .1); cursor: pointer; }
    .acorn .key input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer; }
    .acorn .key svg { width: 1.9rem; height: 1.9rem; }
    .acorn .key b { font: 700 1.35rem/1 var(--mono); }
    .acorn .key small { grid-column: 1 / -1; color: #d9d2bf; font: 500 .74rem/1.2 var(--font); text-align: center; }
    .acorn .key:hover { background: rgba(255, 244, 214, .12); }
    .acorn .key:has(:focus-visible) { outline: 2px solid #f3ead6; outline-offset: 2px; }
    .acorn .key:has(:checked) { background: #f3ead6; box-shadow: 0 .3rem .7rem -.25rem rgba(0, 0, 0, .8); color: #1d2a2a; }
    .acorn .key:has(:checked) small { color: #3d4643; }
    @media (max-width: 60rem) { .acorn .keys { grid-template-columns: repeat(6, minmax(0, 1fr)); } }
    @media (max-width: 40rem) {
      .acorn .pictures { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .15rem .4rem; }
      .acorn .pictures code { padding: .25rem 0 .35rem; font-size: 1rem; }
      .acorn .says { gap: 0 .8rem; min-height: 6.2em; margin: .35rem 0 .5rem; font-size: .95rem; }
      .acorn .says > span:not(.ways) { flex-basis: 100%; }
      .acorn .key { place-content: center; min-height: 3.2rem; padding: .25rem 0; gap: 0 .3rem; }
      .acorn .key svg { width: 1.35rem; height: 1.35rem; }
      .acorn .key b { font-size: 1.15rem; }
      .acorn .key small { display: none; }
    }`;
