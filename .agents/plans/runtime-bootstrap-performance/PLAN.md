# Runtime Bootstrap Performance

**Status 2026-12-22.** Landed through `68e3f380` (change-only scroll writers held by `scripts/tests/change-only-writes.test.mjs`), `ab684d0d` (**B1** `navigation-spells.js` shell-nav `data-spw-operator-geometry` churn guard + quiet below-fold `frame-size-memory` warming + passive `semantic-chrome` scroll listeners), `18dd9afd` (`layout-shift-audit` decoupled onto `ctx.bus`), `59eb0ec42` (`-28.5 KiB` core CSS, `@layer handles` runtime `<style>` tags, `.folio-tile` `content-visibility: auto`), `89154751f` (`-650L` DOM trim across Home, Topics, and About shrinking style-recalc breadth), and `835899943` (`figure-plates.css` feature-scoped at `12 KiB` outside core, eliminating ornament/press dimming recalculations on 45 routes). Next interleaved commits (Lane A, W1–W3): **RBP1** (B3 drop six unread `--spw-context-*` host writes in `contextual-ui.js`) and **RBP2** (`--gesture scroll` Spw-line sensor in `scripts/root-write-census.mjs`), followed by **RBP3** (remove load-time `.header-sigil` spool rotation in `module-effects.js`), **RBP4** (B2 single writer on `data-spw-nav-expression`), and **RBP5** (B4 narrow `html`-rooted idle pulse consumers). Aligned with `motion-and-marks-2026-11.spw` arrival/CLS discipline and `< 50ms` INP task slicing (`scheduler.yield()` fallback). Holds the five threads of locomotion-collapse-redistribution.

**Related:** [runtime-plane-consolidation](../runtime-plane-consolidation/PLAN.md) · [module-contract-overhaul](../module-contract-overhaul/PLAN.md) · [interaction-cache](../archive/interaction-cache/PLAN.md) (archived). **Absorbed 2026-10-06:** [locomotion-collapse-redistribution](../archive/locomotion-collapse-redistribution/PLAN.md).

## Public Goal

Reduce main-thread blocking time, serial dynamic import penalties, and observer/listener fragmentation in the shared JS runtime bootstrap (`site.js` + kernel/runtime modules) while preserving (and strengthening) the existing staged lifecycle model, policy-driven tuning surface, rich `spw:*` observability, and progressive-enhancement guarantees.

The outcome: pages reach `interactive` and first meaningful paint faster on typical connections and devices, especially on content-rich routes, without regressing the semantic density, editor inspectability, or "runtime as instrument" character of the site.

This work directly follows the 2026-04 script performance review and builds on the foundation laid by `runtime-load-instrumentation`, `runtime-module-fluency`, `js-runtime-composability`, and `mobile-runtime-foundation`.

## Cache And Metamaterial Lens

Performance work on this site is not only speed work. It should preserve the site's unique value as a hypermedia material: HTML, CSS, JS, `.spw`, images, plans, and local browser state should behave like layered media that can be inspected, tuned, returned to, and recombined.

Cache strata to keep distinct:

- **Transport cache:** browser cache, service worker routes, static assets, generated image variants, and sitemap/build artifacts. Goal: faster repeat visits without hiding deploy freshness.
- **Runtime module cache:** ESM import cache, module registry records, mount decisions, timing entries, and selector gate results. Goal: reduce repeated boot work while keeping mount reasons observable.
- **Semantic cache:** body metadata, `data-spw-*` contracts, design catalog outputs, `.spw` conventions, and plan indexes. Goal: let humans and agents recover meaning without rereading the whole codebase.
- **Interaction cache:** settings, pins, checkpoints, dismissed notices, visit-state, and reader posture. Goal: let return visits feel remembered without making volatile diagnostics permanent.
- **Cognitive cache:** repeated anatomy, route tropes, operator gestures, palette species, and copy patterns. Goal: reduce the reader's mental reparse cost while still allowing surprise and local nuance.

