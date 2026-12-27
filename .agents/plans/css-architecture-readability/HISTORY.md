# CSS Architecture Readability Series — history

Moved out of [PLAN.md](./PLAN.md) on 2026-10-06: commit series, roadmaps and landing notes the tree has overtaken. Read for provenance; the plan holds what is live.

## Suggested Commit Series

1. `Harden CSS layer debug overlay`
2. `Add route CSS owner markers`
3. `Map UX behavior contracts in CSS`
4. `Extract reusable component surface tokens`
5. `Split shell chrome CSS responsibilities`
6. `Split operator handle CSS responsibilities`
7. `Normalize dark mode token overrides`
8. `Replace fragile route structural selectors`
9. `Document CSS architecture conventions in Spw`
10. `Evaluate composition layout contract`

Each commit should be independently reviewable and should avoid mixing file splits with behavior changes.

Preferred first implementation sequence:

```text
Harden CSS layer debug overlay
Add route CSS owner markers
Map UX behavior contracts in CSS
```

## Combined Roadmap

This plan is part of the broader design-system track:

1. Harden CSS layer debug overlay.
2. Add route CSS owner markers.
3. Map visible UX behaviors to named CSS and runtime contracts.
4. Audit color, motion, and site personality signals.
5. Add interaction timing bands.
6. Normalize operator chip microinteractions.
7. Document concept-inspiration workflow for UX prototypes.
8. Add focused design prompt bank.
9. Run SuperGrok animation study sprint.
10. Prototype `/design/` grammar atlas concept.
11. Extract reusable component surface tokens.
12. Begin large CSS file responsibility split.

Strategic rule:

```text
Use external inspiration and visual tuning to strengthen the repo-native system: UX behavior, site personality, tokens, semantics, CSS contracts, .spw conventions, and inspectable route/component boundaries.
```

## Implementation Note - 2026-07-03 Chapter Split And Genome Banners

- Split the two largest surfaces into chapter files with rule order preserved verbatim and cascade equivalence proven against the flattened core bundle (comment-stripped, same-layer wrapper seams normalized): `handles/operators.css` (4578 lines) -> `handles/operators/` (ten chapters), `shell/chrome.css` (5623 lines) -> `shell/chrome/` (five chapters).
- Each chapter opens with a literate banner: "Reads as" voice line, "Was" provenance, a genome block (states sensed, custom properties defined, intent hooks consumed), and a live probe hint.
- `public/css/README.md` gained "Reading The Tree": naming anatomy (place / body part / disposition), moseying tree/rg probes, browser-toggling guidance, and the rule that a chapter whose genome and prose disagree is a bug.
- `design/experiments/symphony/` added to `VALIDATION_IGNORED_PREFIXES` (review-demo copies, not production routes).

---

## Moved Out Of PLAN.md — 2026-12-27 (Landed & Handed-Off Patch Ledgers)

Moved word-for-word from [PLAN.md](./PLAN.md) so the Open-first rail fits the default 200-line shunt budget with zero `OPEN_FIRST_LINE_OVERRIDES`.

### 2026-11-12 Status Snapshot

Slice 2 landed 2026-11-12: `src/styles/entries/debug.css` has its four section banners, comments only (`semantic labels`, `runtime footer`, `layer-owner labels`, `reduced motion`, plus a fifth banner marked section 1 continued for kind/owner color rules; built `public/css/effects/debug.css` is rule-identical once comments are stripped). Before that no patch had moved since 2026-10-10. `components/cards.css` changed in `e7092e41` (the copy-motif strip) and twice on 2026-11-10, and `a4fdfd93` named the layer order at `style-core.css:1` in `css-instruction.spw#import_manifest`.

### Component Session Intern-Sized Examples

- Compare operator chips across three routes and make the shared focus behavior easier to trace.
- Audit one sigil-plus-label operator pattern and confirm the Spw mark, plain-language text, `data-spw-operator`, and link destination teach the same action.
- Compare one reference-card cluster and confirm its heading anchor, attention value, behavior value, assignment code, and next-step link all describe the same small task.
- Use `/design/components/` to tune one card anatomy rule and document the slot contract in CSS selectors.
- Inspect settings controls and name one repeated state as a shared behavior token.
- Audit a set of operator chips (including `!` action, `*` value, `&` subject, `.` ground, named as `public/js/kernel/operator-detection.js` names them) against `.spw/conventions/operator-site-projection.spw`; ensure visual states are driven from centralized operator tokens and data attributes rather than ad-hoc rules.
- Use debug labels on a dense route to check whether CSS owner markers document the HTML structure clearly.

### 2026-08 Token Dialect Pass

- Anchor dialects the corpus already speaks (`--ink-muted`, `--card-border`, `--page-bg`, `--font-mono`, `--danger`, `--ease-smooth`) in `tokens/core.css`. Do not add a second ink family.
- Thermodynamic HTML numbers project through typed `attr()` in `dimensions.css`. Enumerating `"0.75"` selectors is not an abstraction.
- Owner of the pass: `data-attribute-css-token-refinement` as a satellite of this plan, not a new ontology.

