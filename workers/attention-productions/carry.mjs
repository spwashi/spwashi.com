// Carries attention.productions into assets/ as files, so no request runs a
// script (the 2026-11-16 1027: the account's daily Worker requests ran out and
// the host answered 429 while file-only hosts kept answering). It writes:
// - src/materials.js: texture.website's listed materials (slug, word, class),
//   so a material= in an address is one texture.website has an image for;
// - assets/vocabulary.js, compose.js, materials.js: the composer, byte for byte,
//   for the page's script (assets/attention.js, written by hand) to import;
// - assets/index.html: the page every path falls back to, its first frame drawn
//   and its first prompt written, so it reads with scripts off;
// - the files the host answered under site-hub-next: favicon.svg, robots.txt,
//   ecosystem.json, registry.json; and llms.txt, vocabulary.json, _headers.
// - manifest.webmanifest and sw.js: install metadata and a fixed offline shell.
// --check fails when a carried file differs from what this would write.
import { readFile } from "node:fs/promises";
import { peerScriptPath } from "../lib/peer-kit.js";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { escapeHtml, securityHeaders } from "../lib/http.js";
import { writeOrCheck } from "../lib/carry.js";
import { LADDERS as TEXTURE_LADDERS, MATERIALS as TEXTURE_MATERIALS, PALETTES as TEXTURE_PALETTES, PHRASES as TEXTURE_PHRASES, RELATIONS as TEXTURE_RELATIONS } from "../texture-website/src/vocabulary.js";
import { ecosystemJson } from "../doors/ecosystem.js";
import { neighborLine } from "../doors/set.js";

import { FAVICON } from "./src/favicon.js";
import { APPLE_ICON, THEME, appManifest, serviceWorker } from "./src/pwa.js";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ASSETS = path.join(HERE, "assets");
const ORIGIN = "https://attention.productions";
const BLURB = "Plan a shot for a product, performance or film. Sketch the framing and light, then share a shot link or copy the image prompt.";
const SHARED = ["vocabulary.js", "compose.js", "materials.js"];

const MATERIALS_MODULE = `// Written by workers/attention-productions/carry.mjs from texture.website's vocabulary; do not edit.
// A material= in an address is one of these, so its --sref is an image texture.website serves.
export const MATERIALS = Object.freeze(${JSON.stringify(TEXTURE_MATERIALS.map(({ slug, word, cls }) => ({ slug, word, cls })))});
// wear=, process= and palette= are texture.website's own ladders and phrases, so a look made there reads here word for word.
// Its "as drawn" palette is no palette here, as "none" is no wear.
export const SURFACE = Object.freeze(${JSON.stringify({ wear: TEXTURE_LADDERS.wear, process: TEXTURE_LADDERS.process, palette: TEXTURE_LADDERS.palette.filter((word) => word !== "as drawn") })});
export const SURFACE_PHRASES = Object.freeze(${JSON.stringify({ wear: TEXTURE_PHRASES.wear, process: TEXTURE_PHRASES.process, palette: TEXTURE_PHRASES.palette })});
// Each palette's inks, shadow to highlight, for the viewfinder's gradient map.
export const PALETTES = Object.freeze(${JSON.stringify(TEXTURE_PALETTES)});
// How a material meets the one before it in a composite path (/vellum/~moss): texture.website's marks and their words.
export const RELATIONS = Object.freeze(${JSON.stringify(Object.fromEntries(Object.entries(TEXTURE_RELATIONS).map(([mark, r]) => [mark, r.says])))});
`;

/** spwashi.com's pinch for text, carried by scripts/build-peer-kit.mjs (workers/lib/text-scale.js binds it). */
const PINCH_TEXT = peerScriptPath("pinch-text-scale");

const CSP = "default-src 'none'; img-src 'self' https://texture.website; style-src 'self'; script-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self'; frame-src https://mutex.buzz; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; upgrade-insecure-requests";

