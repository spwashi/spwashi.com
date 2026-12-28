// Shared prompt-ready capture mode ("clean still") + studio Tune popover across
// the visual host set: attention.productions, texture.website, and tealstripesvibes.com.
//
// Keeps three capture states on <html data-still="...">:
//   ""      studio: full controls visible for editing
//   "plate" prompt-ready still: hides unselected controls/ladders, leaving the
//           visual stage and the active chosen framing / Spw context
//   "pure"  visual-only still: hides all text and chrome, leaving only the art
//
// The companion Tune popover separates three distinct scale axes cleanly:
//   - Pinch behavior on the artwork (`scale` default | `jump` octave | `off`)
//   - Reading copy scale (`70%`–`120%` via `data-text-scale`)
//   - Control chrome density (`compact` | `auto` | `roomy` via `data-ui-fit`)
// plus opt-in touch copy-pinch and one-tap Spw snippet copy for screenshot prompting.

export const STILL_MODES = Object.freeze(["", "plate", "pure"]);
export const STILL_AUTO_KEY = "set.clean-still-auto/1";

const TEXT_STEPS = ["70", "80", "90", "100", "110", "120"];
const TEXT_KEY = "set.text-scale/1";
const TEXT_PINCH_KEY = "set.text-pinch/1";
const PINCH_MODES = ["scale", "jump", "off"];
const PINCH_MODE_KEY = "set.pinch-mode/1";
const UI_FIT_MODES = ["compact", "auto", "roomy"];
const UI_FIT_KEY = "set.ui-fit/1";
const COLLAPSED_KEY = "set.still-bar-collapsed/1";

/** Step to the next capture state in the ring: studio -> plate -> pure -> studio. */
export function nextStillMode(current) {
  const idx = STILL_MODES.indexOf(current);
  return STILL_MODES[(idx + 1) % STILL_MODES.length];
}

/** Label shown on the capture toggle for the active state. */
export function stillLabel(mode) {
  if (mode === "plate") return "Still: plate";
  if (mode === "pure") return "Still: pure";
  return "Still";
}

function isEditingTarget(target) {
  if (!target || typeof target !== "object") return false;
  const tag = String(target.tagName ?? "").toUpperCase();
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || Boolean(target.isContentEditable);
}

function readKey(key, fallback) {
  try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
}

function writeKey(key, value, removeWhen) {
  try {
    if (value === removeWhen) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Private window holds state in DOM attributes for this visit.
  }
}

/**
 * Mount the shared clean-still toggle bar, collapsible Tune popover, and
 * keyboard shortcuts (`p` cycles still, `Escape` closes Tune or exits still).
 */
