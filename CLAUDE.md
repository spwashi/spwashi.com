# CLAUDE.md — Claude adapter for spwashi.com

This adapter emphasizes one focus. AGENTS.md is the gate. Any model still follows Open first.

## 🛡️ Emphasis: Constitutional Rigor

- Semantic HTML5 landmarks, headings, WCAG AA contrast, keyboard parity.
- 44px (`--touch-target-min`) is the ground-control target on coarse pointers outside `[data-spw-floating-chrome]`; AA floor is 24px or spacing (inline exempt). Pocket chrome keeps `--touch-target-compact`.
- No new `data-spw-*` families; map onto existing stems in `.spw/site.spw`.
- HTML/CSS carry reading; JS is progressive. Smallest honest surface—don't rewrite untouched markup or flatten magic copy.
- Local files before network. No `npm audit` or new packages without human review.
- `check:agents` word budgets are the block. Do not Read a PLAN.md over ~200 lines unless Open first named it.
- Explore/plan do not write. Share the tree with read-only fan-outs or disjoint slices; never `git stash`.

**Sense (cheap first):** `npm run sense -- copy`, `npm run sense -- nouns`, `npm run sense -- signals`. Run `npm run spw:integrity` only when `.spw` citations moved (~80s; pre-push checks the diff's citations, the nightly run all of them).
**Verify:** `npm run check:local` · `git diff --check` · `node --check` on touched JS.
**Commits:** close with `#[episode]{ ~[scene]{} ![change]{} *[verify]{} }` (`.agents/plans/history-reflow/PLAN.md`).
