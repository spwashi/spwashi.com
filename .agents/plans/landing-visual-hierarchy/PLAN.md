# Landing Visual Hierarchy

**Status 2026-12-23.** Three landings open on one picture that does a job, and the words stand on it. Home opens on a tree of the creator's own cut paper, whose branches are the ways in (`b9f09b507`). Services opens on a street of wrapped buildings, each a door to one kind of work, with the creator's paper as the sign on each roof (`9dea5d755`); offer, paths and prices now come before the tuning controls, so **LV5 is done** and the teal house is gone. Craft opens on the open book beside the words (`94abe1ed9`). The new year page closes on a branch in flower (`2cb625882`). Next: **LV2**, **LV1** as a record of the new opening, and then the hub pages where a cutout asks the question a door answers (**LV6**).

**Until 2026-12-22.** The single landing owner. **Landed December 2026:** Home masthead SVG logo, fresh scans, and live route links retiring downed `lore.land` prominence (`eae0be8a1`), plus a **650-line semantic hub trim** (`89154751f`: `index.html` `-466L` → `1,990L`, `topics/index.html` `-88L` → `1,002L`, `about/index.html` `-96L` → `1,950L`) reorganizing landings around practice skills, world/character dynamics, and note/imagination folds ([conversational-flow-2027-practice](../../../.spw/caches/conversational-flow-2027-practice-2026-12.spw), [social-editorial-media-precipitation](../../../.spw/caches/social-editorial-media-precipitation-2026-12.spw)). Earlier landings stand (`1f9b2918`, `c1f7958d`, `a4d43637`). Remaining long routes measured 2026-12-22: `settings/index.html` (`3,643L`), `recipes/index.html` (`1,900L`), `services/index.html` (`1,139L`). Next interleaved commits (Lane B, W1–W4): **LV1** (ungated `services-opening` before-still capture) and **LV2** (`recipes/index.html` boilerplate trim), followed by **LV3** (calm anchor-aware `autonomous.feedback` editorial door per hub), **LV4** (`settings/index.html` progressive disclosure, Parcel C), and **LV5** (Parcel B Services offer-first & first-piece swap, creator look).

**Review sitting:** [ui-review-sitting-2026-10](../../../.spw/caches/ui-review-sitting-2026-10.spw) — ungated.services_offer_first, home.masthead, calls.projects_nav, seams.home, seams.settings.

**Home renovation (the creator, 2026-11-08, 2026-11-27 & 2026-12-22):** [home-renovation-2026-11](../../../.spw/caches/home-renovation-2026-11.spw) reads Home top down (17 frames, about 14 card families, three page indexes that disagree) and bottom up; [spw-cms-mirrors-cauldron-2026-11](../../../.spw/caches/spw-cms-mirrors-cauldron-2026-11.spw), [social-editorial-media-precipitation](../../../.spw/caches/social-editorial-media-precipitation-2026-12.spw), and `copy-accessor.spw`'s `beet_stain_rule` add creator-approved moves across landings and exemplars: (1) **Apparatus inversion** (quiet `.spec-strip` and `.spw-copy-motif-strip` in default `reading` posture so pages open on voice, scan, and playable object), (2) **Beet Stain copy pass** (*in medias res* openings on `/recipes/`, `/topics/`, `/topics/math/number-theory/`, and tighter `#home-frame-note`), (3) **Route-family physical genres** (broadsheet dispatch on `/`, stained index-card ledger on `/recipes/`, toy-first monograph on `/topics/math/number-theory/`), (4) **Spw CMS rotating close/daily dispatch + `attention.productions` theater endpoint** on `/`, and (5) **Calm hub-level editorial input** (one pre-filled `autonomous.feedback` anchor link per primary hub, zero comment-widget chrome).

