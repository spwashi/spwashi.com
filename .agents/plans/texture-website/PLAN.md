# texture.website — realm packs, dimensions, and a tour of the web's tropes

**Asked (2026-11-11).** The creator: make texture.website useful for lore.land's assets; clonable realm packs per account, spwashi first, the folios as textures; textures updated and edited algorithmically; shaders and frames as a product surface with unlockables, collectibles and drops; a more extensible URL; a set of creative textures and a set of broad, simple ones; intricate neogenres; Spw expressions as navigation across the ecosystem. Not a fan of the first seven textures or of /tomorrow as a route: the page should feel like an academic graphic-design slide whose dimensions are tuned in a minimal, geometric interface, days ahead or behind among them. Discovery partly by guessing, later read through autonomous.feedback. Packs that theme other sites, carried on a Spw card. A test bench for components, designs and shaders. A tour of HTML features and tropes, documented on trope.wiki. An architecture other domains can repeat.

**Status 2026-12-23.** Next is **the table**, designed on 2026-12-23 and not built: a page where whatever is selected takes the material (*The table*, below). `workers/texture-website` is files only (`cluster.json` tier files), live at texture.website since 2026-11-11 (`01ce47b2`). **Landed December 2026:** shared radial symmetry seed geometry with `mutex.buzz` (`a68435887`), typography/mode-tempo/social-framing-preset overhaul and UI jazz reference pool (`599312c57`), and distinct living-material slice cuts across the site (`6159750e2`), alongside the December 3 reference-to-material and craft passes. `src/vocabulary.js` holds the classes, materials, ladders, techniques, pivots, and views; `src/raster.js` draws each tile; `carry.mjs` writes the readings; `assets/texture.js` reads the address in the browser. Direction caches: `.spw/caches/texture-website-redesign-2026-11.spw`, `.spw/caches/ecosystem-direction-2026-11.spw`, `.spw/caches/material-reference-cohesion-2026-12.spw`, and `.spw/caches/multimodal-midjourney-svg-spw-theory-2026-12.spw`. Next interleaved commits (Lane C, W1–W4): **TW1** (T1–T2 scripts-off `tile` & `exclude` pivots), **TW2** (T6 four-slot collectible `~material[...]{layer}(scene)<format>` handles with `MARK_OP`/`BRACKET_OP` parity), **TW3** (`vocabulary.json` fill bridge to `factshift.center`), and **TW4** (Midjourney V8.2 `--sref` jazz-pool session & hue-bias settlement).

## The table (designed 2026-12-23, nothing built)

The creator, over four pictures: "I'd like to enhance the social design of texture.website"; it "should be more useful for more compelling composition, visual editing, interesting layouts, perhaps sticker and layering culture"; an ornamental page frame "could be sliced or algorithmically composed"; and "images like these as backgrounds for common shapes like speech bubbles, hearts, smiley faces, etc".

operation: align (a site about surfaces with something a person can make on one)

**One rule, taught once: what is selected takes the material.** Pick a shape, a word or the ground, then press a material, and it is cut from that. The same press does the same thing to anything on the table.

- **Pieces.** Shapes everyone knows (a speech bubble, a heart, a smile, a star, a tag, a torn strip), the creator's own cutouts first among the figures, and words set on any of them. A picture of your own can be a piece. Each has a die-cut border, as a sticker does.
- **What a hand does.** Drag, size, turn, flip, send behind, see through, copy, take away, undo. Every one of these also has a key and a button, and a strip of layers names what is on the table in order.
- **Hot spots.** A calm picture can carry a few closed shapes that take a texture when reached: the same rule at a place in a picture (asset-prompts, `hot_spots`).
- **Layouts a press can lay out:** pile, fan, quilt, ring, drift, garland. Each shows where the pieces would land before it is kept.
- **Light:** even, window, dusk, lamp, water. One light for the whole piece.
- **Frames:** none, paper, painted stage, stamp edge. A frame is sliced, so it grows with the piece and its corners stay whole.
- **Shapes of the sheet:** 1:1, 4:5, 9:16, 16:9, saved as a picture.
- **Listening.** A piece can be played as a score, left to right, height as pitch, material as voice.
- **Passing it on.** The address is the piece, so a link opens it on another table. The line that goes with it: "Add one piece and pass it on." A picture of your own never leaves the browser, and a link says so where one was.

