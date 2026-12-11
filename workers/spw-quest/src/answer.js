// How to answer in Spw, for a reader handed this address and a line. A person
// types "spw.quest rpgwednesday<card>" to a model, or tags one on a social
// site; the model may open one page and no more, so /llms.txt carries the whole
// form and / leads to it. What is written here describes a format. It does not
// tell a model what to do, because a careful model takes its instructions from
// the person asking and treats a fetched page as reference.
//
// The card is the site's own seed card (public/js/modules/cards/seed-card.js),
// so an answer pasted on spwashi.com opens as a card with nothing translated.
// Examples are indented, not fenced, and quoted with double quotes: this text
// is a template literal, and an answer may land where backticks mean code.
// test/answer.test.mjs reads every example with the parser.
import { socialImage } from "../../lib/http.js";
import { escapeHtml } from "../../lib/shell.js";
import { CARD_CSS, cardLink, questCard } from "./cards.js";
import { EXAMPLES } from "./examples.js";
import { CONTAINERS, OPERATORS, SIGIL_PAIRS, pairAsks } from "./guide.js";
import { masthead, QUEST_HEAD, questLayout } from "./page.js";

import { PIVOT_LIMIT } from "./pivot.js";
import { readSpecimen } from "./specimen-reading.js";
import { SPECIMENS, factshiftHref, whereOf } from "./specimens.js";

const ORIGIN = "https://spw.quest";

/** Each mark in one crisp clause, derived directly from guide.js OPERATORS so /llms.txt and the guide never drift. */
export const MARK_SAYS = Object.freeze(
  OPERATORS.map(({ sigil, name, cue }) => Object.freeze([sigil, name, cue])),
);

/**
 * What a tool does with one half of each pair, keyed by the pair's first mark
 * (guide.js SIGIL_PAIRS). Only what is built: the wonder check holds a question
 * to its probe, the episode check looks for [verify], a #>name is what a
 * citation reaches, a known ^seed template opens as a card, a binding is read
 * downstream, and ~> and name@ are read as a path and a credited reading.
 */
export const PAIR_DOES = Object.freeze({
  "~": "~> makes parts a path; name@ credits a reading to that name.",
  "?": "A ? reads as open until a !probe says what would answer it.",
  "#": "#>name gives a line an address that ~\"./file.spw#name\" cites.",
  "^": "^seed[Template]{...} lifts its fields into a card.",
  "*": "*[verify] is where a change record shows its check.",
  "=": "name = \"value\" binds a name other lines read.",
});

/**
 * The six pairs as /llms.txt lists them: each mark with its picture (its valence:
 * open aperture, kinetic impulse), the pair's either-or, both clauses, and what a
 * tool does. The pictures are anchors for a line asked for as an image or a scene.
 */
export const PAIR_LINES = Object.freeze(SIGIL_PAIRS.map(([op, partner]) =>
  `- ${op.sigil} ${op.name} (${op.valence}), ${partner.sigil} ${partner.name} (${partner.valence}): ${pairAsks(op, partner)} ${op.cue} ${partner.cue} ${PAIR_DOES[op.sigil]}`));

const SLOT_OF = Object.fromEntries(CONTAINERS.map((brace) => [brace.name, brace.question.charAt(0).toLowerCase() + brace.question.slice(1)]));

