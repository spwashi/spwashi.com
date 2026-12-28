# factshift.center

**Status 2026-12-28.** Recentered `factshift.center` on its primary spatial/optical instrument posture, added the interpretive d3 Document Field (`bbcde28`), collapsible floating panels (`bb3161b`), Spw editor multi-line brace highlighting + reload fidelity, and explicit five-stratum memory & canvas reset boundaries (backed by workbench **`2026.12.27` (`2600f46d`)**). The December photographic tables, quilts, sewing patterns, and raked lines stay available as a collapsed opt-in "Tables & textiles" disclosure inside the look tray. Staging and memory physics live in [factshift-staging-and-memory-physics-2026-12](../../../.spw/caches/factshift-staging-and-memory-physics-2026-12.spw). Next in the app: **FS1** / **FS2** / **FS9** and resting optical comparisons (**FS17–FS21**).

**Direction:** [factshift-abstract-design-direction-2026-12](../../../.spw/caches/factshift-abstract-design-direction-2026-12.spw) owns it: what the creator asked for, the one idea the next pieces share (a reach for every setting), the rules learned, and the matrix, membrane and handle proposals. Pictures to render for it are in [asset-prompts-2026-12](../../../.spw/caches/asset-prompts-2026-12.spw), `canvas_tables`. This plan holds the order, the pins and how it ships. What was here before 2026-12-23 is whole in [HISTORY.md](./HISTORY.md).

