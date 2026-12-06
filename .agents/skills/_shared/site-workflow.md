# spwashi.com Site Workflow

Shared operational reference for local skills. Keep rules in `.spw/` contracts; cite them rather than restating them here.

## 1. Surfaces & Voice
- **Edit surfaces:** `<route>/index.html`, layered `public/css/`, vanilla ES modules under `public/js/`, and durable `.spw/` contracts (`.agents/plans/` for multi-surface sequencing). Never edit `public/css/bundles/*` directly.
- **Creator identity first:** *"I'm Spwashi. I build software and make art."*

## 2. Spw Invocation Lifecycle
Contract: `.spw/conventions/skill-invocation.spw` (`#lens`, `#shape`, `#sense_instruments`, `#focuses`).

1. **Sense first:** Run the read-only sensor (`npm run sense -- copy|nouns|ink|doctor`, `npm run css:payload`, `npm run spw:integrity`, `npm run wonder`). If the premise fails, stop.
2. **Declare operation & fixity:** One operation (`cache | audit | align | prime | contract | archive`) and fixity (`fixed | stable | tending | experimental | volatile`) per patch.
3. **Patch smallest honest surface:** Route HTML → shared CSS → progressive JS → `.spw` contract (follow `.spw/language/scholarly-expression-utilization.spw` `r1`–`r7`).
4. **Probe & precipitate:** Run the falsifying probe and record durable findings in a `.spw` cache, wonder, or owner plan.

## 3. Runtime & CSS Authorities
- **Settings (`public/js/kernel/site-settings-profiles.js`):** `enhancementLevel` (`minimal|balanced|rich`), `authorMode` (`draft|revise|polish|publish`), `baseMetamaterial` (`glass|paper|matte|field`), `physicsReason`. Always read defaults from source before naming values.
- **CSS layers:** Declared in line 1 of `public/css/style-core.css` (`reset → tokens → shell → typography → grammar → components → systems → routes → handles → effects → ornament`; see `.spw/conventions/css-instruction.spw`).
- **Focuses & adapters:** Defined in `AGENTS.md` and `.spw/conventions/skill-invocation.spw#focuses`. Prove with `npm run check:agents`.

## 4. Validation
Full script table: `.agents/README.md#build-pipeline`. Core gates: `node --check <js>`, `git diff --check`, `npm run check:agents`, `npm run check:local`, and `public/js/semantic/spw-workbench-reader.js` parse on touched `.spw` files.
