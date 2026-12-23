# Plan: germ-factory-development

**Status 2026-12-22.** Standalone development plan for the capture-and-germ factory (`scripts/component-snapshots.mjs`, `scripts/lib/snapshots/{cli,measure,outputs,prepare,geometry,nightly}.mjs`, `scripts/lib/visual-capture-*.mjs`, `scripts/keep-germs.mjs`, fixtures, recipes, and proposed `design/components/germs.spw` shelf written by `visual:keep`), grounded in the 2026-11-29 / 2026-12-01 129-germ ledger defects ([metamaterials-charge-germs](../../../.spw/caches/metamaterials-charge-germs-2026-12.spw), [component-assumptions-and-germs](../../../.spw/caches/component-assumptions-and-germs-2026-11.spw)) and extended on 2026-12-22 with composable germ algebra, paired contrast-foil proof-card memes, and score-free studio game loops ([germs-meme-gaming-ecology](../../../.spw/caches/germs-meme-gaming-ecology-2026-12.spw), `26c13200b`). **Landed 2026-12-06:** snapshot/plan modularization under `scripts/lib/snapshots/` (`02895aeb9`, `b6090868a`), **G1.1** (`gr_004`, germs navs `136 → 116`) & **G1.3** (`ca_007`, `isLineScaleClip`) (`4de97e455`), and **G1.2** (`gr_003`/`gr_007`, `settleBeyondViewportCompositor`) & **G2.1** (`gr_005`, `canonicalOperatorType` backed by `operator-detection.js`) (`24ef995a9`). Strictly separated from [experiential-audit](../experiential-audit/PLAN.md), [page-cluster-ontology-audit](../page-cluster-ontology-audit/PLAN.md), and [component-cluster-biology-audit](../component-cluster-biology-audit/PLAN.md). Next interleaved commit (Lane A, W1): **G2.2** (`^[germs] Record scripts-off, material, and bundle germ fields`).

**Related:** [experiential-audit](../experiential-audit/PLAN.md) · [component-cluster-biology-audit](../component-cluster-biology-audit/PLAN.md) · [page-cluster-ontology-audit](../page-cluster-ontology-audit/PLAN.md) · [screenshot-semantics](../screenshot-semantics/PLAN.md) · [ecosystem-architecture](../ecosystem-architecture/PLAN.md) · [component-capture-pipeline](../../../.spw/conventions/component-capture-pipeline.spw) · [metamaterials-charge-germs](../../../.spw/caches/metamaterials-charge-germs-2026-12.spw) · [germs-meme-gaming-ecology](../../../.spw/caches/germs-meme-gaming-ecology-2026-12.spw) · [component-assumptions-and-germs](../../../.spw/caches/component-assumptions-and-germs-2026-11.spw) · [card-trajectory-fruit](../../../.spw/caches/card-trajectory-fruit-2026-12.spw) · [og-preview-study](../../../public/images/renders/2026-12-06-og-preview-study/study.spw)

## Public Goal

Evolve the component/region snapshot toolchain into a **closed-loop Germ Factory modeled as an operational system in Spw** — fixing known capture/kin/floor defects, upgrading `germs.json` and the proposed `design/components/germs.spw` shelf into canonical operational Spw seeds (`within`, `holds`, `kin`, `assumptions`, `restage`, `vary`), and extending germ production across scripts-off variants and peer worker hosts.

## Operational System Model (in Spw)

Express the Germ Factory pipeline end-to-end as an operational Spw system:

- `^fixture[flow, frame]{selector.material} ~> !capture(viewport, scripts_mode) ~ %[box, ink, canopy]{clip_guard} ~> ^germ{within.holds.kin.assumptions} ~> !keep(germs.spw) | !restage(variation)<connected_design>`

Grounded in measured Dec 1 defects (`gr_003`–`gr_007`, `ca_007`):
- **Capture reliability:** Eliminate 16-vs-2 redundant hash navigations (`gr_004`), 3×3 tiled compositor artifacts on reused scrolled targets (`gr_003`), blank `18-recipes-hook` stills (`gr_007`), and the `40 px` height floor starving line-scale `.spw-chip` / seat-line fixtures (`ca_007`).
- **Canonical kin & rich readings:** Resolve raw operator aliases (`probe`/`wonder`, `object`/`integration`, `ref`/`potential`, `address`/`frame`) via `public/js/kernel/operator-detection.js` to heal the `48/129` zero-kin split (`gr_005`), and capture scripts-off differentials, owned materials, packing tiers, and marketing-bundle kinship (`gr_006`).
- **Executable shelf & restage loop:** Upgrade the proposed `design/components/germs.spw` shelf (`scripts/keep-germs.mjs`) into parseable operational Spw blocks that can directly seed `npm run visual:plan`, `npm run visual:review`, and connected design variations across `spwashi.com` and peer hosts.

## Germ Design Anatomy & Four-Stage Review Protocol — 2026-12-22

