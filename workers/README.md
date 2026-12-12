# Site cluster

Source for public hosts that are not the GitHub Pages origin.

`spwashi.com`, `resume.spwashi.com`, and `lore.land` stay Pages. Do not attach a Worker to those.

## Units

Inventory is `cluster.json`. Each unit is `workers/<id>/` with `wrangler.jsonc` and `src/index.js`.

| Unit | Hosts |
|------|--------|
| `smut-today` | `smut.today` |
| `autonomous-feedback` | `autonomous.feedback` |
| `spw-quest` | `spw.quest` |
| `factshift-center` | `factshift.center` — snapshot of app.factshift.com `0.0.2-alpha`. Local source checkout: `workers/factshift-center/app` (gitignored) |
| `wap-mom` | `wap.mom` |

`site-hub-next`, the script that sends `www` on the held names, `mutex.buzz`, `tealstripesvibes.com` and `attention.productions` to the apex (302), is its own repository, kept off GitHub. Check it out at `workers/site-hub-next` (gitignored here): it imports `workers/lib`, `workers/doors` and two units' modules by relative path, and `check:workers` runs its tests when it is there.

Each held name (`boon.land`, `bane.land`, `bone.land`, `rpgwednesday.shop`, `trope.wiki`, `newyear.life`, `brainstorm.monster`, `spw.rest`, `spwashi.biz`, `spwashi.click`) is its own files-only worker, `workers/<host-with-hyphens>/`, carried by `workers/doors/carry.mjs` from the set in `workers/doors/` (the names, their doors, and `ecosystem.json`, which attention.productions, mutex.buzz and tealstripesvibes.com carry too). A file does not count toward the account's daily Worker requests (error 1027). On 2026-11-24 the apex route for each of those hosts points at its file worker. `www.*` still points at `site-hub-next` and redirects to the apex, and that redirect counts.

`wap.mom` is Wondering About Pi: a periodical of record about π and pie, with
The e Supplement bound in, and the straight man of the WAP clown lore. It plays
everything earnest; only the domain winks. Issue n of a series is its constant
to n decimal places (π: 3.1, 3.14, …; e: 2.7, 2.71, …). Every word lives in
`src/room.js`, the writers' room, edited in conversation and on stream: house
style, open questions, the four Uses dimensions, series, departments,
corrections, and issues that move from `open` to `draft` (printed as a galley
proof) to `set`. An issue may carry a figure: an instrument drawn by one kit in
`src/figures.js` that the server prints with a GET form (so it works with no
script) and `/figures.js` sends to the browser under `script-src 'self'` (so it
follows the hand). Other modules: `catalog.js` (numbering), `layout.js` (type,
mastheads, the e^iπ + 1 = 0 printer's mark), `pages.js`, `feeds.js` (`/feed.xml`,
`/sitemap.xml`, `/now.json`), `cabinet.js`. Magazine surfaces: `/contents/` by
department, `/colophon/`, `/corrections/`, `/room`, and per issue an offprint
(`/{slug}/offprint/`) and a clipping (`/{slug}/clip/`). There is no membership
yet. The cabinet stays behind `CABINET_KEY` only to read and discard filings
received before the form closed.

`spw.quest` serves a pinned workbench initialization recipe at `/init`, `/init.md`,
and `/llms.txt`, with `/quest.json` and `/prompts.json` for structured consumers.
Its requests do not probe feedback origins. The homepage lets a visitor pick
Claude, Codex, Grok, another agent, or the shell, and copy that set. Git has
its own section. After the sets, "When it worked" lists doctor, the expected
files (`EXPECTED_FILES`, shared with the recipe), and no commit, and "Then"
offers the first-patch prompt. `claude -p`, `codex exec`, and `grok` each receive the same job.

`autonomous.feedback` takes notes about pages on the creator's own sites
(`OWN_SITES` in `src/model.js`). A reader writes at `/{host}/{kind}` (kinds:
`broken`, `confusing`, `missing`, `wrong`, `question`, `appreciation`; older
slugs redirect) and gets a card to save as an image, share, post, or copy.
Nothing is stored, counted, or sent: a card reaches anyone only if its writer
sends it, and it names the page it is about, not the form. `/privacy` says so
in one place. Any other host gets a page saying there is no form for it, and
its files are never fetched. Words never ride in an address. With script off
the card's text sits under "The card as text".

Each site can shape its form with
`https://{host}/.well-known/autonomous-feedback.json`
(`autonomous-feedback.client.v0`): kinds and labels, a heading and intro,
`about`, subjects with common notes and asks, named routes, message contacts
(`contact.bluesky`, `contact.x`), an optional or required name, note bounds,
and theme tokens. The file only configures the host that served it, is cached
for five minutes, and falls back to defaults field by field; colours below
WCAG contrast are replaced. On GitHub Pages built by Jekyll, a `.nojekyll`
file is needed for `.well-known`. spwashi.com's file is in this repo, linked
from the Feedback card on /contact/. The contract and its tests:
`.spw/slices/feedback-desk-flow/index.spw`. Source: `src/model.js` (kinds,
sites), `src/config.js` (client file), `src/pages.js` (rendering),
`src/client.js` (progressive enhancement), `src/index.js` (routes).

