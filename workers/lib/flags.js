// Experiments a reader turns on for themselves: one catalog per site, one
// switch per experiment, kept in this browser only. A site lists its
// experiments ({ id, name, says, where, since }); an element that belongs to
// one carries data-flag="<id>" and stays hidden until that flag is on.
//
// A flag turns on or off by address, so a link can hand someone an experiment:
//   ?flags=hear        turn hear on (and keep it on in this browser)
//   ?flags=-hear       turn it off
//   ?flags=none        turn every flag off
//   #flags=hear        the same, in the fragment (a frame's host opts its card in)
// A framed page reads its fragment only and keeps nothing: storage in a frame
// belongs to its host's partition, and a host should not change what a reader
// chose on the site itself.
//
// applyFlags runs in <head> by toString, before the layout's __name shim, so
// it binds no named inner functions. The CSS hides a flagged element while
// its flag is off; with scripts off every flag is off, so the page reads as
// it would without the experiment.

/** Reads the address and the browser's choice, keeps the result, and names the flags that are on on <html data-flags>. */
export function applyFlags(key, known, persist) {
  let on = [];
  try {
    if (persist) {
      const kept = JSON.parse(localStorage.getItem(key) || "[]");
      if (Array.isArray(kept)) on = kept.filter((id) => known.includes(id));
    }
  } catch {
    // Storage refused: only the address can turn a flag on, for this page.
  }
  const asked = [new URLSearchParams(location.search).get("flags"), new URLSearchParams(location.hash.slice(1)).get("flags")]
    .filter(Boolean).join(",").split(",").map((word) => word.trim()).filter(Boolean);
  for (const word of asked) {
    if (word === "none") on = [];
    else if (word[0] === "-") on = on.filter((id) => id !== word.slice(1));
    else if (known.includes(word) && !on.includes(word)) on.push(word);
  }
  if (persist && asked.length) {
    try {
      localStorage.setItem(key, JSON.stringify(on));
    } catch {
      // Not kept; the page still shows what the address asked for.
    }
  }
  if (on.length) document.documentElement.dataset.flags = on.join(" ");
  else delete document.documentElement.dataset.flags;
}

/** The head script for a site's catalog. persist: false for a page that lives in other sites' frames. */
export function flagHead(key, catalog, { persist = true } = {}) {
  return `<script>(${applyFlags.toString()})(${JSON.stringify(key)}, ${JSON.stringify(catalog.map((flag) => flag.id))}, ${persist});</script>`;
}

/** Hides each flagged element while its flag is off. */
export function flagCss(catalog) {
  return catalog.map((flag) => `html:not([data-flags~="${flag.id}"]) [data-flag~="${flag.id}"] { display: none !important; }`).join("\n    ");
}
