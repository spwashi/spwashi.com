# Plan: spw-inquiry-loop

**Status 2026-12-22.** The site's workbench mount remains `bcf0da18b840` (`rule_trace_when_kept`, `spw.pivots/1`, `spw.quantity-sheet/1`). **Landed 2026-12-22:** `.spw/caches/index.spw` was reclustered (`26c13200b`, `399L → 122L`) into six balanced domain sub-indexes under `.spw/caches/clusters/` covering all `213` caches (`0` unindexed) alongside six parse-verified December scholarly caches (`827229c89`, `26c13200b`; `npm run spw:integrity`: `566` surfaces, `9,380/9,380` path refs resolve; `npm run sense -- spw`: `0` parse warnings), including [workbench-memory-topography](../../../.spw/caches/workbench-memory-topography-2026-12.spw) challenging flat register memory and proposing four-tier memory (`$arena`, `$manifold`, `@sheaf`, `%neighborhood`) plus topographical consumer probes. Earlier 2026-11-26 `ecology:language` baseline: `773` site `.spw` files (`187` claims, `153` probes, `139` hypotheses, ratio `1.10`), `1,196` HTML routes carrying `5,356` `data-spw-semantic-expression` handles, `253` `.operator-chip` elements, `145` unknown `data-spw-operator="state"` attributes (queued in Leg 4), and `week_2026_11_26` upstream asks ([stage-and-physics](../../../.spw/reviews/upstream-workbench-recommendations/stage-and-physics.spw), [gestures](../../../.spw/reviews/upstream-workbench-recommendations/gestures.spw), [hub](../../../.spw/reviews/upstream-workbench-recommendations.spw)). Next interleaved commits (Lane D, W1–W4): **IL1** (answer settled wonders) and **IL2** (prefix sigils in `expression-query.js`), followed by **IL3–IL7** (topographical probes, Spw contour lines, LGG template detector, and tiered-memory upstream asks). Two questions wait on the creator in the [roadmap](../../../.spw/language/v04/roadmap.spw): whether an answered wonder is a confirmed claim, and fixity's two meanings.

**Related:** [spw-metaphysical-language](../spw-metaphysical-language/PLAN.md) (its passes run this loop) · [ecosystem-architecture](../ecosystem-architecture/PLAN.md) · [workbench-memory-topography](../../../.spw/caches/workbench-memory-topography-2026-12.spw) · [capability asks](../../../.spw/reviews/upstream-workbench-recommendations/capabilities.spw) · [operator-semantics-refinement](../archive/operator-semantics-refinement/PLAN.md) · [spw-document-room](../archive/spw-document-room/PLAN.md).

Close the loop a question runs on this site: probe, then a Spw update, then a refactor, then a test. A wonder carries a guess and a probe, the probe runs, the answer lands beside its receipt, and every plan that cites what moved can see that it moved. The capabilities the loop leans on are a ledger with contract names (`capabilities.spw`). Until 2026-10-27 this plan was `spw-language-v04`; its pillars are history below.

A claim's machine, read from lore.land's PLAN.B on 2026-11-08 ([lore-land-plans.spw](../ecosystem-architecture/lore-land-plans.spw)): untested, then active, then confirmed or refuted. The first signal makes it active. It confirms when the evidence clears its threshold and the error count is zero, and it refutes when the errors clear theirs. Confirmed and refuted stay until a separate re-evaluation. Evidence is what moves the status. A diagnostic watches, and the behavior it watches stays as it was. This site's wonder contour adds extended states beside lore.land's machine: `open`, `expected` (when a pre-reveal `~#expect` hypothesis is authored before inspection, matching `spw.quest`), `probed`, `answered`, `retired`, and `kept_open` (`never_closes`, matching `factshift.center`'s refusal to fold `?` bodies and `lore.land`'s enduring mysteries) (`.spw/caches/theory-map-2026-10.spw`, `^"lifecycle"`, plus math `%` objective/subjective measures in `.spw/slices/math-practice-labs/index.spw` and `topics/math/number-theory/`). The bend, one witnessed act or a quorum, is `wonder_lore_plans_witness`. The clock-tense wonder's answer on 2026-11-08 is one witnessed commit. Whether an answered wonder is a confirmed claim stays the creator's question. The queue stays answers, then the prefix, then the contour.