Synthesized from [germs-meme-gaming-ecology](../../../.spw/caches/germs-meme-gaming-ecology-2026-12.spw) (`26c13200b`), [render-season-2026-12](../../../.spw/caches/render-season-2026-12.spw) (`2b1d6d856`, `#wonder_ground_or_figure` & `#wonder_grey`), [figure-plates](../figure-plates/PLAN.md) (`835899943`), and the 656-germ containment pass in [component-region-personality](../component-region-personality/PLAN.md).

### Four Strata of a High-Value Germ (`*germ[id]`)

1. **Visual & Typographic Specimen:** `36×16` line-scale chip up to broadsheet region, settled beyond-viewport compositor, `>= 10.5px` smallest label at `390px`, and distinct figure-from-hand over ground-from-render hierarchy (`#wonder_ground_or_figure`).
2. **Painted Material, Chroma & Lamp Order:** Explicit `ownMaterial` (clearing `128/129` `gr_006` nulls), day/night painted-pixel chroma & contrast (catching the `0.010` mean-chroma / `92%`-grey flatness bug in `render-season-2026-12.spw#why_the_site_reads_flat`), and greyscale lamp elevation (`#wonder_grey`: sheet nearest the top lamp remains tellable in greyscale).
3. **Honesty & Decomposed Settle Differential:** Paired hydrated-vs-noscript `%honesty_delta` (surfacing JS-only organs) plus decomposed resize-vs-translation settle deltas (attributing the repeated `57–60px` shifts across 8 routes before shared chrome is edited).
4. **Composable Spw Seed & Foil Kinship:** Canonical operator (`operator-detection.js`), extracted `data-spw-semantic-expression` with one-tap `factshift.center/?spw=` and `spw.quest/pivot` doors, and paired Foil combinations (`*germ[a] ~ *germ[b]`) serving simultaneously as regression sensors, contrast memes, and score-free studio cards.

### Four-Stage Germ Review Loop (≤ 5 min per 13/26 close)

1. **Plan & Scope (`npm run visual:plan -- --profile germs`):** Group same-route `#hash` fixtures into one navigation and filter by changed route/CSS fingerprints.
2. **Capture & Measure (`npm run visual:germs`):** Capture paired day/night and flagship scripts-off twins; compute chroma, `>= 4.5:1` plate contrast, greyscale lamp rank, `%honesty_delta`, and resize/move settle attribution.
3. **Triage & Foil Critique (`npm run visual:review`):** Partition diffs automatically into *(a) harness/compositor artifact*, *(b) containment, contrast, or flat-chroma defect*, or *(c) deliberate design turn*, emitting side-by-side Foil proof cards only for *(b)* and *(c)* rather than dumping hundreds of raw PNGs.
4. **Keep or Route (`npm run visual:keep`):** Promote intentional design turns into parseable operational Spw blocks in proposed `design/components/germs.spw`, and route defects directly to owner slices (`core-css-spend-cut`, `component-region-personality`, `figure-plates`).

## Planned Commit Granularity

Each slice splits into atomic commits: **one Spw operation**, **one bounded seam**, **one `symbol[scope]` subject (≤72 chars)**, and **one `#[episode]{}`** per [history-reflow](../history-reflow/PLAN.md).

