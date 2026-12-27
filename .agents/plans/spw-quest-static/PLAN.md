# Static spw.quest

**Status 2026-12-27.** `workers/spw-quest/export-edition.mjs` stands current through the December 23–24 acorn stage, ten picture readings, and `/pivot` reader script (`carry-pivot.mjs`, `6cd2060c4`). Next slice: carry stateful query handling for `/specimens` and `/physics` in the standalone browser adapter, while keeping the checkout at `../spw.quest` outside this tree.

- Goal: keep an independent, hostable static spw.quest repository (spwashi/spw.quest) current with its source, so its routes can stand alone.
- Boundaries: publish only the standalone site; preserve existing projects and in-progress changes; no host names or deploy mechanics in either repository's docs.
- Surface: `workers/spw-quest/export-edition.mjs` renders each address from the source and writes the generated files, listed with digests in the edition's `edition.json`. The edition owns its adapter (`static/browser.js`), shell (`sw.js`), preview server, tests and `AGENTS.md`; the export never writes those.
- Checkout (2026-12-04): `../spw.quest`, beside this repository, never inside it: the site check walks every `index.html` in the tree.
- Layout (2026-12-04): a slashless room is `<room>.html` (`/learn` → `learn.html`), so existing links, sitemap and canonical addresses hold on a file host with no redirect. Slashed pages stay `<dir>/index.html`.
- Shell (2026-12-04): rules in the edition's `sw.js`, data in generated `static/shell.js`, versioned by a digest of the shell's files. Pages and files are network first; page keys omit queries while file keys retain them. Kept pages can answer server errors; install refuses a reader that misses the pin from `src/shell-pin.js`. The export throws if the shipped reader misses it.
- Validate: `--check` here, `npm test` there (sandboxed shell included); in a browser, the shell installs, opened pages reopen offline with any query, and a changed `static/shell.js` brings the reload offer.
- Next routes to carry: `/pivot`, `/physics`, `/specimens` with a query (bundle their state and render functions, read them in the adapter). `/build` POST with scripts off, `/card.txt`, `/script.spw` and lines as paths still need request-time handling.