Optimization rule: a patch should say which cache stratum it improves, what should remain volatile, and how a visitor or editor can inspect the result. Do not persist a state only because it is convenient. Do persist or precompute when it improves return-visit continuity, route comprehension, or editor auditability.

CSS delivery is a sibling schedule, not a JS mount gate. Flourish sheets idle-load after interactive (`core-css-spend-cut`). Public first-paint HTML work lives in `public-entrance-runtime-payload`. Do not reorder CSS `@layer` to win a JS demotion; layer order is owned by `css-cascade-stratification`, and the Phase 3 recalc data here is its measurement baseline.

Metacognitive utility: the runtime should help a reader notice how the page became meaningful. A fast page that explains its hydration, route posture, and local memory is stronger proof than a fast page that hides all structure.

## Current Baseline

**What already works well:**
- Explicit layered contract (`CORE` / `FEATURE` / `REGION` / `ENHANCEMENT`) with `MOUNT_WHEN` (immediate, visible, idle, interaction, region).
- Query-driven + dataset-driven runtime policy (`?spw-runtime-timing=quiet|defer|eager`, per-module overrides, `only`/`skip`, debug gating).
- Comprehensive instrumentation: `spw:*` Performance marks/measures, `spw-runtime` logger (LIFECYCLE), registry records, `snapshotRuntimeModules()`, `timings()`, module "spells", and `data-spw-module-*` / `data-spw-runtime-*` surfaces.
- Smart service worker (v2): core precache, network-first for navigations + shell assets, stale-while-revalidate for media, prefetch messaging.
- Layout-shift and heavy QA modules are debug-only by default.
- Centralized token writers (`updateRuntimeStateTokens`) that drive CSS rhythm/orchestration tokens.

**Identified performance costs (script performance review, 2026-04):**
- `mountImmediateLayer` (and similar loops) use serial `await mountDefinition(...)` → dynamic imports and mount work are serialized even when independent.
- High immediate surface: ~50+ `MOUNT_WHEN.IMMEDIATE` declarations. On rich pages many still qualify after selector/route checks.
- Heavy early modules:
  - `kernel/site-settings.js` (~102 KB / 2.9k LOC; a 659 B barrel on 2026-10-25) is CORE immediate on every page. It owns palettes, developmental climate, author workflow, pin registry, cauldron storage, discovery dismissals, image visit state, etc.
  - Several ENHANCEMENT immediate modules (canvas-accents, image-metaphysics, svg-*, composition-box-model, semantic-crossrefs, attention-architecture, experiential, haptics, etc.) each perform queryAll + listener + observer setup.
- Observer fragmentation: 53+ observer/listener setups across ~24 files (multiple dedicated IntersectionObservers for regions, visible features, attention sections, plus per-module observers in canvas/image/svg surfaces).
- Per-module mount overhead: every module writes 8–12 dataset attributes, pushes lifecycle stages, emits on bus (history + legacy + charge), and participates in token/rhythm sync.
- `site.js` entry itself is 121 KB (52.6 KB on 2026-10-25) (orchestrator + contracts + helpers) — acceptable for the richness, but the combination of entry + immediate dynamic imports creates measurable parse/execute cost before `interactive`.

Total runtime JS across the tree is ~1.85 MB (uncompressed); lazy loading helps, but the *width* of the immediate layer and serialization inside it are the dominant first-load costs.

No new framework or heavy client dependencies are involved. The site remains hand-authored static HTML + progressive enhancement.

## Scope (Smallest Honest Surfaces)

**Primary (Phase 1 — highest leverage, lowest risk):**
- `public/js/site.js`: parallelize the immediate mount loop(s); add lightweight batching + timing guards around the immediate layer.
- Minor comment/doc updates to the module contract header to document the new "parallel immediate" expectation.

**Secondary (Phase 2 — reclassification, still contained):**
- `public/js/kernel/site-settings.js`: identify cold subsystems that can safely move behind `VISIBLE` or `IDLE` (or be split into a lighter core + lazy features module) without losing settings persistence or page-level dataset application on first paint.
- A small number of ENHANCEMENT modules currently declared `IMMEDIATE` whose selectors are broad (canvas, image metaphysics, some semantic layers) — evaluate moving to `VISIBLE` where the visual payoff is not needed for initial reading posture.

