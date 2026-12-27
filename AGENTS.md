# AGENTS.md

`spwashi.com` is a hand-authored static site: route HTML, layered CSS, progressive JavaScript, and `.spw` files that hold the concepts. Copy leads with the person: _"I'm Spwashi. I build software and make art."_

## Work

1. `npm run sense -- find <words>` names the tool or the document for a task.
2. Change the smallest file that owns the thing: route HTML for copy and structure, shared CSS before route CSS, JavaScript only where HTML and CSS cannot, `.spw` when a concept outlives the patch.
3. `npm run sense` reads your diff and names the checks that can judge it. `npm run sense -- diff --run` runs the quick ones together and prints one answer each. Add paths to judge only your files.
4. `npm run check:local` before a commit. The pre-push hook runs it again on the pushed commit.

What no check can tell you:

- **Others are working here.** Sessions share this tree and commit to `main`. Look at `git status` and `git log` before calling a regression yours. Stage only your files. Never `git stash`.
- **Explore/plan do not write.** Patch is the only role that does (`npm run harness`).
- **Finish what was authorized.** Plans are hypotheses; test them against the tree. Skip any PLAN.md over 200 lines unless a table below names it.
- **Ask before** a push, a deploy, a new npm package, or landing a change to how something feels in motion.
- **Keep** existing copy, links, analytics and metadata unless the task is about them.
- **Green is not proof.** Stale CSS bundles and fixtures that moved with their host both pass `check:local`. Look at the page.

## Words

One word for one thing. `check:agents` refuses the retired ones.

| Word | Means | Retired |
|---|---|---|
| voice | copy that is the work: Spwashi speaking, a story, a line meant to be kept. Ask before rewriting it. | "magic copy" |
| apparatus | copy that runs the page: labels, hints, counts, notes on provenance. Cut it freely. | |
| instrument | a command that answers one question and changes nothing | |
| gate | a check that blocks | |
| receipt | the saved output of a run | |
| owner | the one file a rule lives in; everywhere else cites it | "honest surface" |
| still | one captured view, by id (`about-opening`); a family like `home-hook` is many | |
| slow | takes over 30 seconds; say how many | "is dear" |

Name one operation per patch. **cache** writes a finding down. **audit** measures and changes nothing. **align** makes two things that disagree agree. **prime** sets up a question for later. **contract** states a rule and the check that holds it. **archive** retires.

## Sense first

An instrument beats a rule. `npm run sense -- list` has them all; four are easy to miss:

| Question | Instrument |
|---|---|
| Does this `.spw` parse without recovery? | `npm run sense -- spw` |
| Who writes to the page root on arrival? | `npm run sense -- roots` |
| Did ink or pocket chrome move? | `npm run sense -- ink <still>` |
| What has the gate been saying? | `npm run sense -- signals` |

## Open first

**Copy and language**

| Task | Open |
|---|---|
| page copy, measure | `.spw/conventions/copy-flow.spw` |
| naming copy, voice, tone | `.spw/conventions/copy-accessor.spw` |
| copy as a place; no `.spw` twin per route | `.spw/caches/copy-hypermedia-key-2026-09.spw` |
| Spw operators, braces, v04 (not `body[data-spw-features]`) | `.spw/language/feature-utilization.spw` |
| writing `.spw`: algebra, tokens, claims | `.spw/language/scholarly-expression-utilization.spw` |
| new `.spw` meaning, operations | `.spw/conventions/semantic-capacity.spw` |
| creative capacity, preference | `.spw/caches/creative-capacity-2026-09.spw` |

**CSS, attention, chrome**