## Public Goal

A question asked anywhere in the site's `.spw` can be probed, answered and seen to have moved by every plan that leans on it, with a receipt a reader can open. The parser that reads Spw in the browser stays here too (Phase 4).

## Slices

Landed 2026-10-27:
- `npm run wonder -- --run` runs the read-only probes and keeps receipts in the claim protocol's terms; `--contour` reads open, probed, answered or retired (7fbc668f).
- Nested wonders harvest as their own questions with the parent named; the brace walk skips quoted text, which restored a probe the old walk had cut. The editor still folds a child's first probe into the parent's hint; that is an ask in `capabilities.spw` (90707ea4).
- `npm run plans:twinkle` lights a reference whose target moved after the citing plan last looked; first reading 52 plans, 146 shared concepts, 26 bright, 81 dim (9c9068ec).

Next, one commit each:
1. **Answer what has settled.** Read `npm run -s wonder -- --contour` ("moved"), and write `~#answer(date)` only where the block can cite a creator decision or a commit. Touches the wonders' own files. Waits on nothing. Verified by the contour's answered count rising with each answer naming its source.
2. **Prefix sigils in the query reader** (patch 2 of `.spw/caches/spw-as-handle-2026-09.spw`). Seven route expressions lead with an operator; `parseExpressionQuery('?topics{kin}<learn>')` reads subject `""`, and `readExpressionSlots` keeps `?topics` as the word. Both read the prefix as its own slot and the word without it. Touches `public/js/semantic/expression-query.js` and `scripts/tests/expression-query.test.mjs`, with the seven manifest lines as fixtures. Waits on nothing; the trailing half waits on `#>wonder_spw_inquiry_loop_trailing_probe`. spw-metaphysical-language's variety slice 1 takes its prefix half from here.
3. **Contour lines as Spw (a proposal).** `--contour` prints each wonder as one line whose slots are its state: `?brace_semantics_curly_name[probed]{definition, direction, behavior}<2026-10-27>`, the `$%` set in the body, the lifecycle in the mode, the last receipt's date as projection. An answer then visibly turns one slot (`[probed]` to `[answered]`), so reading the sensor teaches the slot grammar. Touches `scripts/wonder.mjs`. Verified by `node --test scripts/tests/wonder-lifecycle.test.mjs` and each line parsing in `spw-workbench-reader.js`. This is cluster F in [update-clusters-2026-11.spw](../semantic-copy-depth/update-clusters-2026-11.spw): when it lands, `#>wonder_update_clusters_gesture_cohesion` should print as one of those lines. If that line does not parse, the prose contour stays. That bend is the elasticity. It stays third in this queue. The join law for cluster E is `#>wonder_update_clusters_join_law`. The longer math questions stay in [dot-join](../../../.spw/language/dot-join.spw), [linguistic-affordances](../../../.spw/caches/linguistic-affordances-2026-11.spw), and [theory-map](../../../.spw/caches/theory-map-2026-10.spw). The measure kinds are [measurement-contract](../../../.spw/conventions/measurement-contract.spw): an objective instrument, a subjective read, and a hybrid only when both are named.
4. **`help --json` upstream.** `#>wonder_plan_help_json`; on 2026-11-06 `npm run spw -- --help --json` still prints the text manual.

## Proposed Commits (Interleaved · Lane D)

