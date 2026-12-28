// Lines to start from, one for each setting where a link to spw.quest tends to
// be shared: a post about marketing, growth, frontend work, finding someone to
// hire, or finding a place to work. Each line is three things at once:
//   ask    a question it raises in one reply
//   talk   a turn that keeps a longer conversation going
//   build  a file it could start, and which of the guide's files to open first
// Every line opens in /build to change a slot (the guide links no /pivot of its
// own), and is short enough for /pivot?line= and the canvas (test/starters.test.mjs).

export const STARTERS = Object.freeze([
  Object.freeze({
    id: "marketing",
    setting: "Marketing",
    line: "~launch(soft)[beta]{waitlist, story, proof}<audience>",
    ask: "Which of the three would you cut first?",
    talk: "Change ~ to ! and soft to loud — say what each part has to become.",
    build: "One line per launch you have run, so the next one starts from them.",
    open: "review",
  }),
  Object.freeze({
    id: "editorial",
    setting: "Editorial cut",
    line: "^cut(deadline)[rough]{pacing ~> sound ~> locked}<reel>",
    ask: "What breaks the pacing between rough and locked?",
    talk: "Change rough to fine and add the one cue that holds the cut together.",
    build: "A scene sheet keeping cut stage, pacing notes, and sound cues together.",
    open: "cinema",
  }),
  Object.freeze({
    id: "growth",
    setting: "Growth",
    line: "%funnel(weekly)[cohort]{visit ~> signup ~> paid}<growth>",
    ask: "Where does this funnel leak most?",
    talk: "Add a step between signup and paid, and say what it measures.",
    build: "A pipeline that counts each step by cohort, week over week.",
    open: "pipeline",
  }),
  Object.freeze({
    id: "frontend",
    setting: "Frontend",
    line: "bane page[slow]{bundle, images, fonts}<phone>",
    ask: "Which of these would you measure first?",
    talk: "Change bane to boon and slow to crisp — say what made the difference.",
    build: "A record of each fix: the metric, the diff, and the test run.",
    open: "records",
  }),
  Object.freeze({
    id: "hiring",
    setting: "Finding talent",
    line: "=role(team)[frontend]{react, a11y, design}<hiring>",
    ask: "Which skill is this role really asking for?",
    talk: "Write the same role at junior and at senior, and say which parts move.",
    build: "A role card per person, pointing to the snippets they kept.",
    open: "role",
  }),
  Object.freeze({
    id: "search",
    setting: "Finding a company",
    line: ".search(senior)[open]{fit, pay, growth}<company>",
    ask: "Which of the three would you trade first?",
    talk: "Add a fourth part, and say what it costs the other three.",
    build: "One line per company you talk to, compared two at a time.",
    open: "onboarding",
  }),
  Object.freeze({
    id: "incident",
    setting: "Incident triage",
    line: "!outage(p1)[active]{triage ~> isolate ~> verify}<checkout>",
    ask: "Which signal tells you the blast radius stopped growing?",
    talk: "Turn p1 to drill and add the exact smoke check you would automate.",
    build: "A blameless postmortem keeping latency bounds, owners, and timeline together.",
    open: "incident",
  }),
  Object.freeze({
    id: "community",
    setting: "Organizing a gathering",
    line: "*gathering(monthly)[open]{host, access, food}<neighbors>",
    ask: "Who cannot participate if one default assumption stays unspoken?",
    talk: "Change monthly to weekly and trim setup so one host can close in 15 minutes.",
    build: "A lightweight charter naming access promises, shared roles, and cleanup steps.",
    open: "gathering",
  }),
  Object.freeze({
    id: "conversation",
    setting: "Hard text & repair",
    line: "~reply(tonight)[warm]{own_it, next_day, no_excuse}<friend>",
    ask: "Which clause is actually asking the other person to do emotional labor?",
    talk: "Turn ~ to ! and warm to brief — keep the care while cutting the explanation.",
    build: "Two lines side by side: the defensive draft you held back and the clear note you sent.",
    open: "texting",
  }),
  Object.freeze({
    id: "academic",
    setting: "Seminar & proof",
    line: "*theorem(manifold)[stokes]{interior ~> boundary}<duality>",
    ask: "Which smoothness or orientation assumption is doing the quiet work?",
    talk: "Change manifold to disk and test a concrete 1-form on the unit circle.",
    build: "A seminar sheet pairing formal dualities with one counterexample where an assumption drops.",
    open: "theorem",
  }),
  Object.freeze({
    id: "philosophy",
    setting: "Philosophical inquiry",
    line: ".vessel(harbor)[theseus]{planks, form, crew}<identity>",
    ask: "If every plank is replaced at sea, what still makes the ship the same?",
    talk: "Swap harbor for drydock where the old planks are reassembled, and say which slot breaks.",
    build: "An aporia note holding competing criteria in company before defending a thesis.",
    open: "aporia",
  }),
  Object.freeze({
    id: "developmental",
    setting: "Learning a craft",
    line: "^practice(piano)[slow]{left_hand ~> voicings ~> tempo}<fluency>",
    ask: "What breaks first if you raise tempo before the left hand is automatic?",
    talk: "Step slow to rubato and name the one cue your ear listens for instead of counting.",
    build: "A four-rung skill arc tracking what attention lets go of as fluency grows.",
    open: "fluency",
  }),
  Object.freeze({
    id: "contours",
    setting: "Reference & inference",
    line: "^contour(canvas)[expand]{summary ~> parts ~> refs}<inference>",
    ask: "Which parts should stay folded until a reference actually asks for them?",
    talk: "Change expand to reduce and say which ~# stance note survives the summary.",
    build: "A contour surface linking anchored concepts, stance glosses, and expandable parts.",
    open: "contours",
  }),
  Object.freeze({
    id: "memory",
    setting: "Part memory",
    line: "^memory(visit)[part]{lex ~> parse ~> semantic ~> pragmatic}<bank>",
    ask: "Which early phase facets can drop under budget without losing the semantic hash?",
    talk: "Change visit to snapshot and name which cells stay protected when a bank trims.",
    build: "A surface tracking disclosed part slots, monotonic phases, and zero-parse staleness.",
    open: "memory",
  }),
  Object.freeze({
    id: "shells",
    setting: "Paired shells",
    line: "^shells(pair)[reverse]{outer ~> inner ~> nucleus}<symmetry>",
    ask: "When the left branch reverses, which peer and nucleus stay untouched?",
    talk: "Turn reverse to fill and name the exact UTF-16 span that changes.",
    build: "A symmetry sheet keeping paired shells, reversible turns, and typed-hole fills apart.",
    open: "paired-shells",
  }),
]);

