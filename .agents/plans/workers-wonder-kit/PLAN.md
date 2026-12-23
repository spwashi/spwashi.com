# Plan: workers-wonder-kit

**Status 2026-12-22.** The plan owns the set as well as the shell (`workers/lib`: `set-ring.js`, `pinch.js`, `text-scale.js`, `clean-still.js`, `slot-scrub.js`, `png.js`, `shell.js`, `carry.js`, `hold.js`). **Landed December 2026:** shared radial symmetry seed geometry across `mutex.buzz` and `texture.website` (`a68435887`), `texture.website` typography, mode tempo, social framing presets, and UI jazz pool (`599312c57`), living-material slices (`6159750e2`), `mutex.buzz` algopunk lock register and Midjourney V8.2 seed forge (`4cd3763a8`), `spw-quest` specimen re-carry after the Home/Topics/About hub trim (`89154751f`, deployed live), and `factshift.center` cockpit/operads carry (`2212882ad`, deployed live; deploy versions recorded in `wip.spw`; `npm run check:workers` `444/444` green). Earlier 2026-11-27 landings stand: S2 kinship ledger & drift gate, S6 network-first service workers, and S8 shared `gesture-measure.js` / `slot-scrub.js` across `attention.productions`, `texture.website`, and `tealstripesvibes.com`. Next interleaved commits (Lane C, W1–W4): **WK1** (`from=` bidirectional return legs across peers), **WK2** (S4 ring sentences on remaining doors), **WK3** (S5 theme record beside `set-ring.js`), and **WK4** (S7 `brainstorm.monster` + `autonomous.feedback/{seed}` personal loop). Deploy stays the creator's.

