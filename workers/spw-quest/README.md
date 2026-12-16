# Checking a Workbench reader candidate

From the site root, with the Factshift app checkout and both Workbench mounts present, run this against a trusted local parser cut. The command executes its JavaScript.

```sh
npm run --silent check:spw-reader-candidate -- "$CUT" > compatibility.json
```

The check verifies the manifest, compares exports, parses every shelf file and compares token values and UTF-16 offsets against the guide, Quest and Factshift. It runs the Quest build, route and selection tests with a temporary module override. The focused Factshift tests use an isolated copy with the candidate bytes and their release metadata. The site pins stay in place.

A missing export, incomplete candidate parse, changed Quest or Factshift tokens, failed handoff or failed suite blocks the check. Inspect the filenames in `treeChanges` and the older guide's `tokenChanges` separately. Tree comparisons omit positions and the redundant raw spelling of scopes. A passing comparison can still contain intentional language changes. Rebuild from a clean revision before promotion.

## Selection links

The optional fragment suffix `&focus=v1:start:end:direction:checksum:role:reader` identifies a half-open range in the original LF text. Direction is `f` or `b`. The checksum detects stale source and provides no authentication. Both applications keep their own standalone copy of `selection.js`. The comparison exercises both directions. A snippet with no selection retains its exercise context. A selection carries the full script so repeated words and lines keep their original positions.
