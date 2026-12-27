# CSS Architecture Readability Series

**Status 2026-12-27.** Canonical CSS maintainability rail (`public/css/style-core.css:1` declares `@layer` order). Debug section banners (Patch 1A), route owner markers across eight surfaces (Patch 2), `shell/chrome/` + `handles/operators/` chapter splits (Patch 4 partial), dark/auto selector-join guards (Patch 5 partial), and authored-first `data-spw-composition-flow` (Patch 9) are landed; component tokens/dark branches route to `color-motion` and `!important` stratification to `css-cascade-stratification`. Historical patch notes live in [HISTORY.md](./HISTORY.md). Next: Slice 1 (`compact` layer overlay), gated on a browser pass across `/`, `/settings/`, and `/design/`.

**Related:** [core-css-spend-cut](../core-css-spend-cut/PLAN.md) · [color-motion](../color-motion/PLAN.md) · [css-cascade-stratification](../css-cascade-stratification/PLAN.md) · [css-state-legibility](../archive/css-state-legibility/PLAN.md) (archived).

## Next slices

1. **Compact overlay** (Patch 1B). In `src/styles/entries/debug.css`, add `html[data-spw-debug-layers="compact"]`: draw outlines first, reveal labels on `:hover` / `:focus-within`, prefer outline-first on small screens, avoid `::after` collisions on inline `.spw-chip` / `.frame-sigil` / mode switches unless hovered/focused, and avoid broad `position: relative`. Optional look in the same pass: speak Spw layer sigils (`#:routes` via `operator-detection.js`) in `debug.css:377-381`. Rebuild `public/css/effects/debug.css` and document compact mode in `public/css/README.md`. Gate: browser pass on `/`, `/settings/`, and `/design/` with `on` and `compact`.
2. **cards.css, one chapter out** (Patch 4; sensor-gated). `components/cards.css` (~1,360L, five banner chapters) and `grammar/syntax.css` (~2,528L, nineteen numbered banners) remain whole in `style-core.css`. Move one contiguous banner-opener section per commit into `components/cards/` (beside `payment-card.css`, `profile-card.css`, `seed-card.css`), preserve `style-core.css` import order, assert per-chunk brace balance on comment-stripped text, and prove flattened-bundle equivalence before deleting originals. Keep hyperphysics `calc()` fixes in separate `color-motion` commits.
3. **Home's structural selectors** (Patch 6; a look). Replace fragile `:nth-child` / `:nth-of-type` rules (starting with `routes/surfaces/home.css` `.entrance-role-hooks` and masthead notes) using existing `data-spw-slot`, `data-spw-region`, or `data-spw-feature` hooks without empty wrappers or copy edits. Take `npm run qa:alignment` before and after (`index.html#choose-your-entrance`). Gate: `/` at phone and desktop widths.
4. **Canonical contract tie-break** (Patch 8 remainder). Settle whether `.spw/conventions/css-instruction.spw` or `public/css/README.md` arbitrates when prose and `.spw` diverge (`index.spw#wonder_css_architecture_readability_canonical_contract`).

## Public Goal & Baseline

Make the site's CSS readable, inspectable, and safe to refactor without redesigning public routes:

- **Landed baseline:** `--spw-debug-layer-owner` / `--spw-debug-layer-color` markers (diagnostic nearest-visible ownership, not true cascade provenance), `html[data-spw-debug-layers="on"]`, route markers set once on `:where(body[data-spw-surface="…"])`, property clustering in `public/css/README.md`, and source-map freshness normalization.
- **Constraints:** Never reorder `public/css/style-core.css:1` here (`css-cascade-stratification` owns cascade order; note `css-bundle.mts` strips the order statement so shipped bundle order is first-appearance). `@layer` ranks priority; delivery/first-paint spend belongs to `core-css-spend-cut/PLAN.md` and `.spw/conventions/stylesheet-ecology.spw`. Portable peer styles live in `.spw/caches/portable-css-2026-09.spw`. Stage generated `public/css/effects/debug.css` and rebuilt bundles (`public/css/bundles/`) with their sources.

## Literate CSS & Alignment Rhythm

Treat CSS as a readable curriculum for authored HTML (`> `, `+ `, and `:has()` express selector kinship better than banner prose):

```text
route HTML -> data-spw-* contract -> CSS layer/file -> JS module/event -> .spw claim or slice
```

If that trace takes more than a minute, ownership is still muddy.

- **Two UX rhythms:**
  1. *Seamless adjustment* — quiet usability, layout, a11y, or debug fit; leave inspectable attributes and keep HTML primary.
  2. *Resonant pause* — focused operator, completed gesture, or setting preview; intensify the cluster reversibly and keep cause inspectable.
- **Hooks & operators:** Name tokens and `data-spw-*` hooks around visitor behavior (`reveal`, `focus`, `collect`, `inspect`, `compare`, `settle`, `charge`, `navigate`) and audit operator styling centrally in `public/css/handles/operators/` against `.spw/conventions/operator-site-projection.spw` and `public/js/kernel/operator-detection.js` (`.spw-frame`, `a.spw-chip[data-spw-operator]`).
- **Component session loop:** Pick one real cluster -> read HTML roles -> list states (`default`, `hover`, `focus`, `active`, `selected`, `disabled`, `reduced-motion`, `pocket`) -> group/name tokens -> classify as seamless adjustment, resonant pause, or shared sedimentation -> record finding in `wip.spw` or `.spw`.

## Property Clustering, Token & Diff Contracts

Apply this declaration order to **new and touched blocks only** (never mass-format untouched rules, mix file moves with selector rewrites, or mix token extraction with visual changes):

1. Debug / inspection (`--spw-debug-layer-owner`, `--spw-debug-layer-color` on stable owner selectors, not `:hover`/media blocks)
2. Local tokens (`--card-local-line`, `--card-local-surface` derived from `tokens/core.css` role aliases)
3. Layout (`display`, `grid`/`flex`, `gap`)
4. Box (`min-width: 0`, `padding`, `border`)
5. Typography (`font`, `line-height`, `color`)
6. Visual (`background`, `box-shadow` — preserve paper under text on hover via shadow/image tint, never bare tile)
7. Interaction (`cursor`, `transition`)
8. Motion (`transform`, `animation`)
9. State projection (keep state selectors adjacent; dark Mode and `@media (prefers-color-scheme: dark) { html[data-spw-color-mode="auto"] … }` stay parallel and override tokens, never whole rule bodies)
10. Layering / containment (`position`, `z-index`, `container-type` — never `contain: layout` or `position: relative` on `html` or `[data-spw-floating-chrome]`)

**Out of scope:** Framework/CSS-in-JS dependencies, new `!important` outside documented ornament/debug escape hatches, parallel ink families beyond `tokens/core.css`, or empty HTML wrappers added solely for CSS convenience.

## Validation & Tracking Queries

```sh
# Gate after CSS edits (rebuild touched bundles last):
npm run build:css && npm run build:css:touched && npm run check:css && git diff --check

# Bounded tracking probes:
wc -l public/css/shell/chrome/*.css public/css/handles/operators/*.css public/css/grammar/syntax.css public/css/components/cards.css
rg -n "nth-of-type|nth-child" public/css/routes public/css/components public/css/grammar
rg -n "!important" public/css
rg -n -- "--spw-debug-layer-owner|--spw-debug-layer-color" public/css src/styles/entries/debug.css
```

Browser/still checks: `npm run sense -- doctor`, `npm run sense -- ink <still>`, and manual checks on `/`, `/settings/`, `/design/`, and `/about/website/` across `data-spw-debug-layers="on"` and `"compact"`.
