# Plan: ecosystem-architecture

## Public direction · 2026-12-18

Align Home, Now, the Workbench project, Spw atlas and the Quest and Factshift domain pages with reader 2026.12.17, the 54-file guide and the compact canvas navigation. Preserve the December 13 close and earlier measured parser findings. The open question is how membership, force and navigation support reading a nested expression across the three surfaces.

**Status 2026-12-22.** **Landed December 2026:** shared radial symmetry seed geometry across `mutex.buzz` and `texture.website` (`a68435887`), `texture.website` typography/mode-tempo/social-framing/UI jazz pool (`599312c57`), distinct living-material slice cuts (`6159750e2`), `mutex.buzz` algopunk lock register and Midjourney V8.2 seed forge (`4cd3763a8`), Home masthead SVG mark + fresh scans + live route links (`eae0be8a1`), `-28.5 KiB` core CSS cut + `@layer handles` runtime styles + `.folio-tile` containment (`59eb0ec42`), `-650L` semantic hub trim across Home, Topics, and About + `spw-quest` specimen re-carry deployed live (`89154751f`), `factshift.center` cockpit/menus/`%cluster`/9-operad carry deployed live (`2212882ad`), and `.spw/caches/index.spw` reclustering (`399L → 122L` across 6 domain sub-indexes) + six 2027 scholarly caches (`827229c89`, `26c13200b`). Earlier 2026-11-11..27 landings stand (`1a900096`, `dbdb3364`, `6a1ddad3`, `58ede179`, `build:peer-kit` S4c gesture/slot-scrub kernel, `workers/lib/hold.js` S3, `check:workers` S2, network-first SW S6). This plan now hosts the **Interleaved Implementation Matrix (2026-12 -> 2027 Q1)** across four disjoint ownership lanes (`A` CSS/capture, `B` routes/editorial/history, `C` workers/`factshift.center`, `D` `.spw`/multimodal), pairing expansion commits with cut/hygiene commits across Waves `W1`–`W4`. Next ungated Wave 1 starters span all four lanes (`CSS1`/`G2.2`, `LV1`/`LV2`, `FS1`/`WK1`/`TW1`/`SQ1`, `IL1`/`IL2`/`MJ1`/`MJ2`); S4a (`spw-highlight` as **SQ3**), S5 (cascade), and S7 (arrival lever) keep their existing creator gates.

**Related:** [core-css-spend-cut](../core-css-spend-cut/PLAN.md) · [germ-factory-development](../germ-factory-development/PLAN.md) · [landing-visual-hierarchy](../landing-visual-hierarchy/PLAN.md) · [history-reflow](../history-reflow/PLAN.md) · [factshift-center](../factshift-center/PLAN.md) · [spw-quest](../spw-quest/PLAN.md) · [texture-website](../texture-website/PLAN.md) · [workers-wonder-kit](../workers-wonder-kit/PLAN.md) · [spw-inquiry-loop](../spw-inquiry-loop/PLAN.md) · [midjourney-design-concepts](../midjourney-design-concepts/PLAN.md) · [css-cascade-stratification](../css-cascade-stratification/PLAN.md) · [css-architecture-readability](../css-architecture-readability/PLAN.md) · [runtime-plane-consolidation](../runtime-plane-consolidation/PLAN.md) · [site-starter-component-kit](../site-starter-component-kit/PLAN.md)

## Value

The public CSS and JS pay three ways beyond the page that loads them. Each slice below moves at least one of them.

- **Peers.** Ten worker units in `workers/` (`npm run check:workers`, 2026-11-17): attention-productions, autonomous-feedback, factshift-center, mutex-buzz, site-hub-next, smut-today, spw-quest, tealstripesvibes, texture-website, wap-mom. `npm run build:peer-kit` carries the site's tokens, faces, sigil colors and one script. spw.quest takes all of it; attention-productions, mutex-buzz and tealstripesvibes take the script since `1942a277`; autonomous-feedback and site-hub-next share `workers/lib/shell.js` but not the kit. The next peer site costs what the peer kit cannot carry. lore.land, its own repo, takes nothing from it yet ([lore-land-support.spw](lore-land-support.spw)).
- **Adoption.** spw.quest is Spw's front door. Its first reward is a line read on the worker. The specimens, joins, query and comparison stay on spwashi.com, and agents reach the quest through `/init` and `/llms.txt`.
- **Asset.** A forkable, measured codebase is teaching material and the strongest proof of the practice the site offers. It loses that value when an owner plan disagrees with the tree, and when one concept has five tables.
- **Risk.** The cascade the site ships is not the one its source declares, and two budgets sit at their edge.

## From lore.land's plans (2026-11-08)