Learned on factshift.center the same day and carried here: pointing at a choice tries it and a press keeps it; a dashed shape shows where a dropped picture will go; ink is chosen from how light the material under it is.

| ID | Proposed subject | What it holds |
|---|---|---|
| **TB1** | `^[table] Let what is selected take the material` | `/table/`: the ground, shapes, cutouts, words, the material rail, light, undo, save as a picture. Reads and works from the address. |
| **TB2** | `+[table] Lay the pieces out, and put a frame around them` | Six layouts, four frames, four sheet shapes. |
| **TB3** | `+[table] Pass a piece on` | Copy the link, add one piece, own pictures held back, the line to share. |
| **TB4** | `~[table] Play a piece as a score` | Sound, started by a press and never on arrival. |

Files, all planned: `workers/texture-website/assets/table/` with `data.js`, `shapes.js`, `piece.js`, `paint.js`, `listen.js`, `table.js`, `table.css`, and folders `m/` materials, `s/` figures, `f/` frames, `l/` lights; the page's HTML from `workers/texture-website/src/table-page.js`; `workers/texture-website/test/table.test.mjs`. Two things to mind: the page's policy allows no inline styles and no `blob:` pictures, so positions are set from script and own pictures are drawn on a canvas; and the page needs a key of its own in the offline worker.

Gate: each piece is looked at in Chrome before it is committed. Whether the table becomes the site's front door, and any deploy, are the creator's.

## The page: a slide with dimensions

- One frame, 16:9, like a figure in a design lecture: a figure number, a title, a caption, the composition, and rulers that name each dimension's value.
- Dimensions, each a query key and a control in a geometric panel: `d` days from today (signed), `s` scale, `a` angle, `g` grain, `w` warp, and per layer its law. The address is always the current state, so any slide can be shared or guessed.
- No route names a day. `?d=+3` or `?day=2026-12-01` does.

## Textures, in sets

- **Broad and simple** (procedural, no image, every dimension tunable): grid, dot screen, hatch, stripes, checker, ramp. Built first, as the neutral ground every pack can use.
- **Creative** (images, chosen by the creator): the folios as spwashi's pack. Candidates are the weeks opened in `public/data/folio-highres.json`, for example "magenta wash pencil eye", "late night scene workshop", "dang literal boon land". Scene use leads: each texture says which scene it furnishes (a wall, a floor, a sky, a costume, a page).
- **Neogenres**: a pack can be a genre in the making, named by its materials and laws, so a pack is a proposal for a look.

## Realm packs and accounts

- A realm is an account's library, at `/@spwashi/`; a pack is a named subset, `/@spwashi/folios/`. Packs are files: a pack's `.json` lists its materials, laws and frames.
- Cloning is copying a pack's file into another realm under a new name, with its lineage kept in the file. No server accounts at first: a realm is a folder carried at build time, and spwashi is the only one until others are invited.

## Shaders, frames, drops

- A shader is a named algorithmic edit (an SVG filter or a fragment program) with its dimensions; a frame is a border and its typography. Both are files and both are collectible.
- Drops: a pack, a shader or a frame released on a close, at a dated address; unlockables are revealed by a Spw line carried in (a static map from line to item, as in `.spw/caches/pie-loop-memory-2026-11.spw`); nothing is gated that must stay private.

## Across the ecosystem