### Patch 1–9 Historical Ledger

- **Patch 1 - Debug UX Hardening:** Files: `src/styles/entries/debug.css` (source), `public/css/effects/debug.css` (generated; its `.map` went in `40b2f042`), `public/css/README.md`. **1A** landed 2026-11-12 (section banners, current visuals preserved). **1B** remains open in `PLAN.md` Slice 1: `<html data-spw-debug-layers="compact">` (outlines by default, labels on `:hover` / `:focus-within`, outline-first on small screens, collision guardrails avoiding `::after` on inline-only chips unless hovered/focused, narrow `position: relative`, optional JS-free top-right legend, README note that owner labels show diagnostic nearest-visible ownership rather than true cascade provenance).
- **Patch 2 - Route Owner Markers:** Landed (2A, 2B): eight route surfaces (about, blog, home, play, services, settings, topics, website) carry one marker in their `:where(body[data-spw-surface="…"])` token block, the last two (home, blog) in `83ef9e0d`; `public/css/README.md` states the rule (`:58-60`). Not marked: `settings-forms.css`, and `design.css` (which rides the website bundle at its 140 KiB soft budget). Later `handles`, `effects` and `ornament` layers overwrite the visible marker on nested elements, as documented. Check: `rg -n -- "--spw-debug-layer-owner: \"routes\"" public/css/routes`.
- **Patch 3 - Component Token Extraction (Owner 2026-10-10: `color-motion` Patch 2):** Local component tokens are named for their owner (`--card-local-surface`, `--card-local-line`, `--card-local-shadow`, `--card-local-accent` and `-strong` / `-active` states), raw `color-mix(...)` / gradient / shadow math sits once near the owner selector, and variants (`:where(.frame-card[data-spw-role="routing"])`) reset a local token rather than a rule body across `components/foundation.css`, `cards.css`, `surfaces.css`, `frames.css` and `effects/material.css`.
- **Patch 4 - Large File Responsibility Split:** `shell/chrome.css` -> `shell/chrome/` and `handles/operators.css` -> `handles/operators/` landed 2026-07-03 (`bd0d7951`). Remaining in `PLAN.md` Slice 3: `components/cards.css` (five chapters: frame/link cards `:8`, Spw dialect extensions `:261`, hyperphysics suite `:296`, environmental physics/pretext variants `:523`, inner type hygiene `:1240`) and `grammar/syntax.css` (nineteen numbered banners; "6. Frame primitives" `:256` and "15. Topic lens" `:1851` largest). Split only at banner-opener boundaries, assert per-chunk brace balance on comment-stripped text, and prove flattened-bundle equivalence before deleting originals.
- **Patch 5 - Dark Mode And Auto Mode Symmetry (Owner 2026-10-10: `color-motion` Patch 8):** `d4b0ea94` kept explicit dark and automatic dark as separate blocks in `about.css` and `topics.css` and added `findSelectorAtRuleJoins` in `scripts/ts/css-contracts.mts`. Rule kept in `PLAN.md`: color modes override tokens, never whole rule bodies, with explicit dark and `@media (prefers-color-scheme: dark) { html[data-spw-color-mode="auto"] … }` structurally parallel.
- **Patch 6 - Structural Selector Cleanup:** `a7bfa3de` (2026-06-02) removed the home hero's `.frame-note:nth-of-type(...)` grid placement. Remaining work lives in `PLAN.md` Slice 4 (`routes/surfaces/home.css` role hooks and masthead notes first, using existing `data-spw-slot`, `data-spw-region`, or `data-spw-feature` hooks without empty wrappers).
- **Patch 7 - `!important` Containment Audit (Owner 2026-10-10: `css-cascade-stratification`):** Phase 2 reader pour removes governor `!important` after Phase 1 browser review. Classification: debug/ornament escape hatch, removable specificity workaround, browser-reset workaround, or bug (`rg -n "!important" public/css`).
- **Patch 8 - `.spw` And Documentation Alignment:** Mostly landed across `public/css/README.md` (`:32`, `:58-60`, "Reading The Tree"), `.spw/conventions/css-instruction.spw` (`:67`, `#import_manifest` from `a4fdfd93`), and `.spw/conventions/composition-box-model.spw:23`. Open question tracked in `index.spw#wonder_css_architecture_readability_canonical_contract`.
- **Patch 9 - Optional Composition Layout Contract:** Settled by landed code (`09713d0d` Clusters A–C in `components/content.css` and `1cbf5724` `data-spw-pack` tiering in `components/typography-packing.css`; authored value preserved through runtime mirror per `composition-box-model.spw:23`). Proposed `data-spw-composition-layout="on"` root gate was dropped to avoid a new `data-spw-*` family.
- **Retired Review Questions (2026-11-06):** Which split first (both `chrome.css` and `operators.css` split in `bd0d7951`) and whether every route file gets a marker (eight high-traffic surfaces did). Open questions live in `index.spw` wonders (`#wonder_css_architecture_readability_compact_default`, `#wonder_css_architecture_readability_canonical_contract`).
