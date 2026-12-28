// The set's ring: a small ring in a corner of each page in the set, a dot for
// each site, the one you are on lit. Opened, it shows the active Spw snippet,
// a contextual return leg if you arrived from a peer (`?from=` or referrer),
// and each peer's role in evolving perspective on the subject (frame, surface,
// palette, space, snippet, hold, measure). Each unit's carry copies this file
// and set-ring.css into its assets byte for byte; each page passes what it
// carries (mountSetRing). The tables below are checked against their sources
// (workers/lib/test/set-ring.test.mjs).

/** The set, in the order the ring draws it. */
export const SET = Object.freeze([
  { host: "attention.productions", name: "Attention Productions", colour: "#c8ff00" },
  { host: "mutex.buzz", name: "mutex.buzz", colour: "#ffc53d" },
  { host: "tealstripesvibes.com", name: "Teal Stripes Vibes", colour: "#14b8a6" },
  { host: "factshift.center", name: "factshift.center", colour: "#e7d7f2" },
  { host: "spw.quest", name: "spw.quest", colour: "#9ad7ff" },
  { host: "wap.mom", name: "wap.mom", colour: "#f4efe4" },
  { host: "texture.website", name: "texture.website", colour: "#d9b38c" },
]);

/** Each host's perspective role in the subject-evolution loop. */
export const SET_ROLES = Object.freeze({
  "attention.productions": "@ frame",
  "mutex.buzz": "! hold",
  "tealstripesvibes.com": "* palette",
  "factshift.center": "{} space",
  "spw.quest": "? snippet",
  "wap.mom": "% measure",
  "texture.website": "~ surface",
});

/** attention.productions' lights, by their key colour (its src/vocabulary.js SHAPES.light). */
export const LIGHTS = Object.freeze({ "golden hour": "#f4b45c", "raking dawn": "#ffc4a0", noon: "#fffbef", overcast: "#c9d0d8", "window light": "#f2efe6", lamplight: "#ffb36b", candlelight: "#ffce78", "sodium night": "#ff9930", neon: "#ff5ad9" });

/** Teal Stripes Vibes' seeds, by their middle colour and mood (its src/vibe.js SEEDS). */
export const SEEDS = Object.freeze({ harbor: { accent: "#0f766e", mood: "harbor at dusk" }, ledger: { accent: "#2dd4bf", mood: "ink on a ledger line" }, lantern: { accent: "#f5b041", mood: "a lamp through teal glass" } });