Coordinated in [ecosystem-architecture](../ecosystem-architecture/PLAN.md#interleaved-implementation-matrix-2026-12---2027-q1). Grounded in Slices 1–4 above and [workbench-memory-topography](../../../.spw/caches/workbench-memory-topography-2026-12.spw); disjoint from Lanes A–C.

| ID | Wave | Proposed subject | Touch & gate | Verify |
|---|---|---|---|---|
| **IL1** | W1 | `~[wonder] Answer settled wonders with commit or decision citations` | Settled `index.spw` / cache wonder blocks (`~#answer(2026-12-22)`). Gate: none. | `npm run -s wonder -- --contour && npm run spw:integrity` |
| **IL2** | W1 | `=[spw] Parse prefix sigils as a first-class slot in expression-query.js` | `public/js/semantic/expression-query.js`, `scripts/tests/expression-query.test.mjs` (7 prefix-led route expressions; unblocks Lane C `?q=` parity). Gate: none. | `node --test scripts/tests/expression-query.test.mjs` |
| **IL3** | W2 | `+[sense] Add topographical probe script for operator density and coupling hubs` | `scripts/spw-topo.mjs` (proposed) + `scripts/sense.mjs` subcommand (`topo` elevation contours across `.spw/` and `workers/`). Gate: none. | `npm run sense -- spw && npm run spw:integrity` |
| **IL4** | W2 | `+[sense] Add anchor wake blast-radius probe before mutating cited handles` | `scripts/spw-wake.mjs` (proposed) tracing incoming citations, worker mirrors, and test contracts for `<path#anchor>`. Gate: none. | `npm run spw:integrity` |
| **IL5** | W3 | `^[spw] Emit parseable Spw contour lines from scripts/wonder.mjs` | `scripts/wonder.mjs`, `scripts/tests/wonder-lifecycle.test.mjs` (Slice 3 / Cluster F; stays prose fallback if any line fails reader parse). Gate: none. | `node --test scripts/tests/wonder-lifecycle.test.mjs` |
| **IL6** | W3 | `+[sense] Add anti-unification LGG template detector across .spw/caches/clusters` | `scripts/spw-lgg.mjs` (proposed) + `scripts/lib/` helper factoring repeated cache frames and flagging flat-prose drift (`t2_lgg_factor`). Gate: none. | `npm run sense -- spw && npm run spw:integrity` |
| **IL7** | W4 | `^[workbench] File tiered memory ($arena, $manifold, @sheaf) and strict proseFallback asks` | `.spw/reviews/upstream-workbench-recommendations.spw`, `.spw/reviews/upstream-workbench-recommendations/capabilities.spw` (distills `c1`–`c4` from `workbench-memory-topography-2026-12.spw` + `help --json`). Gate: none. | `npm run spw:integrity && npm run sense -- spw` |

## Scope

- In scope: `.agents/plans/spw-inquiry-loop/`, `scripts/wonder.mjs`, `scripts/plan-twinkle.mjs`, `capabilities.spw`, the roadmap and its reevaluation under `.spw/language/v04/`, the expression-query prefix slice, and the in-site parser (Phase 4). The pillar files are history and change only to keep their citations resolving.
- Out of scope: landing full v0.4 parser/runtime in the workbench (upstream); breaking existing `.spw` files; npm dependency changes.

## History: v0.4

- **Landed, now history.** Twelve pillar files under `.spw/language/v04/pillars/`, dispatched from `.spw/language/v04/index.spw`, and the atlas section `#language-evolution-v04` (Phase 1, by 2026-09-27); `npm run ecology:language` counts their claims and probes. Superseded 2026-10-27 (785f2dc1): typed references and the operation and fixity headers are confirmed; claims, precipitates and editor lenses stay active and partial; the rest point at what holds their intent now (roadmap `^"reevaluation_2026_10_27"`). The pillar files change only to keep their citations resolving.
- **Retired 2026-10-27.** Phase 2 (an upstream `feature/spw-language-v04` branch, `docs/specs/spw/v04/`, a pinned v0.4 workbench) and the submodule procedure written for it: upstream versions capabilities instead, and the mount moves by the consumer pin below.
- **Realized by other means.** Phase 3: `npm run spw:integrity` parses every authored expression, the expression manifest precipitates the parse into the runtime, and `ecology:language` is the probe. Claim probes are not in `npm run check:local`.

## Validation

- `git diff --check`
- `node --test scripts/tests/wonder-lifecycle.test.mjs` and `npm run -s wonder -- --contour`
- `rg -n 'id="language-evolution-v04"' topics/software/spw/index.html` (inbound links still land)
- `.spw/language/v04/index.spw` dispatch resolves every pillar path

## Phase 4 — Interpreter in the site (landed under v0.3.0)

No plan owned the parser's arrival in the site, so this plan does, as the workbench-consumer path of `.spw/language/feature-utilization.spw#dual_path`. What exists:

- `public/js/semantic/spw-workbench-parser.js`: generated from spw-workbench v0.3.0 at `f2e5b61b9e3d` by `npm run build:spw-parser`; never hand-edited. Retired 2026-10-25 ([ecosystem-architecture](../ecosystem-architecture/PLAN.md) S3): `public/js/semantic/spw-workbench-reader.js`, from the same build, gives the same `parse` on all 993 tracked `.spw` files and the same `parseExpression` on all 974 route expressions, so every browser reader of Spw imports it, and spw.quest carries it as `/parser.js`.
- `public/js/semantic/spw-runtime-parser.js`: the on-demand entry (`parse()`, not `parseExpression()`). Boot never imports it; console, the literal-parser tool at `/tools/spw-parser/`, and join specimens load it.
- `scripts/build-expression-manifest.mjs` to `public/js/generated/spw-expressions.js`: the kinship parse of every `data-spw-semantic-expression` happens at build time (subject, mode, parts, projection, scope, charge) so the page works with no parser loaded. The `rank` dimension was measured and dropped; the script's header still says 441 expressions where the manifest now holds 986. The `.spw` handle seeds it also emitted (195 KB, read by nothing since d779d339) left the build on 2026-10-25 ([ecosystem-architecture](../ecosystem-architecture/PLAN.md) S1); routes are its only input, so a `.spw` edit no longer moves its stamp.
- `public/js/semantic/expression-query.js` reads brace slots for search and the cauldron; `.spw/caches/spw-as-handle-2026-09.spw` (2026-09-27) is the prime for one grammar across search, cauldron, satchel, and texture.website, with a typed example. Its patch 2 is Slice 2 above; it lands as web-experiment patches, never bundled with a pillar change.

Invariants: build-time parse first, runtime parse on demand, the page complete without either; the site consumes the pinned grammar and forks nothing. A grammar bump is a workbench pin plus `build:spw-parser` plus `manifest:expressions` in one commit, verified by `spw:integrity`, `ecology:language`, and `check:local`.

## Parser scenes — 2026-11-17

The operator leaves under `topics/software/spw/operators/` already open a worked example in `/tools/spw-parser/#literal-parser`. The tool page, `tools/spw-parser/index.html`, still opens as token inspection. One preset row on that page: a character beat, a site card, and a system transition, each a link that fills `spw_source` the way those leaves do. The grammar stays the pinned one. Check: `npm run spw:integrity`.

## Workbench consumer pin

Operation `align`: the mount moves to an upstream revision, the browser parser and expression manifest are rebuilt from that same revision in the same commit, and the move claims nothing about the language version. Pins so far: `3eaab6377672` to `229aedcf` (2026-09-30), seven moves on 2026-10-12 and 2026-10-13 recorded in `wip.spw` (to `0eb1d1c0`, 6687ca4c), `850077a` (1bbd754f, 2026-10-27), `27fa1e3d` (2026-11-06, `3f53adf2` slot reader), and the current `bcf0da18b840` (`rule_trace_when_kept` trace-skip, `spw.pivots/1`, `spw.quantity-sheet/1`, `readNumberForm`, `1,322` `.spw` files with `1,311` clean and `1,018` HTML expressions). Pre-push extracts workbench sources and citation targets at the site commit's exact gitlink; no packages are installed.

Validation: `build:spw-parser`, `manifest:expressions`, `spw:integrity`, `ecology:language`, and `check:local`.
