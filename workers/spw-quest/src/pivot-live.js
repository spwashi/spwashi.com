// The browser's half of /pivot: the same reading, turns and instrument the
// worker renders, for a line that arrives in the address of a page served as a
// file. carry-pivot.mjs bundles this into assets/pivot.js.
import { instrument, pivotBody, pivotState, pivotTitle } from "./pivot.js";

export async function mount() {
  if (document.readyState === "loading") await new Promise((ready) => document.addEventListener("DOMContentLoaded", ready, { once: true }));
  const state = pivotState(new URLSearchParams(location.search));
  const scope = document.querySelector(".lens-scope");
  if (!scope || (!state.line && !state.refused)) return;
  // The lens bar keeps its own listeners, so it is moved and not written again.
  const bar = scope.querySelector(".lens-bar");
  scope.innerHTML = pivotBody(state);
  if (bar) scope.append(bar);
  document.title = pivotTitle(state);
  if (state.line) instrument();
  document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
