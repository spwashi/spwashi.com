// The specimens: lines of Spw carried from spwashi.com by carry-specimens.mjs,
// read when they were carried (src/specimen-reading.js) and served with scripts
// off. Two lines compare the way `npm run spw:routes -- --diff` reads two
// routes: the slots they share, then the slot where they part. The slots come
// from the site's one slot reader, public/js/semantic/expression-query.js; when
// a form holds more than that reader takes, the page says so instead of guessing.
import { parseExpressionQuery } from "../../../public/js/semantic/expression-query.js";
import { escapeHtml } from "../../lib/shell.js";
import { scriptAddress } from "./build.js";
import { SPECIMENS } from "./specimens-data.js";

export { SPECIMENS };
export const readingOfSpecimen = (specimen) => specimen.reading;

/** The slots in the order a line is read, as spw:routes --diff names them; a joined line adds how and to what. */
export const SLOT_ORDER = Object.freeze(["subject", "mode", "body", "projection", "scope", "charge", "postfix", "join", "with"]);
const SLOT_WORDS = Object.freeze({
  subject: "the word",
  mode: "[the lens]",
  body: "{what it holds}",
  projection: "<where it goes>",
  scope: "(the scene)",
  charge: "the charge in front",
  postfix: "the mark after the body",
  join: "how it joins",
  with: "what it joins",
});

/** How many matches a search shows; the count says how many more there are. */
export const FOUND_LIMIT = 60;
/** How many exemplars each shelf drawer renders inline; search and specimens.json carry every line. */
export const ROUTE_KIND_LIMIT = 24;

const BY_ID = new Map(SPECIMENS.map((specimen) => [specimen.id, specimen]));
export const specimenById = (id) => BY_ID.get(String(id || "")) || null;

const flat = (value) => String(value || "").replace(/\s+/g, "");
const readingOf = (specimen) => specimen.reading;

/** What a name looks like on a card and in a comparison. */
export function nameOf(specimen) {
  if (specimen.source === "routes") return `${specimen.route}#${specimen.section}`;
  return specimen.name;
}

/**
 * A painted line with places to wrap where Spw itself parts: after a slot
 * closes, before a projection opens, and after a join. A long line then breaks
 * between its slots and words instead of inside a word, and the paint's colors
 * stay on their characters (the breaks are <wbr>, not text).
 */
export function breakable(paint) {
  return String(paint || "").split(/(<[^>]+>)/).map((part) => (part.startsWith("<")
    ? part
    : part.replace(/([\]})])/g, "$1<wbr>").replace(/&lt;/g, "<wbr>&lt;").replace(/([.,]|(?<!&[a-z]{2,6});)(?=[^\s])/g, "$1<wbr>"))).join("");
}

/** The plans grouped by operation ([mode]), most first: the shelf's static plans page reads these. */
export function planGroups() {
  const groups = new Map();
  for (const plan of SPECIMENS.filter((specimen) => specimen.source === "plans")) {
    const mode = readingOf(plan).slots.mode || "plan";
    if (!groups.has(mode)) groups.set(mode, []);
    groups.get(mode).push(plan);
  }
  return [...groups].map(([mode, plans]) => ({ mode, plans })).sort((a, b) => b.plans.length - a.plans.length || a.mode.localeCompare(b.mode));
}

/** The plans counted by operation, each count a slot search for that [mode], most first. */
function planIndex(plans) {
  const counts = new Map();
  for (const plan of plans) {
    const mode = readingOf(plan).slots.mode;
    if (mode) counts.set(mode, (counts.get(mode) || 0) + 1);
  }
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([mode, count]) => `<a href="/specimens?q=${escapeHtml(encodeURIComponent(`[${mode}]`))}#found"><code>[${escapeHtml(mode)}]</code> <span class="count">${count}</span></a>`)
    .join('<span aria-hidden="true"> · </span>');
}

/** factshift.center holds one line of up to this many characters in ?spw= and lays it out as a canvas. */
export const FACTSHIFT_LIMIT = 400;
export const factshiftHref = (line) => `https://factshift.center/?spw=${encodeURIComponent(String(line || ""))}`;