**Cache / warm-return (Phase 2.5 — semantic performance, still progressive):**
- Classify settings, pins, checkpoints, dismissals, and visit-state as interaction cache with explicit ownership and reset paths.
- Decide whether selector-gate or route-manifest summaries should be precomputed at build time, derived once at boot, or left volatile.
- Ensure any warm-return improvement keeps a visible or inspectable explanation: root attributes, module timings, state inspector rows, console helpers, or `.spw` references.
- Treat cached meaning as a service flow: the page remembers enough to reduce friction, but not so much that a reader cannot understand or undo the remembered state.

**Later / supporting (Phase 3+):**
- Shared attention / region observer primitives (possible new small module under `runtime/` or augmentation of `attention-architecture.js` + `frame-metrics.js`).

2026-08-18 continuation: `observeIntersections()` in `runtime-helpers.js` is the shared IO lane. `contextual-ui` and `bare-spw-markup` moved to `VISIBLE`. `site.js` lazy-binds composition/gesture inspect APIs. Spatial-gravity and interaction-progression CSS are deferred. Scene-bed CSS moved onto play/rpg-wednesday/topics route bundles. Core CSS 1839→1777 KiB on this pass; immediate catalog 8→6. Flourish idle-load (`core-css-spend-cut`) later took core to 1623 KiB.
- Optional "module budget" or cost hint in the existing runtime policy / discovery surfaces (purely additive, using the already-rich instrumentation).

**Out of scope for the initial plan:**
- Large rewrites of individual heavy modules (those are separate craft-quality or per-route passes).
- New visual chrome or data attributes unless they fall out of existing token writers.
- Changes to CSS layer ordering (`css-cascade-stratification`) or the `ornament` contract.
- Anything that would require new npm dependencies.

When a reusable concept emerges (e.g., "load budget", "module cost class", "observer federation"), it will be modeled in `.spw` (likely an extension to `site-semantics.spw`, `narrative-instrumentation.spw`, or a lightweight new convention) and wired via the usual dispatch.

## Patch Sequence (Phased, Reviewable)

**Phase 1 — Parallel Immediate Mounts (smallest, highest-ROI patch)**
- Refactor `mountImmediateLayer` (and any identical patterns) to collect qualifying definitions then `await Promise.all(...)` (or small concurrent batches) while preserving any ordering invariants that actually exist.
- Add a single `performance.measure('spw:immediate-layer-parallel')` (or similar) so the existing instrumentation immediately shows the win.
- Keep the per-module `spw:module:*` marks/measures and logger events unchanged.
- Update the module contract comment in `site.js` to note the parallel expectation for independent immediate work.
- Validation: `node --check`, `git diff --check`, `npm run check:local`, smoke on home + a long content route with `?spw-runtime-timing=normal` and with `quiet`.

Implementation note: the per-layer mount loop is now concurrent, `site.js` keeps core immediate modules ordered first, and feature/enhancement immediate layers mount together with label-safe marks (`spw:immediate-layer:core:parallel`, `spw:immediate-layer:feature:parallel`, `spw:immediate-layer:enhancement:parallel`) plus `spw:immediate-non-core-layers` for the overlapped wave. Independent visible/idle prefetch hinting also runs concurrently after the immediate wave.

**Phase 2 — Immediate Layer Width Reduction (site-settings + selected enhancements)**
- Audit `kernel/site-settings.js` cold paths (storage for pins/cauldron/discovery/images that are not required for the first dataset application on `<html>`/`<body>`).
- Propose (and land) the smallest honest split or deferred mount for non-critical subsystems.
- Reclassify 3–6 broad ENHANCEMENT immediate modules to `VISIBLE` where the first meaningful paint does not depend on them.
- All changes remain behind the existing policy and selector gates; no behavior change for `eager` or debug postures.
- Use the already-landed `timings()` + Performance surfaces to quantify before/after on representative routes.