function headersFile() {
  const rules = ["# Written by workers/attention-productions/carry.mjs.", "/*", ...Object.entries(securityHeaders({ csp: CSP })).map(([n, v]) => `  ${n}: ${v}`), ""];
  const rule = (pattern, ...lines) => rules.push(pattern, ...lines.map((line) => `  ${line}`), "");
  rule("/*.txt", "Cache-Control: public, max-age=300", "Content-Type: text/plain; charset=UTF-8", "Access-Control-Allow-Origin: *");
  rule("/*.json", "Cache-Control: public, max-age=300", "Access-Control-Allow-Origin: *");
  rule("/*.js", "Cache-Control: public, max-age=300", "Content-Type: text/javascript; charset=UTF-8");
  rule("/*.css", "Cache-Control: public, max-age=300");
  rule("/manifest.webmanifest", "Content-Type: application/manifest+json; charset=UTF-8", "Cache-Control: public, max-age=300");
  rule("/favicon.svg", "Cache-Control: public, max-age=86400");
  return rules.join("\n");
}

const attr = (n) => String(n);

/** The viewfinder, drawn at a shot's geometry; the page redraws it by changing these attributes. */
/** What a finger can take hold of around a handle: a point with a round cap, whose width CSS sets in screen pixels however small the drawing is. */
const REACH = "M0 0h.01";

function viewfinder(c, shot) {
  const g = c.geometryOf(shot);
  const { frame, focus, light } = g;
  const sheet = (s) => `<g class="sheet b${s.blur}${s.depth === c.SUBJECT_DEPTH ? " subject" : ""}" data-depth="${s.depth}" transform="rotate(${s.rot} ${attr(s.x + s.w / 2)} ${attr(s.y + s.h / 2)})"><rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" rx="6"/>${s.depth === c.SUBJECT_DEPTH ? `<rect class="surface" x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" rx="6"/>${g.points.map((p) => `<circle class="point" cx="${p.x}" cy="${p.y}" r="${p.r}"/>`).join("")}` : ""}</g>`;
  return `<svg class="viewfinder" id="viewfinder" viewBox="${c.cropOf(frame)}" role="img" aria-labelledby="vf-title vf-desc" data-move="${g.move}" data-light="${c.slug(shot.light)}">
        <title id="vf-title">The shot, drawn</title>
        <desc id="vf-desc">${escapeHtml(c.promptOf(shot).plain)}</desc>
        <defs>
          <radialGradient id="key-light" gradientUnits="userSpaceOnUse" cx="${light.cx}" cy="${light.cy}" r="${light.r}"><stop class="key" offset="0"/><stop class="key-mid" offset=".45"/><stop class="fill" offset="1"/></radialGradient>
          <filter id="b1" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.5"/></filter>
          <filter id="b2" x="-25%" y="-25%" width="150%" height="150%"><feGaussianBlur stdDeviation="6"/></filter>
          <filter id="b3" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="11"/></filter>
          <filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/></filter>
          <filter id="palette" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"></filter>
          <clipPath id="gate"><rect id="gate-rect" x="${frame.x}" y="${frame.y}" width="${frame.w}" height="${frame.h}"/></clipPath>
          <pattern id="surface" patternUnits="userSpaceOnUse" width="192" height="192"><image id="surface-image" width="192" height="192"/></pattern>
        </defs>
        <rect class="ground" width="${c.VIEW.w}" height="${c.VIEW.h}"/>
        <g id="gate-scene" clip-path="url(#gate)">
          <rect id="wash" class="wash" x="${frame.x}" y="${frame.y}" width="${frame.w}" height="${frame.h}"/>
          <g id="bokeh" class="bokeh b3">${g.bokeh.map((b) => `<ellipse cx="${b.x}" cy="${b.y}" rx="${b.rx}" ry="${b.ry}"${b.on ? "" : ' class="off"'}/>`).join("")}</g>
          <g id="sheets" class="sheets">${[...g.sheets].reverse().map(sheet).join("")}</g>
          <line id="flare" class="flare${g.flare.on ? "" : " off"}" x1="${frame.x}" y1="${g.flare.y}" x2="${frame.x + frame.w}" y2="${g.flare.y}"/>
          <g id="streaks" class="streaks">${g.streaks.map((s) => `<line x1="${s.x1}" y1="${s.y}" x2="${s.x2}" y2="${s.y}"/>`).join("")}</g>
          <rect class="grain" x="${frame.x}" y="${frame.y}" width="${frame.w}" height="${frame.h}"/>
        </g>
        <g id="thirds" class="thirds">${g.thirds.map((t) => `<line x1="${t.x1}" y1="${t.y1}" x2="${t.x2}" y2="${t.y2}"/>`).join("")}</g>
        <g id="crop" class="crop off"><path id="crop-out" class="crop-out" fill-rule="evenodd"/><rect id="crop-line" class="crop-line"/></g>
        <rect id="frame" class="frame" x="${frame.x}" y="${frame.y}" width="${frame.w}" height="${frame.h}"/>
        <path id="corners" class="corners" d="${c.cornersOf(frame)}"/>
        <circle id="ring" class="ring" cx="${focus.x}" cy="${focus.y}" r="${focus.r}"/>
        <path id="ring-reach" class="reach" d="${REACH}" transform="translate(${focus.x} ${focus.y})"/>
        <circle id="hand" class="hand" cx="${focus.x}" cy="${focus.y}" r="14"/>
        <line id="bar" class="bar" x1="${g.bar.x1}" y1="${g.bar.y}" x2="${g.bar.x2}" y2="${g.bar.y}"/>
        <g id="beat" class="handle beat" transform="translate(${g.bar.x2} ${g.bar.y})"><path class="reach" d="${REACH}"/><circle class="knob" r="10"/></g>
        <g id="lamp" class="handle lamp" transform="translate(${g.lamp.x} ${g.lamp.y})"><path class="reach" d="${REACH}"/><circle class="knob" r="11"/><path d="M0 -19V-15M0 15V19M-19 0H-15M15 0H19M-13.4 -13.4L-10.6 -10.6M10.6 10.6L13.4 13.4M-13.4 13.4L-10.6 10.6M10.6 -10.6L13.4 -13.4"/></g>
      </svg>`;
}

