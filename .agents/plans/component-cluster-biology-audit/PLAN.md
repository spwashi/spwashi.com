# Plan: component-cluster-biology-audit

**Status 2026-12-22.** Standalone audit plan for component clusters across `public/css/`, `public/js/`, `_partials/`, and `workers/lib/`, coupled directly to **visual germ receipts** ([germ-factory-development](../germ-factory-development/PLAN.md)) so every audited biological guild pairs code/selector telemetry with day/night chroma and scripts-off germ foils. Enriched on 2026-12-22 with three live discoveries: (1) **12 operator-material figure plates** (`835899943`, `public/css/systems/figure-plates.css`), (2) **CSS soil flatness defects `f1`–`f6`** in [render-season-2026-12](../../../.spw/caches/render-season-2026-12.spw#why_the_site_reads_flat) (`:root html[...]` dead nesting in `tokens/core.css`, `:root` vs `body` depth probes flattening 185/218 pages to `0.010` mean chroma), and (3) **Spw-line lens switches** (`craft[.tactile ^fragments ~svg @collaboration]` in `handles/operators/state-semantics.css`). Strictly separated from [page-cluster-ontology-audit](../page-cluster-ontology-audit/PLAN.md). Next interleaved commit (Lane D/A, W1): **C1.1** (`?[components] Measure selector depth, writers, and locality`).

**Related:** [page-cluster-ontology-audit](../page-cluster-ontology-audit/PLAN.md) · [germ-factory-development](../germ-factory-development/PLAN.md) · [figure-plates](../figure-plates/PLAN.md) · [component-region-personality](../component-region-personality/PLAN.md) · [site-starter-component-kit](../site-starter-component-kit/PLAN.md) · [css-architecture-readability](../css-architecture-readability/PLAN.md) · [module-contract-overhaul](../module-contract-overhaul/PLAN.md) · [component-biome](../../../.spw/conventions/component-biome.spw) · [render-season-2026-12](../../../.spw/caches/render-season-2026-12.spw) · [collectible-chip-typographic-ecology](../../../.spw/caches/collectible-chip-typographic-ecology-2026-12.spw) · [card-trajectory-fruit](../../../.spw/caches/card-trajectory-fruit-2026-12.spw)

## Public Goal

Audit reusable UI components as **biological clusters, anatomical organs, and metabolic guilds** — expressing every component cluster in evolving Spw notation so the audit maps slot/brace/typography contracts, measures nutrient/attention exchange (`soil`, `canopy`, `charge`, `decomposers`), tests how Spw evolves toward partial compilation and typed variants, and guides workbench LSP/plugin refinements.

## Ontology & Biology Model (in Spw)

Express every component cluster (`.spw-frame`, cards/panels, `.spw-chip` pocketable atoms, brace apertures, title/subtitle gradients, floating chrome, cauldron, bundle composer, peer `set-ring`) along three Spw axes:

1. **Anatomical & Typographical Ontology (structure and room):**
   - `^organ[packing]{slot_header.slot_body.slot_actions}(container_material)<type_family>` — pairs slot anatomy (`header | body | meta | actions | figure`), orthogonal container form (`[ ]` collar, `{ }` well/card, `( )` sleeve, `< >` rim), operator-typography family (`points | threads | planes | edges | events | quantities` in [operator-typography](../../../.spw/language/operator-typography.spw)), and packing tier (`compact | balanced | roomy` in [typography-packing](../../../.spw/conventions/typography-packing.spw)).
2. **Component Biology & Metabolism (how organs trade attention and clean up residue):**
   - Models the four biological guilds from [component-biome](../../../.spw/conventions/component-biome.spw) and [component-ecology-theory](../../../.spw/caches/component-ecology-theory-2026-11.spw):
     - **Soil & Upward Channels:** downward custom-property declarations vs. upward `:has()` selectors and container queries (`33:1` baseline).
     - **Canopy & Carrying Capacity:** `data-spw-canopy` (`clearing | dappled | closed`) and first-fold chip caps (`≤ 6` chips).
     - **Charge Metabolism:** spark / carry / ground / project / return loops (`charge-field.js`, `brace-gestures.js`, `cauldron`, `effect-ledger.js`), auditing uncoordinated writers (`data-spw-charge`) and silent events (`spw:achievement-unlocked`).
     - **Decomposers:** auditing dead tokens, orphan CSS selectors, unconsumed `MODULE_DEFS.selector` entries, and runtime attribute writes with zero CSS readers.
3. **Diachronic Language Evolution & Partial Compilation:**
   - Tracks how component cluster declarations evolve from passive documentation into **executable, partially compiled Spw** (single-source `operator_table`, ranges-with-units for packing/charge thresholds, `GeometryBytecodeIR` / CSS custom-property projections, and portable peer-kit subsets for `workers/lib/`).

## Planned Commit Granularity

Each slice splits into atomic commits: **one Spw operation**, **one bounded seam**, **one `symbol[scope]` subject (≤72 chars)**, and **one `#[episode]{}`** per [history-reflow](../history-reflow/PLAN.md). Never mix sensor baselines, Spw specimens, and upstream compiler/plugin asks in one commit.

| Commit | Subject shape | Op | Scope & Sensor Gate |
|---|---|---|---|
| **C1.1** (W1 · Lane D) | `?[components] Measure selector depth, writers, and locality` | `audit` | Run `audit:module-selectors`, `audit:module-writers`, `audit:root-writes`, `check:observation`; record host/writer baseline in proposed `.spw/audits/` precipitate. |
| **C1.2** (W1 · Lane D) | `?[components] Measure operator controls, braces, and soil CSS` | `audit` | Run `audit:operator-controls`, `audit:operator-css`, `audit:braces`, `audit:css-custom-properties`, `css:payload`; audit `f1`–`f6` `:root` vs `body` flat-chroma soil bugs (`render-season-2026-12.spw`), `figure-plates.css` 12 operator palettes, and `state-semantics.css` lens buttons. |
| **C1.3** (W2 · Lane D) | `?[components] Measure peer portability and decomposer debt` | `audit` | Run `audit:portable`, `audit:arrival-geometry`, `audit:js-tree`; catalog dead tokens, `90` pseudo-in-logical branches, silent events, and unread `--spw-context-*` weights. |
| **C2.1** (W2 · Lane D) | `~[components] Author Spw biology for frames, braces, gradients` | `prime` | Write biological specimens for `.spw-frame`, `[ ] { } ( ) < >` materials, closing-brace collect aperture, and `figure-plates` paired with `visual:germs` chroma/lamp receipts; gate: `spw:integrity`. |
| **C2.2** | `~[components] Author Spw biology for chips, cauldron, bundles` | `prime` | Write specimens for pocketable chip atoms (`≤ 6` cap), spark/carry/ground/project/return metabolism, and decomposer cleanup paths; gate: `spw:integrity`. |
| **C2.3** | `~[components] Author Spw biology for chrome and peer set-ring` | `prime` | Write specimens for floating chrome + `workers/lib/` portable organs paired with `visual:germs` verification receipts. |
| **C3.1** | `%[components] Probe partial compilation from Spw to CSS` | `audit` | Measure which packing tiers, operator-typography families, and brace weights compile cleanly to CSS custom properties within the `1360 KiB` core budget. |
| **C3.2** | `^[workbench] File typed-variant and operator-table asks` | `align` | Distill C3.1 asks (`ranges with units`, `holes`, single-source `operator_table`, `GeometryBytecodeIR`) into [upstream-workbench-recommendations](../../../.spw/reviews/upstream-workbench-recommendations.spw). |
| **C4.1** | `~[plugins] Specify fail-closed decomposer reader-health spec` | `prime` | Define `spw emit --check` plugin failing closed on zero-reader `data-spw-*` writes, CSS tokens, and custom events per [plugin-ecology-improvements](../../../.spw/caches/plugin-ecology-improvements-2026-11.spw). |
| **C4.2** | `~[plugins] Specify LSP biology hover and Vite germ plugin` | `prime` | Define cursor-level canopy/glyph-room/multi-writer LSP hover + `npm run catalog` / Vite biological germ overlay spec. |

## Boundaries & Guards

- **Does not own route/page habitats:** Page-level bundle graphs, route links, copy half-life, and seral page succession belong to [page-cluster-ontology-audit](../page-cluster-ontology-audit/PLAN.md).
- **No grammar fork & no core CSS bloat:** Keep delivered core CSS within budget (`≤ 1360 KiB`); never invent a new `data-spw-*` family, eighth wonder type, or seventh region seat.

## Validation

- `npm run audit:plans -- --slug=component-cluster-biology-audit --check`
- `npm run spw:integrity`
- `npm run wonder -- --surface component-cluster-biology-audit`
- `npm run audit:module-selectors`
- `npm run audit:operator-controls`
- `npm run audit:operator-css`
- `npm run audit:braces`
- `npm run audit:portable`
- `npm run check:observation`
- `npm run check:local`
