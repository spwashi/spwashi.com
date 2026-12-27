# Midjourney-Inspired Focused Design Concepts Plan

**Status 2026-12-23.** The season's rule is in the pages now: the ground may be rendered, the figure is drawn by the creator, and one light falls on both. Twenty-two rendered grounds lie under the sections, thirty-nine of the creator's cutouts stand on them, the teal studio house on Services is gone, and the prompt page carries a tray that fills a packet with scans, renders and the cast. Next: tests for the cutter, the older renders on route pages, and new pictures made for the canvas on factshift.center. What this plan held before is whole in [HISTORY.md](./HISTORY.md).

**Direction, each in its own cache:** [render-season-2026-12](../../../.spw/caches/render-season-2026-12.spw) (the rule, what landed, the queue) · [image-assets-2026-12](../../../.spw/caches/image-assets-2026-12.spw) (what exists and where, and what is wanted) · [asset-prompts-2026-12](../../../.spw/caches/asset-prompts-2026-12.spw) (prompts to paste) · [mixing-and-mastering-2026-12](../../../.spw/caches/mixing-and-mastering-2026-12.spw) (one job per layer).

**Related:** [figure-plates](../figure-plates/PLAN.md) · [folio-worktable](../folio-worktable/PLAN.md) · [texture-website](../texture-website/PLAN.md) · [visual-capture-ecology](../archive/visual-capture-ecology/PLAN.md) · [reference-assignment-template](../reference-assignment-template/PLAN.md) · [ecosystem-architecture](../ecosystem-architecture/PLAN.md) · [render-season-2026-12](../../../.spw/caches/render-season-2026-12.spw) · [multimodal-midjourney-svg-spw-theory](../../../.spw/caches/multimodal-midjourney-svg-spw-theory-2026-12.spw) · [material-reference-cohesion](../../../.spw/caches/material-reference-cohesion-2026-12.spw). **Absorbed 2026-10-06:** [promptable-image-library-pass](../archive/promptable-image-library-pass/PLAN.md).

operation: align (generated pictures with the job each one has on a page)

## Rules

1. **Ground or figure.** A render may be a ground, a rim, a light or a prop. A person, a creature or a letter is the creator's own.
2. **The creator's art first.** What is plainly theirs leads a page and its links. Squares painted in Chicago bars lend their shape; many were painted by other people, so none is called the creator's unless it plainly is.
3. **One light, from above.** A page darkens toward its foot. Nothing glows past its edge.
4. **CSS before a picture.** Take the principle from a render first: a palette, an edge, a grain. Use the picture when that is not enough.
5. **A picture says who made it.** A sidecar names the generator, the role and one line on how it reads. `classifyImageSource` in `public/js/runtime/expression/image-provenance.js` is the one reading of original or generated.
6. **Never in public files:** the creator's profile and moodboard codes, realistic people, unreleased scans.

## When a render becomes an asset

It has one role on one route or component; it does what CSS cannot; it has a descriptive name, alt text or an explicit decorative role, sized copies and a sidecar; and it shows in `/design/catalog/` with nothing orphaned.

```text
raw render -> look -> cut (scripts/cut-render.mjs) -> sized copies + sidecar -> one placement -> look at the page
```

Raw exports stay in the gitignored `public/images/renders/_raw/`. Grounds live in `public/images/assets/grounds/`, cutouts in `public/images/assets/cutouts/`, rims and studies beside them.

## Order of work