Implementation note: Phase 2a moved six selector-gated enhancement helpers from `IMMEDIATE` to `VISIBLE`: `gesture-anatomy`, `page-anatomy`, `ingredient-lab`, `image-discovery-rewards`, `local-memory-controls`, and `prompt-utils`. This keeps first-page readability, settings, shell disclosure, console/state surfaces, and core interaction state in the immediate wave while shifting helper, reward, prompt, and route-local lab work into near-viewport scheduling. `eager` and per-module timing overrides still provide the existing QA escape hatch.

2026-07-13 continuation: `settings-momentum` now mounts in the `idle-chrome` chunk because it has no initial synchronization responsibility; it only reacts to future canonical settings events. The same landing bounded the CacheStorage discovery probes awaited before `page-interactive` with one loader-owned concurrency pool (default four) while preserving catalog-order readiness records and resource hints. New `spw:runtime-resource-prefetch:visible|idle` measures make that prefetch span inspectable without adding another public runtime state family.

2026-07-26 continuation: the feature-gated diagnostic `console` moved from
`IMMEDIATE` to the existing `idle-chrome` chunk. It remains available on the
same routes and retains the eager/per-module timing override for QA, but no
longer competes with the first reading posture on the 135 routes that advertise
the console feature.

**Phase 3 — Observer & Listener Consolidation (if measurement justifies it)**
- Evaluate a thin shared "region/attention observer coordinator" (or lightweight extension to existing attention-architecture primitives).
- Goal: fewer observer instances and callback thunks while keeping the same `data-spw-*` and bus outputs.
- Only if Phase 1+2 data shows observer setup or scroll/resize handler cost as a measurable secondary contributor.

**Phase 4 — Measurement, Documentation, and .spw Bridge (if new contracts emerge)**
- Add any new load-posture or cost-class vocabulary to the existing runtime discovery surfaces (no new public API unless it is clearly reusable).
- If "module cost class" or "bootstrap budget" becomes a stable, inspectable concept used by editors/agents beyond one patch, add a thin `.spw` note (e.g., extension of `query-disposition.spw` or `narrative-instrumentation.spw`) and run `spw-plan-maintenance`.
- Update AGENTS.md "Key files" table if the canonical edit surface for runtime timing policy or module classification changes.
- Public editor note (optional): a short addition to `/design/runtime/` or the settings diagnostics surface showing the new parallel/immediate timing data.

## Validation (Strict — per AGENTS.md)

For every landed patch:
- `git diff --check`
- `node --check public/js/site.js` (and any edited kernel/runtime modules)
- `npm run check:local` (full, or at minimum the typecheck + runtime build + check-site + generated checks portions)
- Targeted `rg` for the changed mount loops, policy paths, and any new timing marks
- Browser smoke (multiple routes, multiple timing policies):
  - DevTools Performance recording shows reduced "immediate layer" duration and better parallel network/parse lanes.
  - Existing `?log=spw-runtime&log-level=debug`, `window.__SPW_SITE__.timings()`, `snapshotModules()`, and module audit surfaces continue to work and report accurate numbers.
  - No regression in layout shift counts (use the debug-gated layout-shift-audit when needed).
  - Settings, gestures, operators, cauldron, and collection behavior remain fully functional.
- No new console errors or unhandled promise rejections in the load path.
- Mobile + desktop viewports; reduced-motion and save-data postures.

If a patch introduces a new reusable semantic family or runtime state contract, the corresponding `.spw` surface must be updated in the same or immediately following increment.

## Success Criteria

- Measurable reduction in time to `spw:page-interactive` / first `spw:module-mounted` wave on representative routes (home, topics index, long editorial page, services) under `normal` and `quiet` policies.
- The number of truly synchronous/await-serialized immediate dynamic imports drops significantly.
- Heavy subsystems in site-settings are no longer unconditionally parsed/executed on every page load for reading visitors.
- Observer count and total listener attachments trend down (or at least do not grow) while behavior is preserved.
- All existing editor/inspect/debug surfaces (`timings()`, module spells, bus history, data attributes, query recipes) remain as powerful or more so.
- The change set stays small, reviewable, and fully documented in this plan + code comments.

