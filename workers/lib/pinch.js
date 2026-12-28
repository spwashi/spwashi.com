// One pinch for the visual set (attention.productions, texture.website,
// tealstripesvibes.com, mutex.buzz), aligned with factshift.center's octave
// thresholds (`PINCH_MEASURE` in public/js/kernel/gesture-measure.js).
//
// Three tunable modes kept in localStorage (`set.pinch-mode/1`):
//   "scale" (default) — continuous framing scale (0.65×–2.2×) that holds where
//     you release and resets on double-tap or `0`, without accidental step jumps.
//   "jump"  — logarithmic octave jumps: previews at 1.5× / 0.67×, arms at a
//     full octave (2.0× in / 0.5× out), and commits on lift so backing off
//     never misfires mid-gesture.
//   "off"   — hands off touch/trackpad pinch so native browser zoom applies.
//
// `+` and `−` keys (outside text inputs) still take one explicit step; `0`
// resets held scale zoom back to 1.00×. Each unit's carry copies this file and
// pinch.css into its assets; workers/lib/test/pinch.test.mjs holds thresholds
// in lockstep with factshift.center and gesture-measure.js.

/** Octave depth-pinch thresholds: `keep`/`near` preview, `enter`/`up` arm commit-on-lift. */
export const PINCH = Object.freeze({ enter: 2, keep: 1.5, near: 0.67, up: 0.5, wheel: 320 });
export const PINCH_MODES = Object.freeze(["scale", "jump", "off"]);
export const PINCH_MODE_KEY = "set.pinch-mode/1";

/** Read the persisted pinch behavior mode (`scale` by default). */
export function getPinchMode() {
  try {
    const saved = typeof localStorage !== "undefined" ? localStorage.getItem(PINCH_MODE_KEY) : null;
    if (saved && PINCH_MODES.includes(saved)) return saved;
  } catch {
    // Storage refused; stay on default scale mode for this visit.
  }
  return "scale";
}

/** Persist the pinch behavior mode and broadcast to mounted surfaces. */
export function setPinchMode(mode) {
  const next = PINCH_MODES.includes(mode) ? mode : "scale";
  try {
    if (typeof localStorage !== "undefined") {
      if (next === "scale") localStorage.removeItem(PINCH_MODE_KEY);
      else localStorage.setItem(PINCH_MODE_KEY, next);
    }
  } catch {
    // Storage refused; hold in DOM attribute for this visit.
  }
  if (typeof document !== "undefined") {
    if (next === "scale") document.documentElement.removeAttribute("data-pinch-mode");
    else document.documentElement.setAttribute("data-pinch-mode", next);
  }
  if (typeof window !== "undefined" && typeof CustomEvent === "function") {
    window.dispatchEvent(new CustomEvent("set:pinch-mode", { detail: next }));
  }
  return next;
}

/** What a pinch at a scale says, and whether it arms a jump, given the words for in and out (null where there is no step that way). */
export function thresholdOf(scale, inward, outward) {
  if (inward && scale >= PINCH.enter) return { direction: "in", action: `#>enter · ${inward}`, armed: true };
  if (inward && scale >= PINCH.keep) return { direction: "in", action: `#>keep · ${inward}`, armed: false };
  if (outward && scale <= PINCH.up) return { direction: "out", action: `^up · ${outward}`, armed: true };
  if (outward && scale <= PINCH.near) return { direction: "out", action: `^near · ${outward}`, armed: false };
  return { direction: null, action: "", armed: false };
}

/** The cue's words, in factshift's form: @shot · ×1.24 → #>keep · close-up. */
export const cueOf = (plane, scale, action) => `@${plane} · ×${scale.toFixed(2)}${action ? ` → ${action}` : ""}`;

const SCALE_BOUNDS = [0.65, 2.2];
const JUMP_SHOWN = [0.45, 2.25];
const QUIET = 280;
let cue = null;
let cueTimer = 0;
let lastPinch = 0;