/** All 91 surfaces grouped by class, so every texture.website material is reachable without leaving the page. */
function surfaceSelect(shot) {
  const byClass = new Map();
  for (const m of TEXTURE_MATERIALS) {
    if (!byClass.has(m.cls)) byClass.set(m.cls, []);
    byClass.get(m.cls).push(m);
  }
  const groups = [...byClass.entries()].map(([cls, list]) => `<optgroup label="${escapeHtml(cls)}">${list.map((m) => `<option value="${escapeHtml(m.slug)}"${shot.material?.slug === m.slug ? " selected" : ""}>${escapeHtml(m.word)}</option>`).join("")}</optgroup>`).join("");
  return `<select id="material-select" class="surface-select" aria-label="All ${TEXTURE_MATERIALS.length} surfaces from texture.website"><option value="">All ${TEXTURE_MATERIALS.length} surfaces…</option>${groups}</select>`;
}

/** Each ladder as a row of links; each link is the address of the shot with that word. */
const RISING = [
  ["gold-leaf", "gold leaf"],
  ["kintsugi", "kintsugi"],
  ["ink-bloom", "ink"],
  ["watercolour-wash", "wash"],
  ["chalk-pastel", "pastel"],
];

function risingLine(c, shot) {
  const links = RISING.map(([slug, label]) => {
    const material = TEXTURE_MATERIALS.find((item) => item.slug === slug);
    if (!material) return "";
    return `<a href="${escapeHtml(c.addressOf({ ...shot, material }))}">${escapeHtml(label)}</a>`;
  }).filter(Boolean);
  return links.length ? `<p class="ladder-note">rising ${links.join(" · ")}</p>` : "";
}

