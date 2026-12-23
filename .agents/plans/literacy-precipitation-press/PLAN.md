# Plan: literacy-precipitation-press

**Status 2026-12-22.** North-star lore and print/media precipitation ladder. Rung 1 landed (`bd0d7951`): `public/js/runtime/memory/effect-ledger.js`, mounted as the `effect-ledger` feature in `public/js/runtime/catalog/feature.js`. On 2026-12-22 [social-editorial-media-precipitation](../../../.spw/caches/social-editorial-media-precipitation-2026-12.spw) (`26c13200b`) formalized the four-stage **media precipitation pipeline** (`~signal ~> ^precipitate ~> *specimen ~> #>edition` on 13/26 closes), and [render-season-2026-12](../../../.spw/caches/render-season-2026-12.spw) (`2b1d6d856`) added two concrete physical-to-digital artifacts: **39 recut cutout prompt pieces** and **black-strip acoustic scores** (*left-to-right = time, bottom-to-top = pitch*), alongside the 2026-11-06 washi-tape spell direction. Rung 3's `public/css/systems/print-precipitation.css` groundwork (`LPP1`) and the acoustic score specimen (`LPP2`) are agent-executable; rungs 2, 4, and 5 stay the creator's editorial calls (`index.spw#wonder_literacy_precipitation_press_rung_two`).

**Related:** [social-editorial-media-precipitation](../../../.spw/caches/social-editorial-media-precipitation-2026-12.spw) · [render-season-2026-12](../../../.spw/caches/render-season-2026-12.spw) · [folio-worktable](../folio-worktable/PLAN.md) · [spellcraft-authoring](../spellcraft-authoring/PLAN.md) · [visual-capture-ecology](../archive/visual-capture-ecology/PLAN.md).

North-star lore and staged architecture for spwashi.com as a place where literacy precipitates into physical form: named abilities become tangible items, learning leaves printable residue on bulletin boards, the site becomes a publishing surface, and eventually - literally - a paper manufacturer for aesthetics tuned to learnability and genre preferences. (Spwashi direction, 2026-07-03.)

## The Lore (kept intact)

Learning about the web is play with tangible things. Navigational constructs are items you can hold; recognizing an ability you have gained is a **named esoteric effect**, described and conferred via spells, components, panels, popups, or overlays. The page's lore is that literacy *precipitates*: what a reader comes to understand condenses out of interaction into artifacts - first onto bulletin boards on the site, then into published pieces, then onto actual paper. spwashi.com's endgame identity includes being a press: a manufacturer of paper artifacts whose aesthetics are tuned to how people learn and what genres they love.

## The Precipitation Ladder

Each rung is a real deliverable; each inherits the one below.

A lesson's six seats, read from lore.land's PLAN.E on 2026-11-08 ([lore-land-plans.spw](../ecosystem-architecture/lore-land-plans.spw)): data, build, runtime, a reader surface, canon, and a probe. A rung is done when the next rung can stand on what it left. Rung 1 is the effect ledger, and it is live. Rungs 2 to 5 stay the creator's calls. A saying the plan already keeps is the local form of the plan becoming philosophy. One stone at a time.

1. **Named effects (digital, near-term):** casting, decomposing, completing arcs, and demonstrating abilities surface as named, described effects - the discovery-reward credit system already emits these on spell cast; extend to a legible effect ledger. Owner: `spellcraft-authoring/` + the achievement/collection substrate (`article-incentives` memory).
2. **Bulletin boards (digital surface):** a route family where precipitated artifacts pin publicly - seed cards, spell records, proof cards, reading residue. The board is the first "publishing surface": curation, not feed. Aligns with the archived `webpage-trope-vocabulary` (bulletin board is a literal website trope), whose anatomy vocabulary component-region-personality now holds and the RPG proof-card architecture.
3. **Print precipitation (digital-to-physical bridge):** `public/css/systems/print-precipitation.css` already names the concept - grow it into a real print pipeline: any board artifact renders to a print-faithful sheet (seed-card format, capture-mode legible, edition-stamped). Screenshot-interpretation (Midjourney/Grok) and print stylesheets are siblings: both are projections onto fixed media.
4. **Publishing surface (editorial):** curated collections of precipitated artifacts become publishable editions - the deploy-time edition machinery from the archived [symphonic-loading-layered-editions](../archive/symphonic-loading-layered-editions/PLAN.md) gives each publication a version identity.
5. **Paper manufacturer (physical, long-term):** paper stocks, textures, and layouts tuned to learnability and genre preference - the material grammar (paper/bioplastic/machine art direction) made literal. Applied Learning Science is the tuning discipline: legibility, spacing, rhythm, and genre cues as manufactured parameters.

## A spell on tape (proposal, 2026-11-06)

The creator is weighing spells handwritten on washi tape, folded into origami or pop-up work, and scanned (spellcraft-authoring, "Operators, not verbs; magic, not cooking"; the intake rule in midjourney-design-concepts). Such a spell climbs the ladder in reverse: it starts as rung 5's paper, becomes a scan with a sidecar, and lands on the site as a rung 1 effect a reader can cast. A taped spell pinned to rung 2's board beside a reader's seed card would be the first board artifact that has physically been paper. That makes it the smallest honest proof of "understanding condenses", needing no print pipeline yet. Gate: the creator's first scan; the board is `index.spw#wonder_literacy_precipitation_press_rung_two`.

## Supporting Concepts (routed)

