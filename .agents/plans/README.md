# Plan Index

This directory holds the stable, reviewable plan tracks for the site.

## Direction - 2026-12-24

Read this first. Three directions; a slice that serves none of them waits.

1. **The page answers before you notice.** Fewer full style passes, measured to the moment a page is usable. [runtime-bootstrap-performance](./runtime-bootstrap-performance/PLAN.md) leads; next is idle work that lands while someone scrolls.
2. **Spw does something wherever it appears.** A mark, a chip or an event name tells its reader what to do with it. [bus-events](../../.spw/conventions/bus-events.spw) holds this for modules and [scholarly-expression-utilization](../../.spw/language/scholarly-expression-utilization.spw) for lines on a page; next is the flat expressions that list words without relating them.
3. **The creator's hand, on rendered ground.** Scans first, a render under them, one light. [midjourney-design-concepts](./midjourney-design-concepts/PLAN.md) leads; next is the worker sites that are still a sentence and a link.

The order of commits across lanes is the matrix in [ecosystem-architecture](./ecosystem-architecture/PLAN.md#interleaved-implementation-matrix-2026-12---2027-q1).

**Waiting on the creator.** Each needs a look or a word, and none blocks the three above.

- Motion, at a demo: fewer arrival steps; whether the beat should move text (`rhythm` in bus-events); the idle pulse on a smaller host.
- Words: the shell glossary, open since July ([shell-model-vocabulary-consolidation](./shell-model-vocabulary-consolidation/PLAN.md)); the thirteen workbook questions.
- A choice: the settings presets, made live at `/settings/#presets`; whether a settings change should show its credit line on `/design/`, which was written and has never appeared; whether the collection button and its award cards should wake (`collection` in bus-events).

**A Status line points.** Where this is heading, the one next slice, and what waits. What landed is in `git log -- <folder>`. `npm run audit:plans` counts the ones that read as ledgers; fix one when you next open its plan.

## Canonical Tracks

- `css-architecture-readability/PLAN.md` - literate CSS ownership, debug labels, and UX behavior traceability.
- `color-motion/PLAN.md` - what each color is for, who owns it, and what is left to do about motion and focus.
- `midjourney-design-concepts/PLAN.md` - ground from the render, figure from the hand: the image rule, asset promotion, and what to render next.
- `reference-assignment-template/PLAN.md` - intern-sized reference briefs for component improvements and experiments.

Use these plans as the canonical starting point instead of the `tmp-plan*.md` scratch files at the repo root.

Reference assignments should give an intern a small set of site references, one UX question, one component behavior, and a validation path.

## Current Semantic Rails

Use these when a task is broad, cross-disciplinary, or likely to create reusable meaning:

- `modular-experience-slices/PLAN.md` — use slice contracts when ownership spans HTML, CSS, JS, `.spw`, validation, and practice beds.
- `interaction-grammar/PLAN.md` — practical interactive circuits and the shared interaction-feedback loop (`runtime/interaction/loop.js`, `arc-taxonomy.js`); calm gesture intent on mobile.
- `floating-chrome-stack/FIX.md` — normalize floating chrome roles, tiers, console ownership, and viewport participation.
- `semantic-copy-depth/PLAN.md` — formalize entry/normal/dense/technical copy depth alongside the existing semantic layers.
- `component-region-personality/PLAN.md` — component real estate and region personality, so copy relates to a growing component ecology.
- `site-starter-component-kit/PLAN.md` — portable compose.css/compose.js starter boundary, component specimen promotion, and inventory command for spawning new sites.
- `spw-metaphysical-language/PLAN.md` — the theory taken up through four passes (copy, parse to layout, CSS depth, a field only if earned), with the construct codex, sigil-property alignment, production ladder and industry briefs as reference; use when work describes or arbitrates the Spw language itself.
- `homonym-renaming/PLAN.md` — the lexicon: verdicts on load-bearing homonyms (settle/prime/ground/phase) and the attribute/event clusters, anchored on `.spw/conventions/word-sets.spw`; use before adding, auditing or renaming shared vocabulary.
- `agent-optimization/PLAN.md` — gate, not diary. Use when the work changes the agent/editor operating environment. Prove always-on spend with `npm run check:agents -- --spend`.
- `landing-visual-hierarchy/PLAN.md` — the single landing owner: cluster rank, one promise and one next move per landing.

Small semantic discoveries do not always need a new plan. Use `.agents/plans/reference-assignment-template/templates/semantic-insight-cache.spw` for a single cache/audit/prime entry when implementation should wait.

## Owner Map - 2026-10-12

Every live folder, once, by area. Open a plan's `index.spw` for its disposition and its open questions (`npm run wonder`); this map only says where work goes. Where two plans touch one seam, the first named owns it and the other cites. "Holds" names an archived plan whose remaining work moved here.

**Spw language and vocabulary**

- `spw-metaphysical-language/` — the language itself: four passes from copy to depth, then codex, sigil alignment, drift ledger; holds the codex shell from `spw-architecture-ecology`.
- `spw-inquiry-loop/` — the loop a question runs (probe, Spw update, refactor, test), the capability ledger, `plans:twinkle`, and the parser's arrival in the site. Was `spw-language-v04` until 2026-10-27.
- `spw-quest/` — spw.quest, the guide and the install: a mark put on an acorn is the first reward, before anything is installed.
- `factshift-center/` — factshift.center: a line of Spw laid on a table you choose, how the app ships, and what the canvas shows about the language.
- `neuroplasticity-topic/` — a topic on plasticity as factshift's question asked of the learner: four ideas, each with a figure and an interactive on factshift.center's canvas; claims wait on their sources.
- `brace-semantics/` — what each brace pair means, labels the parser checks, one serializer for page, region and component, and the `< & >` instrument; five decisions go to the creator first.
- `operator-resonance-alignment/` — sigils as handles across routes, chips and capture; holds craft guard 3 from `operator-semantics-refinement`.
- `homonym-renaming/` — the lexicon: true homonyms and the attribute and event clusters; holds `language-reclustering`.
- `shell-model-vocabulary-consolidation/` — shell, chrome, edge and overlay words.
- `component-region-personality/` — component real estate and region personality.
- `component-cluster-biology-audit/` — deeper audit of reusable UI components as biological guilds (soil, canopy, brace/chip charge metabolism, glyph-room, decomposers) expressed in evolving Spw to guide workbench reader-health and partial-compilation plugins.

**CSS, layout and tokens**

- `css-architecture-readability/` — canonical; literate ownership and traceability.
- `css-cascade-stratification/` — layer ownership; holds the pressed-state contract from `css-state-legibility`.
- `core-css-spend-cut/` — first paint ships structure; atmosphere arrives later.
- `data-attribute-css-token-refinement/` — anchored custom properties, and the runtime writes CSS reads; holds `css-sensitive-attribute-writes`.
- `layout-seat-squeeze/` — seats, squeeze, frame coverage and edges; holds `region-attenuation-coverage` and `alignment-content-fit`.
- `color-motion/` — canonical; colour and microinteraction timing.

**Chrome, navigation and interaction**

- `chrome-navigation-wonder/` — the shared shell, menus, rails and regions; holds `navigation-header-disclosure` and `page-region-discoverability`.
- `floating-chrome-stack/` (FIX) — floating chrome roles, tiers and clearance.
- `interaction-grammar/` — interactive circuits and calm gestures; holds the loop contract and `gesture-state-refinement`.
- `experiential-audit/` — deeper audit of lived interaction loops, gesture contracts, sensory/device parity, and cross-host trajectories modeled as a comprehensive operational system in Spw.
- `spellcraft-authoring/` — spells and the cauldron.
- `cauldron-lens-composition/` — what a lens does to a composition.
- `state-block-projections/` — state blocks and the lens seat; holds `attention-shell-contrast` and `mindful-collection-controls`.

**Settings, media and capture**

- `settings-ornament-resonance/` — the settings shelf: try a look and see what changed; holds the umbrella role of `runtime-settings`.
- `settings-theme-wiring/` (FIX) — every setting changes something visible, or it goes.
- `midjourney-design-concepts/` — canonical; concept studies, asset promotion and the image rule; holds what `style-image-cohesion` and `design-studio` left open.
- `figure-plates/` — inline figures: the SVG draws, HTML carries the words, and the ground's colour names the mark.
- `screenshot-semantics/` — selection and priming for screenshots.
- `germ-factory-development/` — closed-loop Germ Factory evolving component snapshots, canonical operator kin, scripts-off diffs, and `design/components/germs.spw` as an operational Spw connected-design system.

**Runtime and JS**

- `runtime-bootstrap-performance/` — boot cost, serial imports, observers.
- `runtime-plane-consolidation/` — canonical write, observe and schedule paths; holds `runtime-module-decomposition` and what `js-surface-ecology` left.
- `module-contract-overhaul/` — what each module mounts, reads, writes and leaves; holds `runtime-module-fluency` and the settings-changed consolidation.
- `engagement-clusters/` — the `@` wakes facet of the module contract.
- `deploy-module-graph/` — a small boot graph first; catalogs by address.
- `site-source-layout/` — the authored-site boundary; holds the decisions `typescript-integration` left.

**Copy, reading and topics**

- `semantic-copy-depth/` — copy depth and tone; holds voice, typography, `editorial-readability` and `audience-onboarding-copy`.
- `copy-localization/` — copy keys that land search on a sentence; locale editions later.
- `semantic-html-normalization/` — landmarks, ids, ARIA; JS-off parity.
- `topic-building-blocks/` — topics as a course: the root shelf, one home for each repeated figure, and the shared tuner; holds the field guides, `living-learning-surface`, and since 2026-11-17 the career hubs (art business, engineering network).
- `blog-blob-spw/` — the blog unit (Starter) and its `.spw`.
- `promo-wonder-cycle/` — daily and weekly lanes; holds the release-day receipts, and since 2026-11-06 the season offer's two creator questions (prices as shipped, the film backer) and `funding-proof-cards`' rule.

**Routes and genres**

- `designer-conversation-canvas/` — measurement and interpretation for the specimen; holds the success test from `design-hub`.
- `landing-visual-hierarchy/` — the single landing owner; holds `landing-page-hierarchy-2026-08-21` and the Projects nav question.
- `page-cluster-ontology-audit/` — deeper audit of route clusters and sibling host habitats as living Spw ontologies and seral biologies across the five ecosystem marketing bundles, feeding diachronic language evolution and workbench/Vite/LSP plugin asks.
- `profile-character-card-development/` — profile and character sheet as one model; owns the RPG Wednesday route after `rpg-portal-fantasy`.
- `literacy-precipitation-press/` — the north-star lore ladder.
- `folio-worktable/` — folio studies and readings.
- `model-collaborator-lore-surfaces/` — tools and lore for a human model; parked until a shoot is booked.
- `workers-wonder-kit/` — the workers' shared kit and the set since 2026-11-16: the ring, both pinches, and what each site changes about an expression it carries; holds the hold's one writer and the theme record that `ecosystem-architecture` proposed.
- `smut-today-crew/` — smut.today as a crew world: staff as the leads, a daily draw with pins.

**Reuse, agents and practice**

- `site-starter-component-kit/` — the portable artifact; owns the bundling pilot; holds `portable-css`.
- `ecosystem-architecture/` — ranks CSS and runtime slices by what they are worth to peers, adoption and the codebase, and lists what may travel through the peer kit; every slice cites its owner, and it holds no seam another plan holds.
- `modular-experience-slices/` — slice contracts; holds dimensional navigation.
- `reference-assignment-template/` — canonical; intern-sized briefs plus the insight-cache and tending templates; holds the ergonomics from `daily-kernel-development`.
- `agent-optimization/` — the agent gate.
- `agentic-dev-contracts/` — one validation entrypoint and one manifest.
- `history-reflow/` — commit grammar and the reflow method.

## Archived Notes

Archived historical notes live in `archive/`. Use them as reference only:

- `archive/design-hub-expansion.md`
- `archive/overlay-alignment.md`
- `archive/2026-06-19-plan-maintenance.md`
- `archive/2026-06-19-conversation-audit-redistribution.md`
- `archive/2026-06-21-planning-ecology-recursive-maintenance.md`
- `archive/2026-06-30-plan-maintenance.md`
- `archive/2026-07-02-triage-css-spw-physics.md`
- `archive/2026-07-02-css-html-audit-alignment-responsive-performance.md`
- `archive/2026-07-02-clustering-progressive-enhancement-js-composability.md`
- `archive/2026-07-12-plan-ecology-semantics-architecture.md`
- `archive/2026-07-12-review-execution.md`
- `archive/plan-index-snapshots-2026.md` — maintenance snapshots 2026-06-19 to 2026-12-23 and the 2026-09-17 plan tree.

Archived plan folders: `archive/spw-css-architecture/` and `archive/css-semantic-modules/` landed and moved on 2026-07-02 in a ref-safe pass. The modular `public/css/` tree and its intent-variable contracts are their living successors; active selector/state work continues in `css-architecture-readability/` and `css-cascade-stratification/`.

Archive candidates should be notes whose intent is already superseded by a canonical track or a landed fix. Keep active backlog items out of `archive/` until the related work clearly lands or is replaced.