/** One worked answer of each kind. Written about a garden so a reader copies the form and not the facts. */
export const ANSWER_EXAMPLES = Object.freeze({
  card: `garden[weekly]{beds, compost, seedlings}(saturday)<card>
^seed[Session]{
  scene: "a shared plot, tended on Saturdays"
  carry: "the beds planted last week"
  revisit: "what survived the frost?"
}`,
  unknown: `nightmarket<card>
^seed[Wonder.Prompt]{
  question: "what is nightmarket, and who keeps it?"
  tension: "the name is all that was given"
  relay: "whoever named it"
  revisit: "once a page says what it is"
}`,
  question: `?["Will the seedlings survive a frost?"]{
  ~#expect: "the covered bed holds and the open bed does not"
  !probe{ "read both beds the morning after the first frost" }
}`,
  change: `#[episode]{
  ~[scene]{ the open bed lost its seedlings to a frost }
  ![change]{ every bed is covered before dusk in November }
  *[verify]{ all four beds came through the next frost }
}`,
  other: `tomatoes[planted]{seedlings, frost}(tonight)<post>
*says = "planted today, and a frost is due"`,
  turn: `garden[weekly]{beds, compost}(saturday)<plot>
garden[weekly]{beds, seedlings}(saturday)<plot>`,
  discourse: `ana@[productive]{focus, quiet}(home)<remote_work>
ben@[isolating]{focus, quiet}(home)<remote_work>
?["is the quiet chosen or imposed?"]{
  !probe{ "ask each which week they would repeat" }
}`,
  link: `remote_work{hallway_talk ~> mentoring ~> growth}<claim>
?["does less mentoring slow growth?"]{
  !probe{ "compare how fast remote and office juniors are promoted" }
}`,
});

const indented = (text) => text.split("\n").map((line) => `    ${line}`).join("\n");

/**
 * The form in one breath, for what an agent sees before it reads a page: a meta
 * description, a link card, a search result. Most agents never ask for /llms.txt,
 * and robots.txt keeps them off a line's own address, so the front page and the
 * card carry this, and answerBrief, where they land.
 */
export const ANSWER_GIST = `Spw writes a reading as plain text: subject[stance]{parts}(scene)<kind>. A mark gives a word its force, in six pairs: ${SIGIL_PAIRS.map(([op, partner]) => `${op.sigil} ${op.plain} / ${partner.sigil} ${partner.plain}`).join(", ")}. Readings of one thing fill the same slots, so the slot that differs is the crux. The whole form: spw.quest/llms.txt`;

export const ANSWER_BRIEF_CSS = `.answer-brief pre { margin: .5rem 0; padding: .7rem .85rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); font: .86rem/1.5 var(--mono); white-space: pre-wrap; overflow-wrap: anywhere; }
    .answer-brief summary { cursor: pointer; font-weight: 600; }
    .answer-brief .brief-pairs { display: flex; flex-wrap: wrap; gap: .35rem .9rem; margin: .4rem 0 .6rem; padding: 0; list-style: none; font-size: .9rem; }
    .answer-brief .brief-pairs code { font: 700 1.1rem/1 var(--mono); }`;

/** The form in a few lines and two worked readings, as page text a fetch reads without a script. */
export function answerBrief({ open = true, headingId = "answer-brief-title" } = {}) {
  const pairs = SIGIL_PAIRS.map(([op, partner]) => `<li><code>${escapeHtml(op.sigil)}</code> ${escapeHtml(op.plain)}, or <code>${escapeHtml(partner.sigil)}</code> ${escapeHtml(partner.plain)}</li>`).join("");
  const body = `<p>An answer is plain Spw, with no code fence: <code>subject[stance]{parts}(scene)&lt;kind&gt;</code>, holding only the slots that mean something. A mark gives a word its force, and each pair of marks is one either-or:</p>
  <ul class="brief-pairs">${pairs}</ul>
  <p>Readings of one thing fill the same slots, so the slot that differs is the crux. In a conversation each speaker's reading puts @ after the name, and a question carries the probe that would settle it:</p>
  <pre>${escapeHtml(ANSWER_EXAMPLES.discourse)}</pre>
  <p>On X a reply fits 280 characters, and an @ after a name notifies no one. <a href="/llms.txt">The whole form</a> has what each mark does and the card templates.</p>`;
  return open
    ? `<section class="answer-brief band" aria-labelledby="${headingId}">
  <h2 id="${headingId}">How an answer is written</h2>
  ${body}
</section>`
    : `<details class="answer-brief">
  <summary>How an answer in Spw is written</summary>
  ${body}
</details>`;
}