- **Pulsing** - vessel/effect heartbeat cues; owner `spellcraft-authoring/` microinteractions.
- **Local component state caching** - components remember their local state per the interaction-cache stratum; owner `runtime-bootstrap-performance/`.
- **Measurement arcs** - `runtime/diagnostics/observation-beats.js` beats extended into named arcs whose completion can itself precipitate an artifact ("you watched this settle; here is its trace").
- **Gentle state management** - opportunities to touch state that invite rather than demand; cauldron panel affordances are the pattern.
- **Tangible navigation** - spells as carryable items (the RPG item model); a route you have mastered is a thing in your bag.
- **One character, one precipitate** (2026-11-10). The next curriculum grain is a sitting that sets a goal and a limit on the character sheet, scripts off. The professional reading is the following lesson, after that sentence exists. lore.land PLAN.E is the shape: one increment, then a precipitate the next lesson can stand on. The cache is [character-constraint-onboarding-2026-11](../../../.spw/caches/character-constraint-onboarding-2026-11.spw). It does not add a rung, and it does not move the taped spell.

## Physical Model Rule

Every rung strengthens the same physical metaphor: understanding condenses. Digital surfaces must therefore behave like materials (the existing material grammar), effects must have names and descriptions (RPG substrate), and artifacts must survive projection onto fixed media (print, screenshot, paper) without losing identity.

## Gates

The entire ladder above rung 1 is editorial/brand territory: board curation model, publication cadence, paper aesthetics are Spwashi's calls, staged as proposal + specimen per the standing review-gates principle. Rung 1 (effect ledger) and rung 3's print-stylesheet groundwork are agent-executable when scheduled.

## First Concrete Steps (when scheduled)

1. Effect ledger: collect discovery-reward emissions into an inspectable, replayable ledger surface.
2. One bulletin-board route specimen with three artifact types pinned (seed card, spell record, proof card).
3. Print-precipitation pass: one artifact type rendering print-faithful with edition stamp.

## Materialized Attention Extensions (Spwashi, 2026-07-03)

Spw's endgame is a **layer of materialized attention** - the notation itself becomes merchandise, music, and curriculum:

- **Souvenir boilerplates:** empty or placeholder `.spw` scripts sold as physical artifacts in souvenir shops - a blank spell is a gift the way a fine blank notebook is. Rung 5's paper manufacturing gains a product line: printed boilerplates whose emptiness is the point (open valences at retail). The bench/specimen discipline supplies the print masters.
- **Symphonic sigil animation:** braces and sigils translate into animation with **tone and resonance minded** - the operator geometry table (flow, charge roles, brace bias) becomes a scoring vocabulary. Coordinates with the archived `symphonic-loading-layered-editions` (movements) and the `data-spw-op` grammar (each operator x operand combination is a phrase that can sound). Audio is opt-in and capture-mode aware; reduced-motion implies reduced-sonance.
- **The math bridge:** Spw as a reason to learn the abstract math meaningful for acoustics and materials science - resonance, wave behavior, and material response are already the metaphor layer; make them the curriculum layer too, routed through `topics/math/` (field theory, complexity) with the Applied Learning Science lens. A visitor who plays with brace resonance should find a graded path to the real mathematics of why bells ring and materials sing.

Gates: product decisions (what sells in a shop), sonic palette, and curriculum sequencing are Spwashi's; the agent-executable groundwork is keeping operator geometry, resonance vocabulary, and specimen discipline coherent enough that sound, print, and curriculum can all read from the same contracts.

## Proposed Commits (Interleaved · Lane B / D)

Coordinated in [ecosystem-architecture](../ecosystem-architecture/PLAN.md#interleaved-implementation-matrix-2026-12---2027-q1), [social-editorial-media-precipitation](../../../.spw/caches/social-editorial-media-precipitation-2026-12.spw), and [render-season-2026-12](../../../.spw/caches/render-season-2026-12.spw#creator_notes_2026_12_22).

| ID | Wave | Proposed subject | Touch & gate | Verify |
|---|---|---|---|---|
| **LPP1** | W2 | `=[print] Make seed cards, proof cards, and figure plates print-faithful in print-precipitation.css` | `public/css/systems/print-precipitation.css`, `cards/index.html` (Rung 3 groundwork: clears 2 dead pseudo-in-logical selectors, stamps edition date, and preserves operator contrast on paper). Gate: none. | `npm run check:css && npm run build:css:check` |
| **LPP2** | W3 | `~[acoustic] Model black-strip time-by-pitch acoustic scores in Spw and SVG plate notation` | `.spw/conventions/` or `.spw/caches/` specimen + `/design/experiments/svg/` (`render-season-2026-12.spw`: left-to-right time, bottom-to-top pitch, opt-in and `prefers-reduced-motion` silent). Gate: creator look & ear check. | `npm run sense -- spw && npm run spw:integrity` |
| **LPP3** | W4 | `+[press] Pin first scanned washi-tape spell beside seed cards on the chosen Rung 2 board` | `/design/folios/#release-set` or `/play/rpg-wednesday/#inktober-shelf` + `.spw` sidecar. Gate: `wonder_literacy_precipitation_press_rung_two` + creator scan. | `npm run images:provenance -- --check && npm run check:local` |
| **LPP4** | W4 | `+[edition] Emit 13/26 close precipitation digest linking signal caches to /now/ editions` | `now/index.html` + `scripts/episode-digest.mjs` (proposed, shared with `history-reflow` **HR1**). Gate: creator editorial selection at close. | `npm run audit:copy:clock && npm run check:local` |
