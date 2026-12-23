# Color and motion

**Status 2026-12-23.** A section's color now has one owner: the material the section stands on. The nine palettes that had been laid over every page are retired, eight operator inks are deeper by day, and text is checked from painted pixels. The timing bands stand as they landed on 2026-09-08. What is left is mostly motion, and it is short. Everything this plan held before is whole in [HISTORY.md](./HISTORY.md).

**Direction:** [render-season-2026-12](../../../.spw/caches/render-season-2026-12.spw) (ground from the render, figure from the hand, one light) and [mixing-and-mastering-2026-12](../../../.spw/caches/mixing-and-mastering-2026-12.spw) (one job per layer, one last pass).

**Related:** [microinteraction-motion-lifecycle](../archive/microinteraction-motion-lifecycle/PLAN.md) (archived) · [css-state-legibility](../archive/css-state-legibility/PLAN.md) (archived). **Absorbed 2026-10-06:** [settings-theme-packs](../archive/settings-theme-packs/PLAN.md). · [component-region-personality](../component-region-personality/PLAN.md) (one role, many shapes) · [factshift-center](../factshift-center/PLAN.md) (color as a question, FS8)

**Review sitting:** [ui-review-sitting-2026-10](../../../.spw/caches/ui-review-sitting-2026-10.spw) — topics.card_timing, topics.first_color, seams.cards_css.

## What a color is for

| Color | What it says | Owner |
|---|---|---|
| the room | which section this is | `public/css/tokens/surfaces.css`: ground, sheet, signal, spark, deep |
| a mark | what an operator does. It inks handles, never a sheet and never a sentence | `public/css/tokens/core.css` |
| light | what is nearest | one lamp, one veil, one shadow, all from the place table |
| a state | picked, being tried, not read yet. A ring, a dash or a weight says it too, so hue never carries it alone | the component |
| a theme pack | a reader's own choice, made in Settings | `public/css/themes/packs.css` |
| a question | on factshift.center, what a reader asked of a line | the canvas's plan, FS8 |

## Rules that hold

1. One room, one material, one lamp. A page names its section once, in `body[data-spw-surface]`, and sets nothing else.
2. Take a layer away before adding one. Nothing glows past its edge, and there is no second border.
3. A pointer may tint a handle. It never strips a sheet or recolors its words.
4. Contrast is read from painted pixels, day and night, at 390 and 1280. Text needs 4.5:1.
5. Reduced motion keeps every state legible through color, line and shadow.
6. Timing is named by what it is for: `ack`, `control`, `surface`, `reveal`, `ambient`, `ritual` (`--spw-time-*` in `public/css/tokens/core.css`).
7. New motion is shown to the creator before it lands.

Interpolation is narration, read from lore.land's PLAN.D on 2026-11-08 ([lore-land-plans.spw](../ecosystem-architecture/lore-land-plans.spw)). A typed number that glides tells the change. A discrete beat stays a step. `--charge` and `--spw-valence` are already registered numbers in `public/css/tokens/core.css`, and each inherits false. Slice 2 is the local case: a card `transition` multiplies a duration-and-easing token, and the whole transition drops. Paint worklets stay imagined. Information stays in the DOM. The badge band stays the next ungated slice. Shape tokens stay with component-region-personality.

## What is left, in order

| ID | Proposed subject | Where, and what decides it |
|---|---|---|
| **CM1** | `=[focus] Draw one focus ring everywhere` | Two rings live side by side: the outline from `--focus-ring-color` in `public/css/reset/base.css`, and the shadow `--focus-ring`, which the room now colors. Pick one and retire the other. A look. |
| **CM2** | `=[ornament] Give a role its corner, not an element` | `public/css/ornament/whimsy.css` sets corners and timing on bare `button` and chips. Shape belongs to component-region-personality; this keeps the timing half. A look. |
| **CM3** | `~[cards] Time cards and sheets by one band` | `public/css/effects/material.css`, `public/css/components/cards.css`. Background, border and shadow on `surface`; small moves on `control`; focus faster and clearer than hover. Judged live, never from a still. |
| **CM4** | `~[wonder] Make expressive motion rarer and slower` | `public/css/effects/wonder.css`, `public/css/ornament/ornament.css`. Ambient on `ambient`, rare things on `ritual`; when an element is both active and resonant, one of them speaks. |
| **CM5** | `?[packs] Ask whether a theme pack still earns its place` | Six packs in Settings were made before rooms had materials. Open each on five rooms, day and night, and keep the ones a reader would choose. The creator's call. |
| **CM6** | `+[palettes] Set close marks side by side` | A specimen on `/design/palettes/`: two chips that look alike, each with the line from `public/js/kernel/operator-detection.js` that tells it apart. Pairs to start: frame and action, topic and merge, object and binding, probe and meta, stream and normalize. |
| **CM7** | `+[palettes] Lay one card on every room` | The same card, chip and sentence on all twenty grounds, day and night, so a room can be tuned by eye beside its neighbors. |

Seen and still owed: tiny page-index labels between 3.6:1 and 4.3:1; the footer's cauldron toggle arriving 45px late; header links that wrap over each other on a few pages.

## Validation

`npm run check:css`, `npm run check:local`, `git diff --check`. Then the page itself: `/`, `/settings/`, `/design/`, `/about/website/` and one long page, by day, by night, with high contrast, with reduced motion, and by keyboard.