| ID | Proposed subject | State |
|---|---|---|
| **MJ7** | `+[images] Hold the render cutter to tests` | The cutter landed (`145e7ab8d`): seamless tiles, frames that grow, die-cut pieces. No test reads it. Add `scripts/tests/render-cuts.test.mjs` (planned) for alpha bounds, slice corners and stripped codes. |
| **MJ10** | `+[images] Take in the canvas set` | Tables, frames, light and relief for factshift.center. Prompts and sizes are in asset-prompts, `canvas_tables`. Waits on the creator's renders; FS7 in [factshift-center](../factshift-center/PLAN.md) lets each be tried with no build. |
| **MJ12** | `+[images] Take in thirteen from the tree` | Prompts written from lines the `.spw` files already hold: asset-prompts, `tree_prompts`. The four braces finish the acorn set on spw.quest; the scenes become pictures to read there. Waits on the creator's renders. |
| **MJ11** | `^[hubs] Let a cutout ask the question a hub answers` | Queue item 3 of the season: cutouts oriented upright on hub pages, grains leading to the door each one asks about. The questions are drafts for the creator. |
| **MJ9** | `^[caches] Bring the multimodal theory to v9 and list the renders to replace` | Open. The creator picks per route; nine routes still open on a render. |
| **MJ1** | `.[images] Point the image README at its registry and rules` | Open, no gate: `renders.studies` in `.spw/assets.spw`, `.spw/conventions/asset-management.spw`, the 2026-09 review log. The README also still names the retired `studio-house-hero`. |
| **MJ2** | `=[images] Read provenance from one classifier` | Part. Raw folders and unreleased names are out of the public list; three `_raw-2x2` entries and the manifest's own classifier remain. |
| **MJ3** | `+[images] Say, per route, whose picture opens it` | Open. One Spw line per route, and a failure on any leaked code. |
| **MJ5** | `^[svg] Add a clean-plate switch to the SVG experiments` | Open. |
| **MJ6** | `~[images] Let a scan open as itself` | Open, a look. A scan with no authored realization still opens under the watercolor wash: `resolveSemanticEffect` in `public/js/media/image-metaphysics.js`. |
| **MJ4** | `^[tools] Fill a packet with scans, renders and the cast` | Landed `7a73ea22a`: `/tools/midjourney/#reference-packets`. |
| **MJ8** | `^[surfaces] Section grounds, and retire the teal house` | Landed `e463e059e` and `9dea5d755`. |

The files each row names are in HISTORY.md, *Proposed Commits*.

## Follow a theme through spwashi.com

- **MJ13** Start at [a spiral](/?both=a+spiral). Trace the curl across the original panel, refracted glass and one candidate light on a section ground. [The picture drawer](../../../.spw/caches/image-assets-2026-12.spw#theme_depth) holds the route and control pair. First compare existing derivatives.
- **MJ14** When a role is missing, render the [matched light studies](../../../.spw/caches/asset-prompts-2026-12.spw#theme_light) from one reference. Compare contact sheets at phone and wide crops. Keep a cut only if the curl survives both and the creator’s figure still leads. Follow the intake above.
- **MJ15** Integrate one chosen study through [LV7–LV9](../landing-visual-hierarchy/PLAN.md). Check direct links, day rollover, scripts off, failed decode, focus and back navigation. Compare [FS20](../factshift-center/PLAN.md) with the same material confined to a rim.

**MJ16 — fit the ornament to the job.** Compare [three frame studies](../../../.spw/caches/asset-prompts-2026-12.spw#frame_studies) against a plain rule. Keep corners fixed, let the side rails repeat and preserve the original art’s proportions. A 7:1 strip at 350 px has only 50 px of height. If the gesture disappears, try a two-panel detail at 7:3 with the complete strip one link away. Reserve each ratio before decode. Test the 2:3 frame on a narrow reading page and the 4:3 mat around a pair. Record which corner survives [larger type and side light](../../../.spw/caches/render-season-2026-12.spw#wonder_light_type_edge).

## Garden Bed Atlas and Cauldron Marks — session 2026-09-17

`assets/illustrations/garden-bed-atlas` came from this session and is placed once, on Home `#living-concepts`. The other seven groups stayed reference. The whole note, with two prompts for later, is in HISTORY.md under the same heading.

## Validation

`npm run check:local`, `npm run images:provenance -- --check`, `npm run image:shelf` when the tray's pictures change, and the target page looked at by day, by night, on a phone and at a desk.

## Open

- Which route deserves the first focused concept study, and which concepts are settled enough to document. The creator's.
- Whether to delete `public/images/services/studio-house-hero.webp`, unused since `9dea5d755`. The creator's.
- Spells written on washi tape, folded, scanned and animated (HISTORY.md, *Spells on tape, scans that move*): waiting on the first scan.