## Relation to Existing Plans & Surfaces

- Extends `runtime-load-instrumentation` (the marks/measures we will use to prove the wins already exist).
- Complements `runtime-module-fluency` and `js-runtime-composability` (the same files and mental model).
- Contributes to the broader agent-optimization track (lighter, faster runtime = better editor + visitor experience + easier future instrumentation).
- May produce a small new concept ("load class", "immediate cost") that belongs in `.spw/conventions/site-semantics.spw` or `query-disposition.spw`.

**Deeper ontology connection (added during consideration of selector timing, chunking, musical whitelabeling, and Spw workbench metaphysics):**
- Performance work on staged selectors and module chunks is itself a semantic precipitate. See the new `.spw/reviews/runtime-audit/selector-timing-chunking-musical-ontology.spw` (referenced from runtime-audit index) for the full mapping:
  - JS selector evaluation is already chunked by MOUNT_WHEN/layer (immediate boot checks, IntersectionObserver visible/region, interaction once-gates, rIC idle). CSS `:has()` + data-spw-* field selectors run as the continuous "live resonant field."
  - The existing MODULE_DEFS + OPERATOR_DEFINITIONS + region harmony/tempo/density + cauldron lifecycle + attention-field math are already a "musical" data structure set (operators as voices/forces, cauldron as mixer, attention-field as hall acoustics, spells as motifs). These are highly portable for whitelabel creative/musical website runtimes.
  - The spw-workbench (runtime-foundation.spw, theory models of algebra/physics/calculus, precipitates/projections, resonance registers) provides the extensible metaphysics: new technologies (WebAudio, spatial, agentic loops, etc.) can be modeled as new operators, pragmatic phases, or register banks without breaking discoverability or the wonder doctrine (structural revelation over spectacle).
- Future phases should model "selector/chunk cost" inside the existing evaluates/updates/describes vocabulary and treat musical projection affordances as first-class rather than afterthoughts.

**HTML structure + attribute timing connection (added 2026-04):**
- See the new `.spw/reviews/html-css-structure-audit.spw`. The timing of data-spw-* attribute writes (immediate vs visible/observer vs idle) has direct consequences for layout, cascade, and CLS. Early JS writes in the immediate layer can affect positioning and visual state before route CSS fully settles. This audit provides concrete input for any HTML-first strengthening or CSS guard work that would improve the effectiveness of the parallel immediate mounts and reduced serial cost targeted by this plan.

## Status

### 2026-09 interaction and arrival pass

Public goal: a useful first view with responsive navigation, then richer behavior
as the visitor explores. Operation `align`; runtime semantics are stable, the
performance experiments are experimental. Source: interaction-paint-cost cache,
candidate E and its separately gated subtree successor.

- Guard annotation writes in `semantic/sigil-annotation.js`, preserving empty
  strings, authored overrides, accessibility labels and defaults.
- Measure added-node refreshes; extend the existing observer's ownership contract
  only if bounded refreshes preserve matching hosts, descendants, late prerequisites,
  removal, explicit refresh and cleanup. Keep default behavior for other consumers.
- Report browser interactive, runtime-ready and bounded post-visible observation
  separately in the existing headless harness. Record pending work honestly.
- Inspect default home/about/settings boot, errors, first menu open, paced focus,
  settings restoration and pocket arrival. Repair observed failures in their owner.
- Compare source behavior and paired browser work before claiming improvement;
  retain raw receipts under `/tmp/spw-ipc-e`. Run local checks and pocket visuals.
- No new framework, animation, attribute family, speculative folder split or blanket
  removal of material effects. Marketing claims require production measurements.