/** Where a specimen lives on spwashi.com: the section that carries it, or the parser with it open. */
export function whereOf(specimen) {
  if (specimen.source === "routes") {
    return { href: `https://spwashi.com${specimen.route}#${encodeURIComponent(specimen.section)}`, label: `spwashi.com${specimen.route}#${specimen.section}` };
  }
  const url = new URL("https://spwashi.com/tools/spw-parser/");
  if (specimen.source === "gallery") url.searchParams.set("spw_sample", specimen.key);
  else {
    url.searchParams.set("spw_source", specimen.line);
    url.searchParams.set("spw_source_name", `${specimen.file.split("/").pop()}#${specimen.name}`);
  }
  url.hash = "literal-parser";
  return { href: url.href, label: "Parser" };
}

/* ---------- Finding by slot ---------- */

const startsWith = (hay, needle) => String(hay || "").toLowerCase().startsWith(String(needle || "").toLowerCase());
const bare = (word) => String(word || "").replace(/^[~?!@*^#&=%$.>:]+/, "");
const wordsOf = (shape) => [shape.subject, bare(shape.subject), shape.mode, shape.projection, shape.scope, ...(shape.parts || []), ...(shape.charge || [])].filter(Boolean);

/** A query names some slots and leaves the rest out; `*` asks only that a slot be there. Every slot it names must hold. */
export function readQuery(raw) {
  const text = String(raw || "").trim().slice(0, 120);
  return text ? parseExpressionQuery(text) : null;
}

function sideMatches(shape, query) {
  const slot = (value, wanted) => (wanted && wanted !== "*" ? startsWith(value, wanted) || startsWith(bare(value), wanted) : Boolean(value));
  if (query.charge.length && !query.charge.every((charge) => (shape.charge || []).includes(charge))) return false;
  if (query.postfix && shape.postfix !== query.postfix) return false;
  if (query.operator && !query.persona && shape.operator !== query.operator) return false;
  if (!query.wrapped) return query.freeTokens.every((token) => wordsOf(shape).some((word) => startsWith(word, token)));
  if (query.subject && !slot(shape.subject, query.subject)) return false;
  if (query.hasModeSlot && !slot(shape.mode, query.mode)) return false;
  if (query.hasBodySlot) {
    const wanted = query.parts.filter((part) => part && part !== "*");
    const parts = shape.parts || [];
    if (wanted.length ? !wanted.every((part) => parts.some((own) => slot(own, part))) : !parts.length) return false;
  }
  if (query.hasProjectionSlot && !slot(shape.projection, query.projection)) return false;
  return true;
}

/** Whether a line holds what the query names, on either side of a join. */
export function matchesQuery(specimen, query) {
  const reading = readingOf(specimen);
  if (reading.file || !query) return false;
  return sideMatches(reading.shape, query) || Boolean(reading.right && sideMatches(reading.right, query));
}

export const findSpecimens = (query) => SPECIMENS.filter((specimen) => matchesQuery(specimen, query));

/* ---------- Two lines, side by side ---------- */

/** The ground two lines share, then the slots that moved, in reading order; the first of them is where they part. */
export function compareSpecimens(a, b) {
  const sa = readingOf(a).slots || {};
  const sb = readingOf(b).slots || {};
  const ground = SLOT_ORDER.filter((key) => sa[key] && sa[key] === sb[key]);
  const moved = SLOT_ORDER.filter((key) => (sa[key] || "") !== (sb[key] || ""));
  return { ground, moved, first: moved[0] || null, same: flat(a.line) === flat(b.line) };
}

/* ---------- The page ---------- */

/** The page's state lives in its address: a search, and the lines being compared. */
function address({ q = "", a = "", b = "" } = {}, hash = "") {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (a) params.set("a", a);
  if (b) params.set("b", b);
  const search = params.toString();
  return `/specimens${search ? `?${search}` : ""}${hash ? `#${hash}` : ""}`;
}

function slotList(slots, keys = SLOT_ORDER) {
  const rows = keys.filter((key) => slots[key]).map((key) => `<div><dt>${escapeHtml(key)}</dt><dd><code>${escapeHtml(slots[key])}</code></dd></div>`);
  return rows.length ? `<dl class="slots">${rows.join("")}</dl>` : "";
}

const FACES = new Map();

/** What a card always shows: its name, its line in paint and its note. Slots are listed where two lines are compared. Built once per specimen. */
function face(specimen) {
  if (FACES.has(specimen.id)) return FACES.get(specimen.id);
  const reading = readingOf(specimen);
  const title = specimen.source === "routes"
    ? `<p class="name">${escapeHtml(specimen.route)}${specimen.also ? ` <span class="also-on">and ${specimen.also} more</span>` : ""}</p>`
    : `<p class="name">${escapeHtml(specimen.name)}</p>`;
  const line = reading.file ? `<pre class="line"><code>${reading.paint}</code></pre>` : `<p class="line"><code>${reading.paint}</code></p>`;
  // An empty interpolation on its own indented line is trailing whitespace, which the carried file cannot keep.
  // What the slot reader leaves out of a line matters only when two are compared, so the pair says it, not the card.
  const below = [
    specimen.note ? `<p class="note">${escapeHtml(specimen.note)}</p>` : "",
  ].filter(Boolean);
  const html = `
      ${title}
      ${line}${below.length ? `\n      ${below.join("\n      ")}` : ""}`;
  FACES.set(specimen.id, html);
  return html;
}

/** What a card offers: where it lives, the editor, and a comparison that keeps the page's state. */
function moves(specimen, state) {
  const reading = readingOf(specimen);
  const where = whereOf(specimen);
  const edit = scriptAddress(specimen.line);
  const compare = reading.file ? "" : !state.a
    ? `<a href="${escapeHtml(address({ q: state.q, a: specimen.id }, "compare"))}">Compare</a>`
    : state.a === specimen.id ? `<span class="held">Held to compare</span>`
      : `<a href="${escapeHtml(address({ q: state.q, a: state.a, b: specimen.id }, "compare"))}">Compare with this</a>`;
  const origin = specimen.from && specimenById(specimen.from);
  // One thing to do first: change a slot (or, for a file, open it); the rest follow quietly.
  const main = reading.file
    ? (edit ? `<a class="main" href="${escapeHtml(edit)}">Open</a>` : "")
    : `<a class="main" href="/pivot?s=${escapeHtml(specimen.id)}">Change a slot</a>`;
  const links = [
    compare,
    reading.file ? "" : (edit ? `<a href="${escapeHtml(edit)}">Edit</a>` : ""),
    // /canvas?s=<id> redirects to factshift.center without repeating the line text in HTML,
    // so every specimen that fits the canvas limit opens on factshift.center for ~36 bytes.
    reading.file || String(specimen.line || "").length > FACTSHIFT_LIMIT
      ? ""
      : `<a href="/canvas?s=${escapeHtml(specimen.id)}">Canvas</a>`,
    `<a href="${escapeHtml(where.href)}">${escapeHtml(where.label)}</a>`,
    origin ? `<a href="${escapeHtml(address({ q: state.q, a: specimen.id, b: origin.id }, "compare"))}">Against ${escapeHtml(origin.name)}</a>` : "",
  ].filter(Boolean).join('<span aria-hidden="true"> · </span>');
  return `
      <p class="moves">${main}${main && links ? " " : ""}${links ? `<span class="more">${links}</span>` : ""}</p>`;
}

/** One card on the shelf, in the results, or in the pair. */
function card(specimen, state, { tag = "li", withMoves = true } = {}) {
  return `<${tag} class="specimen" id="s-${escapeHtml(specimen.id)}">${face(specimen)}${withMoves ? moves(specimen, state) : ""}
    </${tag}>`;
}

function compareSection(state) {
  const a = specimenById(state.a);
  if (!a || readingOf(a).file) return "";
  const b = specimenById(state.b);
  if (!b || readingOf(b).file || b === a) {
    return `<section id="compare" class="compare" aria-labelledby="compare-title">
  <h2 id="compare-title">Two lines, side by side</h2>
  <div class="pair">${card(a, state, { tag: "div", withMoves: false })}</div>
  <p>Held: <code>${escapeHtml(nameOf(a))}</code>. Choose a second line below; each now says <em>Compare with this</em>.</p>
  <p class="moves"><a href="${escapeHtml(address({ q: state.q }, `s-${a.id}`))}">Let it go</a></p>
</section>`;
  }
  const { ground, moved, first, same } = compareSpecimens(a, b);
  const sa = readingOf(a).slots;
  const sb = readingOf(b).slots;
  const part = [a, b].filter((specimen) => readingOf(specimen).part).map((specimen) => `<code>${escapeHtml(nameOf(specimen))}</code>`);
  const edge = same
    ? `<p>The same line, in two places.</p>`
    : `<p>They part first at <strong>${escapeHtml(first)}</strong>, ${escapeHtml(SLOT_WORDS[first])}.</p>
  <table class="edge">
    <thead><tr><th scope="col">slot</th><th scope="col">a</th><th scope="col">b</th></tr></thead>
    <tbody>
      ${moved.map((key) => `<tr${key === first ? ' class="first"' : ""}><th scope="row">${escapeHtml(key)}</th><td>${sa[key] ? `<code>${escapeHtml(sa[key])}</code>` : '<span class="none">none</span>'}</td><td>${sb[key] ? `<code>${escapeHtml(sb[key])}</code>` : '<span class="none">none</span>'}</td></tr>`).join("\n      ")}
    </tbody>
  </table>`;
  return `<section id="compare" class="compare" aria-labelledby="compare-title">
  <h2 id="compare-title">Two lines, side by side</h2>
  <div class="pair">
    <div class="side"><p class="label">a</p>${card(a, state, { tag: "div", withMoves: false })}</div>
    <div class="side"><p class="label">b</p>${card(b, state, { tag: "div", withMoves: false })}</div>
  </div>
  <h3>The ground they share</h3>
  ${ground.length ? slotList(sa, ground) : "<p>No slot holds the same thing in both.</p>"}
  <h3>Where they part</h3>
  ${edge}${part.length ? `
  <p class="part">The slot reader takes part of ${part.join(" and ")}; the rest of the line is not compared.</p>` : ""}
  <p class="moves"><a href="${escapeHtml(address({ q: state.q, a: b.id, b: a.id }, "compare"))}">Swap a and b</a><span aria-hidden="true"> · </span><a href="${escapeHtml(address({ q: state.q, a: a.id }, "compare"))}">Keep a, choose another b</a><span aria-hidden="true"> · </span><a href="${escapeHtml(address({ q: state.q }, `s-${a.id}`))}">Let both go</a></p>
</section>`;
}

/** Searches the corpus holds, each with what it asks; only the ones that find something are offered. */
const QUERY_EXAMPLES = Object.freeze([
  ["garden", "anywhere"],
  ["{seed}", "inside braces"],
  ["<receipt>", "where it goes"],
  ["medium[*]", "medium, any lens"],
]);

let offered = null;
const offeredExamples = () => (offered ||= QUERY_EXAMPLES.filter(([q]) => findSpecimens(readQuery(q)).length));

function findSection(state, query) {
  const examples = offeredExamples()
    .map(([q, says]) => `<li><a href="${escapeHtml(address({ q, a: state.a, b: state.b }, "found"))}"><code>${escapeHtml(q)}</code></a> ${escapeHtml(says)}</li>`).join("\n      ");
  const hidden = [
    state.a ? `<input type="hidden" name="a" value="${escapeHtml(state.a)}">` : "",
    state.b ? `<input type="hidden" name="b" value="${escapeHtml(state.b)}">` : "",
  ].filter(Boolean).join("");
  const form = `<form class="find" method="get" action="/specimens#found" role="search">
    <label for="q">Find a line</label>
    <div class="find-row"><input id="q" name="q" type="search" value="${escapeHtml(state.q)}" maxlength="120" autocomplete="off" spellcheck="false" placeholder="a word" aria-describedby="find-says"><button type="submit">Find</button></div>${hidden ? `\n    ${hidden}` : ""}
    <p id="find-says" class="note">A word finds it in any slot; brackets ask for one.</p>
    <ul class="examples">
      ${examples}
    </ul>
  </form>`;
  if (!query) return form;
  const found = findSpecimens(query);
  const shown = found.slice(0, FOUND_LIMIT);
  return `${form}
<section id="found" class="found" aria-labelledby="found-title">
  <h2 id="found-title">${found.length ? `${found.length} ${found.length === 1 ? "line holds" : "lines hold"} <code>${escapeHtml(query.raw)}</code>` : `No line here holds <code>${escapeHtml(query.raw)}</code>`}</h2>${found.length > shown.length ? `
  <p class="note">The first ${shown.length}, in shelf order. Name another slot to narrow it.</p>` : ""}
  ${shown.length ? `<ol class="shelf">
    ${shown.map((specimen) => card(specimen, state)).join("\n    ")}
  </ol>` : "<p>Leave a slot out, or try one of the searches above.</p>"}
</section>`;
}

/** The pages' rarer lines, by what makes them rare. Each drawer shows distinct exemplars up to ROUTE_KIND_LIMIT; search reads all. */
const ROUTE_KINDS = Object.freeze([
  { id: "charged", title: "With a charge in front", q: "boon", test: ({ shape }) => (shape.charge || []).length > 0 },
  { id: "joined", title: "Joined to another line", q: "*", test: ({ right }) => Boolean(right) },
  { id: "marked", title: "With a mark in front", q: "~", test: ({ shape }) => Boolean(shape.operator) || /^[~?!@*^#&=%$]/.test(shape.subject || "") },
  { id: "scened", title: "Held in a scene", q: "(*)", test: ({ shape }) => Boolean(shape.scope) },
]);

/** The shelf's rows, sorted once: the herbarium by its blocks, the pages' rarer lines by kind, and the gallery. */
const SHELF = (() => {
  const herbarium = SPECIMENS.filter((specimen) => specimen.source === "herbarium");
  const pages = SPECIMENS.filter((specimen) => specimen.source === "routes");
  const seenInKinds = new Set();
  const kinds = ROUTE_KINDS.map((kind) => {
    const members = pages.filter((specimen) => kind.test(readingOf(specimen)));
    const fresh = members.filter((specimen) => !seenInKinds.has(specimen.id));
    const shown = (fresh.length >= ROUTE_KIND_LIMIT ? fresh : [...fresh, ...members.filter((specimen) => seenInKinds.has(specimen.id))]).slice(0, ROUTE_KIND_LIMIT);
    for (const specimen of shown) seenInKinds.add(specimen.id);
    return { ...kind, members, shown };
  });
  return {
    groups: [...new Set(herbarium.map((specimen) => specimen.group))].map((group) => ({ group, members: herbarium.filter((specimen) => specimen.group === group) })),
    pages: pages.length,
    kinds,
    files: SPECIMENS.filter((specimen) => specimen.source === "gallery"),
    plans: SPECIMENS.filter((specimen) => specimen.source === "plans"),
  };
})();

function shelf(state) {
  const { groups, pages, kinds: sorted, files, plans } = SHELF;
  const pressed = groups.map(({ group, members }) => {
    return `<section class="group" aria-labelledby="group-${escapeHtml(group)}">
    <h3 id="group-${escapeHtml(group)}">${escapeHtml(group)}</h3>
    <ol class="shelf">
      ${members.map((specimen) => card(specimen, state)).join("\n      ")}
    </ol>
  </section>`;
  }).join("\n  ");
  const kinds = sorted.map(({ members, shown, ...kind }, index) => {
    const overflow = members.length > shown.length
      ? `\n    <p class="kind-more">${shown.length} of ${members.length}. <a href="#q">Find</a> reads the rest.</p>`
      : "";
    return `<details class="kind" id="pages-${kind.id}"${index === 0 ? " open" : ""}>
    <summary>${escapeHtml(kind.title)} <span class="count">${members.length}</span></summary>
    <ol class="shelf">
      ${shown.map((specimen) => card(specimen, state)).join("\n      ")}
    </ol>${overflow}
  </details>`;
  }).join("\n  ");
  const herbarium = groups.reduce((sum, { members }) => sum + members.length, 0);
  return `<nav class="on-shelf" aria-label="On this shelf"><a href="#pressed">Forms</a> · <a href="#pages">From the pages</a> · <a href="#gallery">Files</a> · <a href="#plans">Plans</a></nav>

<section id="pressed" class="band" aria-labelledby="pressed-title">
  <h2 id="pressed-title">Forms</h2>
  <p>One shape each.</p>
  ${pressed}
</section>

<section id="pages" class="band" aria-labelledby="pages-title">
  <h2 id="pages-title">From the pages</h2>
  <p>The rarer lines on spwashi.com's pages. Find reads all ${pages}.</p>
  ${kinds}
</section>

<section id="gallery" class="band" aria-labelledby="gallery-title">
  <h2 id="gallery-title">Files</h2>
  <p>Small files the parser opens with.</p>
  <ol class="shelf files">
    ${files.map((specimen) => card(specimen, state)).join("\n    ")}
  </ol>
</section>

<section id="plans" class="band" aria-labelledby="plans-title">
  <h2 id="plans-title">Plans</h2>
  <p>Each plan in one line. Tap one to change a slot.</p>
  <p class="plan-index">By operation: ${planIndex(plans)}</p>
  <ol class="plan-lines">
    ${plans.map((specimen) => `<li id="s-${escapeHtml(specimen.id)}"><a href="/pivot?s=${escapeHtml(specimen.id)}"><code>${breakable(readingOf(specimen).paint)}</code></a> <a class="canvas" href="/canvas?s=${escapeHtml(specimen.id)}">canvas</a></li>`).join("\n    ")}
  </ol>
</section>`;
}

/** The state a request asks for: unknown lines are dropped rather than reflected. */
export function specimenState(params) {
  const known = (id) => (specimenById(id) && !readingOf(specimenById(id)).file ? id : "");
  const a = known(params.get("a"));
  return { q: String(params.get("q") || "").trim().slice(0, 120), a, b: a ? known(params.get("b")) : "" };
}

export function specimensBody(state) {
  const query = readQuery(state.q);
  return `<section class="opening" aria-labelledby="specimens-title">
  <h1 id="specimens-title">Specimens</h1>
  <p class="lede">Real lines of Spw. Change a slot in one, or hold two to see where they part.</p>
</section>
${compareSection(state)}
${findSection(state, query)}
${shelf(state)}`;
}

/* ---------- As text, for an assistant fetching for one person's question ---------- */

/** Where a shelf line stands, for a reader with no page: the page and section, the parser's gallery sample, or the source file and name. */
export function standsText(specimen) {
  if (specimen.source === "routes" || specimen.source === "gallery") return whereOf(specimen).href;
  return specimen.file ? `${specimen.file}#${specimen.name}` : nameOf(specimen);
}

/** /specimens.txt: a Find (q), a Compare (a and b), or both, as text; with neither, how to ask. */
export function specimensText(state) {
  const origin = "https://spw.quest";
  const ask = `Find: ${origin}/specimens.txt?q=recipe%5B*%5D names slots to match, * for any value; a bare word matches any slot.
Compare: ${origin}/specimens.txt?a=h-capsule&b=h-induct_join takes two ids, as Find prints them.
Every line at once: ${origin}/specimens.json
`;
  const parts = [];
  const a = specimenById(state.a);
  const b = specimenById(state.b);
  if (a && b && a !== b) {
    const { ground, moved, first, same } = compareSpecimens(a, b);
    const sa = readingOf(a).slots;
    const sb = readingOf(b).slots;
    parts.push(`a: ${a.line}  (${a.id}, ${standsText(a)})
b: ${b.line}  (${b.id}, ${standsText(b)})
${same ? "The same line, in two places." : `They part first at ${first}, ${SLOT_WORDS[first]}.
Shared: ${ground.length ? ground.map((key) => `${key} ${sa[key]}`).join("; ") : "no slot holds the same thing in both"}.
Moved, a then b:
${moved.map((key) => `- ${key}: ${sa[key] || "none"} | ${sb[key] || "none"}`).join("\n")}`}`);
  } else if (a) {
    parts.push(`a: ${a.line}  (${a.id}, ${standsText(a)})\nName a second id as b to compare.`);
  }
  const query = readQuery(state.q);
  if (query) {
    const found = findSpecimens(query);
    const shown = found.slice(0, FOUND_LIMIT);
    parts.push(found.length
      ? `${found.length} ${found.length === 1 ? "line holds" : "lines hold"} ${query.raw}${found.length > shown.length ? `; the first ${shown.length}, in shelf order. Name another slot to narrow it` : ""}:
${shown.map((specimen) => `- ${specimen.line}  (${specimen.id}, ${standsText(specimen)})`).join("\n")}`
      : `No line here holds ${query.raw}. Leave a slot out, or ask for a bare word.`);
  }
  if (!parts.length) return ask;
  return `${parts.join("\n\n")}

Pivot any line: ${origin}/pivot.txt?s= and its id.
As a page: ${origin}${address(state)}
How to answer in Spw: ${origin}/llms.txt
`;
}

export const SPECIMENS_CSS = `.opening { margin: 0 0 1.2rem; }
    .on-shelf { margin: 1.6rem 0 0; color: var(--muted); font-size: .92rem; }
    .on-shelf a { display: inline-flex; align-items: center; min-height: 44px; }
    .opening h1 { margin: 0 0 .5rem; font-size: clamp(1.8rem, 5vw, 2.4rem); }
    .opening .lede { max-width: 44rem; margin: 0; color: var(--ink-soft); }
    [id] { scroll-margin-top: 1.25rem; }
    section.band { margin: 2.6rem 0 0; padding: 1.8rem 0 0; border-top: 1px solid var(--line); }
    section.band > p { max-width: 46rem; }
    .find { display: grid; gap: .4rem; max-width: 46rem; margin: 0 0 1rem; }
    .find label { font-weight: 650; }
    .find-row { display: flex; gap: .5rem; }
    .find input { flex: 1; min-width: 0; min-height: 44px; padding: .35rem .7rem; border: 1px solid var(--edge); border-radius: var(--radius); color: var(--fg); font: 1rem/1.3 var(--mono); }
    .find button { min-height: 44px; margin: 0; padding: 0 1rem; border: 1px solid var(--edge); border-radius: var(--pill); background: var(--surface); color: var(--accent); font: 600 .95rem/1 var(--font); cursor: pointer; }
    .find button:hover, .find button:focus-visible { background: var(--accent-soft); }
    .find .note { margin: 0; color: var(--muted); font-size: .9rem; }
    .examples { display: flex; flex-wrap: wrap; gap: .1rem 1.1rem; margin: 0; padding: 0; list-style: none; color: var(--muted); font-size: .88rem; }
    .examples a { display: inline-flex; align-items: center; min-height: 32px; }
    .shelf { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 21rem), 1fr)); gap: .6rem; margin: .8rem 0 0; padding: 0; list-style: none; }
    .shelf.files { grid-template-columns: repeat(auto-fill, minmax(min(100%, 28rem), 1fr)); }
    /* One column that may shrink: a long name wraps instead of widening the card past a phone's edge. */
    .specimen > * { min-width: 0; overflow-wrap: anywhere; }
    .specimen { display: grid; grid-template-columns: minmax(0, 1fr); align-content: start; gap: .35rem; min-width: 0; margin: 0; padding: .75rem .85rem .8rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }
    .specimen:target { border-color: var(--accent); box-shadow: 0 0 0 1px var(--accent); }
    .specimen p { margin: 0; }
    .specimen .name { color: var(--muted); font: .78rem/1.3 var(--mono); overflow-wrap: anywhere; }
    .specimen .also-on { opacity: .8; }
    .specimen .line { font: 600 .98rem/1.45 var(--mono); overflow-wrap: anywhere; }
    .plan-lines { display: grid; gap: .85rem; margin: .6rem 0 0; padding: 0; list-style: none; }
    .plan-lines li { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: start; gap: .1rem .75rem; }
    .plan-lines li > a:first-child { text-decoration: none; color: inherit; }
    .plan-lines li > a:first-child:hover code, .plan-lines li > a:first-child:focus-visible code { text-decoration: underline; text-underline-offset: .2em; }
    /* A hanging indent: the frame (#>name) on its own line, its slots indented under it. */
    .plan-lines code { display: block; padding-left: 2ch; font: 500 .9rem/1.55 var(--mono); overflow-wrap: break-word; }
    .plan-lines code > [data-t="frame"]:first-child { display: block; margin-left: -2ch; font-weight: 600; }
    .plan-index { margin: .2rem 0 0; color: var(--muted); font-size: .9rem; }
    .plan-index a { white-space: nowrap; }
    .plan-lines .canvas { padding-top: .1rem; color: var(--muted); font: .78rem/1.4 var(--mono); }
    .specimen pre.line { margin: 0; overflow-x: auto; font-weight: 500; font-size: .84rem; line-height: 1.5; white-space: pre; }
    .specimen .note { color: var(--ink-soft); font-size: .88rem; line-height: 1.45; }
    .specimen .part, .compare .part { color: var(--storm); font-size: .84rem; }
    .slots { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: .05rem .7rem; margin: 0; font-size: .86rem; }
    .slots div { display: contents; }
    .slots dt { color: var(--muted); font: .78rem/1.6 var(--mono); }
    .slots dd { margin: 0; overflow-wrap: anywhere; }
    .moves { display: flex; flex-wrap: wrap; align-items: center; gap: 0 .2rem; font-size: .86rem; }
    .moves a { display: inline-flex; align-items: center; min-height: 32px; }
    .moves .held { color: var(--accent); font-weight: 600; }
    .moves .main { padding: 0 .7rem; border: 1px solid var(--edge); border-radius: var(--pill); color: var(--accent); font-weight: 600; text-decoration: none; }
    .moves .main:hover, .moves .main:focus-visible { background: var(--accent-soft); }
    .moves .more { color: var(--muted); font-size: .82rem; }
    .moves .more a { color: var(--muted); }
    @media (pointer: coarse) { .moves a, .examples a { min-height: 44px; } }
    .group { margin: 1.4rem 0 0; }
    .group h3 { display: flex; flex-wrap: wrap; align-items: baseline; gap: .2rem .6rem; }
    .from-file { color: var(--muted); font: 400 .78rem/1 var(--mono); }
    .kind { margin: 1rem 0 0; border-top: 1px solid var(--line); }
    .kind summary { display: flex; align-items: center; gap: .6rem; min-height: 44px; font-family: var(--manuscript); font-size: 1.12rem; font-weight: 600; cursor: pointer; }
    .kind .count { color: var(--muted); font: 500 .85rem/1 var(--mono); font-variant-numeric: tabular-nums; }
    .kind-more { margin: .8rem 0 0; color: var(--muted); font-size: .88rem; }
    .compare { margin: 0 0 1.6rem; padding: 1rem 1rem 1.1rem; border: 1px solid var(--accent); border-radius: var(--radius); background: var(--field); }
    .compare h3 { margin: 1.1rem 0 .4rem; }
    .compare .pair { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 18rem), 1fr)); gap: .6rem; }
    .compare .side { display: grid; gap: .25rem; align-content: start; }
    .compare .label { margin: 0; color: var(--accent); font: 600 .8rem/1 var(--mono); }
    .edge { width: 100%; max-width: 46rem; border-collapse: collapse; font-size: .9rem; }
    .edge th, .edge td { padding: .35rem .5rem; border-top: 1px solid var(--line); text-align: left; vertical-align: top; overflow-wrap: anywhere; }
    .edge thead th { border-top: 0; color: var(--muted); font: 500 .78rem/1 var(--mono); }
    .edge tbody th { color: var(--muted); font: 500 .8rem/1.5 var(--mono); }
    .edge tr.first th, .edge tr.first td { background: var(--accent-soft); }
    .edge .none { color: var(--muted); font-style: italic; }
    .found { margin: 0 0 1.6rem; }
    .found h2 code { font-size: .85em; }`;