| Commit | Subject shape | Op | Scope & Sensor Gate |
|---|---|---|---|
| **G1.1 (landed `4de97e455`)** | `![capture] Group same-route hash fixtures per navigation` | `align` | Fixed `gr_004` in `scripts/lib/snapshots/geometry.mjs` (`navigationRouteForJob`); verified `npm run visual:plan -- --profile germs` dropped `136 → 116` navs. |
| **G1.2 (landed `24ef995a9`)** | `![capture] Prevent tiled compositor artifacts on scrolled clips` | `align` | Added `settleBeyondViewportCompositor()` (scroll reset + 2 rAF paints before `captureBeyondViewport`) in `scripts/lib/snapshots/prepare.mjs`. |
| **G1.3 (landed `4de97e455`)** | `![capture] Allow line-scale fixtures below the 40px floor` | `align` | Fixed `ca_007` via `isLineScaleClip()` in `scripts/lib/snapshots/geometry.mjs` (`36×16` / `minText 2` floor for compact/linguistics component clips); verified in `visual-capture-plan.test.mjs`. |
| **G2.1 (landed `24ef995a9`)** | `^[germs] Canonicalize operator aliases in germ kin graphs` | `align` | Fixed `gr_005` in `scripts/lib/visual-capture-germs.mjs` (`canonicalOperatorType` backed directly by `operator-detection.js` `OPERATOR_TYPE_ALIASES`); verified all 39 aliases in `visual-capture-germs.test.mjs`. |
| **G2.2** (W1 · Lane A) | `^[germs] Record scripts-off, material, and bundle germ fields` | `align` | Extend `scripts/lib/visual-capture-germs.mjs` to emit `%honesty_delta` (paired hydrated vs scripts-off parity), explicit `ownMaterial` (clearing `128/129` `gr_006` nulls), packing tier, and marketing-bundle kin. Verify: `node --test scripts/tests/visual-capture-germs.test.mjs`. |
| **G2.3** (W2 · Lane A) | `~[germs] Emit parseable operational Spw blocks in germs.spw` | `align` | Upgrade `scripts/lib/visual-capture-germ-keeping.mjs` + `scripts/keep-germs.mjs` so kept germs emit parseable operational Spw (`within`, `holds`, `kin`, `assumptions`, `restage`, `vary`); gate: `npm run spw:integrity` & `npm run sense -- spw`. |
| **G2.4** (W2 · Lane A) | `+[germs] Extract data-spw-semantic-expression into germ seeds with Canvas and Quest doors` | `prime` | Extract each host's authored `data-spw-semantic-expression` in `scripts/lib/visual-capture-germs.mjs` and link it to `factshift.center/?spw=` and `spw.quest/pivot?line=` (feeds Lane C & D cross-host probes). Verify: `node --test scripts/tests/visual-capture-germs.test.mjs`. |
| **G2.5** (W2 · Lane A) | `+[germs] Measure painted pixel chroma, contrast, and greyscale lamp order in germ readings` | `audit` | Extend `scripts/lib/snapshots/measure.mjs` + `scripts/lib/visual-capture-germs.mjs` to record day/night mean chroma (`0.010` flat-grey detector), `>= 10.5px` / `4.5:1` label floor, and `#wonder_grey` luminance elevation. Gate: none. |
| **G3.1** (W3 · Lane A) | `~[factory] Define Spw-driven restage and variation recipes` | `prime` | Model multi-frame sets (`pocket`, `fold`, `broadsheet`, social crops, greyscale/capture-mode) as operational Spw recipe expressions driving `scripts/lib/capture-profiles.mjs`. |
| **G3.2** (W3 · Lane A) | `~[factory] Extend germ ledger contract to peer worker hosts` | `prime` | Specify how `spw.quest`, `factshift.center`, `texture.website`, `attention.productions`, `mutex.buzz`, and `tealstripesvibes.com` emit compatible germs without coupling origins. |
| **G3.3** (W3 · Lane A) | `+[cards] Add paired Germ Foil proof-card mode for material contrast and receipt memes` | `prime` | Add side-by-side germ foil template (`*germ[a] ~ *germ[b]`: paper vs glass, hydrated vs noscript, before vs after overflow fix) to `cards/index.html` and `scripts/lib/visual-capture-germs.mjs` ([germs-meme-gaming-ecology](../../../.spw/caches/germs-meme-gaming-ecology-2026-12.spw#wonder_germs_meme_cards)). Gate: creator look. |
| **G3.5** (W3 · Lane A) | `+[germs] Decompose 57-60px settle deltas and emit a triaged visual:review digest` | `align` | Separate resize vs translation in capture settle deltas (attributing the 8-route `57–60px` shift) and group `npm run visual:review` output into *artifact / defect / intentional turn* buckets. Gate: none. |
| **G3.4** (W4 · Lane A) | `~[play] Bridge promoted visual germs into score-free orphan-rescue drafts and Town props` | `prime` | Connect promoted germs to browser-local draft/orphan-rescue practice and `play/rpg-wednesday/index.html` prop cards without inventing vanity scores or blurring QA and tabletop canon. Gate: creator look. |
| **G4.1** (W4 · Lane A) | `^[workbench] File germ-IR and visual-receipt asks upstream` | `align` | Distill factory operational-system asks (`effect.l1.emit` / `l2.run` receipts, cropped-still `#>[residue]{}`, germ IR) into [upstream-workbench-recommendations](../../../.spw/reviews/upstream-workbench-recommendations.spw). |
| **G4.2** (W4 · Lane A) | `~[plugins] Specify Vite and editor germ gallery diff plugin` | `prime` | Specify how `design/components/captures/index.html`, Vite dev, and `spw-lsp` surface kept germs and restage diffs beside source fixtures. |

## Boundaries & Guards

- **No Storybook & no committed pixels:** Honor [component-capture-pipeline](../../../.spw/conventions/component-capture-pipeline.spw) — specimens live on real routes; capture PNG/JPG packs stay gitignored; the proposed `design/components/germs.spw` shelf holds kept readings only.
- **Does not own site-wide CSS/JS authoring or behavioral loop QA:** Component CSS/JS belongs to [component-cluster-biology-audit](../component-cluster-biology-audit/PLAN.md); live interaction circuits belong to [experiential-audit](../experiential-audit/PLAN.md).
- **No new `data-spw-*` family** and no new npm package without human review.

## Validation

- `npm run audit:plans -- --slug=germ-factory-development --check`
- `npm run visual:plan -- --profile germs`
- `npm run visual:germs -- --ids materials-bench`
- `npm run visual:checks`
- `npm run spw:integrity`
- `npm run wonder -- --surface germ-factory-development`
- `npm run check:local`