- Landed 2026-09-12: `PAGE_STATES.INTERACTIVE` and `spw:page-interactive` fire
  after CORE + shell bindings, before the non-core catalog and operator wave.
  `spw:boot-to-interactive` is a distinct measure from `spw:boot-to-ready`.
  First-view chips keep `--handle-arrival-opacity` at the handle default;
  boot no longer washes them to 0.68. Annotation idempotence and bounded
  added-root refresh stay in `semantic/`; harness windows stay distinct.

- [x] Plan written and placed under `.agents/plans/runtime-bootstrap-performance/`
- [x] Phase 0 cross-references added (listed in `.agents/plans/README.md` under high-signal runtime items; pointer added to `agent-optimization/PLAN.md`; discoverable via existing `@plans` / `@agent_optimization` dispatch in `.spw`)
- [x] Light `spw-plan-maintenance` sweep recorded (indexes + agent-optimization cross-link landed; no new durable semantic family yet so no immediate `.spw` dispatch change required)
- [x] Phase 1 patch (parallel immediate mounts) implemented; source/runtime validation passed, with `check:local` still reporting the refreshed generated core CSS bundle until that output is staged
- [x] Phase 2a patch (selected module reclassification) implemented
- [x] Phase 2b patch: `kernel/site-settings.js` is now a 15-line re-export shell over `site-settings-profiles.js` + `site-settings-engine.js` (CORE, immediate). `site-settings-ui.js` (1452 lines: forms, readouts, recipes) loads only when `apply()` finds a settings scope/form on the page, the settings-page catalog module mounts, or a console caller touches a bind/init/recipe method — confirmed 2026-09-03, no code change needed, this plan's checklist was stale
- [x] Phase 2a follow-up landed: event-only settings momentum deferred; eligible cache probes stay bounded and ordered, while pocket/coarse readers record deferred resources without paying catalog-wide CacheStorage probes or speculative hints before interactive (2026-09-11 phone baseline: 139 scripts / 2353 KiB transferred, 10.4s immediate, of which ~5.6s followed the mounted immediate waves)
- [x] Phase 2a follow-up: feature-gated console diagnostics deferred to `idle-chrome`
- [x] Static before/after census captured (37→36 immediate; 23→22 immediate enhancements) and build evidence recorded in the existing BRP audit; representative route timing remains a follow-up once the browser harness settle/target lifecycle is hardened
- [x] Phase 3, the scroll path's forced passes and repeat writers. Each receipt is in its commit's `*[verify]` line; method and ablations in `.spw/audits/runtime-recalc-cost-2026-09.spw`.
  - Landed 110d85e5 (09-17): `kernel/measured-frame.js` runs every geometry lane in one task after the frame's style pass, read phase then write phase; `kernel/viewport.js` caches the viewport box. `/about/` pocket, script-forced passes median 18.5 → 10.5.
  - Landed c9e927fd (09-20): the section handle, shell scroll band, logo charge, spatial gravity and home section index read in the lane and write after it. Scroll window: forced passes 16 → 10, rAF callbacks 4520 → 236ms.
  - Landed 813c9cd2 (09-28): the link trail, shell nav tokenizing, living terms' `aria-haspopup` and the bus charge write only what moved; their same-value records went to 0. With 756a2a66 the same day, the creator's call: a touch lights kin through inspection, so a scroll touch lights no crossref.
  - Landed b9eddb21 (09-28): `runtime/regions/composition-box-model.js` reads every box before it writes, and `runtime/page/frame-metrics.js` stops scheduling itself. `/topics/software/` gestures finish in 35.5s instead of 46.0s; the long-task count holds, because a full pass still costs ~300ms. Ablation ruled out the 92 root `:has()` selectors, the hero-split rules and the pulse modules as the scroll lever (`scroll_long_tasks_2026_09_28`).
  - Landed 68e3f380 (10-07): the section handle, utility row, posture pill and current-section hash links compare before they write; same-value records 680/504 → 10/10.
  - Probe gotcha: the dev server live-reloads on any file change, so another session's edit reloads a run. Set `window.__SPW_DEV_RELOAD__ = true` in the init script and discard runs with more than one load.
