# Plan: page-cluster-ontology-audit

**Status 2026-12-22.** Standalone audit plan for page clusters across `spwashi.com` (`216` routes after the `89154751f` `-650L` Home/Topics/About conversational hub trim) and its `19` sibling worker hosts (`check:workers` `444/444` green), enriched on 2026-12-22 with the **18 section-material habitats** and **2027 story/seasonal rooms** (`/newyear/` 36-day branch, `/topics/film/` reading room) in [render-season-2026-12](../../../.spw/caches/render-season-2026-12.spw) (`2b1d6d856`) and topological probes (`spw-topo`, `spw-wake`, `spw-lgg`) in [workbench-memory-topography](../../../.spw/caches/workbench-memory-topography-2026-12.spw) (`26c13200b`). Strictly separated from [component-cluster-biology-audit](../component-cluster-biology-audit/PLAN.md) (reusable UI organs, CSS soil, JS module guilds). Next interleaved commit (Lane D, W1): **P1.1** (`?[pages] Measure route structure, seats, and link graph`).

**Related:** [component-cluster-biology-audit](../component-cluster-biology-audit/PLAN.md) · [ecosystem-architecture](../ecosystem-architecture/PLAN.md) · [landing-visual-hierarchy](../landing-visual-hierarchy/PLAN.md) · [semantic-copy-depth](../semantic-copy-depth/PLAN.md) · [spw-inquiry-loop](../spw-inquiry-loop/PLAN.md) · [ecosystem-marketing-bundles](../../../.spw/surfaces/ecosystem-marketing-bundles.spw) · [render-season-2026-12](../../../.spw/caches/render-season-2026-12.spw) · [workbench-memory-topography](../../../.spw/caches/workbench-memory-topography-2026-12.spw) · [collectible-chip-typographic-ecology](../../../.spw/caches/collectible-chip-typographic-ecology-2026-12.spw) · [card-trajectory-fruit](../../../.spw/caches/card-trajectory-fruit-2026-12.spw)

## Public Goal

Audit pages as **clusters, habitats, and living ontologies** rather than isolated HTML files — expressing each page cluster in evolving Spw notation so the audit simultaneously measures route health, traces how Spw grammar grows over time under real publishing pressure, and surfaces concrete workbench tooling and plugin refinements.

## Ontology & Biology Model (in Spw)

Break out of flat `word[mode]{body}<concept>` monoculture (94% of current expressions in [expression-stagnation-and-variety](../../../.spw/caches/expression-stagnation-and-variety-2026-11.spw)) by expressing every page cluster along three complementary Spw axes:

1. **Structural Ontology (what the cluster is and routes):**
   - `#>cluster[bundle]{seat_a}.{seat_b}(cadence)<return>` — captures marketing bundle membership (`visual_world_live_room`, `story_serial_home`, `readable_web_codebase`, `spatial_language_tools`, `cohort_taste_orbit`, or `decoupled_boundary`), region seat sequence (`hook | hub | cluster | path | read | wide`), and outbound/return links across `workers/cluster.json`.
2. **Page Biology & Seral Succession (how the cluster lives, ages, and returns nutrients):**
   - `~stub ~> #>named_line ~> ^edition ~> *collection ~ .archive` — tracks developmental stage (`product-lines.spw`), copy half-life and dated receipts (`audit:copy:clock`), attention supply vs. demand (`component-biome.spw`), and whether retired routes or pruned threads return nutrients instead of leaving dead anchors.
3. **Diachronic Language Evolution (how Spw itself stretches across parser cuts):**
   - Records every semantic relation a page cluster reaches for — morphisms (`~>`), crawls (`{a}.{b}`), holes, ranges-with-units, coproduct seams (`|`), cross-host `@host#fragment` citations — and tests the same page-ontology corpus across dated `spw-workbench` parser releases without forking grammar here.

## Planned Commit Granularity

Each slice splits into atomic commits: **one Spw operation**, **one bounded seam**, **one `symbol[scope]` subject (≤72 chars)**, and **one `#[episode]{}`** per [history-reflow](../history-reflow/PLAN.md). Never combine `audit` receipts, `prime` specimens, and upstream `align` asks in one commit.