Quest and feedback deploy as separate workers, each from its own config, dry
run first; deploy is the creator's. Neither config lists domain routes. After
the first split, point the existing domains at the new script names and leave
the old combined script unused. The feedback worker has no database, no
schedule, and no secrets.

## Shared kit (`workers/lib/`) and unique host voice

Each unit keeps its own typography, layout, and domain medium, while `workers/lib/` holds the shared server, carry, and browser runtime primitives:

- **HTTP & shell (`http.js`, `shell.js`):** `http.js` owns `escapeHtml` and `securityHeaders` (imported by `wap.mom`, `smut.today`, `attention.productions`, `mutex.buzz`, `tealstripesvibes`, `texture.website`, the doors in `workers/doors`, `site-hub-next` from its own repository, and `shell.js`). `shell.js` provides the shared dark/quiet HTML layout and JSON/HTML response helpers for `spw.quest` and `autonomous.feedback`.
- **Static edge carries (`carry.js`, `hold.js`, `png.js`):** `carry.js` renders fixed worker answers and `_headers` to static files verified with `--check`. `hold.js` is the single writer for the two live hold lines (`*holds[cycle]{title}` and `%turn[n/of]{hour}`) shared by `mutex.buzz` and `tealstripesvibes.com`. `png.js` renders deterministic zero-dependency PNG app icons.
- **Peer kit (`peer-kit.js`, `peer-carried.js`, `peer-assets.js`):** Generated by `npm run build:peer-kit` from `spwashi.com`'s `public/css/tokens/core.css`, `public/css/tokens/fonts.css`, `public/js/kernel/operator-detection.js`, `public/js/kernel/gesture-measure.js`, and `public/js/kernel/pinch-text-scale.js`. Carries light/dark tokens, operator/brace colours, canonical gesture/pinch measures (`PEER_GESTURES`, `PEER_PINCH`, `PEER_SCRUB_COMMIT_MODES`), hashed font faces, and `/peer/pinch-text-scale.<hash>.js`.
- **Experiments (`flags.js`):** a site's catalog of experiments, each off until a reader turns it on with `?flags=<id>` (or `#flags=<id>` in a framed page, which keeps nothing). `applyFlags` runs in `<head>` and names the flags on `<html data-flags>`; `flagCss` hides each `data-flag="<id>"` element while its flag is off. spw.quest keeps its catalog in `src/flags.js`; no route lists it.
- **Browser set runtime (`set-ring.{js,css}`, `pinch.{js,css}`, `text-scale.{js,css}`, `text-scale-head.js`, `clean-still.{js,css}`, `slot-scrub.{js,css}`):** Copied byte-for-byte into each participating unit's `assets/` by its carry script and verified by `npm run check:workers`:
  - `set-ring`: the 7-host navigation ring and cross-host expression handoff.
  - `pinch`: two-stage spatial depth pinch (`×1.16` keep / `×1.35` enter, `×0.82` near / `×0.65` up).
  - `text-scale`: pre-paint text size ladder (`70%`–`120%`) bound to `pinch-text-scale`.
  - `clean-still`: three-stage screenshot capture (`studio` → `plate` → `pure`) with idle chrome fade.
  - `slot-scrub`: 28px horizontal bracket/slot scrubbing with a 6px dead zone, one swallowed ghost click after a drag (`swallowsTap`), arrow-key parity, and the host's commit declared on its root as `data-scrub-commit` (`live`, `on-lift`, `prime-then-keep`). The window hears pointer moves only while a press is live.
  - `near-word` (carried at `/lib/near-word.js`): reads a neighbour's word as a host's nearest rung (alias, focal length or aspect, shared word, prefix, slip) and says what had none, so links between attention.productions, texture.website and spwashi.com land where they mean. Each host keeps its neighbours' words in its own vocabulary (`NEAR`).

## Local secrets

Local secrets live in `.dev.vars` (gitignored). Examples may be committed as `.dev.vars.example`.

```
npm run check:workers
```

That check is part of `npm run check:local`.

`npm run workers:drift` asks each host which of its unit's commits it serves: newest first, it fetches the files a commit changed and reads them as that commit's side or the side before, so a host that is behind is named with the commits a deploy would ship. Commits that change only worker code a fetch cannot show are named as such, uncommitted edits a deploy from this tree would carry are named apart, and spw.quest, wap.mom and autonomous.feedback also compare a page their worker renders. A deploy waiting is a decision for the creator, never a failure. The nightly Drift notice asks the same.
