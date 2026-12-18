// The spw.quest front door: the steps first, then the language they open onto, with installation one link away.
// Operator names, runtime realities, strategies, and register-frame compositions follow
// .spw/_workbench/docs/theory/spw/operators.spw; the route test holds them to it.

const freezeForms = (entries) => Object.freeze(entries.map(([form, role]) => Object.freeze({ form, role })));

/**
 * The twelve single sigils, each taught on its own. A mark's `partner` and
 * `axis` are spw.quest's own reading (2026-11-19), not the workbench's: its card
 * shows them, and nothing else teaches the marks as pairs. What marks do
 * together is COMPOSITIONS, below.
 *
 * Multi-altitude abstraction per sigil:
 *   - `name`     canonical workbench reader vocabulary (operators.spw#operators)
 *   - `cue`      one-clause human gist shared by /llms.txt, tooltips, and the hand
 *   - `plain`    one or two everyday words for what the mark does to a word
 *                ("asked", "done"), shared by /llms.txt, the meta description,
 *                the answer brief and the guide's key
 *   - `axis`     the axis the card names, shared with `partner`
 *   - `valence`  the mark's picture (open aperture, kinetic impulse): an anchor
 *                for a line asked for as an image or a scene
 *   - `strategy` evaluation posture (operators.spw#strategies)
 *   - `forms`    how the mark reads by placement (prefix, join, particle, or frame)
 *   - `reads`    full reader-facing explanation across human and technical contexts
 *   - `line`     parser-verified single-line specimen
 *   - `does`     implemented runtime evaluation (operators.spw#runtime_reality)
 */