function ladders(c, v, shot) {
  const row = (key, words, label = key, note = "") => `<div class="ladder" data-key="${key}"><span class="key">${escapeHtml(label)}</span>${words.map(([word, value, href]) => `<a href="${escapeHtml(href)}" data-word="${escapeHtml(value)}"${value === (key === "material" ? shot.material?.slug ?? "" : shot[key] ?? "") ? ' aria-current="true"' : ""}>${escapeHtml(word)}</a>`).join("")}</div>${note ? `<div class="ladder-note">${note}</div>` : ""}`;
  const rows = Object.entries(v.LADDERS).map(([key, words]) => row(key, words.map((word) => [word, word, c.addressOf({ ...shot, [key]: word })])));
  // Another screen's shape, in the ratio's own words; what it keeps is said beneath.
  rows.push(row("crop", [["none", "", c.addressOf({ ...shot, crop: null })], ...v.LADDERS.ratio.map((word) => [word, word, c.addressOf({ ...shot, crop: word })])], "crop", `<span id="crop-says" role="status">${escapeHtml(c.cropSays(shot))}</span>`));
  const offer = v.MATERIAL_OFFER.map((s) => c.MATERIAL_BY_SLUG_FOR_CARRY(s));
  rows.push(row("material", [["none", "", c.addressOf({ ...shot, material: null })], ...offer.map((m) => [m.word, m.slug, c.addressOf({ ...shot, material: m })])], "surface", `${surfaceSelect(shot)}<a class="out" id="texture-link" href="https://texture.website/">texture ↗</a>`));
  // texture.website's wear and process, as its own words: how handled the surface is, and how it is printed.
  for (const key of c.SURFACE_KEYS) rows.push(row(key, [["none", "", c.addressOf({ ...shot, [key]: null })], ...c.SURFACE[key].map((word) => [word, word, c.addressOf({ ...shot, [key]: word })])]));
  return rows.join("\n        ");
}