| Commit | Subject shape | Op | Scope & Sensor Gate |
|---|---|---|---|
| **P1.1** (W1 · Lane D) | `?[pages] Measure route structure, seats, and link graph` | `audit` | Run `audit:page-structure`, `audit:region-seats`, `audit:route-links`, `spw:routes` across `216` routes; record structural & conversational-hub baseline in proposed `.spw/audits/` precipitate. |
| **P1.2** (W1 · Lane D) | `?[pages] Measure copy accessors, variety, and isotope clock` | `audit` | Run `audit:copy:accessor`, `audit:copy:variety`, `audit:copy:clock`, `ecology:language`; record monoculture, half-life, and 18 section-material pairings (`render-season-2026-12.spw#section_materials`). |
| **P1.3** (W2 · Lane D) | `?[pages] Map routes and peer return legs onto five bundles` | `audit` | Group `216` routes + `19` worker hosts into the 5 public bundles + decoupled boundary; log first-fold chip density, `from=` return legs, and 2027 seasonal rooms (`/newyear/`, `/topics/film/`). |
| **P2.1** | `~[pages] Author Spw ontologies for hub and commerce clusters` | `prime` | Write non-monoculture Spw ontology+biology specimens for Home, Services, About/Domains (`readable_web_codebase`, `cohort_taste_orbit`); gate: `spw:integrity`. |
| **P2.2** | `~[pages] Author Spw ontologies for visual and serial clusters` | `prime` | Write specimens for Design/Folios, Play/RPG Wednesday, Topics/Curriculum, Blog/Now (`visual_world_live_room`, `story_serial_home`); gate: `spw:integrity`. |
| **P2.3** | `~[pages] Author Spw ontologies for peer worker habitats` | `prime` | Write habitat specimens for active peer hosts + `decoupled_boundary` guard (`smut.today` ↔ `wap.mom`); gate: `spw:integrity` + `check:workers`. |
| **P3.1** | `%[pages] Diff page-ontology corpus across dated parser cuts` | `audit` | Parse P2 corpus against `workers/spw-quest/assets/parser/index.json` + pinned `.spw/_workbench`; record construct friction without modifying grammar. |
| **P3.2** | `^[workbench] File diachronic page-grammar asks upstream` | `align` | Distill P3.1 friction (`~>`, `{a}.{b}`, temporal intervals, `@host#fragment`, `|`) into [upstream-workbench-recommendations](../../../.spw/reviews/upstream-workbench-recommendations.spw). |
| **P4.1** | `~[plugins] Specify spw emit page-cluster reader-health spec` | `prime` | Define CLI/surface plugin registration (`readers`, `effect.l0.measure`, `#>[residue]{}`) per [plugin-ecology-improvements](../../../.spw/caches/plugin-ecology-improvements-2026-11.spw). |
| **P4.2** | `~[plugins] Specify LSP HTML-injection and Vite route lenses` | `prime` | Define cross-host HTML `data-spw-semantic-expression` LSP lens and `vite.config.ts` dev diagnostics (`Accept: text/html` `.spw` browsing). |

## Compare one theme across pages

Use [MJ13–16](../midjourney-design-concepts/PLAN.md) as the P1.3 route sample. Record a plain and a decorated still at the same width for each row. Hold the palette and text fixed, then change one at a time.

| Place | What the extra dimension buys | What would rule it out |
|---|---|---|
| Home | A shared curve lets a reader turn a painting into a material study. | A slower first picture, a displaced link or a changed heading wrap. |
| Now | An image can recall the week while the daily selection changes. | A repeated Home strip crowds out the latest entry. |
| Plans | A question leads to a specimen and back to its owner. | A reader loses their question after returning from the example. |
| Type preview | A familiar passage reveals the effect of width. | An ornament narrows the measured line or obscures focus. |

Compare transferred bytes, layout shift, lines per heading and actions to return separately. Record the winning choice per route in its existing plan. [Module identity](../module-contract-overhaul/PLAN.md) supplies the writer for each observed change.

## Boundaries & Guards

- **Does not own component internals:** Slot anatomy, CSS soil, `:has()` channels, `MODULE_DEFS`, and JS writer audits belong to [component-cluster-biology-audit](../component-cluster-biology-audit/PLAN.md).
- **No grammar fork:** Never edit `.spw/_workbench`; file parser/CLI/plugin asks upstream.
- **No new `data-spw-*` family** and no new npm package without human review.

## Validation

- `npm run audit:plans -- --slug=page-cluster-ontology-audit --check`
- `npm run spw:integrity`
- `npm run wonder -- --surface page-cluster-ontology-audit`
- `npm run audit:page-structure`
- `npm run audit:region-seats`
- `npm run audit:route-links`
- `npm run audit:copy:variety`
- `npm run ecology:language`
- `npm run check:local`