- [x] Observer census, 2026-11-06 (unchanged from 2026-11-05): 31 `new MutationObserver` (27 on 2026-09-03), 13 `new IntersectionObserver`, 10 `new ResizeObserver`, 13 `addEventListener('scroll'` sites in `public/js/`; three modules share `observeIntersections()` (`kernel/browser-primitives.js`). Each observer watches a different host or attribute, so merging waits for a profile that shows observer cost; federation is co-owned with [runtime-plane-consolidation](../runtime-plane-consolidation/PLAN.md) Phase 3.
- [ ] .spw bridge added only if a stable new reusable contract emerges
- [ ] `spw-plan-maintenance` run after significant landings (per its skill contract)

## Next slices (2026-11-06)

One session and one commit each, in the order `.spw/audits/runtime-recalc-cost-2026-09.spw` `^"next"` supports. Section-handle and utility-row churn, listed here until 2026-11-05, landed in 68e3f380 and is retired. B1 landed in `ab684d0d`. The open slice is B3.

- **B1 — operator-geometry flip.** *Landed `ab684d0d`.* Touches `annotateLink`'s `shellReader` branch and `applyNavigationSpellRecord` in `public/js/runtime/navigation/navigation-spells.js`, plus a reader-layer case in `scripts/tests/change-only-writes.test.mjs`. The branch skips operator geometry instead of writing it and deleting it. `applyInteractionSemanticsToLink` (`public/js/semantic/link-copy.js`) also calls `applyOperatorGeometryToElement` when handed an operator, so both paths need the skip. The other six roles `applyOperatorGeometry` writes (left and right role, flow, brace bias, overload, charge role) stay. Gate: the new test fails on HEAD and passes after; the scroll receipt shows no `data-spw-operator-geometry` records on header links.
- **B2 — the hash-link expression pair.** A code reading, so the B1 receipt decides. `syncSectionLocomotionExpression` (same file) writes `data-spw-nav-expression` on the current section's hash links as `token label`, and a re-annotation writes `record.expression` back through `setLinkDataset` and `applyInteractionSemanticsToLink`. If the receipt counts records on hash links, give the attribute one writer. If not, retire B2 with the count.
- **B3 — unread context weights.** `applyModuleSemantics` in `public/js/interface/contextual-ui.js` writes `--spw-perspective-weight`, `--spw-potential-weight`, `--spw-salience-weight`, `--spw-dimension-count` and three `--spw-context-*` counts on every module host. This is the context-weight writer behind the ~800 panel writes the 09-28 receipt saw when its `VISIBLE` mount landed mid-scroll. On 2026-11-06 no `var()` in `public/css` or `public/js` reads six of them; the seventh is read only by its own self-reference on `html` (`systems/interaction-progression.css:80`). Stop writing them. The unread defaults in `components/foundation.css` can leave in a CSS commit of their own, since that commit rebuilds the core bundle. Gate: the `rg` reader check in `wip.spw` (2026-11-06 12:14) still finds only that self-reference, and the receipt shows the panel writes gone. Nothing should change on screen, because nothing reads them.
- **B4 — the idle pulse.** At rest a prime beat costs two full passes. `writeBeat` in `public/js/runtime/physics/pulse-beat-tuner.js` sets `data-spw-beat-prime`, and `pulseFreshness` sets `data-spw-freshness-pulse` on `html` and clears it after the pulse duration. This is a sensation call, held as `index.spw` `#>wonder_runtime_bootstrap_performance_idle_pulse`. It ends at a proposal and a browser demo for the creator.
- **Proposal — the scroll receipt as a sensor.** Every gate above is the same hand-run probe: a CDP touch scroll with a document MutationObserver counting records. `audit:root-writes` (`scripts/root-write-census.mjs`) already hooks four write doors on `html` and `body` and names the module on each stack, and [engagement-clusters](../engagement-clusters/PLAN.md) E1 proposes a `--hosts` mode for arrival. Adding a `--gesture scroll` mode to that census would let these gates run as one command. It could print one line per writer as a Spw action: `!navigation-spells[data-spw-operator-geometry]{write 112 · delete 112}` reads as a flip at a glance. Following the approved output rule, a clean run prints headlines only, and a writer that repeats prints in full with its stack. The verdict comes last.

