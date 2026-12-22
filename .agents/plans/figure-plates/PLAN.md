# Figure plates

**Status 2026-12-22.** Built on 45 pages. The creator chose this direction from a first look ("I am digging this direction") after saying the captured SVGs felt generic and not responsive.

**Related:** [midjourney-design-concepts](../midjourney-design-concepts/PLAN.md) owns the image rule and what gets promoted. [germ-factory-development](../germ-factory-development/PLAN.md) owns component stills. This plan owns inline figures: how they are drawn and how they re-lay.

## The rule

A figure is drawn on plates. The SVG draws the picture and HTML carries the words, so a narrow column re-lays the plates instead of shrinking the type.

One key to learn: **the ground names the mark**. Violet is always `?` and moss is always `^`, so a drawing takes the ground of the operator it leans on. The key is taught once, on `/topics/software/spw/`.

- An `<ol class="spw-plates">` is a sequence and gets a thread. A `<ul>` is a set and does not.
- Type inside an SVG stays at 10.5px or more on a 390px screen. If it cannot, the words move to HTML.
- No drawn line runs through a word. No glow outside a shape.
- Light is flat and cut: a lit half and a shaded half. No gradients except the ground.

## Owners

| What | File |
|---|---|
| grounds, pencil case, runs, states | `public/css/systems/figure-plates.css` |
| the fourteen marks | `public/images/plates/operators.svg` |
| the five voices | `public/images/plates/voices.svg` |
| maths drawings | `public/js/modules/math/plates.js`, written into the pages by `node scripts/math-plates.mjs --write` |
| the tuning bench's colours | `src/styles/entries/design-experiments.css` (edit this file, not its copy under `public/css/routes/surfaces/`) |

A page opts in with the `figure-plates` feature. The sheet loads only where it is named.

## Where the drawings come from

No Midjourney pixels ship. Twelve marks are redrawn from panel three of the creator's four-panel operator strips, and the grounds are sampled from the same panels. `>` and `<` were drawn to match. Jobs, with the variant used:

`daa54c09` 0 action · `7eb11339` 3 ascension · `311378e1` 0 configuration · `4aa92797` 1 ground · `696d36ee` 0 measure · `1e0ca9e6` 0 perspective · `df76b6dd` 1 potential · `7abac9c1` 0 subject · `4ffa5235` 1 substrate · `1af14332` 1 value · `de728e27` 1 vibration · `d210942a` 0 wonder

## Checks

- `node scripts/tests/math-plates.test.mjs`: a maths page carries the drawing its script makes, ids are unique.
- `node scripts/css-build.mjs --check --strict-budget`: the sheet is 12 KiB in its own bundle.
- By eye at 320, 390, 820 and 1366, light and dark: no word over an edge, none struck by a line.

## Next, each the creator's call

1. **Which renders to use.** Most December Midjourney jobs have no record in the repo. The creator picks; `midjourney-design-concepts` promotes.
2. **Figures still in the old style.** Ornament and brand marks were left alone on purpose. Card logos stay as they are.
3. **Plates for `( )`, `{ }`, `[ ]`, `< >`.** The braces have no ground yet. Give them one only if a page needs to point at a brace by colour.
