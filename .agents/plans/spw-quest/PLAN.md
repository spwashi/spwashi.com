# Plan: spw-quest

**Status 2026-12-23.** Live. The guide opens on an acorn: twelve keys under four pictures, and each key shows what its mark does to the word, with the line of Spw as the caption. Below it a picture can be read: ten renders, two lines each, and pressing a word lights its place (`14b28d6eb`). Learn is seven drawn panels. Every room lies on one plaster table under one light, by day and by night, and it works before any script runs (`b92bd0497`). Text was read from painted pixels: 2,404 of 2,406 pieces cleared the line, and the two that did not were one link, since darkened (SQ5). What this plan held before is whole in [HISTORY.md](./HISTORY.md).

**Related:** [note and shell design](./note-shell-design.md) · [expression-first](./expression-first.md) · [expert rooms](./expert-rooms.spw) · [factshift-center](../factshift-center/PLAN.md) (the same line, laid on a table) · [texture-website](../texture-website/PLAN.md) · [ecosystem-architecture](../ecosystem-architecture/PLAN.md) · direction in [render-season-2026-12](../../../.spw/caches/render-season-2026-12.spw)

operation: align (what a mark is said to do with something you can watch it do)

## What the look is made of

- **One stage, one table.** The stage is dark and holds pictures; everything else lies on plaster, lit from the upper left. Nothing jumps, glows or lifts under a pointer.
- **A picture per mark, and the caption is Spw.** The strips are the creator's renders: an acorn, what happens to it, that alone, a place built on the same shape. The twelve figures are drawn from the third picture of each strip (`workers/lib/mark-figures.js`).
- **A picture is read twice.** Two who stand in different places write a line about the same picture. `workers/spw-quest/src/pictures.js` holds the pictures, their lines and a plain polygon per word. A line follows what the picture was asked to be, so read its prompt before writing one. A word that opens with `?` has no place yet.
- **Marks are taught one at a time.** The mark cards stay as they are, by the creator's word.
- **Files first.** `/`, `/learn`, `/install`, the shelf and the parser list are files; a visitor's own word is carried in the browser.

## Order of work

| ID | Proposed subject | Touch and gate |
|---|---|---|
| **SQ9** | `+[quest] Finish the acorns with the four braces, and add pictures as they come` | Thirteen prompts wait in [asset-prompts](../../../.spw/caches/asset-prompts-2026-12.spw), `tree_prompts`. The four braces go beside the twelve marks; a scene becomes a picture to read. Waits on the creator's renders. |
| **SQ6** | `~[quest] Answer a bare /build and /read as files` | Both still wake the worker for an empty form, so they are the first rooms to go quiet on a busy day. Serve the empty room as a file and keep the worker for a line that was sent. No gate. |
| **SQ7** | `^[quest] Give the shelf's rooms the table` | Shelf, specimens, constructs and pivot keep November's layout on the new plaster. One room at a time, looked at in Chrome. |
| **SQ8** | `~[quest] Refresh the carried edition` | The public copy of this site in its own repository. Check that its Learn page and the carried word do not double up. The push is the creator's. |
| **SQ1** | W1 | `=[quest] Accept external readers in fileKit and deduplicate spw-genre-checks.js` | `workers/spw-quest/src/file-reader.js`, `public/js/semantic/spw-genre-checks.js`, `workers/spw-quest/test/genre.test.mjs` (eliminates duplicated genre rules and opens plugin reader seam). Gate: none. | `npm run check:workers` |
| **SQ2** | W2 | `+[quest] Add opt-in pre-reveal ~#expect hypothesis prompt on /pivot` | `workers/spw-quest/src/pivot.js`, `workers/spw-quest/test/constructs.test.mjs` (`wonder_spw_quest_pre_reveal_expect`, scripts-off compatible). Gate: browser preview at 390px. | `npm run check:workers` |
| **SQ3** | W3 | `^[quest] Carry spw-highlight through build:peer-kit for one paint across site and quest` | `scripts/build-peer-kit.mjs`, `workers/spw-quest/src/file-reader.js` (S4a; preserves character-for-character source offset parity for `hand`). Gate: `wonder_site_starter_first_portable`. | `npm run build:peer-kit -- --check && npm run check:workers` |
| **SQ4** | W4 | `+[quest] Ship Slice H two-release Motion diff comparing 2026.10.13 and 2026.11.13` | `workers/spw-quest/src/specimens.js`, `workers/spw-quest/src/parser-releases.js`, `workers/spw-quest/test/parser-releases.test.mjs` (pairs carried releases on one specimen). Gate: creator look. | `npm run check:workers` |