**Related:** [the UI model](../../../.spw/surfaces/factshift-center.spw) (decisions apart from readings, and known gaps) · [staging & memory physics](../../../.spw/caches/factshift-staging-and-memory-physics-2026-12.spw) (five memory strata, reset boundaries, thermal isolation) · [combinatorics & physics arc](../../../.spw/caches/factshift-combinatorics-and-physics-arc-2026-12.spw) (Spw-native control grammar, cognitive arcs, preliminary refactor, brace/document/layout physics) · [INTERACTION.md](./INTERACTION.md) · [TOOLS.md](./TOOLS.md) · [hub.spw](./hub.spw) (the canvas's side of the set of sites; [HUB.md](./HUB.md) is only its door) · [aperture re-derivation](../../../.spw/caches/factshift-aperture-rederivation-2026-11.spw) · [render season](../../../.spw/caches/render-season-2026-12.spw) · [spw-quest](../spw-quest/PLAN.md) · [texture-website](../texture-website/PLAN.md) · [spw-inquiry-loop](../spw-inquiry-loop/PLAN.md) (parser releases) · [brace-semantics](../brace-semantics/PLAN.md) · [ecosystem-architecture](../ecosystem-architecture/PLAN.md) (peers).

operation: align (the app's canvas with the workbench's reading of a line)

**Open, the creator's:** whether the title feed for mutex.buzz stays (it was built from a misread request), and every push and deploy.

## Order of work (recentered 2026-12-28)

App commits land in `workers/factshift-center/app` first, one piece at a time, then carry here (*Refreshing the snapshot*). Invariants kept from the December table pass: `r4`/`r5` (dashed previews, hover tries / press keeps), `r7` (presentation never mutates Spw bytes), `^"reach"`, URL-carried looks, and painted-pixel contrast (`>= 4.5:1`).

| ID | Proposed subject | What it does | State |
|---|---|---|---|
| **FS0** | `^[reader] Upgrade Factshift reader and mount to 2026.12.27 (2600f46d)` | Advance `.spw/_workbench` and `src/js/vendor/spw-reader/` to `2026.12.27`; wire `readLineGroups` so `chamber_crawl` and `paired_turn` read whole with zero unread remainder (`6138bec`). | done |
| **FS16** | `^[look] Restore neutral optical bench, oxblood bezel, and round translucent discs` | Make `bench` (calm neutral-grey optical well `#5e6166`, oxblood bezel `#4a151b` with wheat hairline) + `disc` (round operator-transmittance optical nodes with crisp caption pills) the default first-load posture (`eed4d36`). | done |
| **FS15** | `^[look] Add opt-in veil label emphasis and demote tables/quilts in the look tray` | Add `veil` (quiet labels at rest, full contrast on focus/hover/selection) and tuck photographic tables, patchwork quilts, and raked lines under a collapsed "Tables & textiles" disclosure in the look tray (`eed4d36`, `278a13d`). | done |
| **FS22** | `=[refactor] Preliminary refactor: unify Spw control grammar and brace/field physics profiles` | Extract pure `src/ts/ui/control-grammar.ts` (sigil grammar, cognitive arcs, look/feel postures) and `src/ts/simulation/brace-physics-profile.ts` (per-brace stiffness, local-law & lens profiles) with zero behavior change before feature edits (`8d391d6`). | done |
| **FS23** | `^[ui] Spw-native labeling, cognitive-arc option combinatorics, and coherent relocation` | Apply `^posture -> axes (= % @ ~) -> fine ({} .spw)` across `#look-tray`, `#node-card-feel`, and `#document-nav`; relocate palette/contrast and brace/reading controls into coherent combinatoric shelves; add `^feel` posture strip (`2b9ee97`). | done |
| **FS24** | `^[physics] Harmonize document, node, brace, and layout physics` | Wire per-brace stiffness (`[ ] > { } > ( ) > < >`) into `particles.ts`, couple `document-field.ts` to `@scene` tune and brace richness, and scale container bounds with `=scale` in `layout-profile.ts` (`ee7fcb8`). | done |
| **FS1** | `=[spw] Unify anatomy-drop preview/release & per-occurrence UTF-16 spans` | Use `onfSpans` / `ancestryAtOffset` so move-vs.-rewrite is unmistakable before release and repeated occurrences keep distinct spans. | part |
| **FS2** | `=[ui] Arbitrate horizontal gestures via claimedPointer and corner-only resize` | P0 below. Gate: a touch probe at 390px. | open |
| **FS8 + FS9** | `^[color+card] Ask a line a question in color, and show what a word wears` | One card naming a word's reach, rules, and color; swatches answer one question at a time. | open |
| **FS17–FS21** | `~[optics] Harmonic ratios, 9-channel pulse, Z-peel, localized inlays, team menu` | See *After FS15* below; each gated on the previous resting comparison. | open |
| **FS12–FS14** | `^[physics+handles] Membranes, co-occurrence matrix, script stack` | Opt-in structural physics and reversible rule stacks. | open |
| **FS5–FS6** | `+[ui+spw] Per-frame heat clocks and opt-in =bind[reflexive] operads` | P1 below + `wonder_factshift_self_modifying_operads`. | part |
| **FS7, FS10, FS11** | `.[demoted] Custom table image, print sheet export, lit ground relief` | Demoted from the primary rail with the photographic-table/quilt detour; revisit only if the optical instrument needs them. | demoted |

Smaller things seen and not done: about sixty tool rules still name the browser's own monospace and not the page's; a kept settings document that names a table wins over the tray at the next load; at 320 by 640 the open tray covers most of the line; the tray, the faces and the pictures have not been looked at in Safari, in Firefox or on a real phone; the book face and loose words have no painted-contrast reading yet.

## After FS15 — compare the same line at rest

Use the [Quest pair](../../../.spw/caches/dimensional-ast-physics-compilation-2026-12.spw#paired_turn) and [optical study](../../../.spw/caches/factshift-optical-resonance-brand-handle-2026-12.spw). Each question can be tested separately.

| Slice | Change one thing | Decision |
|---|---|---|
| FS16 | Place slips then discs on the same grey stage in a burgundy frame. | At 390 and 1440 px compare parent lookup and transcription. Preserve centers and text. |
| FS17 | Change a single ratio from 1:1 to 3:2. | Step halfway and home. Can someone predict both rims without motion or color? |
| FS18 | Apply the [nine channels](../../../.spw/caches/dimensional-ast-physics-compilation-2026-12.spw#compiled_snippet_to_node_kernel) to a file, then override one sleeve. | Repeat a fixed pulse. Count crossings on the rail and drift outside the sleeve against a control. |
| FS19 | Enter the selected shell, retaining its parent on the rim. | Compare keyboard, touch and pointer. Cancel a two-node preview and return four levels with the same camera, focus and source. |
| FS20 | Try [one material](../midjourney-design-concepts/PLAN.md) in the disc, then under the cluster, then on the frame. | Keep the grey channel clear. Compare unassisted reading and exact screenshot transcription separately. |
| FS21 | Put Make, See, Keep and Tune under the focal square. | Give a teammate the same view with a different menu order. Check whether both can find Tune, compare the ratio and undo it. Preserve command names and keyboard order within each group. |

## FS7, worked out (2026-12-23, nothing written yet)

- **The word is `yours`.** `TABLES` stays the five drawn ones, which tests hold to their files; the look's choice becomes those plus `yours`.
- **Ways in:** let a picture go on the table button or the open tray; a sixth column in the tray, dashed with a plus until there is one; paste while the tray is open. Let go on the canvas, a picture still goes to a word.
- **Graded, not washed.** Its brightness is squeezed into the band the measured tables sit in (relative luminance at most .048 under pale ink, at least .58 under dark), whichever is nearer. Hue is kept and contrast is never stretched, so a quiet picture passes through unchanged.
- **The mat is the same picture at full strength, and the table is it quieted.** So a render with a decorated edge works as a frame with no build.
- **One that was made to repeat, repeats:** opposite edges are compared, and one press in the tray changes it.
- **Kept in this browser** as two files, as given and as graded, with a few colors beside them for the first paint. A link says `yours`: whoever opens it sees a picture of their own, or plaster.
- **Styles:** one attribute on the body for a pale table replaces the list of pale ones in `tables.scss` and the tray.

## What a hand does now

Changed on 2026-12-23. The rest of the grammar is as [HISTORY.md](./HISTORY.md#gesture-grammar) has it.

| Hand | What happens |
|---|---|
| two taps on the table | a blank slip to write on; Enter goes on to the next |
| two taps on a word | writes on the slip itself, or on the caption under its picture |
| a tap on a loose word | its small card, as a line's own words already had |
| drag a word, typeset layout | the row under it opens; letting go rewrites the line; Shift keeps the word free |
| a picture held over the page | a dashed print shows where it would go and on which word; letting go gives it |
| paste a picture | on the words picked, or onto the table |
| grow, shrink, on a word with a picture | sizes the picture, and the line makes room |
| a tap on a body's tab | folds it to one slip, as written |
| a tap on what lies behind the mat | puts it back where it was in the line |
| drag a word on a quilt or a raked table | its patch is cut again and the lines part around it as it goes |
| pick a cloth on a word's card | the word, its body or every word like it is sewn from that cloth |
| point at a table in the tray | the canvas tries it on; a press keeps it |

## Where things are, in the app

| Concern | File |
|---|---|
| looks, tables, faces: the words a choice goes by | `src/ts/simulation/view/looks.ts`, `tables.ts`, `faces.ts` |
| how a word is drawn: slip, print, tab | `view/slip.ts`, `view/picture.ts`, `view/marks.ts` |
| where a line's words sit | `src/js/modes/spw/line-anatomy.ts`; a page of type in `view/typeset.ts` |
| what a reader chose, and its trial | `src/js/modes/spw/reading.ts`, `src/js/ui/look-tray.ts` |
| the frame, and what is behind it | `src/js/ui/canvas-edge.ts`, `src/ts/simulation/stage.ts` |
| what the browser keeps by a word | `src/ts/memory/picture-book.ts`, `src/js/modes/spw/identity-pins.ts` |
| rules a line can carry (`?rules=`) | `src/ts/simulation/physics-shader.ts` |
| what is between the table and the line | the quilt in `view/patchwork.ts`, `cloth.ts` and `src/js/simulation/quilt.ts`; the raked lines in `view/rake.ts` and `src/js/simulation/raked.ts` |
| where the pictures came from | `src/images/tables.spw`, `src/images/cloth.spw`, `src/fonts/fonts.spw` |

## Ground and center

- factshift.com is the ground: oxblood and wheat, the `<concept>` title, `[...]`, the square focal mark. factshift.center develops the same concepts and has now left its layout: the canvas runs to the window's edge, and the maroon board is one mat of five.
- The app is TypeScript and Vite, with a d3 v7 force simulation drawn in SVG, in its own repository at `workers/factshift-center/app`.

```text
pins 2026-12-28 (app hashes resolve in workers/factshift-center/app; HISTORY.md has the earlier ones)
live, carried  ee7fcb8  recentered optical instrument: reader 2026.12.27 (6138bec), bench + oxblood bezel +
                        round discs + veil (eed4d36), look-tray detour demotion (278a13d), Node 23.1 harness (0365a0c),
                        octave pinch scale/jump separation (460f391), interpretive d3 Document Field (bbcde28),
                        floating panel minimization (bb3161b), Spw editor brace/reload fidelity (c799094, d388635),
                        five-stratum memory & canvas reset clarity (57bccd2), preliminary refactor (8d391d6),
                        Spw-native labeling & combinatorics (2b9ee97), harmonized stage physics (ee7fcb8)
before it      6fb58b8  raked lines & tables detour (3c634b2..6fb58b8; earlier 1ccdfdf..0784b57 in HISTORY.md)
local only     ee7fcb8  (unpushed in workers/factshift-center/app until creator asks)
app reader     src/js/vendor/spw-reader, release 2026.12.27 (2600f46d)
```

## Refreshing the snapshot

`node workers/factshift-center/carry-snapshot.mjs [<revision>]` runs steps 1 to 5 on the app as committed at a revision (its HEAD when none is named), in a scratch copy so the app's uncommitted edits stay out, and stops before the commit. `--stage` stages the snapshot and runs `npm run manifest:staged`. It will not carry over uncommitted edits in `assets/`, `artwork/`, `src/` or `version.json` unless passed `--allow-dirty`.

1. In the app, run `npx tsc --noEmit`, then `npx vite build`.
2. The build's files replace `workers/factshift-center/assets/`.
3. In `workers/factshift-center/version.json`, update `revision` and `snapshot`, and add any new query key. `look` is new since the last carry.
4. `node workers/factshift-center/carry-shell.mjs` carries the site's layer onto the snapshot: the shell's kept list (`src/snapshot-files.js`), the head lines, the merged `manifest.json`, `sw.js` and `_headers`. Every address is a file; the worker answers only when no file does. A snapshot carried without this step has no shell and no installed face. `check:workers` runs it with `--check`.
5. `npm run check:workers`. Stage the snapshot and run `npm run manifest:staged`, since its pages stamp the expression manifest; then commit in this repository when the creator asks.

**After a carry:** fonts and pictures now have the same long cache as scripts and styles, set in `workers/factshift-center/carry-shell.mjs`. Look at the built page, not only the dev server: a build leaves relative stylesheet addresses as they are written, and once carried a page with no pictures.

**The shell (2026-11-08).** The canvas opens offline. The snapshot's own service worker registers at `/v0.0.2-alpha/` with no scope, so it never controlled `/`. The site now serves `/sw.js` (`src/shell.js`) and adds one registration line to the canvas's HTML as it serves it. The app repository is untouched.
- **Install** keeps every file the snapshot ships.
- **Navigation** is network first, with the kept canvas after 3.5 s, on a network failure, or on a 5xx server error. A `?spw=` line still lands offline.
- **A new snapshot's shell** waits until the reader asks for it, offering a non-intrusive reload banner when installed.
- **PWA architecture (2026-11-10 to 2026-11-11):** file handlers register `.spw` and `.txt` via the PWA File Handling API, routing through `window.launchQueue` into the canvas drop handler; `display_override` supports `window-controls-overlay` and `standalone`; iOS and mobile standalone capability and translucent status bar tags are carried in head; visibility change checks for background updates; share target routes shared text to `?spw=`.

Headless, with the server shut down: Chrome reported no installability errors, and `/?spw=garden[care]{seed, water}` opened with three nodes. Tests are in `test/shell.test.mjs`.

## The difference (2026-10-30)

factshift.com is the prototype. factshift.center is the examination of which concepts a particular set of physics can represent. The public page is [about/domains/factshift.center/](../../../about/domains/factshift.center/index.html).

The differential is relevant because people hesitate to engage with AI. The creator understands that and, as an engineer, can't really mind it. The center extends the prototype by agentic development: more depth in how the concepts cohere, and in how the canvas performs.

The canvas still lays a line out from `line-anatomy.ts`, a second reader beside the workbench. The app compiles its own workbench submodule from March (pins, above), which has no `outline`, `roles` or `formAt`. The site mounts `27fa1e3d` (2026-11-06), whose reader bundle exports `outline` and `roles`; spw.quest's dated 2026.10.13 workbench build exports all three. Slice 5, carrying a dated build, stays the reader's next cut. The next session's sitting is the ergonomics block under Next slices. Draw that outline. A body holds its parts, a ( ) applies to the word with its body (its part of speech open), a concept refers to the whole reading, and a join is the edge between two forms. `line-anatomy.ts` stays until that projection can say the line back. Broader geometry stays dormant in the workbench. This canvas projects the parse.

## Slices with numbers others cite

Each is one session in the app. The numbers are the ones `index.spw`, TOOLS.md and INTERACTION.md use.

1. **SVG and UI semantics** (asked 2026-10-27). Landed in the phone pass (carried here in `1a0dc251`): the svg is a group with its region and edge layers hidden from assistive tech; mode buttons say aria-pressed; the tabpanel role and the radiogroup without radios are gone; anatomy nodes are named by word, slot and frame; Enter and Space reach a node only while it holds focus.
   - **1a. Accessibility tree and keyboard walk.** Read only. In Chrome, read the snapshot's accessibility tree, then walk from the canvas with Tab, the arrows, Enter and the context-menu key. Confirm or correct `^"by_parity".keyboard_misses` in `.spw/audits/factshift-center-verbs-2026-10.spw` (a node's rename, ring, drag and pinch; every container cell). Gate: none. Verify: a wip line listing what the keyboard reached.
   - **1b. Name the stepped level.** A stepped level is a ring (`data-stepped`, `tool-steps.ts`) with no accessible name. It would say "tool menu", the card's title, or the control's label through the polite note `handle-said.ts` already keeps. Gate: the creator confirms the three sentences, since each is the accessible name (INTERACTION.md, *Accessibility and annotation*).
2. **Canon names for the containers.** `CONTAINER_META` in `src/js/modes/spw/workbench-runtime.ts` labels thirteen affinities in the app's 2025 words. Value, Substrate and Measure already speak the workbench's word. Stream and Capsule (`<< >>`) have no mark among the workbench's twelve, so they keep theirs. Eight change:

   | App's 2025 word | Workbench name |
   | --- | --- |
   | Void | Action |
   | Promote | Ascension |
   | Deferred | Potential |
   | Conditional | Concept |
   | Property | Definition |
   | Perspective | Scene |
   | Category | Mode |
   | Confluence | Subject |

   The line's joins already use these names (`BONDS` in `line-anatomy.ts`). Gate: none in the app. Verify: a held line's card shows the new label.
3. **Links and forces.** Landed, and carried here in `6901b13a` (see *Names*, *One home a node* and *Links by relation* above). The feel is the creator's, in the browser. The first knobs are `THROW_SPEED` (8) in `src/js/simulation/nodes/handling/circle.ts`, the throw heat, and the relation table in `relations.ts`. The demo is the probe in `wonder_factshift_relations`: three settings held on one line.
4. **First load.** Ends at a demo for the creator's look.
5. **Carry a dated workbench build** in place of compiling the submodule's source. `wonder_factshift_rebundle` holds the choice; the probe of 2026-11-06 found the dated build exports every name the app imports.
   - **5a. Carry.** Point the `spw-workbench/runtime` and `spw-workbench/parser` aliases in `vite.config.js` at a carried copy of `workers/spw-quest/assets/parser/2026.10.13/workbench.min.js` with its manifest. The release ships no type declarations, and the app imports thirteen types from the runtime, so `tsconfig.json` keeps its paths into the submodule's source for types, or the release grows a `.d.ts` (a workbench ask). Verify: tsc, vite build, and the falsification line in `index.spw` (`?spw=home[hook]{software.art.practice}(atlas)<person>` keeps its regions and frame).
   - **5b. Draw the outline.** A body holds its parts, a ( ) applies to the word with its body, a concept refers to the whole reading, and a join is the edge between two forms. `line-anatomy.ts` stays until the outline can say the line back. Gate: the creator's look.
   - **5c. Re-read the runtime gaps.** After 5a, hold `<person>` and a line with `@`, and check `runtime_capsule` and `runtime_prose` in `.spw/surfaces/factshift-center.spw#gaps`. Either the newer runtime closes them or each becomes a workbench ask.
6. **From spw.quest.** Once this is deployed, cards on `/pivot` and `/constructs` can open their line here with `?spw=` (spw-quest owns those cards; its slice O1 is the nearest).
7. **Layout gaps** the UI model names (`.spw/surfaces/factshift-center.spw#gaps`), one each, every one ending at the creator's look:
   - **7a. Nested order.** A body holding a nested expression stacks its plain parts in a column with the nested box beside them, so written order breaks.
   - **7b. Kept sizes.** A kept container's size and place are canvas pixels, not shares of the line's column.
   - **7c. Loose nodes.** A node added with ↑ cannot join the line by a drop, so an entered page with nothing inside has nothing to drag into an empty slot.
   - **7d. Statements.** A .spw file writes statements around its lines: `name = value`, `~#key: value`, sentences, sets, dated entries, references. Built in the app (2026-11-08): `line-forms.ts` reads the form and `line-anatomy.ts` draws it. A binding is its value under an outline titled by its name. A set is one region of items. A sentence or an entry is a dot under its words. A body that is half text reads down as a page. A block's lines arrive as parts in order. Edits reach a binding's value and a set's items. Checked headless on spw.quest's examples and builds.

   The gesture collisions in the verbs audit (two taps on a container's corner also make a loose node) wait on its `#>wonder_factshift_gesture_meanings`.

## Re-derivation & grain aperture architecture (2026-11-26, proposed)

Full analysis: [factshift-aperture-rederivation](../../../.spw/caches/factshift-aperture-rederivation-2026-11.spw) and [ecosystem-roundtrip-architecture](../../../.spw/caches/ecosystem-roundtrip-architecture-2026-11.spw). Instead of adding a fifth meaning of `charge` onto an unmounted `#frame-scrub` rail, components on `factshift.center` are re-derived from six distributed principles — **orthogonality** (one gesture family per surface), **address-grain edit** (every gesture acts on the active grain `[document | frame | body | expression | slot | atom]`), **effect grades** (`L0` transient lean, `L1` session hold, `L2` document write), **per-frame locality**, **symmetric open/close**, and **single ownership** (no duplicate tables or pointer conflicts):

- **P0 — Gesture arbitration & horizontal hygiene (`claimedPointer`):** Restrict container resize to corners (freeing body side-edges from `body-gestures.ts` collisions), retire redundant horizontal swipe on `#held-expressions` (already owned by page left/right rails and `#title-md5`), and enforce single-pointer ownership across `edge-scrub.ts`, `body-gestures.ts`, `pinch.ts`, and `tool-window.ts`.
- **P1 — Per-frame local heat clocks:** Port `spw.quest/src/physics.js`'s per-body warm/cool clock model into `factshift.center` so touching, opening, or settling one frame wakes only that frame's members and leaves settled sibling frames at `0.0 px` displacement (fixing global d3 `alpha` leakage and `entropyForce` creep).
- **P2 — Orthogonal slot materials:** Give `[ ]` (mode collar), `{ }` (sunk well / raised literal card), `( )` (scene sleeve — part of speech kept open), and `< >` (concept rim) distinct, quiet material cues on one shared geometry pass (`formatSpw` / `bodyPlan` / `arrange` unified over one slot matrix) instead of falling back to uniform dashed boxes.
- **P3 — Symmetric `open <-> quiet <-> close` grain aperture (`#>wonder_factshift_grain_aperture`):** Mount a horizontal aperture affordance on the active grain's real brace boundary (not unmounted `#frame-scrub`), never calling it `charge`:
  - **Open side (objective, toward `{` / `[` / `(` / `<`):** discloses unnamed seats, leans open outlines toward the focal square, and weights the left `where` rail (`L0` transient lean while held; `L1` session hold on release).
  - **Quiet center (`0`):** dead zone matching `edge-scrub.ts`; ending where the scrub began commits nothing.
  - **Close side (subjective, toward `}` / `]` / `)` / `>`):** symmetrically folds/settles named seats back toward `quiet` (and folds `{ }` to literal / collapses disclosure when already quiet, rather than a no-op or hijacking `=` node pinning).
  - **Ladder:** snaps on release to the canonical 4-rung cross-host ladder `quiet -> lean -> hold -> saturate` (one live receipt naming brace + rung; clears on next act). `forces.charge` remains exclusively owned by `Shift+wheel` and Reflex.
- **P4 — Surface kept-line memory:** Elevate `spw-kept.ts` (`localStorage`) from an invisible side-effect inside the Spw panel into a legible, clearable memory strip with perspective color and diff/restore (`⇆`), respecting the `L1` vs `L2` boundary.
- **P5 — Slice 5 typed reader release:** Replace the March 2026 workbench submodule + prerelease vendor reader once upstream ships `.d.ts` `typed_variants`, `spw.pivots/1`, `operator_table`, and `grainsAt` ([stage-and-physics](../../../.spw/reviews/upstream-workbench-recommendations/stage-and-physics.spw) ranks 6–8).

## Open questions

Held as wonders in `index.spw` (`npm run wonder -- --contour --surface .agents/plans/factshift-center/index.spw`), with the design ones in the direction cache: where a setting sits (`wonder_factshift_reach`), which question a reader asks first (`wonder_factshift_color_question`), and which frame deserves to be the zero (`wonder_factshift_pinned_zero`).