/** Whether a pinch just ended: a tap or a swipe its release brings is not one. */
export const wasPinch = () => performance.now() - lastPinch < 400;

function say(text, at, armed) {
  if (!cue) {
    cue = document.createElement("p");
    cue.className = "pinch-cue";
    cue.setAttribute("role", "status");
    cue.setAttribute("aria-live", "polite");
    document.body.append(cue);
  }
  cue.textContent = text;
  cue.style.setProperty("--at-x", `${Math.round(at?.x ?? innerWidth / 2)}px`);
  cue.style.setProperty("--at-y", `${Math.round(at?.y ?? innerHeight / 2)}px`);
  cue.toggleAttribute("data-armed", Boolean(armed));
  cue.classList.add("on");
  clearTimeout(cueTimer);
}

function quiet(after = 900) {
  clearTimeout(cueTimer);
  cueTimer = setTimeout(() => cue?.classList.remove("on"), after);
}

const clamp = (value, [min, max]) => Math.min(max, Math.max(min, value));

/**
 * Attach logical framing pinch to artwork surfaces.
 * - In "scale" mode (default): smoothly scales the artwork and holds the chosen
 *   visual zoom without hijacking into discrete navigation; double-tap or `0`
 *   resets to 1.00×.
 * - In "jump" mode: previews octave steps and commits on release when armed.
 * - In "off" mode: leaves touch/trackpad pinch to the browser.
 */