[lore-land-support.spw](lore-land-support.spw) is the survey of copies. What came back is [lore-land-plans.spw](lore-land-plans.spw): five theories read from lore.land's PLAN.A through PLAN.E on 2026-11-08, each with one local grain and one wonder. On 2026-11-10 that file's `#value` gives each owner a competency someone can carry and practice with other people, a market sentence, and the lore.land stone still marked next (PLAN.F f3, f4, f5, f6, f7, f8, f11; PLAN.E L09 through L18). Citation in that grain belongs to library and information sciences. Support writes this site. lore.land stays in its own repo. The next slice here stays S4a. A line in that reading is this site's behavior when it cites a file here. PLAN.C's synthesis and PLAN.D's Firefox track sit outside the reading.

## Lite interpreters, textures and sponsored themes (2026-11-09)

[ecosystem-productization](../../../.spw/caches/ecosystem-productization-2026-11.spw) reads the workbench, lore.land and texture.website together. The workbench has each piece of a lite interpreter (lite at 2,921 bytes, eight dialects, a profile registry, dated releases with a 5 KiB lite budget) but no kit that composes one, and its four consumers take four builds; factshift's reader names a cut that exists in no release folder. The asks, for the workbench's intake: one release every consumer takes, a lite profile kit, the sockets in the journal's order, ranges with units, holes, a compact address codec, siblings by juxtaposition and streams in the slot reader. Also there: lore.land's trope ecology drawn as a field, a residency's texture read from its index, an ephemeral registry of sponsored themes that close on the site's own dates, events as dated tuning lines with saveable snippets, and partial compilation of a line's numbers to CSS, a shader's uniforms or a small force tensor.

## Measured 2026-10-25

Rows the landed slices settled are under Landed. The flip count was re-read on 2026-11-06.