SQ5 is done. The first four rows are the newest and come first; SQ1 to SQ4 keep the numbers they were given in [ecosystem-architecture](../ecosystem-architecture/PLAN.md#interleaved-implementation-matrix-2026-12---2027-q1), so their rows still name a wave.

## Follow one occurrence through /pivot

Start with [the paired turn](../../../.spw/caches/dimensional-ast-physics-compilation-2026-12.spw#paired_turn). The entry line survives. The nine current suggestions in `workers/spw-quest/src/pivot.js` each lose the second peer.

- **SQ10** Select the left branch and preview its reversal in place. Show the source, changed delimiters and unchanged peer together. Suppress a suggestion that loses a peer. Repeat on the right and reverse twice. Compare worker HTML and the carried browser edition.
- **SQ11** Offer the two [adjacent marks](../../../.spw/conventions/charge-cycle.spw#implied_cycles_and_pivots) for a charged atom. Explain what changes when a possibility becomes a question. Keep direct mark choice available.
- **SQ12** Offer Fill only on an explicitly chosen hole. Show the replacement span, require a complete parse and retain the original for Undo. Try repeated nouns, a quoted comma, an emoji and an incomplete closing brace.
- **SQ13** Carry committed turns in the existing `line`, `from` and repeated `t` parameters. Use URLSearchParams so & survives. Preview and depth changes stay local. Test reload, Back, a direct link with no trail, and [FS19](../factshift-center/PLAN.md) returning to the same peer.

## Slices still open

Each is one session and one commit. None deploys; deploy is the creator's.

**M3. The crawl turn, or its retirement.** M named five turns and four landed. `{a}.{b}.{c}` turns one body into three closed ones, which `/constructs` files under *How lines join*, not under a body's separators. Add it as a join turn on lines whose body has parts, or retire it with that reason. Why the turns matter at all: 625 of the site's 986 route bodies use tight dots, which the parser keeps as one name (`.spw/caches/expression-projection-precipitation-2026-11.spw`, measured 2026-11-05). Gate: the dot's question, `#>wonder_compound_consistency_dot` in `.spw/conventions/compound-expressions.spw`.

**N2. Keep the finished quest.** Panel 7 gathers the learner's lines into one file. *Download as my-quest.spw* uses the POST that `scriptFile` in `src/index.js` already answers with scripts off, and *Open it in Build* uses `/build?script=`. Touches `src/panel.js` and the route test. Gate: `check:workers`. Verify: the downloaded file parses with the site's reader.

**O1. Pivot and kin from the note.** Beside each expression and each `#>wonder_*` that *What a tool reads* lists, add `pivot →` (`/pivot?line=`) and `kin →` (`/specimens?q=` on its word). A line over 200 characters gets no pivot link. Touches `workers/spw-quest/src/file-reader.js` (the kit travels to the page by `toString`), `test/routes.test.mjs` and `test/note.test.mjs`. Gate: the guide hosts the note, so the creator's look on a phone; the guard in `test/specimens.test.mjs` that keeps the guide's only shelf link in the masthead will need a deliberate change.

**O2 (was I). Spw for agents.** With `Accept: text/plain` or a `.spw` path, `/read`, `/specimens` and `/pivot` answer in Spw, and `/specimens.json` gives the shelf. An agent sent to spw.quest can then read a line and compare two beside `/init` and `/llms.txt`. Touches the routing in `src/index.js` and a serializer in `src/specimens.js` and `src/pivot.js`. Gate: worker usage is the creator's call. Verify: each answer parses with `parse` from `public/js/semantic/spw-workbench-reader.js`, and the HTML answers are unchanged. *Partly built 2026-11-10:* `/llms.txt` teaches the form of an answer and `/` reaches it for text clients and model fetchers, `/card` and `/card.txt` read a line and list what the shelf holds for its word, and a path may be the line (`src/answer.js`). Fresh Haiku and Sonnet agents given only that text wrote replies the parser and the card reader accept; an earlier draft of the text failed that test twice, and each failure changed it. The trial row of examples is written against the canvas ([reasoned-physics](../../../.spw/caches/reasoned-physics-2026-11.spw)).

**O3. Seed a repository with the note.** `/install` (`INSTRUCTION_SETS` in `src/quest.js`) would write the guide's note into the reader's own repository, under `.spw/quest/` there (proposed). The note lives in the browser, so this is a copy-out with scripts on; with scripts off the page points to the note's Download. Gate: what the install writes into someone's repository is the creator's call, and the drift rule below applies.

**R. Sigil physics.** Proposed on 2026-10-12, and displaced by G to M, not dropped. A fourth column in the guide's sigil table carries each mark's physical model from the `physics` field of `OPERATOR_DEFINITIONS` in `public/js/kernel/operator-detection.js`. It is carried at build time, like the peer kit, so spw.quest loads nothing from spwashi.com. Touches `OPERATORS` in `src/guide.js` and the route test. Gate: the creator reads the twelve phrases before they go public.

## Waiting on the creator

- **C. A shorter install.** The real fix is a published CLI (`npx @spwashi/spw-cli init`), a workbench decision held as `#>wonder_spw_quest_published_cli`. Until then `/install` can lead with the agent sets, one command each. A piped install script is a security call and is not proposed.
- **D. Look.** The material is settled: the site's paper (`#>wonder_spw_quest_look`). Still open, each for the creator's phone review: long install commands wrap instead of scrolling; the heading type is tight at phone width; capture legibility for screenshots and recordings.
- **E. A plan surface** at `/plan` and `/plan.json`, drawn from the workbench review. Public or not is `#>wonder_spw_quest_public_plan`.
- **H. Motion.** The same specimen read by the previous parser release and the current one, ground then edge, so a change in the language is something a reader can open. Built from public sources only: `/parser/index.json`, the workbench log between pins, and the site's `^[workbench]` commit subjects. A strip on the guide, a page for the rest, and a count of open questions in place of the plan. Both `2026.10.13` and `2026.11.13` now live in `assets/parser/`, unblocking the two-release requirement of `#>wonder_spw_quest_motion` once upstream `reading-drift` specimen manifests ship; the creator still confirms that motion is public and the wording of every subject that goes out.
- **P. Performances: a reading kept as a line, searched by its topography.** *Idea (the creator, 2026-11-05):* highlight a passage word by word into containers, as `{chronicles} <of> (narnia)` reads a title; how subjective that is becomes the point, since two readers' highlightings are two performances of the same words. Keep each reading as a line with who and when, and search the shelf by the topography a performance implies (`(narnia)`, `<of>`), whatever words or order it used. `?a=&b=` already shows where two readings part. Depends on `brace-semantics/index.spw#wonder_brace_semantics_highlighter_then_now`: the creator is not sure the early highlighter reading was better than what replaced it.
- **Q. Typed placeholders in search.** *Idea (the creator, 2026-11-05):* `<&>` as a placeholder for a concept with a subject, so a handle is a typed hole: `*` asks only that a slot be there, `<&>` asks for a slot of a kind. What each operator means inside a hole is a language question first; the same then-and-now question holds it.

## Review prompts

Copy one into an agent. Each prompt is read-only unless it says otherwise, and none of them commits.

- *Install review*: "Read `workers/spw-quest/src/quest.js` and run the Shell set on a fresh scratch repository outside this one. Time each step to a passing `spw:doctor`, note where you stopped to think, and say whether slice C's reordering would help. Do not commit."
- *First-reward review*: "Render `/`, `/build` and `/pivot` through `workers/spw-quest/src/index.js` in node. Say what a reader can do in the first minute on each. Read `.agents/plans/spw-quest/PLAN.md` first."
- *Look review*: "Capture the guide and the install page at a phone width with the harness's phone viewport (`scripts/lib/chrome-headless-harness.mjs`, `VIEWPORTS.phone`), not a narrow desktop window. Name three changes that would most improve how it reads, with before-and-after stills."
- *Voice review*: "Read the guide's copy in `src/guide.js` and `src/index.js` against the guards below. Flag anything that sells, flatters, or names an audience. The origin paragraphs are the creator's words; leave them."
- *Plan review*: "Read this plan. Say which slice you would cut, which you would add, and what evidence would change the ranking."

## Guards

- The origin paragraphs (*The shape it came from*, 2017, the adult learning lab) are the creator's words. They speak about shape, cognition, learning and geometry: no God, no diagnostic labels.
- Operator names follow the workbench's reader vocabulary; the route test holds them to it. The creator's direction of 2026-10-11 moves the operator table into the workbench, and spw.quest reads from it once it exists.
- Drift rule: the Start strip on `about/domains/spw.quest/index.html` restates each instruction set's *does* and *keeps* (comment above `INSTRUCTION_SETS`).
- Agents do not commit, push or deploy. Deploy is the creator's.
- Measure phones with emulation, not a narrow window.

## Validation

- `npm run check:workers`, which runs the six quest test files and `carry-specimens.mjs --check`.
- `node --check` on touched files.
- Phone stills through the harness for any change a reader sees.
- For C, a real install on a scratch repository through `spw:doctor`.
