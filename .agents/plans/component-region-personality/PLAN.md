# Component Region Personality

**2026-12-18 · align · tending.** Reviewed 656 local germ observations across 20 routes. Keep the heading as the first reading cue and use a quieter expression label. A selected card keeps a local mark. Route links with a title and summary share their first line on phones. Operator links retain their own component. Software and the domain guides share the same width and count rules. Compare the device measurements in [UI containment](../../../.spw/skills/ui-containment.spw#card_packing_2026_12). Settle deltas combine movement and resizing during capture. The repeated 57–60px changes across eight routes still need attribution on one build before changing shared chrome.

**Status 2026-12-22.** Landed: Waves 0–2 (`c0fa1767`), 656-germ containment review across 20 routes (`2026-12-18`), and the `-650L` Home/Topics/About hub trim (`89154751f`). On 2026-12-22 [render-season-2026-12](../../../.spw/caches/render-season-2026-12.spw) (`2b1d6d856`, `creator_notes_2026_12_22` & `q1`–`q2`) added three concrete component-region imperatives: (1) **Spw-native lens switch** (`craft[.tactile ^fragments ~svg @collaboration]` drawn as one Spw line in `public/css/handles/operators/state-semantics.css`, marks in their own hue, words at reading size, no grey boxes, no feedback chip), (2) **Home & Craft opening packing** (close the hole beneath Home's logo card where two thumbnails float, and stop Craft's lens/pills/tag fighting for the top line above an empty band), and (3) **18 section-material pairings** with paper sheets whose edges hug their lines rather than boxing scans in white cards. Next interleaved commits (Lane A/B, W1–W4): **CRP1–CRP6** below. The three new `data-spw-*` attributes Waves 3–4 proposed stay struck; holds the anatomy vocabulary from webpage-trope-vocabulary.

**Review sitting:** [ui-review-sitting-2026-10](../../../.spw/caches/ui-review-sitting-2026-10.spw) — hubs.hero_children, seams.entrance_copy.

**Entrances:** this plan owns the entrance hubs' real estate, their cards and chips. The words belong to [semantic-copy-depth](../semantic-copy-depth/PLAN.md). [topic-building-blocks](../topic-building-blocks/PLAN.md) may drop the topics visual-studies row and the repeated craft square. The six topic visual cards stay, and Wave 3 is still Services and Recipes.

**Clusters:** [update-clusters-2026-11.spw](../semantic-copy-depth/update-clusters-2026-11.spw). H1 stays next. The instrument in [spw-native-components-2026-11.spw](../../../.spw/caches/spw-native-components-2026-11.spw) spends tokens that already exist: `--grammar-form-open` and `--grammar-form-close` in `public/css/grammar/syntax.css`, and the seat line in `public/js/runtime/page/home-seat-line.js`. Whether the two brace ends get those tokens is `#>wonder_spw_native_brace_ease`. Whether carried words stay on the immediate mount is `#>wonder_spw_native_seat_residue`. Both wait behind H1 and behind cluster C. This plan does not restyle a chip inside a copy commit.

**Related:** [webpage-trope-vocabulary](../archive/webpage-trope-vocabulary/PLAN.md) (archived).

## Harmony across components — 2026-11-05

The creator asked for harmony across components and a visual ecology that can encourage play. The reading is in [chrome-ecology-2026-11](../../../.spw/caches/chrome-ecology-2026-11.spw#harmony):

- **A class renders by its element.** `ornament/whimsy.css:124-130` gives `:where(.spw-chip, button, input[type=button], input[type=submit])` a 5px paper corner and a colour-only transition from the last layer, so `.spw-reward-dock-trigger` (a `<button>`) takes 5px and snaps where `.spw-cauldron-chip` (an `<a>`) stays a pill, and the chip's own radius and timing never render.
- **One role, many shapes.** The floating sheet carries about eight radii (cauldron dialog 1rem, region menu .85rem, concept popover 8px, discovery notice 5px, reward dock .7rem, toast .6rem, folio view .3rem, generic `--shape-control`) while `--shape-floating` is read in 11 files; `--shape-small`, `--shape-panel` and `--shape-medium` are used and never defined; six shadow families run side by side; the discovery notice is light glass on desktop and a hard-coded dark panel on phones (`shell/chrome/adaptive.css:33-46`).
- **Three chip dialects on one screen.** Home at pocket shows rounded pills (Next room), left-ruled bed tabs (Hook, Door, Atlas, Garden) and term chips that carry a left rule, a full border and a dotted underline at once.
- **What holds.** `effects/material.css:186-191` lets route bridges, reason strips and the lens switch take the host's material: one mechanism across families, and the model for the rest.

Weather and furniture, read from lore.land's plans on 2026-11-08 ([lore-land-plans.spw](../ecosystem-architecture/lore-land-plans.spw)): a token that crosses a host is weather, and that material rule is the local case. A literal that stops at the edge is furniture, the undefined `--shape-*` fallbacks and the phone discovery notice's hard-coded panel. A kind stays tellable with motion off. H3 is that read, and it waits on the role wonder. H1 stays next. This plan does its restyling in its own slices.

Proposed principle, the creator's to keep or refuse (`index.spw#wonder_component_region_role_not_element`): a component takes its shape and timing from its role class, never from its HTML element; one radius and one shadow per role, from tokens; one key, taught once (the ornament contract's own words). The first ungated step, a census of the fallbacks behind the three undefined shape tokens, is read below as H1, since defining them changes every place a fallback differs. Every shape change after it ends at a browser demo; [css-cascade-stratification](../css-cascade-stratification/PLAN.md) owns the layer that lets whimsy reach elements, and [color-motion](../color-motion/PLAN.md) owns the timing.

### Harmony slices — 2026-11-06

- **H1 · Census the shape fallbacks.** Read 2026-11-06 (`wip.spw#shape_census`): 22 reads in 11 files outside the bundles. `--shape-medium` falls back to 0.85rem on all three lines. `--shape-small` falls back to 0.55rem except in `effects/debug.css:252` and `routes/surfaces/rpg-wednesday.css:298` (8px). `--shape-panel` falls back to 0.82rem in the shell chrome (`header.css:573`, four in `navigation.css`), 0.75rem in `routes/widgets/care-handle.css:127` and 1rem in `components/cauldron.css:1042`. Proposal: define small (0.55rem) and medium (0.85rem) beside the shape aliases in `public/css/tokens/core.css` (:680-685), where only the two 8px corners move, by 0.8px; leave panel to H2, because care and the cauldron would visibly change. Gate: a pocket still of `/play/rpg-wednesday/` for small and medium. Verify: `rg -c -g '!public/css/bundles/**' -e 'var\(--shape-(small|panel|medium)' public/css` still sums to 22, and the two tokens resolve.
- **H2 · One radius per floating role.** Proposal: the floating sheets in `components/floating-chrome.css` and `components/cauldron.css` read `--shape-floating` (`var(--radius-lg)`, `tokens/core.css:684`), `--shape-panel` is defined once the cauldron's 1rem and care's 0.75rem have been seen beside the chrome's 0.82rem, and the phone discovery notice (`shell/chrome/adaptive.css:33-46`) takes the host's material the way the lens switch does in `effects/material.css`. Gate: a demo at pocket and desktop for the creator's look.
- **H3 · One chip grammar.** Scope the paper corner in `ornament/whimsy.css` §4 (:124-130) by role rather than by `button`, so a chip keeps its shape on `<a>` and on `<button>`, and give `.spw-living-term` one affordance cue instead of three. Chips live in `handles/operators/sigils-and-chips.css`; the term is styled from 13 sheets, its dotted underline in `components/foundation.css` (the candidate-term rule at :1204). §4's snapping motion stays: the creator kept it. Gate: `index.spw#wonder_component_region_role_not_element`, then a demo on `/` at pocket and desktop.
- **H4 · Wave 3 cards on the creator's art.** Proposal: each card opens on one of the creator's scans whose own lettering names the child, the way `a4d43637` matched twelve pages to their scans; `public/data/image-resources.json` `concepts` only shortlists candidates. Wave 5's one-extra rule still binds the services hero (photo :135, landmarks :161). Gate: `index.spw#wonder_component_region_hero_children`.

## A constrained character — 2026-11-10

The creator: the ask card is not a viable professional abstraction. Goal setting is the primitive a person can act on. A community response can disappoint. Intake, the form that receives a need, should dissolve toward RPG Wednesday, with a professional B-side of the same sheet. The interface is the constraint. The record is [character-constraint-onboarding-2026-11](../../../.spw/caches/character-constraint-onboarding-2026-11.spw).

This plan owns the card as real estate. It does not own the words (semantic-copy-depth) and it does not jump H1. The ask card at `cards/index.html#ask-card` still says `card[ask]{need,deadline,budget}`. The character sheet at `tools/character-sheet/` already has identity, pressure, and a bond. The first slice, when the door is chosen, is a reading of those fields beside the ask card: which words are the goal, which words are the limit. No new attribute. No second form. A drawing of the character earns a place when the goal or the limit is readable in it with scripts off. Regional responsiveness is which region is on the page, not a new breakpoint. The open call is `index.spw#wonder_component_region_character_door`.

The paint of the current ask line, in `cards/index.html` and `public/css/components/cards.css`, shows the expression the page already has and opens the canvas and the pivot. It is not the new abstraction.

## Spw-native components — 2026-11-12

`.spw/caches/spw-native-components-2026-11.spw` names the instrument: one expression a reader can say back with scripts off, the mono face for the marks, the delimiter pair as housing. Read 2026-11-12: a component is a class primitive plus a flat passport of `data-spw-*` fields; a frame carries a median of about 14 of them (survey of 223 route files, not re-checked) and only about one frame in eleven carries a `data-spw-semantic-expression`. The one runtime custom element, `<spw-expression>` (`public/js/interface/spw-expression.js:323`), loads only under the crumb rail (`runtime/attention/section-handle.js:1390`) and has no authored instance in any page. `public/ts/component-fixtures.ts` holds neither it nor the home seat line.

- **N1 · Fixtures for the native pair.** The home seat line and `<spw-expression>` as typed fixtures beside the four that exist, so the instrument has a contract before it spreads. Gate: none. Check: `npm run component:check`.
- **N2 · One authored `<spw-expression>`, scripts off.** On one route, the element authored in the page with its slots as plain links, so it reads before any script and the script only adds motion. Gate: the look at 390px. Check: `npm run test:modules`.
- **N3 · Expression first.** On one frame, the slots read from its expression (`readExpressionSlots`, `public/js/semantic/expression-query.js`) stand in for the flat fields that restate them; count the frame's attributes before and after. Gate: whether flat passport fields retire anywhere. Check: `npm run audit:copy:accessor`, `npm run check:runtime`.
- **N4 · Brace ease** waits on `#>wonder_spw_native_brace_ease`, after H1 and cluster C, as the cache says.
- **N5 · Which room a pair is.** The site's braces convention reads `( )` as a scene you step into and leave; lore.land reads `( )` as a gathering where everything arrives together and `{ }` as the room you stand in (`.spw/caches/factshift-paste-grounding-2026-11.spw#rooms`). `[ ]` as the look and `< >` as the way out agree across both. Record which reading this site keeps for `( )` before any component spends it. Gate: the creator. Check: `npm run spw:integrity`.
- **N6 · Spw Card convergence & premise-tightening (2026-12-06).** Primed in [card-trajectory-fruit-2026-12](../../../.spw/caches/card-trajectory-fruit-2026-12.spw) and `.spw/conventions/expression-card.spw`: converge the five separate expression builders (`public/js/runtime/labs/interactive-expression-lab.js`, `public/js/runtime/labs/toolmaker-submissions.js`, `public/js/semantic/cauldron/registers.js`, `public/js/interface/spw-expression.js`, `public/js/modules/cards/seed-card.js`) onto one parsed model (`public/js/semantic/expression-query.js` + `public/js/semantic/spw-workbench-reader.js`) across three altitudes — **Atom** (`a.spw-chip`), **Line** (`<spw-expression>`), and **Card** (`expression-card` in a `{ }` literal well with live joins, empty-slot reading, scripts-off links, and closing-brace `}` cauldron collect). Use atomic card slots (`root[posture]{goal & limit}<conduit>`) to tighten route/offer premises across `[wonder]`, `[brief]`, and `[peer]` before layout or share-card rendering. Gate: N1 + N2 look at 390px. Check: `npm run check:runtime`, `npm run test:modules`.

## Public Goal

Develop meaningful component real estate and region personality across spwashi.com so public copy relates to a growing component ecology — not repeated meta-documentation. Editing-team surfaces should stay inspiration-ready for a media launch; screenshots should remain interpretable by humans and models; copy should be named for later translation.

## Primary Contract

`.spw/conventions/component-region-personality.spw`

## Scope

| Layer | Work |
|-------|------|
| `.spw` | Referentiality tiers, vocabulary register, linking contour, edit waves |
| Route HTML | Hub voice surgery, copy collectibles, contour redistribution |
| Partials | `perspective-pair`, `agent-anatomy`, `leaf-neighbor-rail`, visual-link-card promotion |
| Settings / runtime | ~~Label posture (`named` → `familiar` → `silent`)~~ struck 2026-10-10 with its attribute (Wave 4) |
| Build / catalog | Copy-unit manifest from `extract-site-copy.mjs`; design catalog cross-ref |
| Plans | Bridges to `semantic-copy-depth`, `copy-localization` |

## Out of Scope (for now)

- Full locale rollout (`/es/...`)
- Client-side translation runtime
- Renaming every `data-spw-feature` in the tree (audit first, rename in wave 4)
- Runtime `data-spw-region-personality`, `data-spw-region-voice`, `data-spw-region-gravity-axis`. Those duplicate kind/role/harmony/context/seats. This plan owns copy referentiality, not a new physics family.

## Constraints

- Essential meaning stays in visible HTML (semantic-copy-depth rule).
- Creator-first identity preserved (`I'm Spwashi. I build software and make art.`).
- Agent instructions only in `data-spw-referentiality="agent"` or `technical` anatomy.
- No new npm packages without plan note and review.

## Edit Waves

### Wave 0 — Document and wire (this plan)

- Publish `component-region-personality.spw`
- Wire into `.spw/site.spw`, `.spw/conventions/index.spw`, plans index

### Waves 1–2 — landed

- **Wave 1, public voice.** Landed: the `Operational entry` leak removed from the home hero (`d78d4632`); the services hook merged; tour-guide verbs varied on services, about and tools; perspective-pair reads Holds / First move on public hubs, with terminal labels kept on the specimen at `/design/components/frames/#perspective-pair`. Check: `rg -l 'Objective terminal' --glob '*.html'` returns only `design/components/index.html`.
- **Wave 2, copy collectibles.** Landed: `data-spw-copy-unit` ids and `data-spw-textual-role` (178 pages) with the accessor audit (`c0fa1767`). Still open: `scripts/extract-site-copy.mjs` has no copy-unit reader yet, and the `perspective-pair` and `leaf-neighbor-rail` partials are not in `_partials/`.

### Wave 3 — Linking contour

| Task | Action |
|------|--------|
| Visual cards | Promote `spw-visual-link-card` to `topics/`, `services/`, `recipes/` heroes (2–3 major children each) |
| Chip caps | Split `frame-operators` rows >8 into card grid or collapsible route drawer |
| ~~Link contour attr~~ | ~~Introduce `data-spw-link-contour`~~. Struck 2026-10-10: no new `data-spw-*` families; map the contour onto existing stems in `.spw/site.spw` if it is needed |
| Query intent | Add tuning links on `topics/`, `play/` where posture variants help |

### Wave 4 — Leaves, familiarity, vocabulary

| Task | Action |
|------|--------|
| Leaf template | `leaf-neighbor-rail` on topic leaf routes via template partial |
| Glossary specimens | `perspective-pair`, `agent-anatomy` in `design/components/` |
| ~~Label posture~~ | ~~Settings control for `data-spw-label-posture` (named / familiar / silent)~~. Struck 2026-10-10: no new `data-spw-*` families |
| Vocabulary pass | Rotate atlas, proof card, resting point, legible per vocabulary_register |
| Region motifs | Assign the existing `data-spw-vocabulary` per hub family. `data-spw-copy-motifs` is struck (2026-10-10): no new `data-spw-*` families, and tone lives in the expression, not an attribute (37f01eca) |
| Component audit | Run design catalog + rg audit dimensions from `.spw` |

2026-10-25: two struck names still sit in the tree. `data-spw-copy-motifs` is written at `index.html:54` and `tools/index.html:52`, `:171`, and nothing reads it. `data-spw-label-posture` is still a capture axis at `scripts/lib/visual-capture-plan.mjs:558`. Neither is removed here.

### Wave 5 — Pocket-frame density and variety (2026-09-04 stills)

Niche hooks (Town, Research, Membership, SVG Storytelling) proved a labeled diagram and a pressed lens photograph. They also cloned the same extra stack: spec pills + climate rail + landmarks + diagram. A pocket crop then names the scaffold, not the route.

**Rule:** the first pocket still gets **one** extra dense object besides identity and the lens — a diagram, a climate rail, **or** a landmark path, not all three. Route families should disagree about which extra they keep.

| Family | First-frame extra | Do not clone |
|--------|-------------------|--------------|
| research | insight ladder diagram | climate tropes in the same crop |
| town | atlas path diagram | a second settings row competing with the lens |
| membership | role-field diagram | repeating the research tropes rail |
| craft / svg | motif kit | long lede before the kit |
| about | identity copy surviving the crop | anatomy rail stealing the lede |
| home | identity + working view | another climate rail on the opening |

**Next routes:** Play, Services, Recipes, Coordination — pick a different extra before adding SVG + rail + landmarks together. Audit `rg 'spw-ornament-rail' **/index.html` and `rg 'spw-page-landmarks' **/index.html` for cloned order.

2026-10-25 tension with Wave 3: the services hero already holds a photo (`services/index.html:135`) and its landmarks (`:161`). This rule allows one extra dense object in the first pocket frame, so picture cards there would be a second.

**Validation:** `npm run visual:capture -- --stills --ids <opening> --viewports pocket` and write one sentence naming the subject. If two reviewers name the scaffold instead of the route, drop an extra.

## Risks

| Risk | Mitigation |
|------|------------|
| Partial rollout leaves mixed voice | Wave 1 completes all hubs before leaf pass |
| Copy-unit churn blocks i18n | Freeze ids per route after wave 2 review |
| Silent label mode hurts a11y | Keep headings, landmarks, focus order; test keyboard path |
| Renaming features breaks catalog | Audit before rename; update `generate-design-catalog.mjs` |

## Validation Loop

```bash
rg 'Objective terminal' **/*.html
rg 'Operational entry' index.html
rg 'proof card' **/*.html -i
git diff --check
npm run check:local
npm run catalog   # after copy-unit + component catalog updates
```

## Prose to components & unified motif contract — 2026-12-21

Primed in [component-routing-motif-pe-2026-12](../../../.spw/caches/component-routing-motif-pe-2026-12.spw). Keep creator voice, narrative transitions, and single-sentence ledes in prose; move parallel nouns, specs, and item explanations into `.spw-copy-motif-strip`, `.spw-reason-strip`, and typed `.spw-card` slots. No new `data-spw-*` family.

- **P2 · Unified motif card contract.** Align `about/website/index.html:1043-1077` onto `data-spw-motif`, `data-spw-discharge-kind`, and `data-spw-operator` (matching the authored sigils `?`, `~`, `*`, `=`, `>`, `@`); retire the disagreeing operator colors in `public/css/effects/enhancements.css:93-96` and `public/css/routes/surfaces/website.css:476-491` (they currently conflict on `land`, `constellation`, and `archive`) in favor of `--spw-operator-color`. Gate: pocket + desktop look on `/about/website/`. Check: `npm run check:css`, `npm run audit:operator-css`, `npm run visual:checks`.
- **P4 · Prose→component pilot + scripts-off `<spw-expression>`.** Convert one high-prose frame on a clean route (`/design/components/`, 174 `<p>` / 24,195c, or `/recipes/`, 172 `<p>` / 46,566c) into typed `.spw-card` / strip markup, and pair with one authored scripts-off `<spw-expression>` (N2). Keep `index.html:1450-1454` (`data-spw-discharge-kind` omission) queued until concurrent `index.html` edits settle. Gate: creator look at 390px and 1440px. Check: `npm run audit:copy:inventory`, `npm run audit:copy:accessor`, `npm run manifest:staged`.

## Proposed Commits (Interleaved · Lane A / B)

Coordinated in [ecosystem-architecture](../ecosystem-architecture/PLAN.md#interleaved-implementation-matrix-2026-12---2027-q1) and [render-season-2026-12](../../../.spw/caches/render-season-2026-12.spw).

| ID | Wave | Proposed subject | Touch & gate | Verify |
|---|---|---|---|---|
| **CRP1** | W1 | `+[components] Add typed fixtures for home seat line and <spw-expression>` | `public/ts/component-fixtures.ts` (`N1`: gives Spw-native components a contract fixture before wider rollout). Gate: none. | `npm run component:check && npm run typecheck` |
| **CRP2** | W1 | `~[tokens] Define --shape-small and --shape-medium at their consensus fallback values` | `public/css/tokens/core.css` (`H1`: `0.55rem` and `0.85rem`; only 2 of 22 call sites move by `0.8px`). Gate: pocket still on `/play/rpg-wednesday/`. | `npm run check:css && npm run build:css:check` |
| **CRP3** | W2 | `^[handles] Draw route lens switches as one Spw line and tighten Home and Craft openings` | `public/css/handles/operators/state-semantics.css`, `index.html`, `topics/craft/index.html`, `public/css/routes/surfaces/home.css` (`render-season-2026-12.spw` `q1`: `craft[.tactile ^fragments ~svg @collaboration]` with hue marks and no grey boxes; pack Home logo hole and Craft top band). Gate: creator look at 390px + 1280px. | `npm run check:css && npm run visual:checks` |
| **CRP4** | W2 | `=[website] Align /about/website/ motif cards onto --spw-operator-color and data-spw-discharge-kind` | `about/website/index.html`, `public/css/effects/enhancements.css`, `public/css/routes/surfaces/website.css` (`P2`). Gate: pocket + desktop look on `/about/website/`. | `npm run audit:operator-css && npm run check:css` |
| **CRP5** | W3 | `^[components] Scope whimsy corner by role class and unify floating-chrome radii` | `public/css/ornament/whimsy.css`, `public/css/components/floating-chrome.css`, `public/css/components/cauldron.css`, `public/css/shell/chrome/adaptive.css` (`H2` + `H3`). Gate: `wonder_component_region_role_not_element` + browser demo. | `npm run check:css && npm run build:css:check` |
| **CRP6** | W4 | `+[components] Converge five expression builders onto three-altitude Spw Card primitive` | `public/js/interface/spw-expression.js`, `public/js/modules/cards/seed-card.js`, `public/js/runtime/labs/interactive-expression-lab.js`, plus one authored scripts-off `<spw-expression>` (`N2` + `N6`). Gate: 390px look. | `npm run check:runtime && npm run test:modules` |

## Related Plans

- `semantic-copy-depth/` — copy-depth ladder and display rules
- `chrome-navigation-wonder/` — navigation contour
- `modular-experience-slices/` — durable slice ownership for partials
- `archive/relational-attention-media/` (archived) — capture seeds (reframe away from proof-card tone)
- `screenshot-semantics/` — pocket still recipes and the one-extra-per-frame density rule