**Related:** [ecosystem-architecture](../ecosystem-architecture/PLAN.md) (what may travel, and the stays-home table; cites S3 and S5 here) · [factshift-center](../factshift-center/PLAN.md) and its [hub.spw](../factshift-center/hub.spw) (the canvas's side of the set; HUB.md is its door) · [spw-quest](../spw-quest/PLAN.md) · [texture-website](../texture-website/PLAN.md) · [smut-today-crew](../smut-today-crew/PLAN.md).

Operation: prime. Fixity: experimental.

## Public goal

The workers each carry a whole site. Make the part they share one kit, and keep each site's voice its own. Since 2026-11-16 that shared part includes moving between them: an expression travels from site to site, and each site changes one thing about it and shows it in its own medium.

wap.mom aims at mothers who hold master's degrees and professionals who own verticals and brands; the domain does the wink, the copy earns the reader. smut.today is a daily zine for adults; its wonder is pacing and variety. attention.productions is about the pictures and the shot, never about who makes them. mutex.buzz is the lock: one concept in the frame, a bee, three holds in ordinary words. tealstripesvibes.com is a proof card of stripes.

## Landed 2026-11-16

- File units, so a day's request limit (error 1027) stops nothing static: attention.productions `8980345c`, mutex.buzz `df554bce`, tealstripesvibes.com `fb40c4a9`. Each answers by a Worker Route now (the apex is a CNAME, so a custom domain was refused).
- Installable, readable offline: mutex.buzz `c8e196bd`, wap.mom `47971f2c`, tealstripesvibes.com in `fb40c4a9`.
- The ring `89cae479`: a dot for each host, the one you are on lit; opened, each says in a line what it would carry, and its link carries it.
- The picture's pinch `09a723fe`: factshift.center's thresholds and cue words on the viewfinder, the dial and the stripes.
- The words' pinch `1942a277`: spwashi.com's `pinch-text-scale` through the peer kit, its ladder 70% to 120%, kept on the device and applied before paint.
- tealstripesvibes.com: `/@lock` fills the lock's seed in from the ground an hour at a time `5fc4d357`; the mask as six named chips `7361ab6c`; an escaped `/@` read as written `155b20da`.
- factshift.center: the title attention.productions rolls in a viewfinder `3681aca2`, entering it comes through the lens `f4d44391`, a sent shot plays as its dailies `84740905`; the title mutex.buzz reads the lock `845ea9fe`.

## Design considerations

Read off what shipped on 2026-11-16 and off Grok's note the same day, first HUB.md and now [hub.spw](../factshift-center/hub.spw). This repo's live plans had no such section; the form is the workbench's (cognitive, ergonomic, aesthetic). Where the two readings disagree, the question is a wonder in `index.spw`, not a rule here.

### Cognitive

- **One expression travels; the medium stays home.** A site changes one thing about the line and shows it its own way: the lock spends the hour, the shot spends the viewpoint, the stripes spend which facets show, the canvas spends a joint, the quest spends a slot.
- **What each site spends, changes and shows** (from Grok's `hub.spw` marks and flow, set against what shipped):

  | site | the mark it spends | what the line gains | what the page shows | the ring's carry from the hold, as built |
  | --- | --- | --- | --- | --- |
  | mutex.buzz | `.` the folio, `%` the hour, `!` the hold | the two live lines | one concept, at rest | the ground itself |
  | attention.productions | `@` a viewpoint | the title, regarded as a shot | the viewfinder | `/{title}?shot=close-up&light=lamplight&focus=center` |
  | tealstripesvibes.com | the mask `* # @ ~ . $` | which facets show, one more each hour | the stripes | `/@lock` |
  | factshift.center | brace pairs `{ } [ ] ( ) < >` + interstitials (`. , ; ~> -> \|\| :`), `#>` enter, `^` leave | spatial physics, joint topology, dipole wells | the canvas | `?spw=mutex.buzz` (the pair, then the rule) |
  | spw.quest | `?` / `< >` / one slot | interrogative construct pivot (`~#expect` -> reveal) | the guide / `/build` / `/pivot` | `#spw64=` of the whole rule (hub.spw proposes the pair) |
  | texture.website | `$` / `~` / `[mode]{body}(scene)<format>` | parametric material grain & ladder pack | the material slide & SVG raster tile | a collectible card link (`#spw64=` / `?spw=`) |
  | wap.mom | `%` / `/` (`22/7`, `355/113`) | rational approximation & continued-fraction measure | Archimedes 96-gon periodical & offprints | a plain door (`^pie` / rational specimen) |
  | lore.land | `~` / `=` (`=boon`, `=bane`) / `^ear` | signed valence story shelf & acoustic Pythagorean commas | chapters, shelves, audio scores | external pinned repo (no `workers/lib` copy) |
  | smut.today | `\|\|` / `#` | alternating daily/weekly adult intimacy cadence | a single paced issue | standalone zine card |
  | autonomous.feedback | `?` / `*` / `~#answer` | consentful signal / near-miss -> `result_ref` loop | feedback receipt desk | well-known `.json` schema (`autonomous-feedback.client.v0`) |
  | boon / bane / bone.land | valence `+1` / `-1` / `0` | attraction well / climbing pressure / neutral skeleton | seed themes in `SITE_CONFIGS` | typed domain arrival on factshift.center |
  | brainstorm.monster & trope.wiki | `@trait` / `<grammar>` | hibernating personal `hash + word` idea seed evolved via `autonomous.feedback/{seed}` (S7) & HTML trope glossary | personal ideation monster / web trope glossary | `autonomous.feedback/{seed}` loop + `#spw64` pack handoff |

- **Collectible syntax affordances (`attention.productions` ↔ `texture.website`):** `attention.productions` (`src/compose.js`) already renders each shot's line as interactive `<a class="slot">` handles wrapped in `<span class="br" data-op="...">` (`MARK_OP` / `BRACKET_OP`), functioning as plain `href` ladder links with scripts off and horizontal 28px scrubbers with scripts on (`#>wonder_set_collectible_handles`). Aligning `texture.website`'s `spwLine` to carry all four slots (`~material[...]{layer}(scene)<format>`) and exposing the same slot-handle markup lets `attention.productions`, `texture.website`, `spw.quest/pivot`, and `spwashi.com`'s Home paste/cauldron exchange collectible expressions losslessly via `#spw64=`.
- **Extended wonder across seats (`#>wonder_seats_disagree`):** Disagreements across seats (bracket sequences `<>, (), [], {}` vs `[], {}, (), <>`, operator aliases, `!` action vs `?` non-folding bodies) are retained as structured wonder seeds rather than papered over, pairing pre-reveal `~#expect` prompts with the `kept_open` (`never_closes`) stage.
- **Number theory in the set:** `mutex.buzz` uses golden-angle phyllotaxis (`GOLDEN`) modulo prime `97` (`(index % 97) / 97`) to walk focus points through a hold cycle; `wap.mom` turns `π` (`223/71 < π < 22/7`, `355/113`) into tactile Archimedes geometry; `spwashi.com` (`/topics/math/number-theory/` mod-clock) and `lore.land` (`mod 13`, `16`-step pockets, `log2(3/2)` Pythagorean convergents) anchor these in upstream `spw.quantity-sheet/1` exact rationals.

- **Say it before it goes.** The ring's `says` line names what will arrive before the page leaves ("this vibe as a shot of 'a lamp through teal glass', lit by golden hour"). A link with no sentence is a plain door, and texture.website and wap.mom are plain doors until they have one.
- **One name, three arrivals.** On the canvas, attention.productions typed as the title rolls in the viewfinder, entered comes through the lens, and sent by a link plays as its dailies. A typed Midjourney prompt stays a line. The arrival says how the reader came.
- **Letters are an address, not a label.** `pramgs` read as noise; the card now says "from lantern" and names six facets, lit from the seed or dim on the teal ground. The address keeps the letters.
- **Time is a measure on the line.** `/@lock` lets one more facet through each hour of a hold (`%turn[74/312]{hour}`), so the hold's progress is something the stripes show.

### Ergonomic

- **Pinch the words to size them; pinch the picture to step it.** The words take spwashi.com's own kernel, never started on a link or a button. The picture takes factshift.center's steps: ×1.16 says what is in, ×1.35 goes; ×0.82 says what is out, ×0.65 goes; it settles back when let go. Out past a page's widest step opens the ring. A trackpad's pinch and the + and − keys do the same.
- **Every affordance is markup first.** A chip and a ring entry are links; the script switches in place. Pages read with scripts off.
- **The card gets out of the way.** tealstripes' card and ring fade for a screenshot and wake on a touch.
- **Chrome never jumps.** The kept text size is set in the head before paint; the ring is fixed in a corner a page leaves free.
- **Targets.** The ring and the chips are 44px on a coarse pointer.

### Aesthetic

- **Each site keeps its own voice.** The bee and the hive, the lime viewfinder, the teal stripes. The ring is the one shared object, small and dark, its dots in each host's colour.
- **The cue reads as Spw.** `@shot · ×1.22 → #>keep · medium`, then `#>enter · medium`; the same grammar the canvas prints.
- **A held card is paper on a dark field, and it settles before it replays** (Grok's survey of design posts, 2026-11-16, kept as asks without the attributions, which no one here can open).
- **Motion tells the step and then rests.** The clapper claps once and becomes a slate; the iris closes on the node and opens from the same spot; reduced motion goes straight to the end.

### Operational

- **Files first.** A file unit cannot see the host and must not fetch another origin at request time; it reads one in the page (mutex's `now.json`) or not at all.
- **Cloudflare joins every `_headers` rule a path matches,** so a header is set once per path: a CSP for `/` and another for `/now/`, and no second `Cache-Control` for `/peer/*`.
- **A service worker answers to its own script's CSP,** so it needs `connect-src`; a manifest needs `manifest-src` under `default-src 'none'`.
- **Cloudflare's assets send `/@x` on to `/%40x`.** An address is decoded before it is read.
- **One stale load after a deploy.** Both service workers fetch a page from the network but answer its scripts stale-while-revalidate, and `/*.js` carries a five-minute `Cache-Control`; the first visit after a deploy can run the old script. S6 below.
- **One copy, byte for byte.** Each carry copies `workers/lib` files into its assets; a test fails when a copy drifts; `build:peer-kit -- --check` holds the carried kernel.

## Sense (re-read 2026-11-16)

- `workers/lib/http.js` exports `escapeHtml` (:9) and `securityHeaders`; `workers/lib/shell.js` re-exports `escapeHtml` (:25) and exports `BASE_SECURITY` (:6), `jsonResponse(body, cache, status)` (:27) and `layout`.
- wap.mom and smut.today import `escapeHtml` from `http.js` (`workers/wap-mom/src/layout.js:7`, re-exported at :14 for `feeds.js`, `cabinet.js` and `pages.js`; `workers/smut-today/src/index.js:149`). Each keeps its own `BASE_SECURITY` (wap.mom :16, smut.today :151) and `FAVICON` (:21, :156); wap.mom keeps `jsonResponse(body, extra)` (:299). `workers/README.md` names neither shared file.
- The hold as two lines has one writer, `workers/lib/hold.js`. mutex's `nowLine` and `turnLine` and tealstripes' `lockVibe` call it; a test still holds the stripes' lines to the lock's. factshift's `liveLines` (`workers/factshift-center/app/src/js/ui/mutex-lines.ts`) keeps its own copy.
- `workers/lib/set-ring.js` holds the seven hosts, their colours, attention's lights and the stripes' seeds (held to their sources by `workers/lib/test/set-ring.test.mjs`).
- The ring mounts on three pages. spw.quest, wap.mom, texture.website and factshift.center do not mount it.

## S1. One escapeHtml (landed 2026-11-11, `5229b7b9`)

Both workers import it from `workers/lib/http.js`; each kept its headers, CSP, `layout`, masthead, favicon and copy. The one line for `workers/README.md` naming the shared files moves to S2.

## S2 (proposed). A kinship line in check:workers

One line per unit: what it takes from `workers/lib` and what it keeps (`wap-mom  takes escapeHtml · keeps BASE_SECURITY (script-src 'self'), FAVICON, layout`; `mutex-buzz  copies set-ring, pinch, text-scale, png`). A local copy byte-identical to a shared export fails. Touches `scripts/check-workers.mjs` and one line in `workers/README.md`; verify by reading the lines before and after.

## S3. The hold's one writer (this patch)

- `workers/lib/hold.js`. `holdLines({ cycle, title, since, releasesAt }, moment)` returns the two lines and nothing else. It formats a record and does not parse.
- mutex's `nowLine` and `turnLine`, and tealstripes' `lockVibe` lines, call it. Each carry copies the file to `assets/lib/hold.js`. The source import `../../lib/hold.js` is `/lib/hold.js` in the browser, and the shell keeps it.
- factshift's `liveLines` keeps its copy. The app is its own repository, and `test/mutex-lines.test.mjs` there already holds the strings to mutex's.
- Verify: the unit tests, `carry --check`, `npm run check:workers`. Gate: none.

## S4. The rest of the ring

- spw.quest, wap.mom and texture.website mount the ring with a `says` line each, or stay plain doors on purpose; factshift.center mounts it in the app (hub.spw, slice 3).
- Gate: the creator says which doors have a sentence. Verify per unit as for `89cae479`, and in a browser at phone width.

## S5 (proposed). A theme record beside the ring

Each host's mark and the kind of expression it starts from (`hold`, `shot`, `mask`, `line`, `slot`), carried with `set-ring.js`, so factshift.center can show a typed domain's theme from a record that exists (hub.spw `field` and `path`). Gate: `#>wonder_set_cue_planes`, since the marks are the question.

## S6. One stale load after a deploy

tealstripes' and mutex's service workers fetch navigations from the network and answer every other file from the cache while fetching a fresh copy for next time (stale-while-revalidate, `SW_JS` in each carry); `/*.js` also carries `Cache-Control: max-age=300`. So the first visit after a deploy can run the old script with the new page (seen on `/@lock`, 2026-11-16: "not a vibe" once, then the lock). Options: name the shell's scripts by content, as the peer kit names its own; answer scripts network-first, as wap.mom answers everything; or reload once when a new worker takes control. Touches the two carries' `SW_JS`, their shell lists and perhaps their `_headers`. Verify without a deploy: serve a changed script locally, load once, and see the new one run.

## S7 (proposed). Personal loop: `brainstorm.monster` + `autonomous.feedback` (2026-11-17)

Whereas `mutex.buzz` holds one ecosystem-wide concept per cycle, a collaborator starting an idea wants a personal growth loop without competing for the cluster slot:

- **Zero-ceremony seed (`brainstorm.monster`):** A visitor picks or generates a random `hash + word` identity with minimal upfront thought; it hibernates cleanly if left alone (`.spw/domains.spw#brainstorm.monster`) and wakes when they return.
- **Scoped evolution (`autonomous.feedback`):** They point hopes, notes, and prompts at `autonomous.feedback/{seed}`, reusing the existing card-slip `POST`, `/.well-known/autonomous-feedback.json` config, and `desk.js` tally/compaction pipeline.
- **Creator/digest bridge:** Settled notes (manual live-stream pass or desk digest) evolve *their* monster's parameters on `brainstorm.monster`.
- **Gate:** Creator confirms the first landing surface — either an `/about/domains/brainstorm.monster/` domain card on `spwashi.com` or the `{seed}` namespace contract in `workers/autonomous-feedback/src/index.js`. Verify: `npm run check:workers` (including fresh `workers/spw-quest/carry-specimens.mjs` harvest after route/copy edits).

## S8 (proposed). Unified gesture kernel & slot-scrub contract (2026-11-26)

From [ecosystem-planes-pivots-ontologies](../../../.spw/audits/ecosystem-planes-pivots-ontologies-2026-11.spw) and [ecosystem-roundtrip-architecture](../../../.spw/caches/ecosystem-roundtrip-architecture-2026-11.spw):

- **One gesture measure (`build:peer-kit` S4c):** Carry `public/js/kernel/gesture-measure.js` (dead zone, lock threshold, `swallowsTap`, shared `PINCH_MEASURE` ratios) into the peer kit so `workers/lib/pinch.js` and `factshift.center`'s `scale-cue.ts` stop maintaining duplicate threshold copies.
- **Explicit slot-scrub contract:** Six hosts scrub horizontally (`attention.productions`, `texture.website`, `spw.quest/pivot`, `factshift.center` edge rails, `factshift.center` grain aperture, `spwashi.com` brace gestures) with three distinct commit rules (`live`, `on-lift`, `prime-then-keep`). Standardize their shared geometry (`stepPx: 28`, dead zone, `edge` lean) and require every scrub surface to declare its commit cue visibly so hands never guess whether release writes.
- **Bidirectional `from=` return legs:** Carry a compact `from=` provenance hint on cross-host hops (`spwashi.com` ↔ `spw.quest` ↔ `factshift.center` ↔ `attention.productions` ↔ `texture.website`) so returning to the origin surface stays one tap away with scripts off.
- **Verify:** `npm run build:peer-kit -- --check`, `npm run check:workers`, and a phone pass confirming `swallowsTap` prevents ghost clicks after scrub release. Gate: `wonder_site_starter_first_portable` for peer-kit script additions; `from=` return legs need no gate once wording is plain.

## Proposed Commits (Interleaved · Lane C)

Coordinated in [ecosystem-architecture](../ecosystem-architecture/PLAN.md#interleaved-implementation-matrix-2026-12---2027-q1). Touches `workers/lib/` and worker carries; disjoint from Lanes A, B, and D.

| ID | Wave | Proposed subject | Touch & gate | Verify |
|---|---|---|---|---|
| **WK1** | W1 | `~[workers] Close bidirectional from= return legs across peers with scripts off` | `workers/lib/set-ring.js`, `workers/spw-quest/src/`, `workers/texture-website/carry.mjs`, `workers/attention-productions/` (S8b return-leg parity). Gate: none. | `npm run check:workers` |
| **WK2** | W2 | `~[workers] Mount set-ring with authored says lines on spw.quest and wap.mom` | `workers/lib/set-ring.js`, `workers/spw-quest/src/index.js`, `workers/wap-mom/src/layout.js` (S4). Gate: creator wording on which doors carry a sentence. | `npm run check:workers` |
| **WK3** | W3 | `+[workers] Carry host theme record beside set-ring.js for typed-domain arrival` | `workers/lib/set-ring.js` + sibling theme record (S5; unblocks `factshift.center` typed-domain theme lookup without coupling drawing code). Gate: `wonder_set_cue_planes`. | `npm run check:workers` |
| **WK4** | W4 | `+[workers] Open brainstorm.monster personal seed loop over autonomous.feedback/{seed}` | `workers/autonomous-feedback/src/index.js` + `/about/domains/brainstorm.monster/` (proposed, S7 personal `hash + word` loop). Gate: creator choice of first landing surface. | `npm run check:workers` |

## Boundaries

- No new packages, no framework, no build step beyond the deploy and the carries.
- Routes already linked from outside keep their addresses.
- Do not touch a worker while it is dirty in another session's tree.
- Deploy is the creator's.

## Held

- **wap.mom:** the offices, filing and `/moms/*` ideas were superseded 2026-09-24 by the straight-man periodical in `workers/README.md` (ede9d35e, d156a2cc, d96f6587).
- **smut.today:** consent and adulthood as frame, not banner; pacing over count (3cda8290). Its direction belongs to smut-today-crew.
- **autonomous.feedback:** `/for/{host}` retired 2026-09-22; the desk model lives in `.spw/caches/feedback-product-2026-09.spw`.
- **The canvas's forces and brace matrix** stay inside factshift.center (hub.spw `field`).

## Worker app icon lighting

The seven install marks use upper-left light with material-specific shading. Keep each site's silhouette, icon sizes and launcher safe area. The existing carries or SVG sources own the renders. Review regular and maskable icons at launcher size and run the worker contracts.

At smaller launcher sizes, give the Attention reticle and Factshift plus more weight. Texture's maskable red band sits entirely within the safe circle, which the pixel check verifies across its full width.

The follow-up restores the finer Attention reticle and lighter Factshift plus. Texture uses a full-width cloth hem and tests that the hem stays visible under the mask. Review the full row against the main site's Spwashi app and its separate creator signature before changing the Quest or Spwashi artwork.

The final native bitmap exports are source artwork. The carries check the PNG dimensions and opacity and use the served bytes for cache revisions. Spwashi wears the signature, Quest keeps the frame operator, and Teal Stripes Vibes uses tsv in the launcher. Lore.Land carries its leaf PNGs through its own Pages repository.
