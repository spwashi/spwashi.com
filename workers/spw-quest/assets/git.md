# Git, in this order

Run only the command that matches the folder you have. The last command only looks.

- No `.git` yet → `git init`. Creates the repository.
- No `.spw/_workbench` in `.gitmodules` → `git submodule add`. Records where the workbench comes from.
- Link just added → `checkout`. Pins the reviewed revision.
- Link recorded, folder empty → `git submodule update --init`. Downloads that revision.
- `git diff --check` only looks. It does not edit or commit.

```bash
test -d .git || git init
git submodule add https://github.com/spwashi/spw-workbench .spw/_workbench
git -C .spw/_workbench checkout 0bfb99e5b4c42743dc00c34778281eb0343f8a2e
git submodule update --init -- .spw/_workbench
git diff --check
```