/** The part of /llms.txt that teaches the form. No headings: the llms.txt form keeps them for its lists of links. */
export const ANSWER_FORM = `An address and a line together, as in "spw.quest rpgwednesday<card>", ask for an answer written in Spw: the line names a subject, and its <concept> names the kind of answer. An answer is plain Spw text, with no code fence and no sentence before it.

A line is a word and the slots around it. Each slot answers one question, and a slot with no answer is left out:

- word: what is it about?
- [mode]: ${SLOT_OF.mode}
- {body}: ${SLOT_OF.definition} Commas hold parts together, semicolons in order, dots as one name, ~> as a path.
- (scene): ${SLOT_OF.scene}
- <concept>: ${SLOT_OF.concept}

Slots stand alone ((rehearsal), {a, b}), reorder ((live)stream{a, b}), and nest (cut{[rough] ~> [locked]}). Because every reading fills the same slots, two readings of one thing lie side by side, and the slot that differs names the difference. Here one part turned and nothing else moved:

${indented(ANSWER_EXAMPLES.turn)}

A mark goes right before a word, with no space, and gives the word its force. The twelve come in six pairs, so a mark answers an either-or, and a line that uses one half of a pair leaves the other open. Each mark's picture, in parentheses, anchors a line asked for as an image or a scene:

${PAIR_LINES.join("\n")}

Four particles mark a line's place: #>name (deixis) points to a file or block, #:kind (case) classes its layer, #!intent (mood) marks its stance, and ~#aspect (aspect) holds an expectation (~#expect: "..."). Unquoted words in brackets key a schema frame with field: "value" slots (^seed[Session], #[episode]); quoted text holds a free title (^seed["porch notes"], ?["a question?"]). A join between two lines takes spaces (a ~ b), and >>[date] kind — note opens a stream entry.

A conversation is readings side by side. Perspective puts @ after the speaker (Persona@[mode]{...}), so every speaker fills the same slots and the crux is the slot where they part. Here the parts and the scene agree, so the disagreement is the stance:

${indented(ANSWER_EXAMPLES.discourse)}

An argument is a path, so a reply can question one link of it and leave the rest standing:

${indented(ANSWER_EXAMPLES.link)}

The open partner is often the reply: a * worth with no $ cost, a ? with no !probe, a = setting with nothing % measured against it. A thread keeps each speaker's own words in {body}, names each stance in [mode], and adds a line only for a reading that is new (${ORIGIN}/files/debate.spw repairs one). A post, like any <concept> without a form of its own, is the line from the post's own words and one plain sentence:

${indented(ANSWER_EXAMPLES.other)}

On X a reply fits 280 characters. An @ after a name notifies no one, an @ before one notifies that account, and a # before a letter shows as a tag. A link to ${ORIGIN}/card?line= with the line percent-encoded counts as 23 characters and unfurls as a card.

A word<card> is the line with its slots filled from what is known, then a seed card that names its template. Templates spwashi.com opens as cards: Session, Wonder.Prompt, NewYear.Joy, Services.Offer, Folio.Order, Ask.Card, Costuming.Way. ^seed[Session] takes date, scene, turn, carry and revisit, and a field with nothing known is left out:

${indented(ANSWER_EXAMPLES.card)}

For a word with nothing known, not knowing is the card. ^seed[Wonder.Prompt] takes question, tension, material, relay and revisit, each saying what is still to find out:

${indented(ANSWER_EXAMPLES.unknown)}

A word<question> is the question, what is expected, and the probe that would answer it:

${indented(ANSWER_EXAMPLES.question)}

A word<change> says what happened, what changed, and how it was checked:

${indented(ANSWER_EXAMPLES.change)}

Facts about a word come from the Card address below. A revision edits inside a slot and keeps the marks and braces, so the parse holds. Lines travel: pasted on spwashi.com they open as cards, on factshift.center they lay out as a canvas (?spw= line, #spw64= script), and on texture.website they compose materials (/{material}.spw).`;

const compact = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");

