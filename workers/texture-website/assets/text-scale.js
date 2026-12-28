// Copy scale and device-mindful control fit across the host set.
//
// Keeps reading copy (`data-text-scale`, 70%–120%) strictly separate from both
// canvas/stage framing (`pinch.js`) and control chrome density (`data-ui-fit`).
// Touch two-finger pinch on copy is opt-in (`set.text-pinch/1`) so it never
// ambushes native zoom or fights stage pinch; explicit Copy − / 100% / +
// controls work on every device (desktop and phone) via the studio Tune panel.
// Each unit's carry copies this file, text-scale-head.js and text-scale.css
// into its assets.

/** spwashi.com's text-size ladder (public/js/runtime/attention/shared.js FONT_SCALE_STEPS). */
export const TEXT_STEPS = Object.freeze(["70", "80", "90", "100", "110", "120"]);
/** Where a device keeps its text step: each site's own storage, under the same name. */
export const TEXT_KEY = "set.text-scale/1";
/** Opt-in flag for touch two-finger pinch on copy (off by default to avoid zoom collisions). */
export const TEXT_PINCH_KEY = "set.text-pinch/1";
/** Control chrome density modes kept independently of reading copy and canvas scale. */
export const UI_FIT_MODES = Object.freeze(["auto", "compact", "roomy"]);
export const UI_FIT_KEY = "set.ui-fit/1";

export const getTextScale = () => {
  const step = typeof document !== "undefined" ? document.documentElement.getAttribute("data-text-scale") : null;
  return TEXT_STEPS.includes(step) ? step : "100";
};

export function isTextPinchEnabled() {
  try {
    return typeof localStorage !== "undefined" && localStorage.getItem(TEXT_PINCH_KEY) === "1";
  } catch {
    return false;
  }
}

export function setTextPinchEnabled(enabled) {
  const on = Boolean(enabled);
  try {
    if (typeof localStorage !== "undefined") {
      if (on) localStorage.setItem(TEXT_PINCH_KEY, "1");
      else localStorage.removeItem(TEXT_PINCH_KEY);
    }
  } catch {
    // Storage refused; hold for this visit.
  }
  if (typeof window !== "undefined" && typeof CustomEvent === "function") {
    window.dispatchEvent(new CustomEvent("set:text-pinch", { detail: on }));
  }
  return on;
}

export function getUiFit() {
  try {
    const saved = typeof localStorage !== "undefined" ? localStorage.getItem(UI_FIT_KEY) : null;
    if (saved && UI_FIT_MODES.includes(saved)) return saved;
  } catch {
    // Storage refused.
  }
  return "auto";
}

export function setUiFit(mode) {
  const next = UI_FIT_MODES.includes(mode) ? mode : "auto";
  if (typeof document !== "undefined") {
    if (next === "auto") document.documentElement.removeAttribute("data-ui-fit");
    else document.documentElement.setAttribute("data-ui-fit", next);
  }
  try {
    if (typeof localStorage !== "undefined") {
      if (next === "auto") localStorage.removeItem(UI_FIT_KEY);
      else localStorage.setItem(UI_FIT_KEY, next);
    }
  } catch {
    // Storage refused.
  }
  return next;
}

let badge = null;
let badgeTimer = 0;

/** Say the size for a moment, as spw.quest's badge does. */
function say(text) {
  if (!badge) {
    badge = document.createElement("p");
    badge.className = "text-scale-badge";
    badge.setAttribute("role", "status");
    badge.setAttribute("aria-live", "polite");
    document.body.append(badge);
  }
  badge.textContent = text;
  badge.classList.add("on");
  clearTimeout(badgeTimer);
  badgeTimer = setTimeout(() => badge.classList.remove("on"), 1100);
}

/** Set a step: on <html>, kept on the device, and said. */
export function setTextScale(step) {
  if (!TEXT_STEPS.includes(step)) return;
  if (step === "100") document.documentElement.removeAttribute("data-text-scale");
  else document.documentElement.setAttribute("data-text-scale", step);
  try {
    if (step === "100") localStorage.removeItem(TEXT_KEY);
    else localStorage.setItem(TEXT_KEY, step);
  } catch {
    // Storage refused: the step holds for this visit.
  }
  say(`Copy ${step}%`);
}

/** Step copy scale along TEXT_STEPS by delta (-1 or +1). */
export function stepTextScale(delta) {
  const idx = TEXT_STEPS.indexOf(getTextScale());
  const next = TEXT_STEPS[Math.max(0, Math.min(TEXT_STEPS.length - 1, idx + delta))];
  if (next) setTextScale(next);
  return next;
}

/**
 * Optionally bind spwashi.com's touch pinch over `main` when the user opts into
 * `set.text-pinch/1`. Leaving touch copy-pinch opt-in avoids accidental zoom
 * collisions with artwork framing and native browser zoom while keeping the
 * carried module preload ready for immediate activation.
 */
export async function mountTextScale(main, { ignore = "" } = {}) {
  const href = document.getElementById("text-pinch")?.getAttribute("href");
  if (!main || !href) return;
  let bound = false;
  let cleanup = null;

  const sync = async () => {
    const want = isTextPinchEnabled();
    if (!want) {
      if (typeof cleanup === "function") cleanup();
      cleanup = null;
      bound = false;
      return;
    }
    if (bound) return;
    try {
      const { bindPinchTextScale, supportsPinchTextScaleInput, PINCH_IGNORE } = await import(href);
      if (!supportsPinchTextScaleInput()) return;
      bound = true;
      cleanup = bindPinchTextScale({
        main,
        steps: TEXT_STEPS,
        getScale: getTextScale,
        setScale: setTextScale,
        ignore: [PINCH_IGNORE, ignore].filter(Boolean).join(", "),
      }) ?? null;
    } catch {
      // Without the carried gesture, explicit controls and native zoom stand.
    }
  };

  window.addEventListener("set:text-pinch", () => { void sync(); });
  await sync();
}