/**
 * The section the guide shows under its opening. `href` builders come from the worker so links stay in one form.
 * `sayLine` (the reader's spokenLine) gives each line a fourth verb, Hear: the line as a tool reads it aloud.
 * Hear is an experiment (flags.js, off until a reader adds ?flags=hear), so it is printed hidden and
 * names nothing as the line's description until it earns a place.
 */
export function startersSection(escapeHtml, { editHref, exampleHref, canvasHref, tabOf, paintLine, sayLine }) {
  const cards = STARTERS.map((s) => {
    const painted = paintLine ? paintLine(s.line) : escapeHtml(s.line);
    const said = sayLine ? sayLine(s.line) : "";
    const saidId = `said-${escapeHtml(s.id)}`;
    return `<article class="door starter" id="start-${escapeHtml(s.id)}">
      <h3>${escapeHtml(s.setting)}</h3>
      <p class="expr-row"><code class="spw-expr" data-spw-expr="${escapeHtml(s.line)}">${painted}</code><button type="button" class="copy-expr" data-copy-line="${escapeHtml(s.line)}" aria-label="Copy ${escapeHtml(s.setting)} line">Copy</button></p>${said ? `
      <p class="said" id="${saidId}" data-flag="hear"><strong>Hear</strong> ${escapeHtml(said)}</p>` : ""}
      <p><strong>Ask</strong> ${escapeHtml(s.ask)}</p>
      <p><strong>Talk</strong> ${escapeHtml(s.talk)}</p>
      <p><strong>Build</strong> ${escapeHtml(s.build)}</p>
      <p class="starter-ways"><a href="${escapeHtml(editHref(s.line))}">Change a slot</a> · <a href="${escapeHtml(exampleHref(s.open))}">Open ${escapeHtml(tabOf(s.open))}</a> · <a href="${escapeHtml(canvasHref(s.line))}" target="_blank" rel="noopener">Canvas ↗</a></p>
    </article>`;
  }).join("\n    ");
  return `<section id="start" class="band" aria-labelledby="start-title">
  <h2 id="start-title">Start from a line</h2>
  <p>Each line uses a different Spw shape — a prefix mark, a persona perspective, a scene first, or a transition path. Click any colored mark or brace to highlight matching expressions and inspect its role, or copy a line straight into your notes.</p>
  <div class="doors">
    ${cards}
  </div>
</section>`;
}