- **Spw as navigation**: a pack's line (`~folios[spwashi]{magenta-wash, ...}`) on a card; carried to another site, that site's pages read it and theme themselves for the day, or keep what the reader pinned.
- **Discovery by guess**: any word in a path is tried as a material, a pack or a realm; a near miss answers with what is close. Guesses that miss are worth reading: later, the cluster's inbox (autonomous.feedback) can count them, with the reader's consent, never their identity.
- **A test bench**: each pack and shader renders a fixed set of components (a card, a button, a quote, a table) so a design is tried on real parts.
- **A tour of HTML**: each slide can be one HTML feature or web trope (details and summary, the dialog, popover, the marquee's memory, the guestbook, the hit counter) drawn in the pack's material; each links to its trope.wiki entry, so trope.wiki documents what texture.website shows.

## factshift.center as the design table (planned 2026-11-11)

texture.website says what a surface is made of; factshift.center arranges things in space. Together they are a design tool:
- **One line, two readings.** A composition's Spw line (`sea-glass{~frost-ferns}[lamplight, worn, as-found]`) opens on the canvas by `?spw=`, as every texture card already writes it; a canvas body led by a material word takes that material's sketch as its fill, read from `/vocabulary.json`.
- **One table of marks.** The canvas's laws and texture's relations are the same nine marks; publish one `laws.json` both read, so `~` drifts on the canvas and drifts through in a prompt.
- **Arrange, then prompt.** Bodies placed on the stage become a scene prompt (what is beside, above, inside what), and a canvas still becomes a square style card marked with its day.
- **Steps:** a "canvas" action on the card; the canvas reading `vocabulary.json` for fills; the shared mark table; a scene prompt from a canvas line. Each lands in its own repository (the canvas app is its own); feel stays the creator's to judge.

## brainstorm.monster as a character workshop for lore.land (planned 2026-11-11)

- **What it is.** brainstorm.monster, a held name today, becomes a workshop where a character is drafted as materials and traits: a costume from texture's textile and metal classes, a palette from a style card, a scene from StoryDesigner@, a sheet in the RPG character-sheet form the site already uses as a profile.
- **What it is not.** It drafts tools and prompts, not lore.land's characters: lore.land's cast and its character designs are the creator's and its agent's (Lndr's design is the creator's to redo). Characters drafted here are composites, never identifiable people.
- **The handoff.** A character leaves as a Spw card (a line and its square card) carried to lore.land by `#spw64`; lore.land decides what to accept. Asks for lore.land go to its agent, never as edits from here.
- **Steps:** brainstorm.monster as a file-only unit (the runbook's held-name step, carried with `workers/lib/carry.js`); a costume ladder set in texture's vocabulary; a character card; the handoff format agreed with lore.land's agent.

## A pattern other domains repeat

A domain in focus gets: a files-only unit (`cluster.json` tier files), a material or content list in `src/`, a carry that writes every reading by extension, a page that reads its address in the browser, a fingerprint before and after (`npm run workers:fingerprint`), and a plan here. texture.website is the first; attention.productions and the held names follow it in `.agents/plans/ecosystem-architecture/PLAN.md`.

## Slices

1. **The slide and its dimensions** (landed 2026-11-11, d8e85d6a). **Then a prompt studio** (2026-11-11): the seven image textures retired; `src/vocabulary.js` holds 65 material words in ten classes with qualities and science notes; any path word is a material; marks are relations in the sentence; plain sliders gave way to word ladders (scale, light, wear, process, scene, format), each word written into the prompt, with rolls and class neighbours to swap; the sketch is a class's drawn base in the word's hue, lit, worn and printed by an SVG filter built from the ladders; the page writes a Midjourney prompt, a plain prompt, a Spw line and the address. Basic tuning sliders wait for spwashi.com's profile framing and card pipeline.
1b. **Pivots, views, techniques** (2026-11-11): the card with readings by extension and ladders in bands with locks; 91 materials in eleven classes (phenomena added: frost ferns, salt bloom, oil sheen); a lens ladder of genres in the making; ten pivots (invert, permute, weigh, chaos, weird, stylize, raw, sref random, seed, lens), each teaching a technique tied to Midjourney's docs, with a record of techniques tried kept in the browser and forgettable; three views as a first path word, `minimalist@`, `prompt-engineer@` (the prompt's anatomy) and `story-designer@` (a setting, a moment and a trace); no model version written, so the account's default (V8.2 by third-party guides) applies.
1a. **Formerly**: `?d=` replaces /tomorrow; the slide frame; the geometric panel; grain and warp as an SVG filter; the broad and simple procedural set.
2. **The spwashi realm**: `/@spwashi/` and the folios pack, once the creator chooses the folios and their scene uses.
3. **Shaders and frames as files**, with one drop.
4. **The component bench and the first HTML tour slides**, each linked to trope.wiki.
5. **Packs carried on a Spw card** to one other site that themes itself by it.
6. **Guesses and near misses**, then their count through the inbox. *Near misses landed 2026-11-27:* a path word a slip from a listed material keeps the reader's word and offers the listed one; a neighbour's ladder word (attention.productions' close-up, golden hour, scope) is read as its nearest rung and the address rewritten in this site's words (`workers/lib/near-word.js`, `NEAR` in `src/vocabulary.js`). The count waits on the inbox. *Tuning, 2026-11-28:* a palette ladder (a gradient map, inks borrowed from the set), a split view against the drawn materials, keep and roll beside each ladder's name, and the light's direction set with attention.productions' lamp (from=, a round trip that keeps the reader's address).

### The technique curriculum — 2026-11-12

The studio teaches by changing one thing, so its curriculum is its pivots. Read 2026-11-12: ten pivots reach nine of eleven techniques (`invert` and `lens` both teach describe), so the count "n of 11 tried" (`assets/texture.js:339`) can never pass 9; `tile` and `exclude` have no pivot. The pivots and ladders sections ship `hidden` (`carry.mjs:94–95`) and appear only when the script runs.

- **T1 · Every technique reachable.** A `tile` pivot (the format ladder turned to tile, saying what `--tile` does to an edge) and an `exclude` pivot (`--no` with one quality of the ground material, saying that `--no` is a weight of -0.5). Each says its technique in one line, as the others do. Gate: the two lines' wording. Check: `node --test workers/texture-website/test` gains "every technique has a pivot".
- **T2 · Read with scripts off.** carry.mjs writes the pivots and techniques as a list of plain links into the page (each pivot an address with its key), so the curriculum reads and works as links before the script dresses it. Gate: none. Check: carry `--check`; the page with scripts off.
- **T3 · Practice named, not counted.** The tried chips stay in the browser and forgettable. A technique tried shows its source link beside the chip, so the next step is reading Midjourney's own page. Gate: whether the count stays at all. Check: a local preview.
- **T4 · The Midjourney session.** The creator, in a browser on the Midjourney site: one prompt with no image, with a material's tile as `--sref`, and with a grey tile of the same pattern. Settles whether 384px sixteen-tone tiles are taken and whether the word-hashed hue pulls the result (`.spw/caches/texture-website-redesign-2026-11.spw#wonder_texture_hue_bias`). Gate: the creator's account and time. Then hue by word, class or named colour.
- **T5 · Deploy the reading for models.** `assets/llms.txt` names the images, the square card and `day=` in the repo (2026-11-12) and not yet live. Gate: the creator's deploy.

### Collectible syntax affordances — 2026-11-17

`attention.productions` (`src/compose.js`) already turns a single Spw expression (`!shot[close-up]{subject}(lamplight)<85mm>`) into interactive, script-off `<a class="slot">` handles wrapped in `<span class="br" data-op="...">` with horizontal drag scrubbing (`MARK_OP` / `BRACKET_OP`). `texture.website` represents the `$` / `~` material-ladder cluster in the ecosystem and can converge on the same collectible syntax without breaking file-only serving:

- **T6 · Four-slot collectible expression & inline slot handles.**
  - **Full slot envelope:** Bring `(scene)` and `<format>` into `spwLine` (`~material[light, wear, process]{~layer}(scene)<format>`) so exported cards and `?spw=` / `#spw64=` links preserve every chosen ladder slot instead of leaving `(scene)` and `<format>` outside the Spw line.
  - **Direct slot handles:** Render each slot wall with `data-op` (`[` `]` mode, `{` `}` layer body, `(` `)` scene, `<` `>` format, `~` / `$` mark) and clickable/scrubbable `<a class="slot">` controls matching `attention.productions`, functioning as plain `href` ring-steps when JavaScript is off and horizontal 28px scrubbers when JavaScript runs.
  - **Collectible cards & realm packs (`#spw64=` / `.spw` / `lore.land`):** Allow downloading or opening any composition as a `.spw` specimen card (`#>texture_card ~material[...]{...}(...)<...>`) on `spw.quest/pivot`, `factshift.center` (where leading material names seed SVG/tile fills), and `lore.land` pack previews.
  - **Harmonic & modular tile geometry:** Express SVG procedural grid/hatch/stripe/angle ratios (`d`, `s`, `a`, `g`, `w`) and aspect ratios (`16/9`, `3/2`, golden-angle offsets) as reduced integers/convergents alongside free scalars so visual grain parameters share the workbench's `readNumberForm` ratio vocabulary.

Validation: `node --test workers/texture-website/test`, `npm run check:workers`, `npm run check:local`; a local preview of each slice before deploy, which is the creator's call.


## Reference-to-material pass — 2026-12-03

- Public goal: carry the reviewed ink-bloom and enamel references into selectable style references, palettes, and distinct seamless material sketches.
- Scope: texture vocabulary and raster generator, generated worker assets, responsive material specimens on Home, the material guide, and the prompt bench, and focused validation.
- Validation: worker carry check and tests; image paths and responsive dimensions; site local checks. Existing folio scans remain the default elsewhere.

## Material craft and reference studio — 2026-12-03

- Goal: give each material craft handles that affect its prompt, expression and optical approximation; keep room themes separate from palette grading.
- **Surface:** texture craft, palette, local study library and shared attention palette carry. Local study files remain in the browser and are removable; public style URLs are explicit.
- **Validation:** worker carry and tests, parser checks across the material catalog, local ZIP verification, browser design probe and local repository checks.

## Proposed Commits (Interleaved · Lane C)

These follow the table. Coordinated in [ecosystem-architecture](../ecosystem-architecture/PLAN.md#interleaved-implementation-matrix-2026-12---2027-q1). Disjoint from Lanes A, B, and D.

| ID | Wave | Proposed subject | Touch & gate | Verify |
|---|---|---|---|---|
| **TW1** | W1 | `~[texture] Add tile and exclude pivots as scripts-off curriculum links` | `workers/texture-website/src/vocabulary.js`, `workers/texture-website/carry.mjs`, `workers/texture-website/assets/texture.js`, `workers/texture-website/test/` (T1 + T2: 11/11 techniques reachable with JS off). Gate: none. | `node --test workers/texture-website/test && npm run check:workers` |
| **TW2** | W2 | `+[texture] Emit four-slot collectible Spw cards with inline slot-scrub handles` | `workers/texture-website/assets/texture.js`, `workers/texture-website/carry.mjs` (T6: `~material[...]{layer}(scene)<format>` + `MARK_OP`/`BRACKET_OP` parity with `attention.productions`). Gate: browser preview. | `node --test workers/texture-website/test && npm run check:workers` |
| **TW3** | W3 | `^[texture] Publish laws.json and vocabulary.json bridge for factshift.center fills` | `workers/texture-website/carry.mjs`, `workers/texture-website/src/vocabulary.js` (exposes shared 9-mark law table and material fill sketches consumed by Lane C `factshift-center` **FS5**). Gate: none. | `npm run check:workers` |
| **TW4** | W4 | `?[texture] Settle Midjourney V8.2 384px tile --sref hue bias and publish spwashi folio realm` | Creator Midjourney V8.2 session (T4, `wonder_texture_hue_bias`) + `/@spwashi/folios/` realm pack once creator picks folios & scene uses. Gate: creator session. | `node --test workers/texture-website/test && npm run check:workers` |