// Workbench relation: harmony. The workbench's reader vocabulary, held by the route test.
export const OPERATORS = Object.freeze([
  Object.freeze({
    sigil: "~", name: "potential", axis: "Field ↔ Vantage", partner: "perspective", valence: "latent wave", strategy: "lazy",
    plain: "held open",
    cue: "Hold an open path without taking it yet.",
    forms: freezeForms([["~word", "deferred stance"], ["a ~ b", "induct join"], ["a ~> b", "relay path"], ["~\"./f.spw\"", "citation"], ["~#expect", "aspect"]]),
    reads: "Keeps a possibility, draft, or distant file within reach without collapsing it into action; pairs with @ perspective, which names who is looking down that thread.",
    line: "~draft(studio){rough ~> paced ~> locked}<reel>",
    does: "Returns a deferred wrapper around its first argument so downstream evaluation can inspect or force it later.",
  }),
  Object.freeze({
    sigil: "?", name: "wonder", axis: "Aperture ↔ Impulse", partner: "action", valence: "open aperture", strategy: "interactive",
    plain: "asked",
    cue: "Open a testable question or gate.",
    forms: freezeForms([["?word", "open inquiry"], ["?[\"…\"]{ !probe{…} }", "wonder + probe"], ["?[mode]{…}", "questioned frame"]]),
    reads: "Opens an explicit unknown, hypothesis, or conditional gate you can return to and test; balances ! action, which crosses from inquiry into an observable move.",
    line: "?pacing[scene_3]{watch_muted; check_beat}<cut>",
    does: "Evaluates as a conditional gate, returning the contingent branch (or true) when the first argument holds.",
  }),
  Object.freeze({
    sigil: "!", name: "action", axis: "Aperture ↔ Impulse", partner: "wonder", valence: "kinetic impulse", strategy: "eager",
    plain: "done",
    cue: "Commit a move so its consequence shows.",
    forms: freezeForms([["!word", "committed move"], ["!probe{…}", "falsifiable check"], ["![change]{…}", "episode turn"], ["#!intent", "active mood"]]),
    reads: "Commits a concrete turn, dispatch, or probe so its consequence becomes checkable; completes ? wonder by turning open tension into evidence.",
    line: "!render(final)[4k]{picture, mix ~> master}<delivery>",
    does: "Evaluates eagerly and commits the first argument directly as an actualized operation result.",
  }),
  Object.freeze({
    sigil: "*", name: "value", axis: "Worth ↔ Carrier", partner: "substrate", valence: "precipitated mass", strategy: "resolving",
    plain: "worth",
    cue: "Mark what carries concrete worth here.",
    forms: freezeForms([["*word", "salient invariant"], ["*[verify]{…}", "episode proof"], ["*key = \"…\"", "distilled claim"]]),
    reads: "Highlights the settled outcome, proof, or non-negotiable invariant carrying weight in a line; pairs with $ substrate, which names the cost or medium underneath.",
    line: "*proof(print)[laminated]{front, back, colophon}<folio>",
    does: "Collapses its first argument to concrete value, writes the register, and returns the resolved result.",
  }),
  Object.freeze({
    sigil: ".", name: "ground", axis: "Resonance ↔ Ground", partner: "vibration", valence: "noble baseline", strategy: "structural",
    plain: "grounded",
    cue: "Settle to the local baseline or path.",
    forms: freezeForms([[".word", "local default"], ["a.b.c", "tight single name"], [".{ k = v }", "property facet"], ["part.}", "slot selector"]]),
    reads: "Returns attention to the quiet local baseline, structural facet, or qualified dot-path; anchors # vibration, which projects a resonant name outward.",
    line: ".palette(neutral_paper)[daylight]{ink, ground, edge}<surface>",
    does: "Traverses a framed property path or dereferences the base value from the local register.",
  }),
  Object.freeze({
    sigil: "^", name: "ascension", axis: "Lift ↔ Confluence", partner: "subject", valence: "vertical synthesis", strategy: "integrative",
    plain: "lifted whole",
    cue: "Lift parts into one inspectable whole.",
    forms: freezeForms([["^word", "lifted register"], ["a ^ b", "project join"], ["^\"title\"{…}", "named section"], ["^seed[Schema]{…}", "portable card"]]),
    reads: "Elevates separate elements onto a higher structural register so the whole arc can be inspected at once; complements & subject's lateral confluence.",
    line: "^sequence(episode_04){cold_open; turn; close}<arc>",
    does: "Wraps its arguments into an integrated compound value that preserves their grouped structure.",
  }),
  Object.freeze({
    sigil: "#", name: "vibration", axis: "Resonance ↔ Ground", partner: "ground", valence: "harmonic address", strategy: "categorical",
    plain: "named",
    cue: "Address or tag a structure across files.",
    forms: freezeForms([["#>name", "frame address"], ["#:layer", "role / case"], ["#!intent", "active stance"], ["#[a, b]", "unordered set"]]),
    reads: "Strikes a stable symbol (#>, #:, #!, #[…]) that editors, outlines, and cross-file links can locate by name; balances . ground's unnamed local floor.",
    line: "#>scene_beat[audio]{room_tone, dialogue}",
    does: "Reduces its arguments and resonates a named entry inside the symbol and register table.",
  }),
  Object.freeze({
    sigil: "@", name: "perspective", axis: "Field ↔ Vantage", partner: "potential", valence: "observer origin", strategy: "perspectival",
    plain: "seen by someone",
    cue: "Situate who is looking and from where.",
    forms: freezeForms([["viewer@subject", "situated reading"], ["@word", "vantage lead"], ["@(scope)", "observer frame"], ["@alias: ~\"…\"", "file handle"]]),
    reads: "Names the observer, role, or coordinate origin reading the subject — making viewpoint explicit instead of pretending a note has a view from nowhere.",
    line: "editor@timeline[rough]{pacing, breath}(late_night)<cut>",
    does: "Observes and evaluates its first argument relative to a named observer register.",
  }),
  Object.freeze({
    sigil: "&", name: "subject", axis: "Lift ↔ Confluence", partner: "ascension", valence: "covalent bond", strategy: "confluent",
    plain: "bound together",
    cue: "Bind parallel streams onto one focus.",
    forms: freezeForms([["&word", "shared focus"], ["a & b", "subject join"], ["<&>", "base subject cell"]]),
    reads: "Holds concurrent concerns, participants, or constraints together on a single shared subject without flattening their differences; pairs laterally with ^ ascension.",
    line: "&production{sound, lighting, schedule}<shoot>",
    does: "Merges multiple arguments into a shared register through associative confluence.",
  }),
  Object.freeze({
    sigil: "=", name: "configuration", axis: "Pin ↔ Scale", partner: "measure", valence: "fixed coordinate", strategy: "binding",
    plain: "set",
    cue: "Pin a named parameter or invariant.",
    forms: freezeForms([["key = value", "field binding"], ["=word[mode]{…}", "pinned spec"], ["[reg=facet]", "mode attribute"]]),
    reads: "Binds a constant, clock, or local rule under an explicit name so downstream lines share one fixed coordinate; sets the reference that % measure compares against.",
    line: "=clock(local)[24fps]{timecode, frame_rate}<spec>",
    does: "Writes the evaluated first argument into a named register entry for downstream reads.",
  }),
  Object.freeze({
    sigil: "%", name: "measure", axis: "Pin ↔ Scale", partner: "configuration", valence: "scalar gradient", strategy: "measuring",
    plain: "measured",
    cue: "Measure, weight, or compare across a scale.",
    forms: freezeForms([["%word", "metric read"], ["$%[a, b]", "measure list"], ["%word{before ~> after}", "delta check"]]),
    reads: "Reads proportion, cadence, latency, or before-and-after shift along a shared scale; turns = configuration's fixed pin into a comparable gradient.",
    line: "%contrast(phone)[low_light]{before ~> after}<check>",
    does: "Measures a named or focused register, returning scalar ratio, count, or normalized weight.",
  }),
  Object.freeze({
    sigil: "$", name: "substrate", axis: "Worth ↔ Carrier", partner: "value", valence: "carrier medium", strategy: "substrate",
    plain: "cost",
    cue: "Expose the medium: time, cost, memory, care.",
    forms: freezeForms([["$word", "resource carrier"], ["$%[a, b]", "substrate metrics"]]),
    reads: "Surfaces the real-world or computational medium paying for the line — hours, budget, memory, attention, or hardware; grounds * value in what carries it.",
    line: "$budget(sprint)[3_days]{render_time, storage, crew}<runway>",
    does: "Materializes register metadata so underlying capacity, cost, and carrier state become inspectable.",
  }),
]);