| Fact | Number | Where |
|---|---|---|
| CSS source | 188 files, 3.17 MB, 86,991 lines | `public/css/` without `bundles/` |
| Core bundle | 1,761,812 B; 1721 of 1741 KiB budget; 196 KiB gzip | `css:payload` |
| Layer order | declared on line 1 of `public/css/style-core.css`; the bundler strips it (the `^@layer` replace in `scripts/ts/css-bundle.mts`) | 348 route rules in 17 bundles flip under the declared order on 2026-11-06 (home 70, about 45, play 25); 363 on 10-25 |
| Route budget | `routes/website.css` 143,360 B = 140 KiB | `scripts/ts/css-manifest.mts` |
| Attribute selectors | 944 distinct `data-spw-*` names in CSS, 281 used once | `public/css/` |
| JS | 331 files, 4.69 MB; catalog 146 defs | `public/js/` |
| Half-wired input | `ctx.routeFamily` is built in `public/js/site.js` (the `routeFamily: parseFeatureList` line) and no module reads it; `gesture-contract.js` and `sample-dock.js` read `body.dataset.spwRouteFamily` themselves | the arrival lever |
| Custom elements | 0 at runtime (the one `customElements.define` hit is factshift-center's vendored bundle); the `<spw-*>` tags are build-time | `scripts/template.mjs` |

## Landed

- **S0** (a4fdfd93): owner plans carry today's measure beside their dated figures, and name where the layer order is declared and which file is the one expression reader.
- **S1** (309192b5): `SPW_PROJECTION_SEEDS` and `getProjectionSeeds` left the build; `spw-expressions.js` went from 63.3 to 30.7 KB gzip.
- **S2** (49cb094e): the parallel operator tables read their names from `operator-detection.js`; the boonhonk mixer's five charge rows stay (operator-resonance-alignment, *One table*).
- **S3** (e434d536): one reader bundle serves the site and the quest; the 75.8 KB parser bundle is gone. Pinning the dated `reader.min.js` stays note-shell PR 2.
- **S6** (b41b9517): the three byte-identical services bundles are one, `services-surface`, with three aliases in `ROUTE_SURFACE_ALIASES`.
- **G** (b13f685b, live 2026-11-05): `/specimens` on spw.quest, a slot search over the shelf, and ground then edge for two lines.

## What travels

A peer may take these from `public/` through the peer kit, and nothing else:

- **Bedrock tokens:** `public/css/tokens/core.css`, the `:root` values and the dark restatement, each with what it refers to. Taken today.
- **Faces:** `public/css/tokens/fonts.css` and `public/fonts/`. Taken today.
- **The operator table:** `public/js/kernel/operator-detection.js`. Taken today for colors.
- **The Spw instrument (proposed, S4):** the reader bundle, `public/js/semantic/spw-highlight.js`, the Edit and Copy corner of `public/js/modules/tools/spw-code.js`, `public/css/components/spw-source.css`, and `public/js/semantic/expression-query.js`.

- **The genre rules (2026-11-10, not carried):** `public/js/semantic/spw-genre-checks.js`, what a log, a question and a change record are each asked, with the reason for the rule. The quest's `fileKit` says the same sentences in its own copy, because it travels into its page by `toString`, and `workers/spw-quest/test/genre.test.mjs` holds the two equal. It becomes part of the instrument once `fileKit` takes readers as arguments.

Atmosphere, route surfaces, chrome and the catalog stay home. Anything travels once a peer uses it, and `build:peer-kit -- --check` holds the drift. Today the kit's `SCRIPTS` (in `scripts/build-peer-kit.mjs`) carries one script, `pinch-text-scale`, to four units: spw-quest, and since `1942a277` attention-productions, mutex-buzz and tealstripes-vibes.

## Slices, ranked

**S4. The Spw instrument travels.** Lever: peers, adoption. Owner: site-starter-component-kit, which answers its first-portable wonder with a third option. workers-wonder-kit carries it. Gate for both halves: the creator answers `wonder_site_starter_first_portable` (`../site-starter-component-kit/index.spw`).
- **S4a. One paint.** spw.quest paints its file editor with its own `paint` (`kit.paint` in `workers/spw-quest/src/file-reader.js`); the site paints its code blocks with `spw-highlight.js`. Add `spw-highlight` to `SCRIPTS` for spw-quest, and let `file-reader.js` call its `highlightSpw` in place of its own `paint`; the kit has to carry its root-relative import of `operator-detection.js`. Verify: `npm run build:peer-kit -- --check`, `npm run check:workers`, then one line in a quest file and the same line in a `code.language-spw` block on `/about/domains/spw.quest/` paint the same spans.
- **What S4a must keep (2026-11-10).** The quest's editor now draws the line in hand over its paint: `hand` in `file-reader.js` reads parts from the reader's tokens, and the page marks them by walking the paint's text by source offset. So whatever paints must give the source back character for character; `spw-highlight` does, and the parser tool's test holds it to that. The hand also reads a line's braces by token (`partsIn`) where `expression-query.js` reads them by scan (`readContainers`). They agree on the pairs today and no test says so; one reader for both is a slice of its own, after S4a.
- **S4b. The cut line.** What the highlighter needs from `grammar/syntax.css` (90 KB) travels with `spw-source.css`; the rest stays. This sets readability Patch 4's split (`css-architecture-readability`, *Patch 4 - Large File Responsibility Split*). Verify: `npm run build:css:check`.
- The instrument comes first because a consumer for it already exists.

**S5. One cascade.** Lever: risk, forks. Cost: small code, gated by review. Owner: css-cascade-stratification, the only plan that may emit the order.
- Prepare its Phase 1 so the review takes one sitting: `audit:layer-flip` rows for home (70) and play (25) under `?spw-layer-order=declared`, plus declared-against-shipped phone stills.
- Then emit the order in every bundle. A fork that takes `compose.css` inherits the declared order, and today the site ships another.
- Gate: the creator's browser review.

**S7. The arrival lever.** Lever: every visitor; the largest runtime lever. Owner: runtime-plane-consolidation. Gate: `wonder_runtime_plane_consolidation_arrival_lever`, route family or engagement.
- 60 to 70 modules mount per route.
- `ctx.routeFamily` is computed and read by nothing, while two modules read the body attribute directly. That is evidence for the creator's call, not a decision.

The owners' other next slices keep their own order, and this plan does not rank them: the passive scroll listener, the operator-geometry flip, `rests: change-only`, the smart-console leaf, the starter compose walk, and the gesture census.

## Then spw.quest

Detail lives in [spw-quest](../spw-quest/PLAN.md), slices G–I.

- **G. Specimens.** Landed (above). Any two specimens compare as ground, then the edge by slot (the reading `spw:routes -- --diff` gives routes).
- **H. Motion.** How Spw is developing, shown as the same specimen read by two parser releases. Waits on S3's pinned reader and a second dated release (spw-quest *H. Motion*).
- **I. Agents.** The shelf and the readings as Spw for an agent.

- **The line in hand (2026-11-10, `456162c0`).** Outside G to I: the editor on the guide and `/build` turns one slot in place and shows the consequence first, and the guide's fourteen files point to each other. Detail in spw-quest, *The line in hand*.

G's query box waits on S4. All three are new routes that leave the note shell alone, in the order the note-shell design sets.

## Files answer, scripts compute (2026-11-11)

A fixed answer is a file: served at the edge without running code, faster, cleanly cached, portable to any static host, and still answering when a script cannot. Each worker now declares a serving tier in `workers/cluster.json` (`serving.tiers`: files, mixed or script, with its next step), and `check:workers` fails when a worker's config parts from it. factshift.center and wap.mom are files with declared exceptions; spw.quest is mixed. `workers/lib/carry.js` renders a worker's fixed answers into its assets with their `_headers` and a `--check`; wap.mom's carry runs on it. A unit may now be files only, with no `main`: that is the shape for each held name, which never redirects to spwashi.com because public HTML must not show ownership. Next, by tier: smut.today's day from a schedule file, site-hub-next's held names as file-only units, autonomous.feedback's fixed pages. www Redirect Rules are the creator's, in the dashboard. Direction: `.spw/caches/ecosystem-direction-2026-11.spw`.

**Next units (2026-11-11).** site-hub-next is split by host (`src/hosts/`: texture, attention, doors, ecosystem; `respond.js`, `set.js`), with no change anyone can observe. In order, each one domain at a time:
1. texture.website: done 2026-11-11. Its route moved to `workers/texture-website`, a Redirect Rule sends www to the apex, and the hub's texture branch is gone; `www.texture.website/*` can still leave the hub's routes.
2. The eleven held names: file-only units carried from `renderDoor(host)` over `DOOR_HOSTS` (`src/hosts/doors.js`) with `workers/lib/carry.js`; a file cannot see the host, so each needs a unit or a folder of its own.
3. attention.productions: a file-only unit; its season sentence is fixed since October 1.
4. mutex.buzz: dated three times a month, so a schedule file picked in the page; the twinkling card is proposed in `.spw/caches/texture-website-redesign-2026-11.spw`.
5. smut.today and autonomous.feedback by their tiers in `workers/cluster.json`; tealstripesvibes.com stays scripted.
Every refactor saves `npm run workers:fingerprint -- --save .tmp/before.json` first and ends with `--compare` clean. www Redirect Rules are the creator's.

## Shared function, host voice (2026-11-16, proposed)

Two cores already exist, and this note does not add a third. The language core is the workbench: the parser, the slot reader, the operator's identity. A host consumes a pin. It does not fork a reader. The worker core is `workers/lib`: what a page on any host may share. A unit's carry copies a file from there into its assets, byte for byte, and a test fails when a copy drifts. A file-only unit can hold that copy. It cannot import another origin, and it must not fetch one at request time.

A function moves into `workers/lib` when a second host would otherwise write it again. Until then it stays with the host that has the voice. The module imports nothing from a host and nothing from `public/js`. The host passes its voice in as data.

What is already shared this way: `http.js` (headers, escape), `shell.js`, `carry.js` (a fixed answer rendered once), `pinch.js` (the picture's step), `text-scale.js` (which binds spwashi.com's own pinch, the one script the peer kit carries to these units), `set-ring.js` (the seven hosts, their colours, and `mountSetRing`, which each page fills with its own `says` and `href`). The peer kit is the other door, and it stays the door for anything that starts in `public/`: tokens, faces, the operator colours, and, when S4a lands, one paint. S4a stays next. This note does not jump it.

What stays a host's own medium, even when two hosts rhyme:

| stays home | why |
| --- | --- |
| mutex's folio, the bee, the schedule | the hold's voice |
| attention's ladders and the viewfinder | the shot's voice (`vocabulary.js`, `compose.js`) |
| the stripe mask and its seeds | the vibe's voice (`vibe.js`) |
| the canvas forces, `arrange`, `formatSpw`, `bodyPlan` | the frame's voice; they need the pinned reader, so they do not enter `workers/lib` |
| the quest's build and its slot turns | the lesson's voice |
| boon, bane, bone, lore profiles | an older axis in factshift's `SITE_CONFIGS`, not the set of seven |

The hold as a line has one writer, `workers/lib/hold.js`. Given `{ cycle, title, since, releasesAt }` and a moment, it returns `*holds[cycle]{title}(since ~> until)` and `%turn[n/of]{hour}` and nothing else. It formats a record. It does not parse. mutex's `nowLine` and `turnLine`, and tealstripes' `lockVibe`, call it. factshift's `liveLines` still writes the pair itself. The ring does not call it. This is [workers-wonder-kit](../workers-wonder-kit/PLAN.md) S3.

The theme a typed domain shows is a record, not a skin. `set-ring.js` already holds host, name, and colour for the seven. A sibling record, carried with the ring, adds the mark and the kind of expression that host starts from (`hold`, `shot`, `mask`, `line`, `slot`). factshift looks up a typed name there first. The four `.land` profiles stay in `SITE_CONFIGS` until one of those names is in the set. An unknown name stays the ground. No host's drawing code moves to make that lookup true. This is workers-wonder-kit S5, gated on its `#>wonder_set_cue_planes`.

The brace matrix and the expression-tuned forces stay inside factshift, on the pinned reader, one reading shared by `formatSpw`, `bodyPlan`, and `arrange`. They become a peer-kit script only if a second host asks to seat a line the same way. attention's `addressOf` stays in `compose.js` until the canvas is the second caller; the ring may store the href before that. lore.land stays in its own repo and takes a pin, not a copy of `workers/lib`.

## Return leg into spwashi.com (2026-11-17)

`spwashi.com` seeds the shared engineering bed across contexts (`spwashi.com` ↔ `spw.quest` ↔ `factshift.center`) while proving modern web craft:

- **Expression as live cross-context handle:** Home's `#home-paste` static `.spw-card-doors` (`factshift.center`, `spw.quest/pivot`) stay readable with scripts off and sync dynamically via `public/js/kernel/ecosystem-links.js` (`canvasHref`, `questPivotHref`) whenever the seed box is edited, matching the slot-handle continuity proven in `3af0b843`.
- **Unconsumed reader capabilities:** `public/js/semantic/spw-workbench-reader.js` already ships `spokenLine`, `SPOKEN_NAMES_SITE`, `scanPairLabels`, `pairSound`, `TEXTURES`, and `readNumberForm` with zero callers in `public/js/` or `workers/` (`77043b73` `#^wonder_sensory_slot_completeness`); speech/visual round-trips share the same `>>`/`((` stack-priority boundary.
- **Language Arts, semantic CSS outline & machine empathy:** Treat HTML, CSS, and JS as Language Arts surfaces whose outline (`npm run css:tree`) reflects real domain/module boundaries, whose modules distribute cleanly across the combinatorics of interaction (`spw-config-expression.js` `@stance(process)[theme.color]{author+climate|layout.density}<wonder.resonance>`), and whose ornaments (`public/css/ornament/ornament.css`) act as communicative, layered handles into site wonder rather than untethered decoration.
- **Web standards anchor:** neutral `color-mix(in oklab, ...)` over `in oklch` (avoiding Chromium powerless-hue pink drift), `:focus-visible` `>= 3:1` outlines, strictly below-the-fold `content-visibility: auto` + `contain-intrinsic-size`, and batched read/write lanes (`createMeasuredLane`, `readViewportInlineSize`).

### Garden canvas specimen (2026-12-10)

The [Factshift domain page](../../../about/domains/factshift.center/index.html#garden-canvas) uses the garden to explore movement and settling. The [Spw topic page](../../../topics/software/spw/index.html#garden-canvas) uses the same line to trace written parts into space. Both show `garden[care]{seed, water}` before the link and give readers one task on arrival.

The source and link match the Factshift manifest shortcut and `canvasHref` in `public/js/kernel/ecosystem-links.js`. Keep the URL usable with scripts off. Verify that the visible text, decoded payload and installed shortcut agree before promoting the specimen in the Spatial Thinking & Language Tools bundle.

Quest adds [Garden line](https://spw.quest/?example=garden-line#try) and [Garden walk](https://spw.quest/?example=garden-walk#try). The first sends the single line with its drag prompt. The second sends the whole document and asks the reader to move from the map to a line. Both use the existing Factshift handoff.

The Factshift app source adds an opt-in right-edge scrub for Axis inertia in Feel. It previews four settings for held lines and applies the selected value on release through the matching button. The checked-in worker snapshot has its own release pin.

### Factshift launcher geometry (2026-12-10)

Threshold restores the archived square frame and the centered wheat reticle. The ImageGen study informed the recessed gray face and shallow relief. The launcher and favicon come from the same deterministic SVG. The node-and-link study remains in Logo Studio as an illustration of the canvas.

## Four-leg round-trip sequence (2026-11-26)

Full architecture: [ecosystem-roundtrip-architecture](../../../.spw/caches/ecosystem-roundtrip-architecture-2026-11.spw) and [ecosystem-planes-pivots-ontologies](../../../.spw/audits/ecosystem-planes-pivots-ontologies-2026-11.spw). Improvements now sequence explicitly around all four legs so no host invents a fifth copy of a shared law:

1. **Leg 1 — Ecosystem peers (`workers/lib` + `build:peer-kit` S4c):** *Landed 2026-11-27 (gesture measures & slot-scrub).* `public/js/kernel/gesture-measure.js` (`GESTURE_MEASURE`, `PINCH_MEASURE`, `SLOT_SCRUB_COMMIT_MODES`, `pinchCueOf`, `swallowsTap`) now travels through `scripts/build-peer-kit.mjs` (`PEER_GESTURES`, `PEER_PINCH`, `PEER_SCRUB_COMMIT_MODES`), holding `workers/lib/pinch.js` and `workers/lib/slot-scrub.{js,css}` in lockstep and standardizing horizontal slot scrubbing on `{ stepPx: 28, deadZonePx: 6, commit: 'live' | 'on-lift' | 'prime-then-keep' }` across `attention.productions`, `texture.website`, `tealstripesvibes.com`, and `<spw-expression>`. Remaining in Leg 1: S4a (`spw-highlight`) once `wonder_site_starter_first_portable` clears, and closing one-way `from=` return legs across hosts.
2. **Leg 2 — `factshift.center` P0–P5 ([factshift-center](../factshift-center/PLAN.md)):** Clear horizontal gesture collisions (`claimedPointer`, corner-only container resize, retire `#held-expressions` horizontal swipe), port `spw.quest/src/physics.js`'s per-frame heat clocks so local edits leave settled siblings at `0.0 px`, differentiate `[ ] { } ( ) < >` materials over one slot matrix, mount the symmetric `open <-> quiet <-> close` grain aperture (never called `charge`), and surface `spw-kept.ts`.
3. **Leg 3 — Upstream `spw-workbench` asks ([upstream-workbench-recommendations](../../../.spw/reviews/upstream-workbench-recommendations.spw) `week_2026_11_26`):** File single-source `operator_table` (eliminating six peer copies), `grainsAt` / `stepFrom` address-grain helpers, typed `.d.ts` `typed_variants` + `spw.pivots/1` release, per-frame heat + aperture laws in `depiction-frames.spw` / `charge-valence-brace-bridge.spw`, and gesture commit/inverse laws in `gestures.spw`.
4. **Leg 4 — Return into `spwashi.com` & peers:** Consolidate `spwashi.com`'s three uncoordinated `data-spw-charge` writers (`brace-gestures.js`, `haptics.js`, `brace-pivots.js`), bridge `brace:*` arming into `charge-field.js`, resolve `145` unknown `data-spw-operator="state"` markup attributes, drop duplicated peer operator tables once upstream exports `operator_table`, and land Slice 5 typed reader on `factshift.center` and `spw.quest`.

## Order

S4a → S4b → S4c (`gesture-measure.js`) → H → I, with `factshift` P0–P1 running in parallel inside the app repo and upstream `week_2026_11_26` asks unblocking Leg 4. S5 lands when the creator has reviewed it; S7 follows the creator's answer. The hold's one writer landed in workers-wonder-kit (S3); it touches `workers/lib` and not `public/`, so it did not wait on S4a.

## Interleaved Implementation Matrix (2026-12 -> 2027 Q1)

Grounded in the 2,718-commit history playbook ([episodic-commit-history-2027](../../../.spw/caches/episodic-commit-history-2027-2026-12.spw)): every wave pairs **cut/hygiene commits** with **expansion commits** across **four disjoint file lanes**, aligned to the **13th and 26th studio closes**, so parallel sessions or alternating human passes interleave cleanly with zero overlapping file locks.

### Disjoint Ownership Lanes

| Lane | Owner plans | Exclusive file surface (no cross-lane collisions) |
|---|---|---|
| **Lane A · CSS, Runtime Perf & Germs** | [core-css-spend-cut](../core-css-spend-cut/PLAN.md), [runtime-bootstrap-performance](../runtime-bootstrap-performance/PLAN.md), [runtime-plane-consolidation](../runtime-plane-consolidation/PLAN.md), [deploy-module-graph](../deploy-module-graph/PLAN.md), [germ-factory-development](../germ-factory-development/PLAN.md), [screenshot-semantics](../screenshot-semantics/PLAN.md), [figure-plates](../figure-plates/PLAN.md) | `public/css/`, `public/js/runtime/`, `public/js/interface/`, `public/js/modules/`, `scripts/ts/build/`, `scripts/root-write-census.mjs`, `scripts/lib/snapshots/`, `scripts/lib/visual-capture-*.mjs`, `scripts/keep-germs.mjs`, `cards/index.html` |
| **Lane B · Routes, Thematic Depth & History** | [landing-visual-hierarchy](../landing-visual-hierarchy/PLAN.md), [semantic-copy-depth](../semantic-copy-depth/PLAN.md), [profile-character-card-development](../profile-character-card-development/PLAN.md), [component-region-personality](../component-region-personality/PLAN.md), [folio-worktable](../folio-worktable/PLAN.md), [literacy-precipitation-press](../literacy-precipitation-press/PLAN.md), [history-reflow](../history-reflow/PLAN.md) | Route HTML (`recipes/`, `settings/`, `services/`, `index.html`, `topics/`, `about/`, `play/`, `design/folios/`, `now/`, `/newyear/`, `tools/character-sheet/`), `public/data/folio-highres.json`, `scripts/episode-digest.mjs` (proposed) |
| **Lane C · Workers & `factshift.center`** | [factshift-center](../factshift-center/PLAN.md), [workers-wonder-kit](../workers-wonder-kit/PLAN.md), [texture-website](../texture-website/PLAN.md), [spw-quest](../spw-quest/PLAN.md) | `workers/factshift-center/app/`, `workers/lib/`, `workers/texture-website/`, `workers/spw-quest/`, `workers/autonomous-feedback/` |
| **Lane D · `.spw`, Audits & Multimodal** | [spw-inquiry-loop](../spw-inquiry-loop/PLAN.md), [midjourney-design-concepts](../midjourney-design-concepts/PLAN.md), [page-cluster-ontology-audit](../page-cluster-ontology-audit/PLAN.md), [component-cluster-biology-audit](../component-cluster-biology-audit/PLAN.md), [experiential-audit](../experiential-audit/PLAN.md) | `.spw/`, `public/js/semantic/`, `scripts/spw-*.mjs` (proposed), `public/images/README.md`, `scripts/image-resource-manifest.mjs`, `scripts/cut-render.mjs` (proposed), `tools/midjourney/`, `design/experiments/svg/` |

### Four Interleaved Waves (Cut + Expansion Balance)

| Wave | Cadence | Lane A (CSS / Perf / Germs) | Lane B (Routes / Thematic / Folios) | Lane C (Workers / FactShift) | Lane D (`.spw` / Multimodal / Audits) |
|---|---|---|---|---|---|
| **W1 · Hygiene & Foundations** *(ungated starters)* | Pre-close | **CSS1** (`90→53` dead pseudo), **RBP1–RBP2** (drop 6 context writes + `--gesture scroll` sensor), **RPC1** (`modules/` `writeDatasetValue`), **DMG1–DMG2** (lazy `seed-card` + `getKnowledgeMap` leaf), **G2.2** (`%honesty_delta` + `ownMaterial`), **SS1** (greyscale lamp & 10.5px floor), **CRP1–CRP2** (fixtures + `--shape-small/medium`) | **LV1–LV2** (`services-opening` + `recipes/` trim), **SCD1–SCD2** (`software.hook.lede` + `R0` read-aloud sensor), **PCC1** (`?style-packet=` alignment), **FW1** (`"opens /route/"` folio popovers) | **FS1–FS2** (drop parity + UTF-16 spans + P0 `claimedPointer`), **WK1** (`from=` return legs), **TW1** (T1–T2 scripts-off pivots), **SQ1** (`fileKit` reader seam) | **IL1–IL2** (settled wonders + `expression-query.js` prefix sigils), **MJ1–MJ2** (Patch 1B README + `classifyImageSource` manifest), **P1.1–P1.2**, **C1.1–C1.2**, **E1.1–E1.2** (read-only cluster/loop baselines) |
| **W2 · Instruments, Plates & Rooms** | Close 26 / 13 | **CSS2** (`53→0` dead pseudo), **RBP3–RBP4** (drop `.header-sigil` boot spin + single hash writer), **RPC2–RPC3** (cached `getComputedStyle` + `disclosure-a11y`), **DMG3** (timing-inversion ledger), **G2.3–G2.5** (`germs.spw` + seeds + chroma/lamp sensor), **SS2–SS3** (software still + taxonomy), **FP1** (10.5px/4.5:1 plate guard) | **LV3** (calm `autonomous.feedback` doors), **SCD3–SCD4** (mono ligature lock/spoken twins + *Two New Years* 36d branch), **PCC2–PCC3** (first cast card + 13/26 table closes), **CRP3–CRP4** (Spw-line lens switch + Home/Craft openings + `/about/website/` motifs), **FW2** (`2026-W52` highres five), **LPP1** (`print-precipitation.css`), **HR1** (quarterly `#[episode]` digest) | **FS3** (clean still-plate mode), **FS4** (`%cluster` dashed halos), **TW2** (T6 4-slot handles), **SQ2** (pre-reveal `~#expect` on `/pivot`), **WK2** (S4 ring sentences) | **IL3–IL4** (`spw-topo` + `spw-wake`), **MJ3–MJ4** (Spw provenance sensor + `tools/midjourney` V8.2/V9 ground-vs-figure bench), **MJ7** (`cut-render` tests & `--p`/`--m` scrubber), **P1.3**, **C1.3–C2.1**, **E1.3** |
| **W3 · Bridges, Foils & Containment** | Close 13 / 26 | **CSS3** (`content-visibility` on recipes & settings), **CSS5** (`:root html[...]` fix + `light-dark()` surfaces), **RBP5** (idle pulse consumer narrowing), **RPC4** (`experiential` catalog split), **G3.1–G3.3** & **G3.5** (restage, peer germs, `cards/` Germ Foil memes, 57–60px settle attribution), **SS4** (static priming CSS), **FP2** (brace-pair grounds) | **LV4** (`settings/` disclosure), **SCD5** (`#feeling` + Home thought traces), **PCC4** (`goal & limit` character/ask B-side), **CRP5** (role-scoped whimsy + floating radii), **FW3–FW4** (39 upright cutouts & 7-branch prompt tree + calendar/primes), **LPP2** (black-strip acoustic scores), **HR2** (symbol table) | **FS5** (`=material` ground pivots + P1 heat clocks), **TW3** (`laws.json` + `vocabulary.json` bridge), **SQ3** (S4a `spw-highlight` peer kit), **WK3** (S5 theme record) | **IL5–IL6** (Spw contour lines + `spw-lgg`), **MJ5** (`design/experiments/svg` semantic layers + clean plate), **MJ8** (section material tile grounds + retire Services teal house), **P2.1–P3.1**, **C2.2–C3.1**, **E2.1–E3.1** |
| **W4 · Reflexive Loops & 2027 Synthesis** | Q1 Close | **CSS4** (`legibility-lens` + `tuning` CDP ablation split), **RPC5** (`route-runtime-manifest` + `ctx.routeFamily`), **DMG4** (kin-edge split benchmark), **G3.4** (score-free germ draft/Town props), **G4.1–G4.2** (upstream IR & gallery diff), **SS5** (1200×630 OG cards), **FP3** (December plate migrations) | **LV5** (Parcel B Services offer-first), **SCD6** (`/topics/film/` 2027 feature-film reading room), **PCC5** (world-history & character fold trail), **CRP6** (3-altitude Spw Card convergence), **FW5** (two-series soil framing), **LPP3–LPP4** (washi-tape spell board + 13/26 close edition) | **FS6** (`=bind[reflexive]` operad roundtrip + P2 slot materials), **TW4** (V8.2/V9 `--sref` hue session + folio realm), **SQ4** (Slice H two-release Motion), **WK4** (S7 `brainstorm.monster` seed loop) | **IL7** (tiered memory `$arena`/`$manifold`/`@sheaf` upstream asks), **MJ6** & **MJ9** (scan `clarify` default + V9 tri-modal roundtrip with **FS3** + legacy render audit), **P3.2–P4.2**, **C3.2–C4.2**, **E3.2–E4.2** |

### Cross-Lane Handoff Seams & Batching Rules

1. **Handoff seams (interleave across waves, not within one wave):**
   - `W1 IL2` (`expression-query.js` prefix sigils) → unblocks `W2 SQ2` (`/pivot` pre-reveal) and `W3 IL5` (Spw contour lines).
   - `W1 G2.2` (`%honesty_delta` + `ownMaterial`) → unblocks `W2 G2.4` (germ seeds) → unblocks `W3 G3.3` (Germ Foil proof-card memes).
   - `W2 FS3` (`factshift.center` clean still-plate mode) → feeds `W4 MJ6` (tri-modal Spw + SVG + plate roundtrip benchmark).
   - `W3 TW3` (`texture.website` `laws.json`/`vocabulary.json`) → pairs with `W3 FS5` (`factshift.center` `=material` grounds).
   - `W1 LV1` (`services-opening` capture) → feeds `W4 LV5` (Services offer-first & first-piece swap).
2. **Manifest & carry serialization:** Only commits that modify HTML routes run `npm run manifest:staged` (Lane B & **MJ4/MJ5**); only commits that modify `workers/` run `npm run check:workers` (Lane C). Never run two HTML manifest stamps concurrently in one working tree.
3. **One creator look batch per wave boundary:** Execute all ungated **W1** commits first; collect the creator-gated visual/wording calls for **W2–W4** (`FS3–FS6`, `G3.3–G3.4`, `LV3–LV5`, `WK2–WK4`, `SQ3–SQ4`, `MJ6`, `HR2`) into one concise review sitting per close rather than interrupting mid-wave.

## Guards

- No new `data-spw-*` family. No new npm package. Agents do not deploy: the deploy is the creator's.
- HTML and CSS carry reading, and every page reads with scripts off, the quest included.
- Pacing, the look, and anything public about Spw's plans end at a proposal and a demo. The creator approves in a browser at phone width.
- A slice changes its owner's plan in the same commit, so no two plans claim one seam.

## Validation

- `npm run check:local` for every slice.
- `npm run check:workers` and `npm run build:peer-kit -- --check` for S4 and the quest.
- `npm run audit:layer-flip` for S5.
- `npm run css:payload` before and after any slice that moves CSS.
