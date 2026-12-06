# .agents

This repository mounts operational skills from the installed workbench at
`.spw/_workbench/.agents/`.

The local `.agents/skills/*/SKILL.md` files are thin wrappers so the skills
are discoverable from this repository without forking the workbench canon.

## Source of truth

- Skills: `.spw/_workbench/.agents/skills/*`
- Workflows: `.spw/_workbench/.agents/workflows/*`
- State conventions: `.spw/_workbench/.agents/state/*`
- Knowledge base: `.spw/_workbench/.agents/kb/*`

## Multi-model adapters

Root adapters emphasize one focus. They do not replace `AGENTS.md`. Shared sentence: *This adapter emphasizes one focus. AGENTS.md is the gate. Any model still follows Open first.*

- **`GROK.md`** — anti-bloat (declare operation, one named slice, stop)
- **`CLAUDE.md`** — constitutional rigor (a11y, no new `data-spw-*` families)
- **`GPT.md`** — contract exactness + computer-use verify-first
- **`GEMINI.md`** — tool mastery (`visual:checks`, wonder, lattice, no polling)
- Editor stubs: `.cursorrules`, `.github/copilot-instructions.md`
- Prove with `npm run check:agents` (adapters must be git-tracked; always-on word budgets are the block). Roles: explore|plan|patch|review. Explore/plan do not write. CLI: `npm run harness`, `npm run sense`.

Introspection ledger: `.agents/state/agent-preference.spw` (`skill-invocation.spw#introspection`).

## Command translation

When a mounted skill assumes the workbench repo is the current project, use
these substitutions from the site root:

- `npm run <script>` -> `npm --prefix .spw/_workbench run <script>`
- `node --import tsx scripts/...` -> `node --import tsx .spw/_workbench/scripts/...`
- `bash .agents/skills/.../scripts/...` -> `bash .spw/_workbench/.agents/skills/.../scripts/...`

When a script distinguishes the repo being worked on from the workbench tool
root, export:

```bash
SPW_REPO_ROOT_OVERRIDE="$PWD"
SPW_TOOL_ROOT_OVERRIDE="$PWD/.spw/_workbench"
```

The existing local workflow note at `.agents/workflows/commit-review.md`
remains the site-specific commit-gate adapter.

## Plans

Canonical tracks and the active backlog live under `.agents/plans/`. Index: `.agents/plans/README.md` (and `.agents/plans/index.spw`). Archive: `.agents/plans/archive/`. Agent/editor environment track: `agent-optimization/PLAN.md` (gate, not diary). Commit grammar: `history-reflow/PLAN.md`.

## .spw architecture & tooling

Prefer `.spw/` contracts and live sensors over duplicating rules in markdown:

- **Routing & owners:** `.spw/site.spw`, `.spw/conventions/agent-ecology.spw`, `.spw/conventions/skill-invocation.spw`, `.spw/conventions/owner-registry.spw`.
- **Scholarly `.spw` authoring (`r1`–`r7`):** `.spw/language/scholarly-expression-utilization.spw` — live algebra, atomic 1–2 word tokens, typed `%measure`, falsifiable `claim #id`. Parse touched `.spw` with `public/js/semantic/spw-workbench-reader.js` to catch parser recovery errors.
- **Core `.spw` sensors:** `npm run spw:integrity`, `npm run wonder`, `npm run spw:lattice`, `npm run ecology:language`, `npm run plans:index:check`, `npm run audit:plans -- --slug=<slug> --check`, `npm run sense -- copy|nouns|ink|doctor`.

## Build pipeline

The site publishes through a local build step (`scripts/build.mjs` → `dist/`) for design-catalog traceability, HTML composition, and dev/publish separation.

| Command | What it does |
|---------|--------------|
| `npm run dev` / `dev:legacy` | Vite dev server with Spw HTML templates (`vite.config.ts`) / zero-dep fallback. |
| `npm run build` / `build:site:run` | Typecheck, CSS bundles, and static deploy build into `dist/` (registers `/public/js`). |
| `npm run build:tools` / `build:runtime` | Compile `scripts/ts/` → `scripts/typed/` and `public/ts/` → `public/js/typed/`. |
| `npm run build:vite` | Vite smoke build into `dist-vite/` (not the deploy artifact). |
| `npm run catalog` / `manifest` / `sitemap` | Regenerate `design/catalog/` (gitignored), route manifest, and `dist/sitemap.xml`. |
| `npm run check:local` / `check` | Offline validation (compile, CSS, site/runtime contracts, generated, `check:agents`, tests) / full + `npm audit`. |
| `npm run check:agents` | Tracked adapters, open-first caps, and always-on word budgets (names heaviest `##` section when near budget). |
| `npm run check:pwa` / `check:runtime` | Service-worker/PWA contracts and JS runtime module/import boundaries. |
| `npm run audit:copy:accessor` / `audit:module-selectors` | Copy-unit vs Spw handles/voice seams; `MODULE_DEFS.selector` vs public HTML hosts. |
| `npm run visual:checks` | Pocket stills; fail when ink/light ignore attention (`-- --ids=<recipe>` for one still). |
| `npm run ecology` / `ecology:language` | Runtime feature packs vs Spw language inventories (keep separate). |

**Deploy & catalog:** `.github/workflows/deploy.yml` runs `check:local`, then `build:site:run`, then publishes `dist/` to GitHub Pages. `.github/workflows/nightly.yml` writes `notice.json` (smoke, plans, citations, `about-opening` receipt). `design/catalog/index.html` (`scripts/generate-design-catalog.mjs`) cross-references `data-spw-*`, tokens, CSS, and `.spw` docs.