export const OPERATOR_BY_SIGIL = new Map(OPERATORS.map((op) => [op.sigil, op]));
export const OPERATOR_BY_NAME = new Map(OPERATORS.map((op) => [op.name, op]));

/** The four interpretive brace profiles — independent spatial boundaries that can stand alone, nest, reorder, or repeat. Opening edges lean objective; closing edges lean subjective. */
export const CONTAINERS = Object.freeze([
  Object.freeze({
    open: "<", close: ">", name: "concept", axis: "Domain / channel",
    question: "What kind, or where toward?",
    cue: "Name the domain boundary, kind, or outward channel.",
    reads: "Names the kind of thing, outward channel, or conceptual coupling — can wrap a concept on its own or project outward beside other containers.",
    line: "seminar[stokes]{interior ~> boundary}<duality>",
  }),
  Object.freeze({
    open: "(", close: ")", name: "scene", axis: "Space-time witness",
    question: "Where or when does it stand?",
    cue: "Stage the room, moment, or condition around a line.",
    reads: "Stages where or when the line happens — before a word, after a body, or alone as an observable midprocess moment.",
    line: "(night_shift)handoff[icu]{vitals, vent, plan}<day_team>",
  }),
  Object.freeze({
    open: "[", close: "]", name: "mode", axis: "Lens / schema key",
    question: "Through what lens or key?",
    cue: "Select a stance, variant, or schema template.",
    reads: "Selects a stance, lens, or schema coordinate ([rough], [Session], [reg=facet]) while keeping sibling variants imaginable.",
    line: "reply[warm]{own_it, next_day, no_excuse}<friend>",
  }),
  Object.freeze({
    open: "{", close: "}", name: "definition", axis: "Interior topology",
    question: "What lives inside, and how held?",
    cue: "Bound the parts inside and the join between them.",
    reads: "Bounds what lives inside (opening { leans objective, closing } leans subjective): dots fuse one name, commas hold company, semicolons keep order, and ~> relays a path.",
    line: "practice{left_hand; voicings ~> tempo}",
  }),
]);

