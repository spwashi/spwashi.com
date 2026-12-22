# Verified misses

Things an agent got wrong here and another confirmed. The rules themselves live in `AGENTS.md`; this file keeps the evidence.

Longer notes: [cognitive texture and liminality](project_spw_cognitive_texture.md) · [precipitates and projections](precipitates_and_projections.md) · [operator corrections](feedback_spw_operators.md) (`$` substrate, `&` subject, `_` label or escape) · [selections as labeled braces](project_selection_as_braces.md).

**Rendering**

- **A renamed class fails silently.** `.site-frame` → `.spw-frame` (`b0a04492`) left six module selectors matching nothing for weeks, with no error. Search the current HTML for whatever a selector claims to match. `npm run sense -- nouns` covers the catalog; it reads pages as authored, so an element a script adds counts as missing.
- **One screenshot disproves nothing.** `contain: paint` with an identity `transform` on `.frame-panel` looked like the cause of an intermittent blank render. Repeated fresh tabs showed it was not.
- **The 44px floor is not for floating chrome.** A components-layer `:where(button)` minimum beats compact shell chrome while `check:local` stays green. `[data-spw-floating-chrome]` and `.spw-section-handle-shell` keep `--touch-target-compact`. See `.spw/caches/touch-control-class-2026-09.spw`.
- **"Don't verify the visuals" is a finding, not a waiver.** A session skipped them while its change sat beside another session's uncommitted bundle. When ink or floating chrome moves, capture one still.

**Instruments**

- **`home-hook` is a family of stills.** Passing it ran twelve captures, hit closed tabs, and was reported as sound. Pass one id. See `.spw/caches/still-recipe-agency-2026-09.spw#sr-007`.
- **An audit's P1 list is not a patch list.** Compact tokens restated in later layers are deliberate. Merging the TOUCH, GESTURE and progression selectors makes inspection lie.
- **Valid can be thinner.** A generated plan `index.spw` passed its check while holding less than the hand-written file (`239bca44`). Compare before swapping.
- **Linters stay green on `.spw` the parser only recovers from.** `npm run sense -- spw` reports the recovery.

**Working in the tree**

- **`'!_workbench/**'` does not exclude the mount.** Use `'!**/_workbench/**'`.
- **Move a `.spw` file with a rename that re-aims citations:** `npm run spw -- refactor .spw .agents --rename path:from=to`, dry run first. It leaves markdown and HTML alone.
- **Answers left in `/tmp` are lost.** Put them in the `.spw` cache that asked. Never interrupt another session's processes.
- **Expect `components/surfaces.css`, the module catalog and `AGENTS.md` to move under you.** They are where sessions collide.
