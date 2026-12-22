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

## Model adapters

Each root adapter adds one focus to `AGENTS.md` and repeats none of it. `AGENTS.md` says which hosts load it themselves and which import it. `npm run check:agents` holds the budgets, the imports and the retired words. Preference ledger: `.agents/state/agent-preference.spw`.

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
- **Writing `.spw`:** `.spw/language/scholarly-expression-utilization.spw` (`r1`–`r7`). `npm run sense -- spw` parses what you touched.

## Build pipeline

The site publishes through a local build step (`scripts/build.mjs` → `dist/`) for design-catalog traceability, HTML composition, and dev/publish separation.

These build or serve. For checks and audits, ask `npm run sense`.

| Command | What it does |
|---------|--------------|
| `npm run dev` / `dev:legacy` | Vite dev server with Spw HTML templates (`vite.config.ts`) / zero-dep fallback. |
| `npm run build` / `build:site:run` | Typecheck, CSS bundles, and static deploy build into `dist/` (registers `/public/js`). |
| `npm run build:tools` / `build:runtime` | Compile `scripts/ts/` → `scripts/typed/` and `public/ts/` → `public/js/typed/`. |
| `npm run build:vite` | Vite smoke build into `dist-vite/` (not the deploy artifact). |
| `npm run catalog` / `manifest` / `sitemap` | Regenerate `design/catalog/` (gitignored), route manifest, and `dist/sitemap.xml`. |
| `npm run check:local` / `check` | Offline validation (compile, CSS, site/runtime contracts, generated, `check:agents`, tests) / full + `npm audit`. |
| `npm run check:pwa` / `check:runtime` | Service-worker/PWA contracts and JS runtime module/import boundaries. |
| `npm run ecology` / `ecology:language` | Runtime feature packs vs Spw language inventories (keep separate). |

**Deploy & catalog:** `.github/workflows/deploy.yml` runs `check:local`, then `build:site:run`, then publishes `dist/` to GitHub Pages. `.github/workflows/nightly.yml` writes `notice.json` (smoke, plans, citations, `about-opening` receipt). `design/catalog/index.html` (`scripts/generate-design-catalog.mjs`) cross-references `data-spw-*`, tokens, CSS, and `.spw` docs.