| Task | Open |
|---|---|
| first paint, `@layer`, flow ownership | `.spw/conventions/css-instruction.spw`, `.agents/plans/core-css-spend-cut/PLAN.md` |
| what loads when | `.spw/conventions/stylesheet-ecology.spw` |
| literate CSS, selector kinship | `.agents/plans/css-architecture-readability/PLAN.md` |
| a module that never mounts | `.spw/audits/module-selector-depth-2026-09.spw` |
| ink and light against attention | `.spw/conventions/attention-field.spw` |
| stills, germs, capture packs | `.spw/conventions/component-capture-pipeline.spw` |
| wonder, ornament, doctrine | `.spw/conventions/wonder-architecture.spw` |

**Plans, agents, commits**

| Task | Open |
|---|---|
| commit wording, history | `.agents/plans/history-reflow/PLAN.md` |
| several routes or a shared layer | a plan under `.agents/plans/<slug>/` |
| art, music or collaborator offers | `.spw/conventions/model-guided-refinement.spw` |
| work across disciplines | `.spw/conventions/daily-kernel.spw` |
| churn that keeps returning | `.spw/caches/history-conflict-strands-2026-09.spw` |
| agent and editor environment | `.agents/plans/agent-optimization/PLAN.md` |
| roles, write-deny | `.spw/conventions/agent-ecology.spw` |
| what always-on context costs | `.spw/caches/agent-markdown-spend-2026-09.spw` |
| misses another agent verified | `.agents/MEMORY.md` |
| build, deploy, skills | `.agents/README.md` |

## Commits

`symbol[scope] short claim`, then prose, then one closing `#[episode]{ ~[scene]{} ![change]{} *[verify]{} }` written in clean Spw algebra (atomic tokens and quoted receipts, parseable by `spw-workbench-reader.js`). Read a full recent body first (`git log -1 --format=%B`). Precipitate multi-model reasoning into falsifiable wonders, `.spw` caches, or scene intermediates—never raw chat dumps. When a page changes, stage it, run `npm run manifest:staged`, and commit the search index, its stamp and the expression list with it.

## Markup and style

- Public nouns: `.spw-frame` with `data-spw-kind="frame"`, `a.spw-chip[data-spw-operator]`. Never `.site-frame` or `.operator-chip`.
- Copy units: `data-spw-copy-unit`, with an optional `data-spw-semantic-expression`. There is no voice, tone, style or wonder-type attribute, and no new `data-spw-*` family without its owner in `.spw/site.spw`.
- Layers rank rules; they do not schedule loading: `reset → tokens → shell → typography → grammar → components → systems → routes → handles → effects → ornament`. Tokens live in `public/css/tokens/core.css`. Never edit `public/css/bundles/`.
- Never `contain: layout` or `position: relative` on `html` or `[data-spw-floating-chrome]`. Never derive `--spw-attention-opacity` on `:root` from `--charge` or `--spw-resonance`.
- Settings are written by `public/js/kernel/site-settings-engine.js`, never straight to `localStorage`. JavaScript reading order: `public/js/README.md`.
- No runtime frameworks. Root-relative links. Semantic landmarks, real headings, `alt` text.
- `el.dataset.spwFooBar =` writes an attribute that a search for `data-spw-foo-bar` misses. `rg` skips `.spw` and `.agents` without `--hidden`.
- `.spw/_workbench` is a read-only mount. Consume its parser; do not fork its grammar.

`data-spw-operator` names what its sigil does: `#>` frame, address a handle · `?` wonder, open a probe · `^` integration, lift a register · `~` potential, hold a path open · `@` perspective, take a view · `!` action, commit a move · `>` concept-edge, project outward · `<` concept, open a topic · `[ ]` mode, pick a variant · `{ }` direction, hold a practice · `( )` scene, stage the middle. `~` is not a generic link. New operators start in `public/js/kernel/operator-detection.js`.

## Who loads this file

Codex, Cursor and Copilot read it themselves. `CLAUDE.md` and `GEMINI.md` import it, because their hosts stop at their own file. An adapter adds one focus and nothing this file already says. No adapter for your model: this file is enough. A nested `AGENTS.md` overrides it for its folder.