async function page(c, v) {
  const shot = c.FIRST_SHOT;
  const { midjourney, plain } = c.promptOf(shot);
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Attention Productions</title>
  <meta name="description" content="${BLURB}">
  <meta name="robots" content="index, follow">
  <link rel="canonical" href="${ORIGIN}/">
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <link rel="manifest" href="/manifest.webmanifest">
  <link rel="apple-touch-icon" sizes="180x180" href="${APPLE_ICON}">
  <meta name="theme-color" content="${THEME}">
  <meta property="og:title" content="Attention Productions">
  <meta property="og:description" content="${BLURB}">
  <link rel="stylesheet" href="/attention.css">
  <link rel="stylesheet" href="/lights.css">
  <link rel="stylesheet" href="/set-ring.css">
  <link rel="stylesheet" href="/pinch.css">
  <link rel="stylesheet" href="/text-scale.css">
  <link rel="stylesheet" href="/clean-still.css">
  <link rel="stylesheet" href="/slot-scrub.css">
  <script src="/text-scale-head.js"></script>
  <link rel="modulepreload" id="text-pinch" href="${PINCH_TEXT}">
  <script type="module" src="/attention.js"></script>
</head>
<body>
  <main id="attention">
    <header class="head">
      <p class="kicker">attention.productions</p>
      <h1>Attention Productions</h1>
      <p class="purpose">Plan a shot for a product, performance or film. Name your subject and change the light. The diagram shows the framing. Send the link to your crew or copy the prompt.</p>
    </header>
    <section class="shot" aria-labelledby="shot-title">
      <div class="shot-head">
        <h2 id="shot-title" class="label"><span id="shot-label">A shot</span> <span id="shot-day" class="day"></span></h2>
        <div class="corner" id="corner"></div>
      </div>
      <div class="bench">
        <figure class="finder">
          <div class="glass">
      ${viewfinder(c, shot)}
            <div class="vf-hud" id="vf-hud" role="status" aria-live="polite" hidden></div>
            <button class="well tilt-toggle" id="tilt" type="button" aria-pressed="false" hidden><span>tilt</span></button>
            <button class="well fill-toggle" id="fill" type="button" aria-label="Fill the screen" aria-keyshortcuts="f" title="Fill the screen (f)" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path class="fill-out" d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/><path class="fill-in" d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/></svg></button>
          </div>
        </figure>
        <div class="notes">
          <p class="note">Drag the focus ring, lamp, or tempo bar · pinch for the shot<span class="keys"> (or Shift+wheel, <kbd>+</kbd>/<kbd>-</kbd>), <kbd>[</kbd> <kbd>]</kbd> lens, <kbd>l</kbd> light, <kbd>f</kbd> full screen</span> · scrub a bracket sideways.</p>
          <p class="note read-note" id="read-note" role="status" hidden></p>
          <p class="note return-note" id="return-note" hidden><a id="return-link" href="https://texture.website/">← texture.website</a> · Your light and shot return with you; the texture address keeps the rest.</p>
        </div>
        <div class="subject-rows">
          <div class="subject-bar">
            <label class="subject-label" for="subject-input">subject</label>
            <input id="subject-input" class="subject-input" type="text" maxlength="80" value="${escapeHtml(shot.subject)}" placeholder="Describe the subject" autocomplete="off">
          </div>
          <div class="brief-actions" hidden id="brief-actions">
            <button type="button" id="copy-link">Copy shot link</button>
            <button type="button" id="copy-brief">Copy shot brief</button>
            <span class="note" role="status" id="brief-status"></span>
          </div>
          <input id="brief-fallback" aria-label="Select and copy manually" readonly hidden>
          <details class="try-disclosure">
            <summary>Try a subject</summary>
            <nav class="subject-choices" aria-label="Subject starting points">
              <span class="subject-label">try</span>
              ${v.SUBJECTS.map(({ label, subject }) => `<a href="${escapeHtml(c.addressOf({ ...shot, subject, layers: null }))}" data-subject="${escapeHtml(subject)}">${escapeHtml(label)}</a>`).join("")}
            </nav>
          </details>
        </div>
        <nav class="ladders" aria-label="The words of the shot">
          ${ladders(c, v, shot)}
        </nav>
        ${risingLine(c, shot)}
      </div>
      <div class="take">
        <div class="slip">
          <p class="prompt"><code id="prompt">${escapeHtml(midjourney)}</code></p>
          <div class="expr" id="expr">${c.expressionHtml(shot)}</div>
          <button type="button" class="dock-toggle" id="dock-toggle" aria-expanded="false" aria-controls="mj-dock">look <span class="dock-now" id="dock-now">auto · plain</span></button>
          <div class="mj-dock" id="mj-dock" aria-label="Style references, optical postures, and Midjourney flags">
            <div class="mj-row" role="group" aria-label="Style references">
              <span class="act-label">sref</span>
              <button type="button" data-sref="" aria-pressed="true">auto</button>
              ${Object.entries(v.STYLE_REFS).map(([key, ref]) => `<button type="button" data-sref="${escapeHtml(key)}" aria-pressed="false" title="${escapeHtml(ref.note)}">${escapeHtml(`${ref.sigil} ${ref.label}`)}</button>`).join("")}
            </div>
            <div class="mj-row" role="group" aria-label="Optical posture">
              <span class="act-label">posture</span>
              <button type="button" data-posture="" aria-pressed="true">plain</button>
              ${Object.entries(v.POSTURES).map(([key, p]) => `<button type="button" data-posture="${escapeHtml(key)}" aria-pressed="false" title="${escapeHtml(p.phrase)}">${escapeHtml(`${p.sigil} ${p.label}`)}</button>`).join("")}
            </div>
            <div class="mj-row" role="group" aria-label="Midjourney flags">
              <span class="act-label">mj</span>
              <button type="button" id="mj-sw" title="Cycle --sw style weight">--sw 250</button>
              <button type="button" id="mj-stylize" title="Cycle --stylize">--s 100</button>
              <button type="button" id="mj-raw" aria-pressed="false" title="Toggle --raw for closer literal wording">--raw</button>
              <button type="button" id="mj-v82" aria-pressed="false" title="Toggle --v 8.2">--v 8.2</button>
              <button type="button" id="mj-seed" aria-pressed="false" title="Lock deterministic --seed from this shot">--seed</button>
            </div>
          </div>
          <div class="slip-actions">
            <div class="act-group" role="group" aria-labelledby="act-copy"><span class="act-label" id="act-copy">copy</span>
              <button type="button" id="copy-mj" title="Copy the Midjourney prompt">Midjourney</button>
              <button type="button" id="copy-plain" title="Copy the sentence">plain</button>
              <button type="button" id="copy-spw" title="Copy the Spw">Spw</button>
              <button type="button" id="copy-sref" title="Copy --sref">sref</button>
            </div>
            <div class="act-group" role="group" aria-labelledby="act-shot"><span class="act-label" id="act-shot">shot</span>
              <button type="button" id="undo-shot" aria-keyshortcuts="Meta+Z Control+Z" title="The shot before this one (⌘Z)" disabled>↶ undo</button>
              <button type="button" id="redo-shot" aria-keyshortcuts="Meta+Shift+Z Control+Y" title="The shot after this one (⇧⌘Z)" disabled>↷ redo</button>
              <button type="button" id="roll-shot" title="Every ladder to another word">roll</button>
              <button type="button" id="today-shot" title="The day's own words, keeping the subject and the surface">today</button>
            </div>
            <div class="act-group act-out" role="group" aria-labelledby="act-open"><span class="act-label" id="act-open">open</span>
              <a class="action-link" id="beat-canvas" href="${escapeHtml(c.beatHrefOf(shot))}" title="Three shots, one beat">beat ↗</a>
            </div>
          </div>
        </div>
        <details class="more"><summary>Read the shot brief</summary><p><code id="plain">${escapeHtml(plain)}</code></p></details>
        <div class="takes" id="takes" aria-label="Recent takes" hidden></div>
      </div>
    </section>
    <figure class="held">
      <iframe src="https://mutex.buzz/now/" title="What holds the frame now, from mutex.buzz" loading="lazy"></iframe>
      <figcaption><a href="https://mutex.buzz/">mutex.buzz</a> · <a href="https://mutex.buzz/now/">on its own</a></figcaption>
    </figure>
    <footer>
      <p>Nearby: ${neighborLine(["grain", "frame", "story"])}</p>
      <p><a id="canvas" href="${escapeHtml(c.canvasHrefOf(shot))}">Canvas</a> · <a href="/ecosystem.json">ecosystem.json</a> · <a href="/llms.txt">llms.txt</a> · <a href="https://autonomous.feedback/attention.productions">Leave a note</a></p>
    </footer>
  </main>
</body>
</html>
`;
}

/** Each light's colours, as the word on the viewfinder (data-light) selects them; the page changes only the word. */
function lightsCss(c, v) {
  return `/* Written by workers/attention-productions/carry.mjs from SHAPES.light in src/vocabulary.js. */
${Object.entries(v.SHAPES.light).map(([word, l]) => `.viewfinder[data-light="${c.slug(word)}"] { --key: ${l.key}; --fill: ${l.fill}; --second: ${l.second ?? l.key}; }`).join("\n")}
`;
}

function llms(v, c) {
  return `# attention.productions

${BLURB}

The path is the subject, a hyphen is a space, and each ladder is a query key whose value is one of its words (hyphens for spaces). What the address leaves out, the date picks, the subject included (one of the open subjects); day=2026-12-01 fixes a date; tempo=0.5..2 scales motion speed (rest 1). via= says where a link was followed from, and a known place suggests a subject and framing the address's own words still override: ${Object.keys(v.PLACES).join(", ")}.

${Object.entries(v.LADDERS).map(([key, words]) => `- ${key}: ${words.join(", ")}`).join("\n")}
- tempo: ${v.TEMPO.min} to ${v.TEMPO.max} in steps of ${v.TEMPO.step} (default ${v.TEMPO.rest}; drawn on the viewfinder bar and written as %tempo[n] in Spw)
- material: any of texture.website's ${TEXTURE_MATERIALS.length} listed material words (its /vocabulary.json); the prompt then carries --sref with that material's image from texture.website and ${v.STYLE_WEIGHT}.
- wear, process: texture.website's own surface words (wear: ${c.SURFACE.wear.join(", ")}; process: ${c.SURFACE.process.join(", ")}); left out, the prompt says nothing of either.
- crop: another screen's shape drawn inside the frame, one of the ratio words; a guide only, kept out of the prompt and the Spw. An address ending in #fill opens with the frame filling the screen.
- A neighbour's word is read as the nearest word here (raking sun as raking dawn, 100mm as macro, near as the lower third); light=backlight is from=behind.

The page supports inline subject editing, draggable viewfinder handles (focus ring, lamp, tempo bar), horizontal bracket scrubbing across the Spw expression, a six-take A/B comparison strip, and a three-shot storyboard beat (establishing, medium, close-up) that opens directly on factshift.center via #spw64=.

The page writes a Midjourney prompt (--ar in whole numbers, so scope is 239:100; ${v.SOURCES.aspect}), a plain prompt for any model, and Spw lines:
  !shot[close-up]{a laminated folio}(lamplight)<85mm>
  ^frame{ =ratio[scope] =focus[left_third] =light_from[right] ~move[still] %tempo[1] }
  @material: ~"texture.website/vellum.spw"

Example: ${ORIGIN}/a-laminated-folio?shot=close-up&lens=85mm&light=lamplight&from=right&move=dolly-in&ratio=scope&focus=left-third&material=vellum

Readings: /vocabulary.json (ladders, phrases, ratios), /ecosystem.json (the set), https://texture.website/llms.txt (materials), https://factshift.center/ (spatial canvas), https://spw.quest/llms.txt (Spw grammar).
`;
}

export async function carried() {
  const c = await import(pathToFileURL(path.join(HERE, "src/compose.js")).href);
  const v = await import(pathToFileURL(path.join(HERE, "src/vocabulary.js")).href);
  const { MATERIALS } = await import(pathToFileURL(path.join(HERE, "src/materials.js")).href);
  const bySlug = new Map(MATERIALS.map((m) => [m.slug, m]));
  for (const s of v.MATERIAL_OFFER) if (!bySlug.has(s)) throw new Error(`[attention-carry] ${s} is not a texture.website material`);
  const helpers = { ...c, MATERIAL_BY_SLUG_FOR_CARRY: (s) => bySlug.get(s) };
  const vocabulary = { site: "attention.productions", note: "a draft vocabulary; Midjourney parameters change between versions, so each source says where to check", ladders: v.LADDERS, phrases: v.PHRASES, ratios: v.RATIOS, subject: v.DEFAULT_SUBJECT, subjects: v.SUBJECTS, styleRefs: v.STYLE_REFS, materials: "https://texture.website/vocabulary.json", sources: v.SOURCES };
  const shared = await Promise.all(SHARED.map(async (file) => [file, await readFile(path.join(HERE, "src", file), "utf8")]));
  // The set's ring, shared by the set's pages (workers/lib/set-ring.js).
  for (const file of ["set-ring.js", "set-ring.css", "pinch.js", "pinch.css", "text-scale.js", "text-scale.css", "text-scale-head.js", "clean-still.js", "clean-still.css", "slot-scrub.js", "slot-scrub.css", "tilt.js"]) shared.push([file, await readFile(path.join(HERE, "../lib", file), "utf8")]);
  // The composer reads a neighbour's words through ../../lib/near-word.js, which the browser asks for at /lib/near-word.js.
  shared.push(["lib/near-word.js", await readFile(path.join(HERE, "../lib/near-word.js"), "utf8")]);
  // The vocabulary phrases the set's postures through ../../lib/postures.js, which the browser asks for at /lib/postures.js.
  shared.push(["lib/postures.js", await readFile(path.join(HERE, "../lib/postures.js"), "utf8")]);
  const files = [
    ...shared,
    ["index.html", await page(helpers, v)],
    ["favicon.svg", FAVICON],
    ["manifest.webmanifest", appManifest(BLURB)],
    ["robots.txt", "User-agent: *\nAllow: /\n"],
    ["ecosystem.json", JSON.stringify(ecosystemJson, null, 2)],
    ["registry.json", JSON.stringify(ecosystemJson, null, 2)],
    ["vocabulary.json", `${JSON.stringify(vocabulary, null, 2)}\n`],
    ["llms.txt", llms(v, c)],
    ["lights.css", lightsCss(c, v)],
    ["_headers", headersFile()],
  ];
  const shell = files.filter(([name]) =>
    /\.(?:css|js|svg|webmanifest)$/.test(name) || name === "index.html"
  );
  const local = [
    "attention.js", "attention.css", PINCH_TEXT.slice(1),
    APPLE_ICON.slice(1), "icon-192.png", "icon-512.png", "icon-maskable-512.png",
  ];
  for (const name of local) shell.push([name, await readFile(path.join(ASSETS, name))]);
  return [...files, ["sw.js", serviceWorker(shell)]];
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const check = process.argv.includes("--check");
  const hint = "run node workers/attention-productions/carry.mjs";
  // The material list comes first: the composer imports it.
  let drift = await writeOrCheck(path.join(HERE, "src"), [["materials.js", MATERIALS_MODULE]], { check, label: "attention-carry", hint });
  drift += await writeOrCheck(ASSETS, await carried(), { check, label: "attention-carry", hint });
  if (check && drift) process.exit(1);
  if (!check) console.log(`[attention-carry] wrote the page, the composer and the host's files into workers/attention-productions/assets`);
}

export { MATERIALS_MODULE, CSP };
