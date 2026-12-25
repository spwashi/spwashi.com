# Plan: comb-the-tree

**Status 2026-12-24.** `npm run comb` deals the day's three: one module, one page, one `.spw` file. The order is fixed by the date, so anyone who runs it on the same day gets the same three, and all of a list comes up before any of it comes back. Next: the first page the creator reads and marks.

**Asked by the creator, 2026-12-24:** consider the modules one by one while changing copy; tend the `.spw` tree through the next year; a theory of copy that minds git.

## A day

1. `npm run comb`. Open the page it names with the module running, and read the `.spw` file beside them.
2. Answer the three questions it prints. One true answer is enough for a day.
3. Change the smallest thing that is wrong, in whichever of the three is wrong. Most days that is a sentence.
4. Commit it. If nothing is wrong, there is nothing to commit.

A missed day costs nothing. The list does not pile up, because the date picks.

## What git can say about a sentence

- **How old it is.** `npm run comb -- /recipes/` lists a page's sentences, oldest first. Moving a line does not make it new.
- **What changed since the creator read it.** `npm run comb -- read /recipes/` writes the day and the commit into [read.json](./read.json). After that the page's list shows only the sentences that were not there. Only the creator's own reading is written down.
- **Not whose it is.** Every commit here is signed with one name. Silence in `read.json` means unread.
- `npm run comb -- hedges` lists sentences that take back part of what they say. The creator strikes them; voice copy is theirs.

## Old pages, new template

A page is brought up to the current template on the day the comb deals it, and only then: header and footer from `_partials/`, a share card, one picture that does a job, its expressions structured. A sweep over every page at once is what made the pages alike.

## Held by

`scripts/tests/comb.test.mjs`: the sentence reader, the order reaching everything, and every live plan having one line in [the tree](../index.spw).