## Proposed Commits (Interleaved · Lane A)

Coordinated in [ecosystem-architecture](../ecosystem-architecture/PLAN.md#interleaved-implementation-matrix-2026-12---2027-q1). Pairs runtime write elimination with reproducible scroll/arrival sensors; disjoint from Lanes B–D.

| ID | Wave | Proposed subject | Touch & gate | Verify |
|---|---|---|---|---|
| **RBP1** | W1 | `=[perf] Drop six unread --spw-context-* host writes in contextual-ui.js` | `public/js/interface/contextual-ui.js`, `scripts/tests/change-only-writes.test.mjs` (B3: eliminates ~800 first-mount style writes when `VISIBLE` mounts fire mid-scroll; zero visual delta). Gate: none (`rg` reader check confirms zero CSS consumers). | `npm run test:modules && npm run check:runtime` |
| **RBP2** | W1 | `+[sense] Add --gesture scroll mode to root-write-census.mjs emitting Spw action lines` | `scripts/root-write-census.mjs` (automates CDP touch-scroll `MutationObserver` receipt as `!module[attr]{write N · delete M}`, printing headlines when clean). Gate: none. | `npm run audit:root-writes` |
| **RBP3** | W2 | `=[perf] Remove load-time .header-sigil spool rotation from module-effects.js` | `public/js/runtime/arrival/module-effects.js` (K4a: removes `NOTCH_DEG = 15` boot churn contributing to late topline settle). Gate: 390px + 1280px arrival check. | `npm run test:modules && npm run audit:root-writes` |
| **RBP4** | W2 | `=[perf] Give current-section hash-link data-spw-nav-expression a single writer` | `public/js/runtime/navigation/navigation-spells.js`, `public/js/semantic/link-copy.js`, `scripts/tests/change-only-writes.test.mjs` (B2, guided by **RBP2** scroll receipt). Gate: none. | `node --test scripts/tests/change-only-writes.test.mjs` |
| **RBP5** | W3 | `~[perf] Narrow html-rooted idle pulse consumers in interaction-progression.css` | `public/js/runtime/physics/pulse-beat-tuner.js`, `public/css/systems/interaction-progression.css` (B4: avoids two full ~300ms document style recalcs per idle prime beat). Gate: `wonder_runtime_bootstrap_performance_idle_pulse` browser demo. | `npm run check:css && npm run test:modules` |

## Follow-Up & Future Increments

- If the wins are large, consider a lightweight "runtime posture" preset in the settings surface (reader vs. resonant vs. lab) that bakes in good default timing policies.
- Deploy-time JS graph bundling and parse-time `modulepreload` live in `deploy-module-graph/PLAN.md`. Do not grow this plan with rolldown/chunk work.
- Long-term: a tiny build-time or catalog-time report of per-route "immediate module cost" (derived from the manifest + static analysis of defs) could live in the design catalog or a private editor surface — only if it proves low-maintenance.
- Long-term: a cache posture report could distinguish cold boot, warm return, restored posture, restored checkpoint, and debug/audit posture without requiring analytics or network services.
- Any canvas/SVG/image work that remains immediate for visual reasons can be further optimized inside those modules (e.g., rAF batching, off-main-thread where safe) as separate craft passes.

This plan stays faithful to the site's values: hand-authored, inspectable, progressive, semantically rich, and measured with the tools the runtime already provides.

---

**Created:** 2026-04 (following direct "review script performance" → "plan improvements" request)
**Tracking:** `.agents/plans/runtime-bootstrap-performance/PLAN.md`
**Primary edit surfaces:** `public/js/site.js`, `public/js/kernel/site-settings.js`, selected `public/js/runtime/*` and `public/js/interface/*` modules under existing gates.