export function attachPinch(surfaces, { plane, toward, go }) {
  const els = [surfaces].flat().filter(Boolean);
  if (!els.length) return;
  for (const el of els) el.classList.add("pinchable");

  let activeMode = "scale";
  let words = null;
  let heldScale = 1;
  let baseScale = 1;
  let latestScale = 1;
  let latestAt = null;
  let armedStep = null;

  const paintScale = (value, at) => {
    for (const el of els) {
      el.style.setProperty("--pinch-scale", value.toFixed(3));
      if (at) {
        const box = el.getBoundingClientRect();
        el.style.setProperty("--pinch-x", `${Math.round(at.x - box.left)}px`);
        el.style.setProperty("--pinch-y", `${Math.round(at.y - box.top)}px`);
      }
      el.toggleAttribute("data-pinch-zoomed", Math.abs(value - 1) > 0.03);
    }
  };

  const resetScale = (announce = false) => {
    heldScale = 1;
    baseScale = 1;
    latestScale = 1;
    for (const el of els) {
      el.removeAttribute("data-pinching");
      el.removeAttribute("data-pinch-zoomed");
      el.style.setProperty("--pinch-scale", "1");
    }
    if (announce) {
      say(`@${plane} · ×1.00`, null, false);
      quiet(700);
    }
  };

  window.addEventListener("set:pinch-mode", () => {
    if (Math.abs(heldScale - 1) > 0.03 && getPinchMode() !== "scale") resetScale(false);
  });

  const begin = () => {
    activeMode = getPinchMode();
    if (activeMode === "off") return false;
    words = activeMode === "jump" ? { in: toward("in"), out: toward("out") } : { in: null, out: null };
    baseScale = activeMode === "scale" ? heldScale : 1;
    latestScale = 1;
    armedStep = null;
    for (const el of els) el.setAttribute("data-pinching", "");
    return true;
  };

  const scaleTo = (factor, at) => {
    if (!words || activeMode === "off") return;
    latestAt = at;
    if (activeMode === "scale") {
      const next = clamp(baseScale * factor, SCALE_BOUNDS);
      const snapped = Math.abs(next - 1) < 0.04 ? 1 : next;
      latestScale = snapped;
      paintScale(snapped, at);
      say(cueOf(plane, snapped, snapped === 1 ? "fit" : "2× tap to reset"), at, false);
      return;
    }
    // Logarithmic jump mode: preview continuously and arm at a full octave; never fire mid-gesture.
    latestScale = factor;
    const shown = clamp(factor, JUMP_SHOWN);
    paintScale(shown, at);
    const step = thresholdOf(factor, words.in, words.out);
    armedStep = step.armed ? step : null;
    say(cueOf(plane, factor, step.action), at, step.armed);
  };

  const end = () => {
    if (!words) return;
    lastPinch = performance.now();
    for (const el of els) el.removeAttribute("data-pinching");
    if (activeMode === "scale") {
      heldScale = latestScale;
      paintScale(heldScale, null);
      quiet(700);
      words = null;
      return;
    }
    // Jump mode commits only if still armed on release; backing off cancels cleanly.
    const commit = armedStep;
    const at = latestAt;
    armedStep = null;
    words = null;
    resetScale(false);
    if (commit) {
      say(commit.action, at, true);
      quiet();
      go(commit.direction);
    } else {
      quiet(300);
    }
  };

  // Two fingers on the artwork. One finger still scrolls the page.
  let startGap = 0;
  const pair = (event) => [...event.touches].slice(0, 2).map((t) => ({ x: t.clientX, y: t.clientY }));
  const gap = ([a, b]) => Math.hypot(a.x - b.x, a.y - b.y);
  const mid = ([a, b]) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  for (const el of els) {
    el.addEventListener("touchstart", (event) => {
      if (event.touches.length !== 2) return;
      if (!begin()) return;
      startGap = Math.max(gap(pair(event)), 1);
    }, { passive: true });
    el.addEventListener("touchmove", (event) => {
      if (event.touches.length !== 2 || !words) return;
      event.preventDefault();
      const fingers = pair(event);
      scaleTo(gap(fingers) / startGap, mid(fingers));
    }, { passive: false });
    const lift = (event) => { if (event.touches.length < 2) end(); };
    el.addEventListener("touchend", lift);
    el.addEventListener("touchcancel", lift);

    // Double-tap resets held framing scale back to 1.00×.
    el.addEventListener("dblclick", () => {
      if (Math.abs(heldScale - 1) > 0.03) resetScale(true);
    });

    // Trackpad pinch (wheel with ctrl): follows the same tunable mode.
    let wheeled = 1;
    let wheelTimer = 0;
    el.addEventListener("wheel", (event) => {
      if (!event.ctrlKey) return;
      if (getPinchMode() === "off") return;
      event.preventDefault();
      if (!words) {
        if (!begin()) return;
        wheeled = 1;
      }
      wheeled *= Math.exp(-event.deltaY / PINCH.wheel);
      scaleTo(wheeled, { x: event.clientX, y: event.clientY });
      clearTimeout(wheelTimer);
      wheelTimer = setTimeout(end, QUIET);
    }, { passive: false });

    // Safari trackpad pinch gesture events.
    el.addEventListener("gesturestart", (event) => {
      if (getPinchMode() === "off") return;
      event.preventDefault();
      begin();
    });
    el.addEventListener("gesturechange", (event) => {
      if (!words) return;
      event.preventDefault();
      scaleTo(event.scale, { x: event.clientX, y: event.clientY });
    });
    el.addEventListener("gestureend", (event) => {
      if (!words) return;
      event.preventDefault();
      end();
    });
  }

  // + and − take one explicit step; 0 resets held framing scale.
  addEventListener("keydown", (event) => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.target?.isContentEditable || /input|textarea|select/i.test(event.target?.tagName ?? "")) return;
    if (event.key === "0" && Math.abs(heldScale - 1) > 0.03) {
      event.preventDefault();
      resetScale(true);
      return;
    }
    const direction = event.key === "+" || event.key === "=" ? "in" : event.key === "-" || event.key === "_" ? "out" : null;
    if (!direction) return;
    const where = toward(direction);
    if (!where) return;
    say(direction === "in" ? `#>enter · ${where}` : `^up · ${where}`, null, true);
    quiet();
    go(direction);
  });
}