**Related:** [layout-seat-squeeze](../layout-seat-squeeze/PLAN.md) · [ecosystem-architecture](../ecosystem-architecture/PLAN.md) · [social-editorial-media-precipitation](../../../.spw/caches/social-editorial-media-precipitation-2026-12.spw) · [alignment-content-fit](../archive/alignment-content-fit/PLAN.md). **Absorbed 2026-10-10:** [landing-page-hierarchy-2026-08-21](../archive/landing-page-hierarchy-2026-08-21/PLAN.md).

## Proposed Commits (Interleaved · Lane B)

Coordinated in [ecosystem-architecture](../ecosystem-architecture/PLAN.md#interleaved-implementation-matrix-2026-12---2027-q1). Disjoint from Lane A CSS/capture, Lane C workers, and Lane D `.spw`/images.

| ID | Wave | Proposed subject | Touch & gate | Verify |
|---|---|---|---|---|
| **LV1** | W1 | `![capture] Capture the new services opening across pocket, fold, and broadsheet` | Ungated sensor run (`services-opening` recipe in `scripts/lib/viewport-still-recipes.mjs`) + receipt in `wip.spw`. The before-still is moot since `9dea5d755`. Gate: none. | `npm run visual:checks -- --ids=services-opening` |
| **LV2** | W1 | `-[recipes] Trim recipes/index.html boilerplate into a stained-card hub` | `recipes/index.html` (`1,900L` → target `≤1,400L`; keep `#recipe-field`, real headings, and voice intact; follow `89154751f` hub-cut pattern). Gate: none (keep voice verbatim). | `npm run manifest:staged && npm run check:local` |
| **LV3** | W2 | `+[editorial] Add one calm anchor-aware autonomous.feedback door per primary hub` | `index.html`, `topics/index.html`, `about/index.html`, `play/index.html` (pre-filled host + `#anchor` link; zero extra client JS; `wonder_social_editorial_bridge`). Gate: creator taste check on wording. | `npm run check:local && npm run audit:copy:align` |
| **LV4** | W3 | `-[settings] Trim settings/index.html via progressive disclosure on secondary aisles` | `settings/index.html` (`3,643L`; Parcel C; keep all 8 aisle IDs and controls intact, fold secondary descriptions with native `<details>`). Gate: `wonder_landing_visual_hierarchy_settings_aisles`. | `npm run smoke:nav:ci && npm run check:local` |
| **LV5** | W4 | `^[services] Make the picture the menu: five doors on one block` | Landed `9dea5d755` (2026-12-23). `#three-paths` and `#pricing` come before `#services-tuning`; the opening is `services-wrapped-street`, a render as the ground with the creator's cut paper as its signs. | seen in Chrome by day, by night, at 390 and 1280 |
| **LV6** | W4 | `^[hubs] Let a cutout ask the question a hub answers` | Topics, Play, Design, Tools: upright cutouts with grains leading to the door each one asks about, after home's tree. The pictures are midjourney-design-concepts' **MJ11**; the seat on the page is this plan's. Gate: the creator reads the questions, one hub first. | `npm run check:local`, and the page |

## LV7 — take a question from the opening

Keep the introduction and the authored first pair. Try one tool beside [a spiral](/?both=a+spiral). Let a visitor take `~spiral[hold]` to [Quest](../spw-quest/PLAN.md) as a possibility or turn it to `?spiral[hold]` first. Show the line before leaving. Carry only the chosen line to Factshift via `?spw=`.

**LV8** Expand one region to the viewport using its existing heading and fragment. Keep the next and previous headings reachable. On collapse restore the opener and scroll position. With scripts off the fragment still lands on the heading. Compare the pocket and wide openings with the tool reached by keyboard.

**LV9** Try [the same theme at three distances](../midjourney-design-concepts/PLAN.md). A shared address wins over the daily deal. Return visits can offer a fresh neighbor beside a pinned choice. Test a second tab, a day boundary and a storage-free visit before proposing persistence.

## Next slices — 2026-11-06

1. **Take B's before.** Moot since 2026-12-23: the page was reordered and its opening replaced in one commit (`9dea5d755`). LV1 records what stands there now.
2. **Parcel B.** Landed 2026-12-23 (`9dea5d755`): the street, the three paths and the prices, then the tuning controls at the end.
3. **The first piece on each landing.** Read again 2026-12-23. The creator's own work opens Home (cut paper), About, Topics, Craft, Play, Design folios and Now. Services opens on a render, chosen as a ground because its buildings are the menu, with the creator's paper on every roof. Settings carries no picture. `/design/` still opens on an unsigned swirl (`color-resonance-swirl`), the last primary page to do so. Wave 5's one-extra rule from [component-region-personality](../component-region-personality/PLAN.md#wave-5--pocket-frame-density-and-variety-2026-09-04-stills) still binds.
4. **Parcel D's matrix.** `home-opening` and the masthead at pocket, fold and broadsheet once Home holds still for a week.

## Public Goal
A first visit to a public landing should read as identity, then one notice, then one action cluster, then one proof — not as several chip rows and essays competing in the same frame.

## Date
2026-08-21 session. Operation: `audit` (this folder) then `align` (implementation packets).

## Measured companion
The navigation census, responsive fit evidence and 0–4D hierarchy lens stay in [the archived companion](../archive/landing-page-hierarchy-2026-08-21/PLAN.md) as reference. The parcels and acceptance gates still owed now live here, under Absorbed.

## Fixity
Tending visual hierarchy. Stable contracts: creator identity, CSS layer order, wrap-job physics, card slot anatomy.

## Non-Goals
- Rewriting landing copy
- New `data-spw-*` families
- Sitewide card restyle
- Mixing `.agents`/`.spw` with public HTML/CSS in one patch
- Wuxing desk diets, NPK attributes, or a Standard Model of teams

## Findings (see `audit.spw`)
- Home `#home-frame` stacks identity, lens, wrap-jobs, motifs, reasons, narration, and eight quick-start chips in one entry spine.
- Three “pick a door” clusters follow: entrance hooks, discovery cards, illustrated entry cards.
- Chip families split: `.spw-chip`, `.operator-chip`, `.frame-sigil` in the same column.
- About and topics put figure/hook before the identity sentence on some layouts.
- Recipes hook ledes still join sibling verbs with dots (`mise.timing.execution`).

## Regions as desks
Existing `data-spw-cluster` wrappers are team desks. Inner frames supply climate via `hook|hub|cluster|path|read|wide` so region-seats tropes light. Campus biome is authored `data-spw-biome` only. See `region-ownership.spw`. Packet L graduates nicknames or unset climates on one claimed cluster. Do not add empty wrappers, a seventh seat, or team-color CSS.

## Biome seating
Reference material, not a work queue: `biome-nutrient.spw`, `climate-models.spw`, `pnsb-grower.spw` and `ontology-harmony.spw` stay for comparison, and no packet draws on them this season.
Campus biome is habitat type. A seat is condition (light, disturbance, moisture, succession). A component sits by guild (ruderal, networked, stored, decomposer) and one limiting factor, usually attention or canopy. See `biome-nutrient.spw`. Packet M plants, moves, or composts on one desk. Wuxing desk diets are demoted. Model comparison (electrostatic material, thermodynamic phase, chemical/Liebig, particle conservation) lives in `climate-models.spw`. A live grower who sells PNSB is a weekly connection, not a landing mascot — see `pnsb-grower.spw`.

## Ontology harmony
Experimental models in this folder are one chord, not parallel seating rules. `ontology-harmony.spw` lists each voice with status keep, climate, authored, demote, compare, or private. Indexed: named. Structured: one seating voice. Responsive: the question picks the laboratory. Template: `../reference-assignment-template/templates/ontology-harmony.spw`.

## Session packets
Named in `session-2026-08-21.spw`. One packet per agent. Do not run two packets on the same route in parallel.

## Seams
- Primary navigation HTML: `index.html`, `about/`, `topics/`, `play/`, `design/folios/`, `services/`, `now/`, `settings/`
- Adjacent exemplars: `design/`, `recipes/`
- Order on shared files (sitting `seams.home`, `seams.settings`): on `index.html` and `home.css`, chrome-navigation-wonder's section ids, then layout-seat-squeeze's panel inset, then parcel D; on `settings/index.html`, settings-theme-wiring row 4, then the settings presets, then parcel C.
- CSS: `public/css/routes/surfaces/home.css`, `grammar/syntax.css`, `handles/operators/sigils-and-chips.css`, `components/cards.css`
- Adjacent: `.agents/plans/archive/wrap-job-utility/`, `card-grid-density-audit/`, `page-region-discoverability/`, `.spw/conventions/typography-packing.spw`, `region-component-ecology.spw`, `component-biome.spw`, `electrostatic-affordances.spw`

## Validation
1. Identity remains the first readable claim on each landing.
2. Above-fold action clusters ≤ 1 rail.
3. Desktop 1280 and the 390px pocket phone, with 320px as the narrow check: braces hug sigils; cards stretch; chips nowrap.
4. Canonical-nav checks also cover 320, 390, 768, and 1280px at 100% and 125% text scale.
5. `git diff --check`, `node scripts/check-site.mjs`, `node scripts/spw-anatomy-audit.mjs`, `npm run audit:copy:align`, `node scripts/normalize-breakpoints.mjs`, `npm run smoke:nav:ci` and `npm run check:local` after any HTML/CSS patch.
6. A claimed desk (`data-spw-cluster`) lights a six-seat trope; no new `data-spw-*` families.

## Early visual pass · 2026-09-27

Operation: `align`; fixity: tending. Browser inspection showed About already pairs its first claim with a visible figure, while Play and Design defer their first artwork past the opening controls and copy. Home now places a folio preview beneath the creator sentence. Play and Design reuse existing small derivatives in their entry hooks through one shared, static figure style. Play also needs a dark route palette whenever the site's color mode resolves dark; its former fixed pale surface sat under light inherited heading ink.

Validation: pocket and desktop browser views show the Home card and the Play and Design previews in the opening screen; the Play auto-dark view now keeps heading ink legible against its route surface. The copy accessor and module selector audits passed. Keep the full figures and route links where they are; these small previews make the subject visible at entry.

## Absorbed 2026-10-10 — landing-page-hierarchy-2026-08-21

Source: [landing-page-hierarchy-2026-08-21](../archive/landing-page-hierarchy-2026-08-21/PLAN.md). Parcel A is done: `play/index.html` no longer jumps from H1 to H3. Still owed, in order, one parcel per agent, claimed in `session-2026-08-21.spw`:
- **B, `services/index.html`:** done 2026-12-23 (`9dea5d755`); offer, paths and prices precede the tuning controls.
- **C, `settings/index.html`:** Quick Start is gone; the settings shelf's eight aisles replaced it (5ca51bff), and eight controls nothing read left the page (`da8bc279`). First ask whether those aisles already answer this parcel, or whether settings still wants task-shaped regions with progressive disclosure; the creator's call (`index.spw#wonder_landing_visual_hierarchy_settings_aisles`). The page still has no authored `data-spw-cluster`.
- **D, `index.html` + `about/index.html`:** primary, secondary and tertiary region weights. The masthead (c1f7958d) is unseen at pocket, fold and broadsheet; run that matrix before continuing, and wait while Home is moving. Left for a browser: the split rail seated by `grid-row: 1 / span 99` (`shell/layout.css:492`), the header sigil and toggle re-placed in toggle mode (`shell/chrome/navigation.css`), and the home h1's ≤48rem viewport query beside its 32rem container query.
- E (Topics, Art) and F (Now) move only on a measured defect; Now is the restraint control.
- Gates: the outline never skips a level; route identity, opening promise and one next move sit within two viewport heights; no body overflow at 320, 390, 768 or 1280px at 100% and 125% text; every added cluster answers a reader task; the eight route fingerprints stay distinct. Run a manual pass with reduced motion and keyboard only.