/** What a # particle's aim adds when the reader meets one in a line. */
export const PARTICLE_AIMS = Object.freeze({
  ">": "A frame address: names a destination or block another file can cite.",
  ":": "A role or layer tag: classifies what kind of record or tier this is.",
  "!": "An intent mark: declares the active stance or operational focus.",
});

/** Canonical Operator × Container and particle compositions (operators.spw#register_frames). */
export const COMPOSITIONS = Object.freeze([
  Object.freeze({ id: "set", glyph: "#[a, b]", label: "set", says: "# vibration + [ ] mode enumerates an unordered category or member set." }),
  Object.freeze({ id: "facet", glyph: ".{k = v}", label: "facet", says: ". ground + { } definition groups named properties as one local record." }),
  Object.freeze({ id: "observer", glyph: "viewer@subject", label: "vantage", says: "@ perspective binds an observer directly to the line or @(scope) they read." }),
  Object.freeze({ id: "wonder", glyph: "?[\"why?\"]{ !probe{compare} }", label: "wonder", says: "? wonder + !probe pairs an open question with the check that settles it." }),
  Object.freeze({ id: "particles", glyph: "#>name #:layer #!aim ~#expect", label: "particles", says: "Two-char sigil compounds point (#>), classify (#:), aim (#!), or hold expectation (~#)." }),
  Object.freeze({ id: "relay", glyph: "{a ~> b}", label: "relay", says: "~> inside or between forms carries state from one stage to the next without fusing them." }),
  Object.freeze({ id: "selectors", glyph: "part{ .} .] .) .>", label: "selectors", says: "Ground plus a close reads one slot: body (.}), mode (.]), scene (.)), or refs (.>)." }),
  // What marks say together. The address, the episode and the loop are how spwashi.com's own files write;
  // worth and cost, and set and measured, are proposed: lines that read well, not rules a tool checks.
  Object.freeze({ id: "address", glyph: "#>porch ~\"./notes.spw#porch\"", label: "address", says: "#> gives a line an address, and ~ before a quoted path cites it from another file." }),
  Object.freeze({ id: "episode", glyph: "#[episode]{ ~[scene] ![change] *[verify] }", label: "episode", says: "A change record: the scene it held, the change made, and *[verify], where it shows its check." }),
  Object.freeze({ id: "worth", glyph: "oak{ *shade, $water }", label: "worth and cost", says: "* and $ in one body: what a part is worth, and what it costs." }),
  Object.freeze({ id: "tuning", glyph: "groove{ =tempo, %swing }", label: "set and measured", says: "= pins what is set, and % what is measured against it." }),
  Object.freeze({ id: "loop", glyph: "?(cue) ~> ![act] ~> %measure ~> *(receipt) ~> .return", label: "loop", says: "An inquiry as stations: asked, done, measured, kept, grounded." }),
  // Settled and open is proposed as well: the line several readings agree on, naming the part still in question.
  Object.freeze({ id: "settled", glyph: "attention{selection, ?location}", label: "settled and open", says: "? before one part keeps it open while the parts beside it stand agreed." }),
]);