/** What the shelf holds for a word, joined or split: rpgwednesday finds rpg[wednesday], rpg_wednesday and /play/rpg-wednesday/. */
export function kinOf(word, limit = 8) {
  const wanted = compact(word);
  if (wanted.length < 3) return [];
  const rank = (specimen) => {
    const shape = specimen.reading?.shape || {};
    if (compact(`${shape.subject || ""}${shape.mode || ""}`) === wanted) return 0;
    if (compact(shape.subject) === wanted || compact(shape.scope) === wanted) return 1;
    const head = compact(shape.subject);
    if (head.length >= 3 && wanted.startsWith(head) && compact(specimen.route).includes(wanted)) return 2;
    if (compact(specimen.route).includes(wanted)) return 3;
    if ((shape.parts || []).some((part) => compact(part) === wanted) || compact(shape.mode) === wanted) return 4;
    return -1;
  };
  return SPECIMENS.map((specimen) => [rank(specimen), specimen])
    .filter(([found]) => found >= 0)
    .sort(([a], [b]) => a - b)
    .slice(0, limit)
    .map(([, specimen]) => specimen);
}

/** A line read for a card: the word, the concept asked for, and what the site holds for that word. */
export function cardReading(raw) {
  const typed = String(raw || "").trim();
  const line = typed.slice(0, PIVOT_LIMIT);
  if (!line || line.includes("\n")) return { line: "", word: "", concept: "", kin: [], pages: [], cut: false };
  const { shape = {}, slots = {} } = readSpecimen(line);
  const word = String(slots.subject || shape.subject || "").replace(/^[~?!@*^#&=%$.>:]+/, "");
  const kin = kinOf(word);
  const pages = [...new Set(kin.filter((specimen) => specimen.source === "routes").map((specimen) => specimen.route))]
    .map((route) => `https://spwashi.com${route}`);
  return { line, word, concept: String(slots.projection || ""), kin, pages, cut: typed.length > PIVOT_LIMIT };
}

const lineParam = (line) => `line=${encodeURIComponent(line)}`;

/** A line as text: what /card.txt answers, for a reader that wants no page. */
export function cardText(reading) {
  if (!reading.line) return `No line to read. Ask with one line, ${ORIGIN}/card.txt?${lineParam("rpgwednesday<card>")}.\nHow to answer in Spw is at ${ORIGIN}/llms.txt\n`;
  const held = reading.kin.length
    ? reading.kin.map((specimen) => `- ${specimen.line}  ${whereOf(specimen).href}`).join("\n")
    : `- Nothing yet. What is known about ${reading.word} has to come from somewhere else, or the card says less.`;
  const pages = reading.pages.length ? `\n\nPages that say what it is:\n${reading.pages.map((page) => `- ${page}`).join("\n")}` : "";
  return `${reading.line}${reading.cut ? `\n(Cut to ${PIVOT_LIMIT} characters.)` : ""}

word: ${reading.word}
asks for: ${reading.concept || "a line with its slots filled"}

Lines spwashi.com holds for this word:
${held}${pages}

An answer is plain Spw with no code fence: the line with its [mode], {body} and (scene) filled in from what is known, then a seed card that names its template. A field with nothing known is left out. A thing you know about:

${indented(ANSWER_EXAMPLES.card)}

A word you know nothing about:

${indented(ANSWER_EXAMPLES.unknown)}

The whole form is at ${ORIGIN}/llms.txt
As a card that unfurls: ${ORIGIN}/card?${lineParam(reading.line)}
`;
}

/** Reads a path as a line when it plainly is one, so spw.quest/rpgwednesday<card> is both the address and the question. */
export function lineFromPath(pathname) {
  let text;
  try {
    text = decodeURIComponent(pathname.slice(1));
  } catch {
    return "";
  }
  return text.length <= PIVOT_LIMIT && /^[~?!*.^#@&=%$]?[\w.-]+(?:\[[^\]/]*\]|\{[^}/]*\}|\([^)/]*\)|<[^>/]*>)+$/.test(text) ? text : "";
}

const CARD_PAGE_CSS = `${CARD_CSS}
    .card-line { font: 600 clamp(1.2rem, 5vw, 1.7rem)/1.3 var(--mono); overflow-wrap: anywhere; margin: .2rem 0 .6rem; }
    .card-form { margin: .6rem 0 0; padding: .7rem .85rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); font: .86rem/1.5 var(--mono); white-space: pre-wrap; overflow-wrap: anywhere; }
    .card-kin { display: grid; gap: .35rem; margin: .4rem 0 0; padding: 0; list-style: none; }
    .card-kin code { overflow-wrap: anywhere; }
    section.band { margin: 2.2rem 0 0; padding: 1.5rem 0 0; border-top: 1px solid var(--line); }`;

/** The address of a line on spwashi.com's literal parser. */
const parserAt = (line) => `https://spwashi.com/tools/spw-parser/?spw_source=${encodeURIComponent(line)}#literal-parser`;

/** A line as a page: small, readable with no script, and described for a link card. */
export function renderCard(reading) {
  const { line, word, concept, kin, pages } = reading;
  const canonical = line ? `${ORIGIN}/card?${lineParam(line)}` : `${ORIGIN}/card`;
  const description = line
    ? `${kin.length ? `${kin.length} ${kin.length === 1 ? "line" : "lines"} spwashi.com holds for ${word}. ` : ""}${ANSWER_GIST}`
    : ANSWER_GIST;
  const title = line || "A line as a card";
  const head = `${QUEST_HEAD}
  <meta name="twitter:card" content="summary">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="spw.quest">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${escapeHtml(canonical)}">
  <meta property="og:image" content="${socialImage(`${ORIGIN}/icons/quest-512.png`)}">
  <meta property="og:image:alt" content="The spw.quest mark">`;
  const doors = line ? [
    cardLink(`/pivot?${lineParam(line)}`, "Turn one slot"),
    cardLink(`/build?script=${encodeURIComponent(line)}`, "Take it apart"),
    cardLink(`/physics?${lineParam(line)}`, "Feel it at rest"),
    cardLink(factshiftHref(line), "Open it on the canvas ↗"),
    cardLink(parserAt(line), "Read it on spwashi.com ↗"),
  ] : [];
  const held = kin.length
    ? `<ul class="card-kin">${kin.map((specimen) => `<li><a href="${escapeHtml(whereOf(specimen).href)}"><code>${escapeHtml(specimen.line)}</code></a></li>`).join("")}</ul>`
    : `<p>The site holds no line for this word yet.</p>`;
  const body = line ? questCard({
    tag: "section",
    level: 2,
    name: `What the site holds for ${word || "this word"}`,
    badges: [concept ? `asks for ${concept}` : "a line"],
    body: `${held}${pages.length ? `<p>${pages.map((page) => `<a href="${escapeHtml(page)}">${escapeHtml(page.replace("https://", ""))}</a>`).join(" · ")}</p>` : ""}`,
    links: doors,
  }) : `<p>Ask with one line: <a href="/card?${lineParam("rpgwednesday<card>")}">rpgwednesday&lt;card&gt;</a>.</p>`;
  return questLayout({
    title: line ? `${line} — spw.quest` : "spw.quest — a line as a card",
    description,
    canonical,
    head,
    themeCss: `${CARD_PAGE_CSS}\n    ${ANSWER_BRIEF_CSS}`,
    body: `${masthead("/card")}
<section class="opening" aria-labelledby="title">
  <p class="eyebrow">A line, as a card</p>
  <h1 id="title" class="card-line">${line ? `<code>${readSpecimen(line).paint}</code>` : "A line as a card"}</h1>${reading.cut ? `\n  <p class="note">Cut to ${PIVOT_LIMIT} characters.</p>` : ""}
</section>
${body}
${answerBrief()}
<section class="band" aria-labelledby="form-title">
  <h2 id="form-title">A card, as a reply</h2>
  <p>Pasted on spwashi.com, this opens as a card.</p>
  <pre class="card-form">${escapeHtml(ANSWER_EXAMPLES.card)}</pre>
</section>`,
  });
}

/** /llms-full.txt: the index, then every example file whole, for a reader with room for them. */
export const fullIndex = (index) => `${index}
## Example files

${EXAMPLES.map((example) => `${example.file}: ${example.says}\n\n${indented(example.script)}\n`).join("\n")}`;