const rgb = (hex) => [1, 3, 5].map((i) => Number.parseInt(String(hex).slice(i, i + 2), 16));
const distance = (a, b) => { const [x, y] = [rgb(a), rgb(b)]; return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
const nearest = (hex, table, pick = (v) => v) => Object.entries(table).reduce((best, [key, value]) => (distance(hex, pick(value)) < best[1] ? [key, distance(hex, pick(value))] : best), ["", Infinity])[0];

/** The attention.productions light nearest a colour. */
export const nearestLight = (hex) => nearest(hex, LIGHTS);
/** The Teal Stripes Vibes seed nearest a colour. */
export const nearestSeed = (hex) => nearest(hex, SEEDS, (s) => s.accent);
/** Text as base64url, the form spw.quest and factshift.center read from a link's #spw64= fragment. */
export function spw64(text) {
  let binary = "";
  for (const byte of new TextEncoder().encode(text)) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Words as an address path: lower case, hyphens for spaces. */
export const slug = (text) => String(text ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);

/** Attach `via=<here>` to an outbound peer URL without disturbing `#spw64=`, `from=` (lamp/pivot), or an existing `via=`. */
export function withFromParam(href, here) {
  if (!href || !here) return href;
  try {
    const url = new URL(href);
    if (url.hostname === here || url.searchParams.has("via")) return href;
    url.searchParams.set("via", here);
    return url.toString();
  } catch {
    return href;
  }
}

/** Resolve a contextual return peer from `?via=` or `document.referrer`. */
export function readReturnPeer(search, referrer, here) {
  try {
    const params = new URLSearchParams(search || "");
    const rawVia = (params.get("via") || "").trim().toLowerCase();
    const byParam = SET.find((site) => site.host === rawVia && site.host !== here);
    if (byParam) {
      const refUrl = referrer ? new URL(referrer) : null;
      const href = refUrl && refUrl.hostname === byParam.host ? refUrl.toString() : `https://${byParam.host}/`;
      return { ...byParam, href };
    }
    if (referrer) {
      const refUrl = new URL(referrer);
      const byRef = SET.find((site) => site.host === refUrl.hostname && site.host !== here);
      if (byRef) return { ...byRef, href: refUrl.toString() };
    }
  } catch {
    // Ignore malformed query or referrer strings.
  }
  return null;
}

const SVG = "http://www.w3.org/2000/svg";
const R = 15;
const at = (i) => { const a = (i / SET.length) * Math.PI * 2 - Math.PI / 2; return [22 + R * Math.cos(a), 22 + R * Math.sin(a)]; };

/** Whether the page has the ring, so keyboard or explicit navigation can open the set. */
export const hasSetRing = () => Boolean(document.getElementById("set-ring"));

/** Open the ring explicitly; false when there is no ring on the page. */
export function openSetRing() {
  const button = document.querySelector("#set-ring .set-ring-button");
  if (!button) return false;
  if (button.getAttribute("aria-expanded") !== "true") button.click();
  return true;
}

/**
 * Mount the ring on a page. `here` is this site's host; `carry()` returns, for
 * the other hosts it can carry to, { href, says } (and optional `_snippet`);
 * a host it leaves out is a plain way there. `corner` puts it at the bottom
 * left (default) or top left; `getSnippet` optionally returns the live Spw
 * snippet so the ring shows the evolving perspective line before you hop.
 */
export function mountSetRing(here, carry = () => ({}), { corner = "bottom", getSnippet = null } = {}) {
  if (document.getElementById("set-ring")) return;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const box = document.createElement("div");
  box.className = `set-ring ${corner === "top" ? "top" : "bottom"}`;
  box.id = "set-ring";
  const button = document.createElement("button");
  button.type = "button";
  button.className = "set-ring-button";
  button.setAttribute("aria-expanded", "false");
  button.setAttribute("aria-controls", "set-ring-list");
  button.title = "The set: carry this perspective to another site";
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", "0 0 44 44");
  svg.setAttribute("aria-hidden", "true");
  const track = document.createElementNS(SVG, "circle");
  for (const [k, v] of Object.entries({ cx: 22, cy: 22, r: R, class: "set-ring-track" })) track.setAttribute(k, String(v));
  svg.append(track);
  const dots = SET.map((site, i) => {
    const [x, y] = at(i);
    const dot = document.createElementNS(SVG, "circle");
    for (const [k, v] of Object.entries({ cx: x.toFixed(1), cy: y.toFixed(1), r: site.host === here ? 4.2 : 2.6, class: `set-ring-dot${site.host === here ? " here" : ""}` })) dot.setAttribute(k, String(v));
    dot.style.setProperty("--dot", site.colour);
    svg.append(dot);
    return dot;
  });
  const traveller = document.createElementNS(SVG, "circle");
  traveller.setAttribute("r", "3.4");
  traveller.setAttribute("class", "set-ring-traveller");
  traveller.style.opacity = "0";
  svg.append(traveller);
  const label = document.createElement("span");
  label.className = "set-ring-label";
  label.textContent = "the set";
  button.append(svg, label);
  const list = document.createElement("nav");
  list.className = "set-ring-list";
  list.id = "set-ring-list";
  list.setAttribute("aria-label", "The set");
  list.hidden = true;
  box.append(list, button);
  document.body.append(box);
  // The corner is shared: a page's still bar (clean-still.js) sits beside the ring, never under it.
  if (corner !== "top") document.documentElement.style.setProperty("--set-ring-w", `${Math.ceil(button.getBoundingClientRect().width) || 112}px`);
  // While a hand reads downward the corner steps aside, so it never sits on the line being read; scrolling
  // back up, reaching the end, or resting brings it back. Opacity and a short slide only: nothing reflows.
  const root = document.documentElement;
  let lastY = window.scrollY;
  let rest = 0;
  const show = () => { if (root.dataset.setDock) delete root.dataset.setDock; };
  window.addEventListener("scroll", () => {
    const y = window.scrollY;
    const atEnd = y + window.innerHeight >= document.documentElement.scrollHeight - 24;
    if (!box.classList.contains("open")) {
      if (y > lastY + 4 && y > 120 && !atEnd) { if (root.dataset.setDock !== "tucked") root.dataset.setDock = "tucked"; }
      else if (y < lastY - 4 || atEnd) show();
    }
    lastY = y;
    clearTimeout(rest);
    rest = setTimeout(show, 1400);
  }, { passive: true });

  const draw = () => {
    const carried = carry() ?? {};
    list.replaceChildren();

    // Contextual return leg when arriving from a peer host.
    const ret = readReturnPeer(window.location.search, document.referrer, here);
    if (ret) {
      const back = document.createElement("a");
      back.className = "set-ring-return";
      back.href = ret.href;
      back.textContent = `← Return to ${ret.name}`;
      list.append(back);
    }

    // Active Spw snippet being carried across perspectives.
    const snippetText = String((typeof getSnippet === "function" ? getSnippet() : carried._snippet) ?? "").trim();
    if (snippetText) {
      const bar = document.createElement("div");
      bar.className = "set-ring-snippet";
      const code = document.createElement("code");
      code.textContent = snippetText;
      const copy = document.createElement("button");
      copy.type = "button";
      copy.textContent = "Copy";
      copy.addEventListener("click", async (event) => {
        event.stopPropagation();
        try {
          await navigator.clipboard?.writeText(snippetText);
          copy.textContent = "Copied";
          setTimeout(() => { copy.textContent = "Copy"; }, 1200);
        } catch {
          // Clipboard refused; snippet stays selectable.
        }
      });
      bar.append(code, copy);
      list.append(bar);
    }

    const ul = document.createElement("ul");
    SET.forEach((site, i) => {
      if (site.host === here) return;
      const way = carried[site.host] ?? { href: `https://${site.host}/`, says: "" };
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = withFromParam(way.href, here);
      a.dataset.index = String(i);
      const dot = document.createElement("span");
      dot.className = "set-ring-swatch";
      dot.style.setProperty("--dot", site.colour);
      const head = document.createElement("span");
      head.className = "set-ring-head";
      const name = document.createElement("strong");
      name.textContent = site.name;
      head.append(name);
      if (SET_ROLES[site.host]) {
        const role = document.createElement("span");
        role.className = "set-ring-role";
        role.textContent = SET_ROLES[site.host];
        head.append(role);
      }
      a.append(dot, head);
      if (way.says) {
        const says = document.createElement("span");
        says.className = "set-ring-says";
        says.textContent = way.says;
        a.append(says);
      }
      a.addEventListener("pointerenter", () => dots[i].classList.add("toward"));
      a.addEventListener("pointerleave", () => dots[i].classList.remove("toward"));
      a.addEventListener("focus", () => dots[i].classList.add("toward"));
      a.addEventListener("blur", () => dots[i].classList.remove("toward"));
      a.addEventListener("click", (event) => {
        if (reduce || event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
        // Your dot runs round the ring to the site, then the page goes.
        event.preventDefault();
        const from = SET.findIndex((s) => s.host === here);
        const steps = ((i - from + SET.length) % SET.length) || SET.length;
        const start = performance.now();
        traveller.style.opacity = "1";
        const run = (t) => {
          const k = Math.min(1, (t - start) / 420);
          const [x, y] = at(from + steps * (1 - (1 - k) ** 2));
          traveller.setAttribute("cx", x.toFixed(1));
          traveller.setAttribute("cy", y.toFixed(1));
          if (k < 1) requestAnimationFrame(run);
          else window.location.assign(a.href);
        };
        requestAnimationFrame(run);
      });
      li.append(a);
      ul.append(li);
    });
    list.append(ul);
  };

  const open = (yes) => {
    if (yes) draw();
    list.hidden = !yes;
    button.setAttribute("aria-expanded", String(yes));
    box.classList.toggle("open", yes);
    if (yes) list.querySelector("a")?.focus({ preventScroll: true });
  };
  button.addEventListener("click", () => open(list.hidden));
  box.addEventListener("keydown", (event) => { if (event.key === "Escape" && !list.hidden) { event.stopPropagation(); open(false); button.focus(); } });
  document.addEventListener("pointerdown", (event) => { if (!list.hidden && !box.contains(event.target)) open(false); });
}