export function mountCleanStill({
  key = "p",
  idleMs = 4000,
  fadeChromeMs = 2000,
  autoDefault = false,
  onChange = null,
  getSnippet = null,
} = {}) {
  if (typeof document === "undefined") return null;
  const root = document.documentElement;
  let mode = "";
  let autoArmed = autoDefault;
  let autoSlept = false;
  let tuneOpen = false;
  let collapsed = readKey(COLLAPSED_KEY, "0") === "1";
  let idleTimer = 0;
  let chromeTimer = 0;

  const savedAuto = readKey(STILL_AUTO_KEY, "");
  if (savedAuto === "1") autoArmed = true;
  else if (savedAuto === "0") autoArmed = false;

  const bar = document.createElement("div");
  bar.className = "still-bar";
  bar.setAttribute("role", "region");
  bar.setAttribute("aria-label", "Clean still and studio tuning");

  const modeBtn = document.createElement("button");
  modeBtn.type = "button";
  modeBtn.className = "still-btn";
  modeBtn.setAttribute("aria-keyshortcuts", key);
  modeBtn.title = `Cycle clean still capture (${key}): studio -> plate -> pure`;

  const autoBtn = document.createElement("button");
  autoBtn.type = "button";
  autoBtn.className = "still-auto";
  autoBtn.textContent = "off";
  autoBtn.title = "Auto-hide controls into clean plate after a pause";

  const tuneBtn = document.createElement("button");
  tuneBtn.type = "button";
  tuneBtn.className = "still-tune-btn";
  tuneBtn.textContent = "Tune";
  tuneBtn.setAttribute("aria-expanded", "false");
  tuneBtn.title = "Tune pinch behavior, copy scale, control density, auto-still, and Spw snippet";

  const foldBtn = document.createElement("button");
  foldBtn.type = "button";
  foldBtn.className = "still-fold-btn";
  foldBtn.textContent = "‹";
  foldBtn.setAttribute("aria-label", "Minimize studio bar");
  foldBtn.setAttribute("aria-expanded", "true");
  foldBtn.title = "Minimize or expand floating studio bar";

  const panel = document.createElement("div");
  panel.className = "still-tune";
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-label", "Studio tuning");
  panel.hidden = true;

  const mkRow = (labelText, controls) => {
    const row = document.createElement("div");
    row.className = "still-tune-row";
    const lbl = document.createElement("span");
    lbl.className = "still-tune-label";
    lbl.textContent = labelText;
    const grp = document.createElement("div");
    grp.className = "still-tune-group";
    grp.setAttribute("role", "group");
    grp.setAttribute("aria-label", labelText);
    grp.append(...controls);
    row.append(lbl, grp);
    return row;
  };

  // 1. Pinch mode (canvas/stage framing vs logarithmic octave jump vs browser native)
  const pinchBtns = PINCH_MODES.map((m) => {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.pinchMode = m;
    b.textContent = m;
    b.title = m === "scale"
      ? "Smooth visual zoom on the artwork (double-tap or 0 to reset)"
      : m === "jump"
        ? "Logarithmic octave jumps (2× in / 0.5× out, commits on lift)"
        : "Leave pinch gestures to the browser";
    b.addEventListener("click", (event) => {
      event.stopPropagation();
      writeKey(PINCH_MODE_KEY, m, "scale");
      if (m === "scale") root.removeAttribute("data-pinch-mode");
      else root.setAttribute("data-pinch-mode", m);
      window.dispatchEvent(new CustomEvent("set:pinch-mode", { detail: m }));
      syncTune();
    });
    return b;
  });

  // 2. Copy scale (independent of artwork scale and floating chrome)
  const copyDown = document.createElement("button");
  copyDown.type = "button";
  copyDown.textContent = "−";
  copyDown.setAttribute("aria-label", "Smaller copy");
  const copyVal = document.createElement("button");
  copyVal.type = "button";
  copyVal.className = "still-tune-val";
  copyVal.title = "Reset reading copy to 100%";
  const copyUp = document.createElement("button");
  copyUp.type = "button";
  copyUp.textContent = "+";
  copyUp.setAttribute("aria-label", "Larger copy");

  const applyCopy = (step) => {
    if (!TEXT_STEPS.includes(step)) return;
    if (step === "100") root.removeAttribute("data-text-scale");
    else root.setAttribute("data-text-scale", step);
    writeKey(TEXT_KEY, step, "100");
    syncTune();
  };
  const stepCopy = (delta) => {
    const cur = root.getAttribute("data-text-scale") || "100";
    const idx = Math.max(0, TEXT_STEPS.indexOf(cur));
    applyCopy(TEXT_STEPS[Math.max(0, Math.min(TEXT_STEPS.length - 1, idx + delta))]);
  };
  copyDown.addEventListener("click", (e) => { e.stopPropagation(); stepCopy(-1); });
  copyVal.addEventListener("click", (e) => { e.stopPropagation(); applyCopy("100"); });
  copyUp.addEventListener("click", (e) => { e.stopPropagation(); stepCopy(1); });

  // 3. Control chrome density (device-mindful fit, independent of copy & canvas)
  const fitBtns = UI_FIT_MODES.map((fit) => {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.uiFit = fit;
    b.textContent = fit;
    b.addEventListener("click", (event) => {
      event.stopPropagation();
      if (fit === "auto") root.removeAttribute("data-ui-fit");
      else root.setAttribute("data-ui-fit", fit);
      writeKey(UI_FIT_KEY, fit, "auto");
      syncTune();
    });
    return b;
  });

  // 4. Opt-in touch copy-pinch toggle
  const textPinchBtn = document.createElement("button");
  textPinchBtn.type = "button";
  textPinchBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    const next = readKey(TEXT_PINCH_KEY, "0") !== "1";
    writeKey(TEXT_PINCH_KEY, next ? "1" : "0", "0");
    window.dispatchEvent(new CustomEvent("set:text-pinch", { detail: next }));
    syncTune();
  });

  panel.append(
    mkRow("Pinch", pinchBtns),
    mkRow("Copy", [copyDown, copyVal, copyUp]),
    mkRow("Controls", fitBtns),
    mkRow("Copy pinch", [textPinchBtn]),
    mkRow("Auto still", [autoBtn]),
  );

  // 5. Optional Spw snippet strip for screenshot prompting & sharing
  let snippetCode = null;
  let copySpwBtn = null;
  if (typeof getSnippet === "function") {
    const snipRow = document.createElement("div");
    snipRow.className = "still-tune-snippet";
    snippetCode = document.createElement("code");
    copySpwBtn = document.createElement("button");
    copySpwBtn.type = "button";
    copySpwBtn.textContent = "Copy Spw";
    copySpwBtn.addEventListener("click", async (event) => {
      event.stopPropagation();
      const text = String(getSnippet() ?? "").trim();
      if (!text) return;
      try {
        await navigator.clipboard?.writeText(text);
        copySpwBtn.textContent = "Copied";
        setTimeout(() => { if (copySpwBtn) copySpwBtn.textContent = "Copy Spw"; }, 1200);
      } catch {
        // Clipboard refused; leave snippet selectable in <code>.
      }
    });
    snipRow.append(snippetCode, copySpwBtn);
    panel.append(snipRow);
  }

  bar.append(panel, modeBtn, tuneBtn, foldBtn);
  document.body.append(bar);

  function setCollapsed(next) {
    collapsed = Boolean(next);
    if (collapsed && tuneOpen) setTuneOpen(false);
    bar.classList.toggle("collapsed", collapsed);
    foldBtn.textContent = collapsed ? "⋯" : "‹";
    foldBtn.setAttribute("aria-expanded", String(!collapsed));
    foldBtn.setAttribute("aria-label", collapsed ? "Expand studio bar" : "Minimize studio bar");
    foldBtn.title = collapsed ? "Expand Still & Tune controls" : "Minimize floating studio bar";
    writeKey(COLLAPSED_KEY, collapsed ? "1" : "0", "0");
  }

  function syncTune() {
    const pinchMode = readKey(PINCH_MODE_KEY, "scale");
    for (const b of pinchBtns) b.setAttribute("aria-pressed", String(b.dataset.pinchMode === pinchMode));
    const copyStep = root.getAttribute("data-text-scale") || "100";
    copyVal.textContent = `${copyStep}%`;
    const fitNow = root.getAttribute("data-ui-fit") || "auto";
    for (const b of fitBtns) b.setAttribute("aria-pressed", String(b.dataset.uiFit === fitNow));
    const tp = readKey(TEXT_PINCH_KEY, "0") === "1";
    textPinchBtn.textContent = tp ? "on" : "off";
    textPinchBtn.setAttribute("aria-pressed", String(tp));
    autoBtn.textContent = autoArmed ? "on" : "off";
    autoBtn.setAttribute("aria-pressed", String(autoArmed));
    if (snippetCode && typeof getSnippet === "function") {
      const text = String(getSnippet() ?? "").trim();
      snippetCode.textContent = text || "(none)";
    }
  }

  function setTuneOpen(open) {
    tuneOpen = Boolean(open);
    if (tuneOpen && collapsed) setCollapsed(false);
    panel.hidden = !tuneOpen;
    tuneBtn.setAttribute("aria-expanded", String(tuneOpen));
    bar.classList.toggle("tuning", tuneOpen);
    if (tuneOpen) syncTune();
  }

  function syncUi() {
    if (mode) root.setAttribute("data-still", mode);
    else root.removeAttribute("data-still");
    modeBtn.textContent = stillLabel(mode);
    modeBtn.setAttribute("aria-pressed", String(Boolean(mode)));
    autoBtn.textContent = autoArmed ? "on" : "off";
    autoBtn.setAttribute("aria-pressed", String(autoArmed));
    if (mode && tuneOpen) setTuneOpen(false);
    onChange?.(mode);
  }

  function scheduleChromeFade() {
    clearTimeout(chromeTimer);
    if (!mode) {
      root.removeAttribute("data-still-chrome");
      return;
    }
    root.setAttribute("data-still-chrome", "awake");
    chromeTimer = setTimeout(() => {
      if (mode && !tuneOpen && !bar.contains(document.activeElement)) {
        root.setAttribute("data-still-chrome", "asleep");
      }
    }, fadeChromeMs);
  }

  function scheduleIdle() {
    clearTimeout(idleTimer);
    if (!autoArmed || mode || tuneOpen) return;
    idleTimer = setTimeout(() => {
      if (tuneOpen || isEditingTarget(document.activeElement)) return scheduleIdle();
      autoSlept = true;
      mode = "plate";
      syncUi();
      root.setAttribute("data-still-chrome", "asleep");
    }, idleMs);
  }

  function setMode(next, { fromAuto = false } = {}) {
    mode = STILL_MODES.includes(next) ? next : "";
    autoSlept = fromAuto;
    clearTimeout(idleTimer);
    syncUi();
    if (mode) scheduleChromeFade();
    else {
      clearTimeout(chromeTimer);
      root.removeAttribute("data-still-chrome");
      scheduleIdle();
    }
  }

  function setAuto(next) {
    autoArmed = Boolean(next);
    writeKey(STILL_AUTO_KEY, autoArmed ? "1" : "0", "");
    syncUi();
    if (autoArmed) scheduleIdle();
    else clearTimeout(idleTimer);
  }

  function onActivity(event) {
    if (tuneOpen && event?.type === "pointerdown" && !bar.contains(event.target)) {
      setTuneOpen(false);
    }
    if (autoSlept && mode === "plate") {
      setMode("");
      return;
    }
    if (mode) {
      if (event?.type === "pointerdown" && bar.contains(event.target)) return;
      scheduleChromeFade();
      return;
    }
    scheduleIdle();
  }

  modeBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    setMode(nextStillMode(mode));
  });

  autoBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    setAuto(!autoArmed);
  });

  tuneBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    if (mode) setMode("");
    setTuneOpen(!tuneOpen);
  });

  foldBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    setCollapsed(!collapsed);
  });

  for (const type of ["pointermove", "pointerdown", "touchstart", "wheel", "focusin"]) {
    window.addEventListener(type, onActivity, { passive: true });
  }

  window.addEventListener("keydown", (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === "Escape") {
      if (tuneOpen) {
        event.preventDefault();
        setTuneOpen(false);
        tuneBtn.focus();
        return;
      }
      if (mode) {
        event.preventDefault();
        setMode("");
        return;
      }
      return;
    }
    if (isEditingTarget(event.target)) return;
    if (event.key.toLowerCase() === key.toLowerCase()) {
      event.preventDefault();
      setMode(nextStillMode(mode));
      return;
    }
    onActivity(event);
  });

  setCollapsed(collapsed);
  syncUi();
  scheduleIdle();

  return {
    getMode: () => mode,
    setMode: (next) => setMode(next),
    cycle: () => setMode(nextStillMode(mode)),
    isAuto: () => autoArmed,
    setAuto,
    setTuneOpen,
    setCollapsed,
  };
}
