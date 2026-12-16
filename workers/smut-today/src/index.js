/**
 * smut.today — a small daily erotic zine, four rooms down one corridor,
 * a letter to the person in the room, and a shelf of book pitches.
 *
 * The reader is an adult who reads porn on purpose. The door names who is
 * there and what is inside, then gets out of the way. The workshop waits
 * until after the scene. Scripts optional, zero tracking, zero ads.
 */

import { escapeHtml, securityHeaders } from "../../lib/http.js";
import { peerScriptPath } from "../../lib/peer-kit.js";
import {
  CARRIED_PINCH,
  CARRIED_TEXT_SCALE,
  CARRIED_TEXT_SCALE_CSS,
  CARRIED_TEXT_SCALE_HEAD,
} from "../../lib/peer-carried.js";
import { DEFAULT_SPW_PRESETS, evalSpwDynamics, highlightSpw, serializeSpwClient } from "./spw.js";
import { renderStoryPaths, RETURN_PATH, storyPathsClient } from "./story-paths-view.js";
import { STORIES } from "./rooms.js";
import { BAND_LINES, BAND_WHEN, MURMURS, ROOM_WORLD } from "./building.js";
import { bandOf, BANDS, isLit, pickOf, readerClock, todaysWords } from "./flux.js";
import {
  CRITIQUE_QUESTIONS,
  DEFAULT_GRADIENT,
  GRADIENT_PRESETS,
  GRADIENTS,
  LEXICON_FAMILIES,
  PHASES,
  SLOT_AXIS,
  serializeSomaticClient,
  stationWord,
} from "./somatic.js";

const VERSION = "0.4.0";
const PINCH_PATH = peerScriptPath("pinch-text-scale");

const WORDS_PER_MINUTE = 220;


const LETTER = {
  slug: "to-you",
  title: "For the one who sits",
  kicker: "not a follower. a person in the room.",
  body: [
    "I keep meaning to say this without making it a caption. You sit and the room has a job. I draw, I write, I ruin a paragraph trying to keep up with a mouth I am not allowed to rush.",
    "This site is the private heat. The periodical next door is the public one: Wondering About Pi, a pie that is also a proof. You would look ridiculous and perfect holding the 22/7 issue to a camera. I will not tell anyone what the letters are for. They already know.",
    "If we work, we work like this: you in the chair, me on the sentence, both of us pretending the oven is the only thing that is hot. Come sit. Bring the look you use when you are about to laugh.",
  ],
};

const PITCHES = [
  {
    slug: "ministry",
    title: "The Ministry of Circumference",
    hook: "A math office that files wonders about a number that never ends. Domestic. Exact. Warm.",
    why: "A premise you can hold up to a camera without a synopsis. A ministry. A pie. A proof that flakes.",
  },
  {
    slug: "issue-pie",
    title: "Issue pie",
    hook: "A periodical that arrives the way a pie arrives: steam, a knife, a claim.",
    why: "Short enough for a stitch. Serious enough for a shelf. The innuendo is optional and not printed.",
  },
  {
    slug: "sits-for-proofs",
    title: "She sits for the proof",
    hook: "A sitting. A circle. A kitchen that is also a department of wonder.",
    why: "The model is the argument. The math is the alibi. The comments will do the rest.",
  },
];

/* Where every leave goes: the periodical next door. A quiet page that loads fast and
   explains nothing. Each leave is a plain link first; the page only blanks itself on the way out. */
const LEAVE_URL = "https://wap.mom/";


function murmur(clock) {
  return MURMURS[clock.day % MURMURS.length];
}

const BASE_SECURITY = securityHeaders({
  corp: "same-origin",
  csp: "default-src 'none'; style-src 'self' 'unsafe-inline'; script-src 'self'; img-src 'self'; connect-src 'self'; manifest-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests",
});

const MANIFEST = Object.freeze({
  name: "smut.today",
  short_name: "smut.today",
  description: "Four rooms down one corridor. Short explicit fiction for adults.",
  id: "/",
  start_url: "/",
  scope: "/",
  display: "standalone",
  background_color: "#090306",
  theme_color: "#090306",
  icons: [
    { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
    { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
  ],
  shortcuts: [
    { name: "Today", url: "/", icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }] },
    { name: "Lexicon", url: "/lexicon/", icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }] },
    { name: "The letter", url: "/to-you/", icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }] },
    { name: "Settle in", url: "/settle/", icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }] },
  ],
});

const STORY_SLUGS = STORIES.map((s) => `/${s.slug}/`);
const SW_JS = `const CACHE = "smut-today-${VERSION}-bitmap-icons-paths";
const KEPT = ${JSON.stringify([
  "/",
  "/lexicon/",
  "/to-you/",
  "/pitches/",
  ...STORY_SLUGS,
  "/app.js",
  "/story-paths.js",
  "/text-scale-head.js",
  "/text-scale.js",
  "/text-scale.css",
  PINCH_PATH,
  "/favicon.svg",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/icon-maskable-512.png",
  "/icons/apple-touch-icon.png",
])};

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(KEPT)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith("smut-today-") && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin || url.pathname.startsWith("/settle")) return;
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res.ok && !res.headers.get("Set-Cookie")) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req).then((hit) => hit ?? (req.mode === "navigate" ? caches.match("/") : Response.error())))
  );
});
`;

const APP_JS = `(() => {
  if ("serviceWorker" in navigator && window.top === window) navigator.serviceWorker.register("/sw.js").catch(() => {});

  /* 1. The peer kit pinches the words (70%–120%, key "set.text-scale/1"). The button below uses the same step. */
  const STEPS = ["70", "80", "90", "100", "110", "120"];
  const TEXT_KEY = "set.text-scale/1";
  const ROOM_KEY = "set.spw-room/1";
  const getScale = () => {
    const v = document.documentElement.getAttribute("data-text-scale");
    return STEPS.includes(v) ? v : "100";
  };
  let kitSet = null;
  const setScale = (step) => {
    if (kitSet) { kitSet(step); return; }
    if (!STEPS.includes(step)) return;
    if (step === "100") document.documentElement.removeAttribute("data-text-scale");
    else document.documentElement.setAttribute("data-text-scale", step);
    try {
      if (step === "100") localStorage.removeItem(TEXT_KEY);
      else localStorage.setItem(TEXT_KEY, step);
    } catch {}
  };
  const main = document.querySelector("main");
  import("/text-scale.js").then(({ mountTextScale, setTextScale }) => {
    kitSet = setTextScale;
    if (main) mountTextScale(main, { ignore: ".spw-editor, .word-slot, .slot-popover, .beat-cue, .room-dial, .corridor, .tune-drawer, .dock" });
  }).catch(() => {});

  /* 2. PWA controls & privacy sweep on Forget me. */
  const keep = document.getElementById("keep-app");
  const pwaNote = document.getElementById("pwa-status");
  const isStandalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
  if (pwaNote) {
    if (!navigator.onLine) { pwaNote.textContent = "Offline — reading saved copy on device."; pwaNote.hidden = false; }
    else if (isStandalone) { pwaNote.textContent = "Kept privately on this device. Tapping Forget clears saved offline copies too."; pwaNote.hidden = false; }
    else if (isIos) { pwaNote.textContent = "For offline reading on iOS: tap Share, then Add to Home Screen."; pwaNote.hidden = false; }
  }
  let offer = null;
  if (keep) {
    addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      offer = e;
      keep.hidden = false;
    });
    keep.addEventListener("click", async () => {
      if (!offer) return;
      offer.prompt();
      await offer.userChoice.catch(() => null);
      offer = null;
      keep.hidden = true;
    });
    addEventListener("appinstalled", () => {
      keep.hidden = true;
      if (pwaNote) { pwaNote.textContent = "Kept offline on this device."; pwaNote.hidden = false; }
    });
  }
  const forgetBtn = document.querySelector('form.settle button[name="forget"]');
  forgetBtn?.addEventListener("click", async () => {
    try { localStorage.removeItem(TEXT_KEY); localStorage.removeItem(ROOM_KEY); } catch {}
    try {
      if ("caches" in window) {
        for (const k of await caches.keys()) {
          if (k.startsWith("smut-today-")) await caches.delete(k);
        }
      }
      const regs = await navigator.serviceWorker?.getRegistrations?.();
      if (regs) await Promise.all(regs.map((r) => r.unregister()));
    } catch {}
  });

  /* 3. Scroll-tracking crimson reading thread on prose/letter pages. */
  const prose = document.querySelector(".prose");
  const thread = document.querySelector(".reading-thread");
  if (prose && thread) {
    const syncThread = () => {
      const rect = prose.getBoundingClientRect();
      const total = Math.max(1, prose.offsetHeight - window.innerHeight * 0.65);
      const passed = Math.min(total, Math.max(0, -rect.top + window.innerHeight * 0.2));
      thread.style.setProperty("--read-progress", (passed / total).toFixed(4));
    };
    addEventListener("scroll", syncThread, { passive: true });
    addEventListener("resize", syncThread, { passive: true });
    syncThread();
  }

  /* 4. Scene chamber: "One breath at a time", "Voices only", "Craft lens", keyboard stepping, and scale step. */
  const paras = prose ? [...prose.querySelectorAll(":scope > p, .beat-wrap > p:first-of-type")] : [];
  const focusBtn = document.getElementById("focus-toggle");
  const breathCount = document.getElementById("breath-count");
  let focusedIdx = -1;
  const paintFocus = () => {
    if (!prose || !focusBtn) return;
    const on = focusedIdx >= 0;
    prose.classList.toggle("is-focused", on);
    focusBtn.setAttribute("aria-pressed", String(on));
    focusBtn.textContent = on ? "Open full page" : "One breath";
    paras.forEach((p, idx) => p.classList.toggle("is-lit", !on || idx === focusedIdx));
    if (breathCount) {
      const phase = on && paras[focusedIdx]?.dataset.phase ? paras[focusedIdx].dataset.phase + " · " : "";
      breathCount.textContent = on ? phase + (focusedIdx + 1) + " / " + paras.length : "";
      breathCount.hidden = !on;
    }
    if (on && paras[focusedIdx]) paras[focusedIdx].scrollIntoView({ behavior: document.documentElement.dataset.move === "still" ? "auto" : "smooth", block: "center" });
  };
  if (prose && focusBtn && paras.length) {
    focusBtn.hidden = false;
    focusBtn.addEventListener("click", () => {
      if (timedIdx >= 0) stopTimed();
      focusedIdx = focusedIdx >= 0 ? -1 : 0;
      paintFocus();
    });
    paras.forEach((p, idx) => {
      p.addEventListener("click", (e) => {
        if (focusedIdx < 0 || e.target.closest(".beat-note, .word-slot, .craft-gloss, a")) return;
        if (idx === focusedIdx) {
          focusedIdx = idx + 1 < paras.length ? idx + 1 : -1;
        } else {
          focusedIdx = idx;
        }
        paintFocus();
      });
    });
    addEventListener("keydown", (e) => {
      if (focusedIdx < 0 || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowDown" || e.key === "j") {
        e.preventDefault();
        focusedIdx = Math.min(paras.length - 1, focusedIdx + 1);
        paintFocus();
      } else if (e.key === "ArrowUp" || e.key === "k") {
        e.preventDefault();
        focusedIdx = Math.max(0, focusedIdx - 1);
        paintFocus();
      }
    });
  }

  const voicesBtn = document.getElementById("voices-toggle");
  if (prose && voicesBtn && paras.length) {
    const voiced = paras.filter((p) => /[“”"]/.test(p.textContent));
    if (voiced.length) {
      voiced.forEach((p) => p.classList.add("has-voice"));
      voicesBtn.hidden = false;
      voicesBtn.addEventListener("click", () => {
        const next = voicesBtn.getAttribute("aria-pressed") !== "true";
        voicesBtn.setAttribute("aria-pressed", String(next));
        prose.classList.toggle("is-voices", next);
      });
    }
  }

  const craftBtn = document.getElementById("craft-toggle");
  if (prose && craftBtn && prose.querySelector(".craft-gloss")) {
    craftBtn.hidden = false;
    craftBtn.addEventListener("click", () => {
      const next = craftBtn.getAttribute("aria-pressed") !== "true";
      craftBtn.setAttribute("aria-pressed", String(next));
      prose.classList.toggle("is-craft", next);
    });
  }

  const scaleBtn = document.getElementById("scale-step");
  if (scaleBtn) {
    const CYCLE = ["90", "100", "110", "120"];
    const paintScaleBtn = () => { scaleBtn.textContent = "Text " + getScale() + "%"; };
    scaleBtn.hidden = false;
    paintScaleBtn();
    scaleBtn.addEventListener("click", () => {
      const cur = getScale();
      const idx = CYCLE.indexOf(cur);
      const next = CYCLE[(idx + 1) % CYCLE.length];
      setScale(next);
      paintScaleBtn();
    });
  }

  document.querySelectorAll("details.beat-note").forEach((note) => {
    note.addEventListener("toggle", () => {
      if (!note.open) return;
      note.dataset.turn = "true";
      setTimeout(() => { delete note.dataset.turn; }, 260);
    });
  });

  /* 4c. Configurable gradient-backed word slots, inline tuner popover & editorial screenshot framing. */
  const slotState = (() => {
    try { return JSON.parse(localStorage.getItem(ROOM_KEY) || "{}") || {}; } catch { return {}; }
  })();
  const saveRoomState = (patch) => {
    Object.assign(slotState, patch);
    try { localStorage.setItem(ROOM_KEY, JSON.stringify(slotState)); } catch {}
  };
  const syncSlotVisual = (btn) => {
    const choices = (btn.dataset.choices || "").split("|").filter(Boolean);
    if (!choices.length) return;
    const idx = Math.max(0, choices.indexOf(btn.textContent.trim()));
    const pct = choices.length > 1 ? Math.round((idx / (choices.length - 1)) * 100) : 50;
    btn.dataset.step = (idx + 1) + "/" + choices.length;
    btn.style.setProperty("--slot-level", pct + "%");
  };
  const paintSlots = (overrides = {}) => {
    document.querySelectorAll(".word-slot[data-slot]").forEach((btn) => {
      const key = (btn.dataset.slot || "").toLowerCase();
      const val = overrides[key] || (slotState.words && slotState.words[key]);
      if (val) btn.textContent = val;
      syncSlotVisual(btn);
    });
  };

  /* 4d. Somatic variable-timeout reveal ("Pace this scene"): bedside dock controls, inline beat cue, and live gradient pacing. */
` + "  " + serializeSomaticClient() + `
  const AXIS_META = Object.fromEntries(GRADIENTS.map((g) => [g.key, g]));
  let slotPop = null;
  let activeSlotBtn = null;
  const closeSlotPop = () => {
    if (slotPop) slotPop.hidden = true;
    if (activeSlotBtn) {
      activeSlotBtn.removeAttribute("data-pop-open");
      activeSlotBtn = null;
    }
  };
  const ensureSlotPop = () => {
    if (slotPop) return slotPop;
    slotPop = document.createElement("div");
    slotPop.className = "slot-popover";
    slotPop.setAttribute("role", "dialog");
    slotPop.setAttribute("aria-label", "Tune sentence gradient");
    slotPop.hidden = true;
    document.body.appendChild(slotPop);
    return slotPop;
  };
  const positionSlotPop = (btn) => {
    if (!slotPop || slotPop.hidden) return;
    const r = btn.getBoundingClientRect();
    const popW = Math.min(320, window.innerWidth - 24);
    slotPop.style.width = popW + "px";
    const left = Math.max(12, Math.min(window.innerWidth - popW - 12, r.left + r.width / 2 - popW / 2));
    const popH = slotPop.offsetHeight || 110;
    const below = r.bottom + 10 + popH < window.innerHeight - 68;
    const top = below ? r.bottom + 10 : Math.max(12, r.top - popH - 10);
    slotPop.style.left = Math.round(left) + "px";
    slotPop.style.top = Math.round(top) + "px";
  };
  const applyAxisDial = (axisKey, val, alignAll = true) => {
    const base = slotState.gradient ? normalizeGradient(slotState.gradient) : { ...DEFAULT_GRADIENT };
    base[axisKey] = clampGradientValue(val);
    saveRoomState({ gradient: base });
    if (alignAll && roomAlignBtn) slotsAligned = true;
    paintGradientReflections(base);
    if (timedIdx >= 0 && !timedHeld && (axisKey === "tempo" || axisKey === "edge")) stepTimed(true);
  };
  const openSlotPop = (btn) => {
    const pop = ensureSlotPop();
    if (activeSlotBtn && activeSlotBtn !== btn) activeSlotBtn.removeAttribute("data-pop-open");
    activeSlotBtn = btn;
    btn.dataset.popOpen = "true";
    const key = (btn.dataset.slot || "").toLowerCase();
    const axisKey = btn.dataset.axis || SLOT_AXIS[btn.dataset.slot] || "";
    const meta = AXIS_META[axisKey] || null;
    const choices = (btn.dataset.choices || "").split("|").filter(Boolean);
    const cur = btn.textContent.trim();
    const curIdx = Math.max(0, choices.indexOf(cur));
    const dialVal = meta ? (slotState.gradient ? clampGradientValue(slotState.gradient[axisKey]) : slotDialValue(curIdx, choices.length)) : 50;

    pop.replaceChildren();
    const head = document.createElement("div");
    head.className = "slot-pop-head";
    const title = document.createElement("span");
    title.className = "slot-pop-axis";
    title.textContent = meta ? meta.name + " · " + stationWord(axisKey, dialVal) : "Your word · manual";
    const close = document.createElement("button");
    close.type = "button";
    close.className = "slot-pop-close";
    close.setAttribute("aria-label", "Close");
    close.textContent = "×";
    close.addEventListener("click", closeSlotPop);
    head.append(title, close);
    pop.appendChild(head);

    const pills = document.createElement("div");
    pills.className = "slot-pop-pills";
    choices.forEach((choice, i) => {
      const p = document.createElement("button");
      p.type = "button";
      p.className = "slot-pop-pill";
      p.textContent = choice;
      p.setAttribute("aria-pressed", String(choice === cur));
      p.addEventListener("click", () => {
        const words = { ...(slotState.words || {}), [key]: choice };
        saveRoomState({ words });
        paintSlots(words);
        btn.dataset.turn = "true";
        setTimeout(() => { delete btn.dataset.turn; }, 240);
        if (meta) {
          const v = slotDialValue(i, choices.length);
          applyAxisDial(axisKey, v, false);
          title.textContent = meta.name + " · " + stationWord(axisKey, v);
          const range = pop.querySelector("input[type='range']");
          if (range) range.value = String(v);
        }
        pills.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.textContent === choice)));
      });
      pills.appendChild(p);
    });
    pop.appendChild(pills);

    if (meta) {
      const scaleWrap = document.createElement("div");
      scaleWrap.className = "slot-pop-scale";
      const poles = document.createElement("div");
      poles.className = "slot-pop-poles";
      const low = document.createElement("span");
      low.textContent = meta.low;
      const high = document.createElement("span");
      high.textContent = meta.high;
      poles.append(low, high);
      const range = document.createElement("input");
      range.type = "range";
      range.min = "0";
      range.max = "100";
      range.step = "2";
      range.value = String(dialVal);
      range.setAttribute("aria-label", "Scale " + meta.name + " across the story");
      range.addEventListener("input", () => {
        const v = clampGradientValue(range.value);
        applyAxisDial(axisKey, v, true);
        title.textContent = meta.name + " · " + stationWord(axisKey, v);
        const nowWord = btn.textContent.trim();
        pills.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.textContent === nowWord)));
      });
      scaleWrap.append(range, poles);
      pop.appendChild(scaleWrap);
    }

    pop.hidden = false;
    positionSlotPop(btn);
  };
  document.addEventListener("click", (e) => {
    const btn = e.target.closest(".word-slot[data-slot]");
    if (btn) {
      const key = (btn.dataset.slot || "").toLowerCase();
      const choices = (btn.dataset.choices || "").split("|").filter(Boolean);
      if (!choices.length) return;
      const cur = btn.textContent.trim();
      const idx = choices.indexOf(cur);
      const nextIdx = (idx + 1) % choices.length;
      const next = choices[nextIdx];
      const words = { ...(slotState.words || {}), [key]: next };
      saveRoomState({ words });
      paintSlots(words);
      btn.dataset.turn = "true";
      setTimeout(() => { delete btn.dataset.turn; }, 240);
      openSlotPop(btn);
      return;
    }
    if (slotPop && !slotPop.hidden && !e.target.closest(".slot-popover")) {
      closeSlotPop();
    }
  });
  addEventListener("scroll", () => { if (activeSlotBtn && slotPop && !slotPop.hidden) positionSlotPop(activeSlotBtn); }, { passive: true });
  addEventListener("resize", () => { if (activeSlotBtn && slotPop && !slotPop.hidden) positionSlotPop(activeSlotBtn); }, { passive: true });

  document.addEventListener("click", (e) => {
    const shotBtn = e.target.closest("[data-shot-btn]");
    if (!shotBtn) return;
    const card = shotBtn.closest(".tease-shot");
    const nextClean = document.documentElement.dataset.shot !== "clean";
    if (nextClean) {
      document.documentElement.dataset.shot = "clean";
      card?.setAttribute("data-shot-focus", "true");
      shotBtn.textContent = "Exit frame";
      shotBtn.setAttribute("aria-pressed", "true");
    } else {
      delete document.documentElement.dataset.shot;
      document.querySelectorAll("[data-shot-focus]").forEach((el) => el.removeAttribute("data-shot-focus"));
      document.querySelectorAll("[data-shot-btn]").forEach((b) => {
        b.textContent = "Frame card";
        b.setAttribute("aria-pressed", "false");
      });
    }
  });

  const timedBtn = document.getElementById("timed-toggle");
  const timedBar = document.getElementById("timed-bar");
  const timedFill = document.getElementById("timed-fill");
  const timedLabel = document.getElementById("timed-label");
  const timedHold = document.getElementById("timed-hold");
  const timedSkip = document.getElementById("timed-skip");
  const dockPaceGroup = document.getElementById("dock-pace-group");
  const dockPaceBtn = document.getElementById("dock-pace-toggle");
  const dockSlower = document.getElementById("dock-slower");
  const dockHold = document.getElementById("dock-hold");
  const dockFaster = document.getElementById("dock-faster");
  const dockNext = document.getElementById("dock-next");
  const dockReadout = document.getElementById("dock-pace-readout");
  const dockBreathFill = document.getElementById("dock-breath-fill");
  const dockBarEl = document.querySelector(".dock-bar");
  let beatCue = null;
  let timedBaseOverride = null;
  let timedHandle = 0;
  let timedIdx = -1;
  let timedHeld = false;
  const beatNodes = prose ? [...prose.querySelectorAll(":scope > p, .beat-wrap")] : [];
  const phaseOfNode = (node) => node?.dataset?.phase || node?.querySelector("p[data-phase]")?.dataset?.phase || "build";
  const currentTempoVal = () => {
    if (slotState.gradient && typeof slotState.gradient.tempo === "number") return clampGradientValue(slotState.gradient.tempo);
    const profile = roomArticle ? (() => { try { return JSON.parse(roomArticle.dataset.gradient || "{}"); } catch { return {}; } })() : {};
    return clampGradientValue(profile.tempo ?? 50);
  };
  const nudgeTempo = (delta) => {
    const base = slotState.gradient ? normalizeGradient(slotState.gradient) : (() => {
      try { return normalizeGradient(JSON.parse(roomArticle?.dataset.gradient || "{}")); } catch { return { ...DEFAULT_GRADIENT }; }
    })();
    base.tempo = clampGradientValue(base.tempo + delta);
    base.edge = clampGradientValue(base.edge - Math.round(delta * 0.35));
    saveRoomState({ gradient: base });
    if (roomAlignBtn) slotsAligned = true;
    paintGradientReflections(base);
    if (timedIdx >= 0 && !timedHeld) stepTimed(true);
  };
  const ensureBeatCue = () => {
    if (beatCue) return beatCue;
    beatCue = document.createElement("div");
    beatCue.className = "beat-cue";
    beatCue.setAttribute("role", "group");
    beatCue.setAttribute("aria-label", "Direct the pacing");
    const status = document.createElement("span");
    status.className = "beat-cue-status";
    const slowB = document.createElement("button");
    slowB.type = "button";
    slowB.className = "cue-btn";
    slowB.textContent = "Slower";
    slowB.addEventListener("click", () => nudgeTempo(-18));
    const holdB = document.createElement("button");
    holdB.type = "button";
    holdB.className = "cue-btn cue-hold";
    holdB.textContent = "Hold";
    holdB.addEventListener("click", () => toggleHold());
    const fastB = document.createElement("button");
    fastB.type = "button";
    fastB.className = "cue-btn";
    fastB.textContent = "Faster";
    fastB.addEventListener("click", () => nudgeTempo(18));
    const nextB = document.createElement("button");
    nextB.type = "button";
    nextB.className = "cue-btn cue-next";
    nextB.textContent = "Next →";
    nextB.addEventListener("click", () => takeNextBeat());
    beatCue.append(status, slowB, holdB, fastB, nextB);
    return beatCue;
  };
  const paintFillBar = (el, ms, freeze) => {
    if (!el) return;
    if (freeze) {
      const cur = getComputedStyle(el).transform;
      el.style.transition = "none";
      if (cur && cur !== "none") el.style.transform = cur;
      return;
    }
    el.style.transition = "none";
    el.style.transform = "scaleX(0)";
    void el.offsetWidth;
    el.style.transition = "transform " + ms + "ms linear";
    el.style.transform = "scaleX(1)";
  };
  const nextTimedDelay = (node, idx) => {
    const still = document.documentElement.dataset.move === "still" || matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (still) return 150;
    const base = timedBaseOverride || Number(timedBtn?.dataset.baseMs) || 2000;
    const jitter = Number(timedBtn?.dataset.jitterMs) || 600;
    const textEl = node.matches("p") ? node : node.querySelector("p:first-of-type") || node;
    const words = (textEl.textContent || "").trim().split(/\\s+/).filter(Boolean).length;
    return phaseDelayMs({ baseMs: base, jitterMs: jitter, phase: phaseOfNode(node), words, idx, dial: slotState.gradient || null });
  };
  const syncDockPaceUI = (active) => {
    if (dockPaceBtn) {
      dockPaceBtn.setAttribute("aria-pressed", String(active));
      dockPaceBtn.textContent = active ? "All" : "Pace";
    }
    [dockSlower, dockHold, dockFaster, dockNext, dockReadout].forEach((el) => {
      if (el) el.hidden = !active;
    });
    if (dockBarEl) {
      dockBarEl.classList.toggle("is-pacing", active);
      dockBarEl.classList.toggle("is-held", active && timedHeld);
    }
    if (dockHold) {
      dockHold.setAttribute("aria-pressed", String(timedHeld));
      dockHold.textContent = timedHeld ? "Flow" : "Hold";
    }
    if (!active && dockBreathFill) {
      dockBreathFill.style.transition = "none";
      dockBreathFill.style.transform = "scaleX(0)";
    }
  };
  const stopTimed = () => {
    clearTimeout(timedHandle);
    timedHandle = 0;
    timedIdx = -1;
    timedHeld = false;
    prose?.classList.remove("is-timed");
    beatNodes.forEach((n) => n.classList.remove("is-veiled", "is-current-beat"));
    beatCue?.remove();
    if (timedBar) {
      timedBar.hidden = true;
      delete timedBar.dataset.held;
    }
    if (timedHold) {
      timedHold.setAttribute("aria-pressed", "false");
      timedHold.textContent = "Hold here";
    }
    if (timedBtn) {
      timedBtn.setAttribute("aria-pressed", "false");
      timedBtn.textContent = "Pace this scene";
    }
    syncDockPaceUI(false);
  };
  const toggleHold = () => {
    if (timedIdx < 0) return;
    timedHeld = !timedHeld;
    if (timedHold) {
      timedHold.setAttribute("aria-pressed", String(timedHeld));
      timedHold.textContent = timedHeld ? "Continue" : "Hold here";
    }
    stepTimed(true);
  };
  const takeNextBeat = () => {
    if (timedIdx < 0) return;
    timedHeld = false;
    if (timedHold) {
      timedHold.setAttribute("aria-pressed", "false");
      timedHold.textContent = "Hold here";
    }
    timedIdx += 1;
    stepTimed(false);
  };
  const startTimed = () => {
    if (!prose || beatNodes.length <= 1) return;
    if (focusedIdx >= 0) { focusedIdx = -1; paintFocus(); }
    timedIdx = 0;
    timedHeld = false;
    prose.classList.add("is-timed");
    if (timedBtn) {
      timedBtn.setAttribute("aria-pressed", "true");
      timedBtn.textContent = "Show whole page";
    }
    if (timedBar) timedBar.hidden = false;
    syncDockPaceUI(true);
    stepTimed(false);
  };
  const stepTimed = (noScroll = false) => {
    if (timedIdx < 0) return;
    if (timedIdx >= beatNodes.length) {
      stopTimed();
      return;
    }
    clearTimeout(timedHandle);
    const node = beatNodes[timedIdx];
    const phase = phaseOfNode(node);
    const tempoWord = stationWord("tempo", currentTempoVal());
    beatNodes.forEach((n, i) => {
      n.classList.toggle("is-veiled", i > timedIdx);
      n.classList.toggle("is-current-beat", i === timedIdx);
    });
    if (!noScroll) {
      node.scrollIntoView({ behavior: document.documentElement.dataset.move === "still" ? "auto" : "smooth", block: "center" });
    }
    syncDockPaceUI(true);
    const cue = ensureBeatCue();
    const cueStatus = cue.querySelector(".beat-cue-status");
    const cueHold = cue.querySelector(".cue-hold");
    const cueNext = cue.querySelector(".cue-next");
    if (timedIdx + 1 >= beatNodes.length) {
      if (timedLabel) timedLabel.textContent = phase + " · final beat reached.";
      if (dockReadout) dockReadout.textContent = phase + " · end";
      if (timedFill) timedFill.style.transform = "scaleX(1)";
      if (dockBreathFill) dockBreathFill.style.transform = "scaleX(1)";
      cue.remove();
      return;
    }
    node.after(cue);
    if (cueHold) cueHold.textContent = timedHeld ? "Flow" : "Hold";
    if (cueNext) cueNext.textContent = "Next (" + (timedIdx + 2) + "/" + beatNodes.length + ") →";
    if (timedHeld) {
      if (timedBar) timedBar.dataset.held = "true";
      if (timedLabel) timedLabel.textContent = phase + " · held here" + (slotState.gradient ? " · your pace: " + tempoWord : "");
      if (dockReadout) dockReadout.textContent = phase + " · held";
      if (cueStatus) cueStatus.textContent = phase + " · held · " + tempoWord;
      paintFillBar(timedFill, 0, true);
      paintFillBar(dockBreathFill, 0, true);
      return;
    }
    if (timedBar) delete timedBar.dataset.held;
    const ms = nextTimedDelay(node, timedIdx);
    const secs = (ms / 1000).toFixed(1) + "s";
    if (timedLabel) timedLabel.textContent = phase + " · next beat in " + secs + (slotState.gradient ? " · your pace: " + stationWord("tempo", slotState.gradient.tempo) : "");
    if (dockReadout) dockReadout.textContent = tempoWord + " · " + secs;
    if (cueStatus) cueStatus.textContent = phase + " · " + tempoWord + " · " + secs;
    paintFillBar(timedFill, ms, false);
    paintFillBar(dockBreathFill, ms, false);
    timedHandle = setTimeout(() => {
      timedIdx += 1;
      stepTimed(false);
    }, ms);
  };
  if (prose && timedBtn && beatNodes.length > 1) {
    timedBtn.hidden = false;
    if (dockPaceGroup) dockPaceGroup.hidden = false;
    const toggleTimed = () => { if (timedIdx >= 0) stopTimed(); else startTimed(); };
    timedBtn.addEventListener("click", toggleTimed);
    dockPaceBtn?.addEventListener("click", toggleTimed);
    timedHold?.addEventListener("click", toggleHold);
    dockHold?.addEventListener("click", toggleHold);
    timedSkip?.addEventListener("click", takeNextBeat);
    dockNext?.addEventListener("click", takeNextBeat);
    dockSlower?.addEventListener("click", () => nudgeTempo(-18));
    dockFaster?.addEventListener("click", () => nudgeTempo(18));
    addEventListener("keydown", (e) => {
      if (timedIdx < 0 || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === " ") {
        e.preventDefault();
        toggleHold();
      } else if (e.key === "ArrowLeft" || e.key === "[") {
        e.preventDefault();
        nudgeTempo(-18);
      } else if (e.key === "ArrowRight" || e.key === "]") {
        e.preventDefault();
        nudgeTempo(18);
      } else if (e.key === "ArrowDown" || e.key === "Enter") {
        e.preventDefault();
        takeNextBeat();
      }
    });
  }

  /* 4e. Preference gradients: local-only somatic dial on "/" and quiet reflection inside rooms. */
  const tuneDrawer = document.getElementById("tune-drawer");
  const tuneSummaryState = document.getElementById("tune-summary-state");
  const roomArticle = document.querySelector("article[data-story-slug][data-gradient]");
  const roomFitEl = document.getElementById("room-fit");
  const roomAlignBtn = document.getElementById("align-slots-btn");
  const defaultSlotWords = new WeakMap();
  document.querySelectorAll(".word-slot[data-slot]").forEach((btn) => defaultSlotWords.set(btn, btn.textContent.trim()));
  let slotsAligned = false;
  let slotsWereAligned = false;
  const steerSheet = document.getElementById("tune-drawer")?.classList.contains("steer") ? document.getElementById("tune-drawer") : null;
  const steerBtn = document.getElementById("steer-toggle");

  /* Words follow the dial while it is held on: moving a line turns the dotted words, clearing it puts today's back. */
  const applySlots = () => {
    if (!roomAlignBtn || (!slotsAligned && !slotsWereAligned)) return;
    slotsWereAligned = slotsAligned;
    const dial = slotState.gradient;
    roomAlignBtn.setAttribute("aria-pressed", String(slotsAligned));
    roomAlignBtn.textContent = slotsAligned ? "Restore today's words" : "Use my words";
    document.querySelectorAll(".word-slot[data-slot]").forEach((btn) => {
      const key = (btn.dataset.slot || "").toLowerCase();
      if (key === "honorific") return;
      const before = btn.textContent;
      if (!slotsAligned || !dial) {
        const orig = defaultSlotWords.get(btn);
        if (orig) btn.textContent = orig;
      } else {
        const choices = (btn.dataset.choices || "").split("|").filter(Boolean);
        const picked = pickSlotForGradient(btn.dataset.slot, choices, dial);
        if (picked) btn.textContent = picked;
      }
      syncSlotVisual(btn);
      if (btn.textContent !== before) {
        btn.dataset.turn = "true";
        setTimeout(() => { delete btn.dataset.turn; }, 240);
      }
    });
  };
  const closeSteer = () => {
    if (!steerSheet || !steerBtn) return;
    steerSheet.hidden = true;
    steerBtn.setAttribute("aria-expanded", "false");
    steerBtn.focus();
  };
  if (steerSheet && steerBtn) {
    steerBtn.hidden = false;
    steerBtn.addEventListener("click", () => {
      const open = steerSheet.hidden;
      steerSheet.hidden = !open;
      steerBtn.setAttribute("aria-expanded", String(open));
      if (open) steerSheet.querySelector("input")?.focus();
    });
    document.getElementById("steer-close")?.addEventListener("click", closeSteer);
  }

  const paintAmbientGradient = (dial) => {
    const root = document.documentElement;
    if (!dial) {
      root.style.removeProperty("--dial-warmth");
      root.style.removeProperty("--dial-pressure");
      root.style.removeProperty("--dial-tempo");
      root.style.removeProperty("--dial-edge");
      delete root.dataset.gradientTuned;
      return;
    }
    root.dataset.gradientTuned = "true";
    root.style.setProperty("--dial-warmth", ((dial.warmth - 50) / 50).toFixed(2));
    root.style.setProperty("--dial-pressure", ((dial.pressure - 50) / 50).toFixed(2));
    root.style.setProperty("--dial-tempo", ((dial.tempo - 50) / 50).toFixed(2));
    root.style.setProperty("--dial-edge", ((dial.edge - 50) / 50).toFixed(2));
  };

  const paintGradientReflections = (dial) => {
    paintAmbientGradient(dial);
    const active = Boolean(dial);
    if (tuneSummaryState) {
      tuneSummaryState.textContent = active
        ? stationWord("tempo", dial.tempo) + " · " + stationWord("warmth", dial.warmth) + " · " + stationWord("edge", dial.edge)
        : "neutral";
    }
    if (tuneDrawer) {
      const vals = dial ? normalizeGradient(dial) : DEFAULT_GRADIENT;
      tuneDrawer.querySelectorAll("input[data-gradient-axis]").forEach((input) => {
        const axis = input.dataset.gradientAxis;
        input.value = String(vals[axis]);
        const out = tuneDrawer.querySelector('output[data-gradient-out="' + axis + '"]');
        if (out) out.textContent = stationWord(axis, vals[axis]);
      });
    }
    const cards = [...document.querySelectorAll("article.card[data-gradient]")];
    if (cards.length) {
      let bestScore = -1;
      const scored = cards.map((card) => {
        let profile = DEFAULT_GRADIENT;
        try { profile = JSON.parse(card.dataset.gradient || "{}"); } catch {}
        const fit = active ? gradientFit(dial, profile) : null;
        if (fit && fit.score > bestScore) bestScore = fit.score;
        return { card, fit };
      });
      scored.forEach(({ card, fit }) => {
        const note = card.querySelector(".fit-note");
        if (!active || !fit) {
          delete card.dataset.fitBest;
          if (note) { note.hidden = true; note.textContent = ""; }
          return;
        }
        if (fit.score === bestScore) card.dataset.fitBest = "true";
        else delete card.dataset.fitBest;
        if (note) {
          note.textContent = fit.summary;
          note.hidden = false;
        }
      });
    }
    const lean = [...document.querySelectorAll(".story-paths details[data-gradient]")];
    if (lean.length) {
      let top = -1;
      const marks = lean.map((el) => {
        let profile = DEFAULT_GRADIENT;
        try { profile = JSON.parse(el.dataset.gradient || "{}"); } catch {}
        const score = active ? gradientFit(dial, profile).score : -1;
        if (score > top) top = score;
        return { el, score };
      });
      marks.forEach(({ el, score }) => {
        if (active && score === top) el.dataset.fitBest = "true";
        else delete el.dataset.fitBest;
      });
    }
    applySlots();
    if (roomArticle && roomFitEl) {
      if (!active) {
        roomFitEl.hidden = true;
        if (roomAlignBtn) roomAlignBtn.hidden = true;
      } else {
        let profile = DEFAULT_GRADIENT;
        try { profile = JSON.parse(roomArticle.dataset.gradient || "{}"); } catch {}
        const fit = gradientFit(dial, profile);
        roomFitEl.textContent = "Against your dial: " + fit.summary;
        roomFitEl.hidden = false;
        if (roomAlignBtn) roomAlignBtn.hidden = false;
      }
    }
  };

  if (tuneDrawer) {
    const readDialFromInputs = () => {
      const next = {};
      tuneDrawer.querySelectorAll("input[data-gradient-axis]").forEach((input) => {
        next[input.dataset.gradientAxis] = clampGradientValue(input.value);
      });
      return normalizeGradient(next);
    };
    tuneDrawer.querySelectorAll("input[data-gradient-axis]").forEach((input) => {
      input.addEventListener("input", () => {
        const dial = readDialFromInputs();
        saveRoomState({ gradient: dial });
        if (roomAlignBtn) slotsAligned = true;
        paintGradientReflections(dial);
        if (timedIdx >= 0 && !timedHeld) stepTimed(true);
      });
    });
    tuneDrawer.querySelectorAll("[data-gradient-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const preset = GRADIENT_PRESETS[btn.dataset.gradientPreset];
        if (!preset) return;
        const dial = normalizeGradient(preset.values);
        saveRoomState({ gradient: dial });
        if (roomAlignBtn) slotsAligned = true;
        paintGradientReflections(dial);
        if (timedIdx >= 0 && !timedHeld) stepTimed(true);
      });
    });
    document.getElementById("gradient-clear")?.addEventListener("click", () => {
      delete slotState.gradient;
      try { localStorage.setItem(ROOM_KEY, JSON.stringify(slotState)); } catch {}
      slotsAligned = false;
      paintGradientReflections(null);
    });
  }

  if (roomAlignBtn) {
    roomAlignBtn.addEventListener("click", () => {
      if (!slotState.gradient) return;
      slotsAligned = !slotsAligned;
      applySlots();
    });
  }
  paintGradientReflections(slotState.gradient || null);

  /* 5. Interactive "Words this piece keeps" -> locate and pulse phrase right in the prose without breaking .word-slot buttons. */
  const escapeRe = (s) => s.replace(/[.*+?^$\{\}()|[\\]\\\\]/g, "\\\\$&");
  document.querySelectorAll(".keeps li").forEach((li) => {
    const phrase = li.textContent.trim();
    if (!prose || !phrase) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "keep-jump";
    btn.textContent = phrase;
    btn.title = "Find this phrase in the piece";
    li.replaceChildren(btn);
    btn.addEventListener("click", () => {
      prose.querySelectorAll("mark.prose-echo").forEach((m) => m.replaceWith(document.createTextNode(m.textContent)));
      const re = new RegExp(escapeRe(phrase), "i");
      const targets = [...paras, ...prose.querySelectorAll(".beat-note p")];
      for (const p of targets) {
        const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
        let node;
        let matched = false;
        while ((node = walker.nextNode())) {
          const hit = node.nodeValue.match(re);
          if (!hit) continue;
          const idx = hit.index;
          const val = node.nodeValue;
          const frag = document.createDocumentFragment();
          if (idx > 0) frag.append(document.createTextNode(val.slice(0, idx)));
          frag.append(Object.assign(document.createElement("mark"), { className: "prose-echo", textContent: val.slice(idx, idx + hit[0].length) }));
          if (idx + hit[0].length < val.length) frag.append(document.createTextNode(val.slice(idx + hit[0].length)));
          node.parentNode.replaceChild(frag, node);
          matched = true;
          break;
        }
        if (matched) {
          const note = p.closest("details.beat-note");
          if (note) note.open = true;
          p.scrollIntoView({ behavior: document.documentElement.dataset.move === "still" ? "auto" : "smooth", block: "center" });
          break;
        }
      }
    });
  });

  /* 6. Interactive murmur cycle, .end closing whisper, 22/7 letter note & colophon pace slider. */
  const murmurEl = document.querySelector(".murmur");
  const MURMURS_ALL = ${JSON.stringify(MURMURS)};
  if (murmurEl && MURMURS_ALL.length > 1) {
    murmurEl.setAttribute("role", "button");
    murmurEl.tabIndex = 0;
    murmurEl.title = "Tap for another line under the door";
    let at = Math.max(0, MURMURS_ALL.indexOf(murmurEl.textContent.trim()));
    const nextMurmur = () => {
      at = (at + 1) % MURMURS_ALL.length;
      murmurEl.dataset.turn = "true";
      murmurEl.textContent = MURMURS_ALL[at];
      setTimeout(() => { delete murmurEl.dataset.turn; }, 220);
    };
    murmurEl.addEventListener("click", nextMurmur);
    murmurEl.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); nextMurmur(); } });
  }

  document.querySelectorAll(".end").forEach((end) => {
    end.removeAttribute("aria-hidden");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "end-btn";
    btn.textContent = end.textContent;
    btn.title = "Tap";
    end.replaceChildren(btn);
    const whisper = document.createElement("p");
    whisper.className = "end-whisper note";
    whisper.hidden = true;
    whisper.innerHTML = 'Nothing here kept your name. <a href="#main">Top</a> · <a href="/">Today</a>';
    end.after(whisper);
    btn.addEventListener("click", () => { whisper.hidden = !whisper.hidden; });
  });

  /* Highlight 22/7 reference inside /to-you/ letter when hovered or tapped. */
  if (location.pathname.startsWith("/to-you") && prose) {
    for (const p of paras) {
      if (!p.textContent.includes("22/7")) continue;
      p.innerHTML = p.innerHTML.replace(/22\\/7/, '<a class="pi-wink" href="https://wap.mom/22-7/" title="The periodical next door (off by 1 part in 2,500)">22/7</a>');
      break;
    }
  }

  /* 7. Hidden Spw room parser & syntactically-highlighted configuration panel. */
` + "  " + serializeSpwClient() + `
  const spwDoor = document.getElementById("spw-door");
  const spwPanel = document.getElementById("spw-panel");
  const spwInput = document.getElementById("spw-input");
  const spwHl = document.getElementById("spw-hl");
  const spwStatus = document.getElementById("spw-status");
  const applySpwExpression = (src, persist = true) => {
    if (spwHl) spwHl.innerHTML = highlightSpw(src) + "\\n";
    const { config, ast } = evalSpwDynamics(src);
    if (spwStatus) {
      const errCount = ast.errors.length;
      spwStatus.textContent = errCount
        ? ast.errors[0].message + " (char " + ast.errors[0].pos + ")"
        : ast.frames.length + " Spw frames · pause " + (config.pauseMs ? config.pauseMs + "ms" : "story default");
      spwStatus.dataset.valid = errCount ? "false" : "true";
    }
    if (config.mood) {
      if (config.mood === "all") delete document.documentElement.dataset.moodTint;
      else document.documentElement.dataset.moodTint = config.mood;
    }
    if (config.pauseMs) timedBaseOverride = config.pauseMs;
    if (config.scale) setScale(config.scale);
    if (Object.keys(config.words).length) paintSlots(config.words);
    if (config.gradient && Object.keys(config.gradient).length) {
      const merged = normalizeGradient({ ...(slotState.gradient || DEFAULT_GRADIENT), ...config.gradient });
      paintGradientReflections(merged);
      if (persist) saveRoomState({ gradient: merged });
    }
    if (config.focus === "voices" && voicesBtn && prose && !prose.classList.contains("is-voices")) voicesBtn.click();
    if (config.focus === "craft" && craftBtn && prose && !prose.classList.contains("is-craft")) craftBtn.click();
    if (config.focus === "breath" && focusBtn && paras.length && focusedIdx < 0) { focusedIdx = 0; paintFocus(); }
    if (config.focus === "full" && focusBtn && focusedIdx >= 0) { focusedIdx = -1; paintFocus(); }
    if (persist) saveRoomState({ spw: src, words: { ...(slotState.words || {}), ...config.words } });
  };
  if (spwDoor && spwPanel && spwInput) {
    const syncScroll = () => {
      if (!spwHl) return;
      spwHl.scrollTop = spwInput.scrollTop;
      spwHl.scrollLeft = spwInput.scrollLeft;
    };
    spwInput.addEventListener("scroll", syncScroll);
    spwInput.addEventListener("input", () => applySpwExpression(spwInput.value, true));
    spwPanel.querySelectorAll("[data-spw-preset]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const expr = DEFAULT_SPW_PRESETS[btn.dataset.spwPreset] || "";
        if (!expr) return;
        spwInput.value = expr;
        applySpwExpression(expr, true);
      });
    });
    document.getElementById("spw-reset")?.addEventListener("click", () => {
      timedBaseOverride = null;
      delete document.documentElement.dataset.moodTint;
      try { localStorage.removeItem(ROOM_KEY); } catch {}
      location.reload();
    });
    const toggleSpwPanel = () => {
      const open = spwPanel.hidden;
      spwPanel.hidden = !open;
      spwDoor.setAttribute("aria-expanded", String(open));
      if (open) {
        if (spwHl) spwHl.innerHTML = highlightSpw(spwInput.value) + "\\n";
        spwInput.focus();
      }
    };
    spwDoor.addEventListener("click", toggleSpwPanel);
    if (slotState.spw) {
      spwInput.value = slotState.spw;
      applySpwExpression(slotState.spw, false);
    } else {
      paintSlots();
      if (spwHl) spwHl.innerHTML = highlightSpw(spwInput.value) + "\\n";
    }
    document.getElementById("spw-hide")?.addEventListener("click", () => {
      spwPanel.hidden = true;
      spwDoor.setAttribute("aria-expanded", "false");
    });
  } else {
    paintSlots();
  }

  /* Colophon pace calibrator & Leave shortcut (double-Escape or "l"; "\\" opens Spw panel). */
  const verNote = document.getElementById("footer-colophon");
  const paceDrawer = document.getElementById("pace-drawer");
  if (verNote && paceDrawer) {
    verNote.setAttribute("role", "button");
    verNote.tabIndex = 0;
    verNote.setAttribute("aria-expanded", "false");
    const toggle = () => {
      const open = paceDrawer.hidden;
      paceDrawer.hidden = !open;
      verNote.setAttribute("aria-expanded", String(open));
    };
    verNote.addEventListener("click", toggle);
    verNote.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggle(); } });
    const wpmInput = paceDrawer.querySelector("input[type='range']");
    const wpmOut = paceDrawer.querySelector("output");
    if (wpmInput && wpmOut) {
      const syncWpm = () => {
        const wpm = Number(wpmInput.value) || 220;
        wpmOut.textContent = wpm + " wpm";
        document.querySelectorAll("[data-words]").forEach((el) => {
          const words = Number(el.dataset.words);
          if (!words) return;
          const mins = Math.max(1, Math.round(words / wpm));
          el.textContent = mins + " min";
        });
      };
      wpmInput.addEventListener("input", syncWpm);
    }
  }

  /* Leaving blanks the page and the tab title first, then replaces this entry so Back does not return. */
  const leaveLink = document.querySelector("a[data-exit]")?.getAttribute("href");
  const leaveTo = (href) => {
    document.documentElement.dataset.veil = "1";
    document.title = "wap.mom";
    location.replace(href);
  };
  document.addEventListener("click", (e) => {
    const out = e.target.closest("a[data-exit]");
    if (!out || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    leaveTo(out.href);
  });
  let lastEsc = 0;
  addEventListener("keydown", (e) => {
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === "Escape") {
      if (slotPop && !slotPop.hidden) {
        closeSlotPop();
        return;
      }
      if (steerSheet && !steerSheet.hidden) {
        closeSteer();
        return;
      }
      if (document.documentElement.dataset.shot === "clean") {
        delete document.documentElement.dataset.shot;
        document.querySelectorAll("[data-shot-focus]").forEach((el) => el.removeAttribute("data-shot-focus"));
        document.querySelectorAll("[data-shot-btn]").forEach((b) => { b.textContent = "Frame card"; b.setAttribute("aria-pressed", "false"); });
        return;
      }
      const now = Date.now();
      if (now - lastEsc < 500 && leaveLink) leaveTo(leaveLink);
      lastEsc = now;
    } else if (e.key === "l" && leaveLink) {
      leaveTo(leaveLink);
    } else if (e.key === "\\\\" && spwDoor) {
      spwDoor.click();
    }
  });
})();
`;

const FAVICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <rect width="32" height="32" rx="6" fill="#11090c"/>
  <circle cx="16" cy="16" r="7" fill="none" stroke="#d85a73" stroke-width="2"/>
  <circle cx="16" cy="16" r="2" fill="#d85a73"/>
</svg>`;

/* The reader's day leads: it turns at their own midnight (flux.js). */
function featuredStory(clock) {
  return STORIES[clock.day % STORIES.length];
}

function storyBySlug(slug) {
  return STORIES.find((s) => s.slug === slug) || null;
}

function otherStory(story) {
  const idx = STORIES.findIndex((s) => s.slug === story.slug);
  return idx >= 0 ? STORIES[(idx + 1) % STORIES.length] : STORIES[0] || null;
}

/* Settling in. One small cookie, set only when the reader asks, holding how
   they like the room: which register leads, how big the words are, whether
   the page moves. Cleared with one button. Never read for anything else. */
const SETTLE_COOKIE = "settle";
const SETTLE = Object.freeze({
  pace: Object.freeze({
    day: "let the day pick",
    slow: "slow first",
    dirty: "dirty first",
    warm: "warm first",
    sharp: "sharp first",
  }),
  type: Object.freeze({ set: "as they are", larger: "larger" }),
  move: Object.freeze({ breathe: "let it breathe", still: "hold still" }),
});
const SETTLE_DEFAULT = Object.freeze({ pace: "day", type: "set", move: "breathe" });

function readSettle(request) {
  const header = request.headers.get("Cookie") || "";
  const raw = header
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${SETTLE_COOKIE}=`));
  const prefs = { ...SETTLE_DEFAULT, kept: false };
  if (!raw) return prefs;
  for (const pair of raw.slice(SETTLE_COOKIE.length + 1).split(".")) {
    const [key, value] = pair.split("-");
    if (SETTLE[key] && SETTLE[key][value]) {
      prefs[key] = value;
      prefs.kept = true;
    }
  }
  return prefs;
}

function settleCookie(prefs) {
  const value = Object.keys(SETTLE)
    .map((key) => `${key}-${prefs[key]}`)
    .join(".");
  return `${SETTLE_COOKIE}=${value}; Path=/; Max-Age=31536000; SameSite=Lax; Secure; HttpOnly`;
}

const SETTLE_CLEAR = `${SETTLE_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax; Secure; HttpOnly`;

function isSettled(prefs) {
  return Object.keys(SETTLE).some((key) => prefs[key] !== SETTLE_DEFAULT[key]);
}

/* What the room remembers, said back in a line. */
function settleLine(prefs) {
  const parts = Object.keys(SETTLE)
    .filter((key) => prefs[key] !== SETTLE_DEFAULT[key])
    .map((key) => SETTLE[key][prefs[key]]);
  return parts.join(", ");
}

function leadStory(clock, prefs, mood = "") {
  const target = mood && Object.hasOwn(REGISTER, mood) ? mood : prefs.pace;
  if (Object.hasOwn(REGISTER, target)) {
    const own = STORIES.filter((s) => s.register === target);
    if (own.length) return own[clock.day % own.length];
  }
  return featuredStory(clock);
}

function plainSlotText(str) {
  return String(str).replace(/\{slot:[^|}]+?\|([^|}]+)(?:\|[^}]*)?\}/g, "$1");
}

function paraText(item) {
  const raw = typeof item === "string" ? item : item.text;
  return plainSlotText(raw);
}

function wordCount(story) {
  return story.body.map(paraText).join(" ").split(/\s+/).filter(Boolean).length;
}

function readMinutes(story) {
  return Math.max(1, Math.round(wordCount(story) / WORDS_PER_MINUTE));
}

function readLength(story) {
  const minutes = readMinutes(story);
  return minutes === 1 ? "1 min" : `${minutes} min`;
}

/* The zine keeps its own words. Each piece names the phrases it adds, dated
   to the day it ran, so the language grows one issue at a time and a later
   piece can lean on a phrase an earlier one earned. */
const LEXICON = STORIES.flatMap((story) =>
  (story.keeps || []).map((phrase) => ({ phrase, from: story.slug, register: story.register, since: story.since }))
);

/* Four registers across four distinct adult audiences. */
const REGISTER = Object.freeze({
  slow: {
    name: "slow",
    promise: "make me wait",
    audience: "Sensory & unhurried",
    pick: "Hands stay where they are until you ask. The waiting is the touch.",
    handoff: "Want the pace turned up or warmer? Try another door."
  },
  dirty: {
    name: "dirty",
    promise: "now",
    audience: "Direct & kinetic",
    pick: "Blunt, fast, and spoken out loud. No preamble once the deadbolt clicks.",
    handoff: "Want domestic heat or cool restraint instead? Try another door."
  },
  warm: {
    name: "warm",
    promise: "stay inside",
    audience: "Affectionate & playful",
    pick: "Someone who already knows your mouth. Dinner can wait on the counter.",
    handoff: "Want sharper edges or quiet restraint next? Try another door."
  },
  sharp: {
    name: "sharp",
    promise: "keep score",
    audience: "Protocol & exchange",
    pick: "Say the rules out loud before anyone is touched. Then keep them.",
    handoff: "Want to loosen the collar? Try another door."
  },
});

function registerOf(story) {
  return REGISTER[story.register] || REGISTER.slow;
}

/* brief: the page head already said register and length.
   people: who, and what happens to a body. room: the audience sentence, after. */
function renderMeta(story, { brief = false, where = false, people = true, room = true } = {}) {
  const reg = registerOf(story);
  const place = where && ROOM_WORLD[story.slug]?.where;
  const head = brief
    ? ""
    : `<dt>Pace</dt><dd><span class="badge badge-${escapeHtml(reg.name)}">${escapeHtml(reg.name)}</span> · ${escapeHtml(reg.promise)}</dd>
    <dt>Takes</dt><dd data-words="${wordCount(story)}">${escapeHtml(readLength(story))}</dd>`;
  const tags = people && story.tags?.length
    ? `<dt>Inside</dt><dd class="tags-line">${story.tags.map((t) => escapeHtml(t)).join(" · ")}</dd>`
    : "";
  const withLine = people && story.pairing ? `<dt>With</dt><dd>${escapeHtml(story.pairing)}</dd>` : "";
  const roomLine = room && story.audience ? `<dt>Room</dt><dd>${escapeHtml(story.audience)}</dd>` : "";
  const whereLine = place ? `<dt>Where</dt><dd>${escapeHtml(place)}</dd>` : "";
  const body = `${head}${whereLine}${withLine}${tags}${roomLine}`;
  if (!body.trim()) return "";
  return `<dl class="meta">${body}</dl>`;
}

/* Stay a minute: a few questions the reader can open after the text, answered
   in the scene's own voice. Details, so it reads with no script and opens from
   the keyboard. */
function renderLinger(story) {
  const items = (story.linger || [])
    .map(
      (l, i) => `<details class="linger-item" id="linger-${i}" name="linger">
      <summary>${escapeHtml(l.ask)}</summary>
      <p>${escapeHtml(l.say)}${l.again ? ` <a href="#text">Go back in</a>.` : ""}</p>
    </details>`
    )
    .join("");
  if (!items) return "";
  return `<section class="linger" aria-labelledby="linger-title">
    <h2 id="linger-title" class="kicker">Stay a minute</h2>
    <p class="note">Open one and the line under the title turns with it. Close it and the line comes back. Nothing here is loud.</p>
    ${items}
  </section>`;
}

/* The line under the title. Opening a linger item fades it into the phrase
   that choice earned; closing it fades the original back. CSS only, so the
   page keeps the no-script promise, and the reader keeps a light hand. */
function renderShift(story) {
  const alts = (story.linger || [])
    .map((l, i) => (l.shift ? `<span class="shift-alt" data-shift="${i}" aria-hidden="true">${escapeHtml(l.shift)}</span>` : ""))
    .join("");
  return `<p class="card-kicker shift"><span class="shift-base">${escapeHtml(story.kicker)}</span>${alts}</p>`;
}

function renderKeeps(story) {
  const items = (story.keeps || []).map((phrase) => `<li>${escapeHtml(phrase)}</li>`).join("");
  if (!items) return "";
  return `<section class="keeps" aria-labelledby="keeps-title">
    <h2 id="keeps-title" class="kicker">Words this piece keeps · since ${escapeHtml(story.since)}</h2>
    <ul>${items}</ul>
  </section>`;
}

/* A dotted phrase starts on today's word (flux.js todaysWords) when it is one
   of its choices, else on the first; a tap still turns it and opens its gradient scale. */
function renderInlineSlots(raw, words = {}) {
  const src = String(raw);
  const re = /\{slot:([a-zA-Z0-9_-]+)\|([^}]+)\}/g;
  let out = "";
  let last = 0;
  let m;
  while ((m = re.exec(src))) {
    out += escapeHtml(src.slice(last, m.index));
    const slotName = m[1];
    const choices = m[2].split("|").filter(Boolean);
    const first = choices.includes(words[slotName]) ? words[slotName] : choices[0] || "";
    const axis = SLOT_AXIS[slotName] || "";
    const idx = Math.max(0, choices.indexOf(first));
    const pct = choices.length > 1 ? Math.round((idx / (choices.length - 1)) * 100) : 50;
    out += `<button type="button" class="word-slot"${axis ? ` data-axis="${escapeHtml(axis)}"` : ""} data-step="${idx + 1}/${choices.length}" style="--slot-level:${pct}%" data-slot="${escapeHtml(slotName)}" data-choices="${escapeHtml(choices.join("|"))}" title="Tap to change wording">${escapeHtml(first)}</button>`;
    last = re.lastIndex;
  }
  out += escapeHtml(src.slice(last));
  return out;
}

function renderParagraphs(lines, words = {}) {
  return lines
    .map((item, idx) => {
      const num = idx + 1;
      if (typeof item === "string") return `<p id="beat-${num}">${renderInlineSlots(item, words)}</p>`;
      const phase = item.phase || "";
      const phaseAttr = phase ? ` data-phase="${escapeHtml(phase)}"` : "";
      const text = `<p id="beat-${num}"${phaseAttr}>${renderInlineSlots(item.text, words)}</p>`;
      const craft = item.craft
        ? `<aside class="craft-gloss" aria-label="Craft note for beat ${num}"><span class="craft-phase">${escapeHtml(phase || `beat ${num}`)}</span>${item.sense ? ` <span class="craft-sense">${escapeHtml(item.sense)}</span>` : ""}<span class="craft-line">${escapeHtml(item.craft)}</span></aside>`
        : "";
      let note = "";
      if (item.beat) {
        const kind = item.beat.kind === "sharpen" ? "sharpen" : "linger";
        const glyph = kind === "sharpen" ? "!" : "~";
        note = `<details class="beat-note beat-${kind}" data-beat-kind="${kind}">
        <summary><span class="beat-glyph" aria-hidden="true">${glyph}</span> <span class="beat-label">${escapeHtml(item.beat.label)}</span></summary>
        <p>${renderInlineSlots(item.beat.alt, words)}</p>
      </details>`;
      }
      if (!note && !craft) return text;
      return `<div class="beat-wrap"${phaseAttr}>${text}${craft}${note}</div>`;
    })
    .join("");
}

function renderGradientBars(gradient = DEFAULT_GRADIENT) {
  const rows = GRADIENTS.map((g) => {
    const val = gradient?.[g.key] ?? DEFAULT_GRADIENT[g.key];
    return `<li><span class="gbar-label">${escapeHtml(g.name)}</span><span class="gbar-track" aria-hidden="true"><span class="gbar-fill" style="width:${val}%"></span></span><span class="gbar-word">${escapeHtml(stationWord(g.key, val))}</span></li>`;
  }).join("");
  return `<ul class="gradient-bars" aria-label="Preference gradient profile">${rows}</ul>`;
}

function renderHeatLine(story) {
  const tease = story.edition?.tease;
  if (!tease) return "";
  return `<blockquote class="heat-line">${renderInlineSlots(tease)}</blockquote>`;
}

function renderTunerControls() {
  const presets = Object.entries(GRADIENT_PRESETS)
    .map(
      ([key, preset]) =>
        `<button type="button" class="focus-toggle" data-gradient-preset="${escapeHtml(key)}" title="${escapeHtml(preset.note)}">${escapeHtml(preset.label)}</button>`
    )
    .join("");
  const sliders = GRADIENTS.map(
    (g) => `<div class="tune-axis">
      <div class="tune-head">
        <label for="tune-${escapeHtml(g.key)}">${escapeHtml(g.name)}</label>
        <output for="tune-${escapeHtml(g.key)}" data-gradient-out="${escapeHtml(g.key)}">${escapeHtml(stationWord(g.key, DEFAULT_GRADIENT[g.key]))}</output>
      </div>
      <input type="range" id="tune-${escapeHtml(g.key)}" min="0" max="100" step="2" value="${DEFAULT_GRADIENT[g.key]}" data-gradient-axis="${escapeHtml(g.key)}" aria-label="${escapeHtml(g.name)} gradient from ${escapeHtml(g.low)} to ${escapeHtml(g.high)}">
      <div class="tune-poles"><span>${escapeHtml(g.low)}</span><span>${escapeHtml(g.high)}</span></div>
    </div>`
  ).join("");
  return `<div class="tune-presets">
      ${presets}
      <button type="button" class="focus-toggle" id="gradient-clear">Clear tuning</button>
    </div>
    <div class="tune-grid">${sliders}</div>`;
}

function renderGradientTuner() {
  return `<details class="tune-drawer" id="tune-drawer">
    <summary>How you like it <span class="tune-summary-state" id="tune-summary-state">neutral</span></summary>
    <p class="note">Move a line if the room should sit closer to your body. Kept on this device, cleared in one tap, never sent anywhere.</p>
    ${renderTunerControls()}
  </details>`;
}

/* Inside a room the same lines live in a sheet over the dock: the words, the pace and the
   door that leans your way all follow while you read. Empty without script, so a room
   still reads whole. */
function renderSteerSheet() {
  return `<section class="steer" id="tune-drawer" aria-label="Steer the room" hidden>
    <p class="note">Slide toward how you want it. The words turn, the pace follows, and the door that leans your way is marked. Kept on this device.</p>
    ${renderTunerControls()}
    <p class="steer-foot"><button type="button" class="focus-toggle" id="steer-close">Back to the page</button></p>
  </section>`;
}

/* One dock at the foot of every page: the way out, always in reach, and inside a room the
   way to direct pacing and steer gradients right under your thumb. */
function renderDock(slug) {
  return `<div class="dock">
    ${slug ? renderSteerSheet() : ""}
    <div class="dock-bar" role="group" aria-label="Quick controls">
      ${slug ? `<div class="dock-breath" aria-hidden="true"><div class="dock-breath-fill" id="dock-breath-fill"></div></div>
      <div class="dock-pace-group" id="dock-pace-group" hidden>
        <button type="button" class="dock-btn dock-pace-play" id="dock-pace-toggle" aria-pressed="false" title="Pace this scene beat by beat">Pace</button>
        <button type="button" class="dock-btn dock-step" id="dock-slower" hidden aria-label="Slower pace" title="Slower">−</button>
        <button type="button" class="dock-btn dock-hold" id="dock-hold" hidden aria-pressed="false">Hold</button>
        <button type="button" class="dock-btn dock-step" id="dock-faster" hidden aria-label="Faster pace" title="Faster">+</button>
        <button type="button" class="dock-btn dock-next" id="dock-next" hidden aria-label="Next beat" title="Next beat">→</button>
        <span class="dock-pace-readout" id="dock-pace-readout" hidden></span>
      </div>
      <button type="button" class="dock-steer" id="steer-toggle" aria-expanded="false" aria-controls="tune-drawer" hidden>Steer <span class="tune-summary-state" id="tune-summary-state">neutral</span></button>` : ""}
      <a class="dock-exit" data-exit href="${escapeHtml(LEAVE_URL)}" rel="noreferrer">Leave</a>
    </div>
  </div>`;
}

function renderCraftDrawer(story, mood = "") {
  const critique = story.critique;
  const contrast = critique?.contrast ? storyBySlug(critique.contrast.slug) : null;
  const arcRows = (story.body || [])
    .map((item, idx) => {
      if (typeof item === "string" || !item.phase) return "";
      return `<li><a class="arc-link" href="#beat-${idx + 1}"><span class="craft-phase">${escapeHtml(item.phase)}</span></a>${item.sense ? ` <span class="craft-sense">${escapeHtml(item.sense)}</span>` : ""}${item.craft ? ` — ${escapeHtml(item.craft)}` : ""}</li>`;
    })
    .filter(Boolean)
    .join("");
  return `<details class="craft-drawer" id="craft-drawer">
    <summary>Craft &amp; critique lens <span class="note">· for authors &amp; close readers</span></summary>
    <div class="craft-body">
      <h3 class="kicker">Gradient signature</h3>
      ${renderGradientBars(story.gradient)}
      ${critique ? `<h3 class="kicker">Critical read</h3>
      <dl class="shot-notes">
        <dt>Engine</dt><dd>${escapeHtml(critique.engine)}</dd>
        <dt>Risk</dt><dd>${escapeHtml(critique.risk)}</dd>
        <dt>Test</dt><dd>${escapeHtml(critique.test)}</dd>
        ${contrast ? `<dt>Contrast</dt><dd>${escapeHtml(critique.contrast.note)} <a class="read-link" href="${storyHref(contrast.slug, mood)}">${escapeHtml(contrast.title)} →</a></dd>` : ""}
      </dl>` : ""}
      ${arcRows ? `<h3 class="kicker">Somatic arc</h3><ol class="arc-list">${arcRows}</ol>` : ""}
      <p class="note"><a class="read-link" href="/lexicon/">Open the fantasy lexicon &amp; workshop questions →</a></p>
    </div>
  </details>`;
}

function moodSuffix(mood) {
  return mood && Object.hasOwn(REGISTER, mood) ? `?mood=${encodeURIComponent(mood)}` : "";
}

function storyHref(slug, mood) {
  return `/${slug}/${moodSuffix(mood)}`;
}

/* A door is lit in the parts of the day it belongs to (building.js), by the
   reader's own hour; the dot says so to the eye and the words to a reader. */
function corridorNav(currentSlug, mood, clock = null) {
  const doors = STORIES.map((story, index) => {
    const reg = registerOf(story);
    const here = story.slug === currentSlug;
    const lit = clock && isLit(ROOM_WORLD[story.slug], clock.band);
    return `<a class="corridor-door" href="${storyHref(story.slug, mood)}" data-register="${escapeHtml(reg.name)}"${lit ? ' data-lit="true"' : ""}${here ? ' aria-current="page"' : ""}><span class="corridor-index">${index + 1}</span> <span class="badge badge-${escapeHtml(reg.name)}">${escapeHtml(reg.name)}</span> <span class="corridor-title">${escapeHtml(story.title)}</span>${lit ? '<span class="corridor-lit"><span class="hidden-words">, lit now</span></span>' : ""}</a>`;
  }).join("");
  return `<nav class="corridor" aria-label="The four rooms">${doors}</nav>`;
}

function renderEditorialShot(story, { showLink = false, mood = "" } = {}) {
  const ed = story.edition;
  if (!ed) return "";
  const reg = registerOf(story);
  return `<section class="tease-shot tease-${escapeHtml(reg.name)}" data-shot-card="${escapeHtml(story.slug)}" aria-label="${escapeHtml(story.title)} discussable prompt card">
  <div class="shot-head">
    <span class="badge badge-${escapeHtml(reg.name)}">${escapeHtml(reg.name)}</span>
    <span class="shot-brand">smut.today · <em>${escapeHtml(story.title)}</em></span>
    <button type="button" class="focus-toggle shot-btn" data-shot-btn aria-pressed="false">Frame card</button>
  </div>
  <blockquote class="shot-tease">${renderInlineSlots(ed.tease)}</blockquote>
  <dl class="shot-notes">
    <dt>Try tonight</dt><dd>${escapeHtml(ed.couplePrompt)}</dd>
    <dt>Writing circle</dt><dd>${escapeHtml(ed.circleNote)}</dd>
  </dl>
  ${showLink ? `<p class="shot-foot"><a class="read-link" href="${storyHref(story.slug, mood)}">Read the scene →</a></p>` : ""}
</section>`;
}

// A small two-ink frontispiece for the daily cover.
const COVER_ART = {
  "after-hours": `<g transform="rotate(-12 90 115)">
    <path fill="var(--panel)" d="M41 54h102v130H41z M34 47h102v130H34z"/>
    <path d="M49 65h56M49 72h70M49 79h50M49 86h65M49 93h41M50 113h15v15H50zM53 119l5 5 16-20"/>
    <path stroke-width="3" d="M128 92l-34 62-9 7 2-11 34-62zM87 150l7 4M118 94l7 4"/>
  </g>`,
  dispatch: `<path fill="var(--panel)" d="M10 122l30-22 23 13 54-41 53 46v77H10z"/>
    <path d="M10 142h160M32 195l52-53M137 195l-44-53M87 149v5m0 7v11m0 9v14M133 128v37"/>
    <rect x="114" y="90" width="38" height="42" rx="4" fill="var(--panel)"/>
    <path stroke-width="3" d="M128 99l-8 16h13m-5-8v16m8-24h10l-8 24"/>
    <path d="M30 62l-5 10M46 68l-7 14M111 39l-6 12M135 57l-4 9"/> `,
  threshold: `<path fill="var(--panel)" d="M20 137q70-21 140 0-8 50-70 50t-70-50Z"/>
    <path d="M20 137q70 22 140 0M40 149q14 21 33 24"/>
    <g transform="rotate(24 100 99)" fill="var(--panel)">
      <path d="M96 149V93C69 85 82 35 100 35s31 50 4 58v55z"/>
      <path d="M95 47q-17 28 0 36"/>
    </g>
    <path d="M87 133Q71 91 31 85q6 23 37 25M60 99Q32 101 33 120q24 3 27-21Z"/>
    <ellipse cx="82" cy="130" rx="18" ry="12" transform="rotate(-34 82 130)" fill="var(--panel)"/>`,
  dossier: `<path d="M94 88v88m7-88v88M130 86v45m-2 0h4v7h-4z"/>
    <path fill="var(--panel)" d="M40 84q0-35 23-35h63q22 0 22 35v7H40zM72 176h50l12 9H60z"/>
    <path d="M48 82q0-24 16-24h52M40 84h108"/>
    <g transform="rotate(-11 61 148)">
      <path fill="var(--panel)" d="M24 122h71v50H24z"/>
      <path stroke-width="2.5" d="M58 131l-10 17h20m-6-12v22M44 162h28m-28 4h28"/>
    </g>`,
};

function renderCover(story) {
  return `<svg class="cover" aria-hidden="true" viewBox="0 0 180 210" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round">
    <path d="M10 195V89a80 80 0 0 1 160 0v106Z" stroke-opacity=".65"/>
    <circle cx="90" cy="92" r="62" fill="currentColor" fill-opacity=".12" stroke="none"/>
    ${COVER_ART[story.slug] || ""}
    <path d="M10 202h160M4 195h172"/>
  </svg>`;
}

function renderStoryCard(story, { today = false, mood = "" } = {}) {
  const reg = registerOf(story);
  const href = storyHref(story.slug, mood);
  const gradAttr = story.gradient ? ` data-gradient="${escapeHtml(JSON.stringify(story.gradient))}"` : "";
  return `<article class="card card-${escapeHtml(reg.name)}${today ? " card-today" : " card-row"}" data-register="${escapeHtml(reg.name)}"${gradAttr}>
  ${today ? renderCover(story) : ""}
  <p class="kicker"><span class="badge badge-${escapeHtml(reg.name)}">${escapeHtml(reg.name)}</span> · ${escapeHtml(reg.promise)} · <span data-words="${wordCount(story)}">${escapeHtml(readLength(story))}</span></p>
  <h3 class="card-title"><a href="${href}">${escapeHtml(story.title)}</a></h3>
  ${today ? "" : `<p class="card-kicker">${escapeHtml(story.kicker)}</p>`}
  <p class="card-summary">${escapeHtml(story.summary)}</p>
  ${today ? renderHeatLine(story) : ""}
  <p class="fit-note" data-fit-for="${escapeHtml(story.slug)}" hidden></p>
  ${today ? `<p class="card-pairing">${escapeHtml(story.pairing)}</p>` : ""}
  <p class="cta-row">${today
    ? `<a class="cta" href="${href}">Enter the room <span aria-hidden="true">→</span></a>`
    : `<a class="read-link" href="${href}">Enter ${escapeHtml(story.title)} <span aria-hidden="true">→</span></a>`}</p>
</article>`;
}

function layout({ title, description, canonical, body, crumb = "", prefs = SETTLE_DEFAULT, mood = "", carry, slug = "", clock = null }) {
  const current = (name) => (crumb === name ? ' aria-current="page"' : "");
  const carried = carry === undefined ? mood : carry;
  const moodAttr = mood && Object.hasOwn(REGISTER, mood) ? ` data-mood-tint="${escapeHtml(mood)}"` : "";
  const htmlAttrs = [prefs.type === "larger" ? ' data-type="larger"' : "", prefs.move === "still" ? ' data-move="still"' : "", moodAttr].join("");
  return `<!DOCTYPE html>
<html lang="en"${htmlAttrs}>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}">
  <meta name="robots" content="noindex, nofollow">
  <meta name="rating" content="adult">
  <meta name="theme-color" content="#090306">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
  <meta name="apple-mobile-web-app-title" content="smut.today">
  <link rel="icon" type="image/svg+xml" href="/favicon.svg">
  <link rel="manifest" href="/manifest.webmanifest">
  <link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">
  <link rel="canonical" href="${escapeHtml(canonical)}">
  <link rel="stylesheet" href="/text-scale.css">
  <link rel="modulepreload" id="text-pinch" href="${escapeHtml(PINCH_PATH)}">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${escapeHtml(canonical)}">
  <script src="/text-scale-head.js"></script>
  <script src="/app.js" defer></script>
  <script src="/story-paths.js" defer></script>
  <style>
    :root {
      color-scheme: dark;
      --bg: #090306;
      --panel: #13080d;
      --panel-2: #1c0c14;
      --fg: #f6ece7;
      --muted: #b8949f;
      --accent: #e56380;
      --accent-ink: #0e0408;
      --slow: #f0b4c2;
      --dirty: #f26b82;
      --warm: #f0bc92;
      --sharp: #cfaee6;
      --room-accent: var(--accent);
      --line: color-mix(in oklab, var(--room-accent) 22%, rgba(255, 234, 228, .09));
      --line-strong: color-mix(in oklab, var(--room-accent) 44%, rgba(255, 234, 228, .14));
      --touch: 44px;
      --measure: 38.5rem;
    }
    body[data-page="home"] { --measure: 47rem; }
    html[data-mood-tint="slow"] { --room-accent: var(--slow); }
    html[data-mood-tint="dirty"] { --room-accent: var(--dirty); }
    html[data-mood-tint="warm"] { --room-accent: var(--warm); }
    html[data-mood-tint="sharp"] { --room-accent: var(--sharp); }
    * { box-sizing: border-box; }
    html { -webkit-text-size-adjust: 100%; background: var(--bg); }
    ::selection { background: color-mix(in oklab, var(--room-accent) 34%, transparent); color: var(--fg); }
    body {
      margin: 0;
      min-height: 100dvh;
      font: 1.08rem/1.74 "Iowan Old Style", "Palatino Linotype", Palatino, ui-serif, Georgia, serif;
      background:
        radial-gradient(ellipse 88% 46% at 72% -10%, color-mix(in oklab, var(--room-accent) 24%, transparent), transparent 62%),
        radial-gradient(ellipse 56% 40% at 10% 18%, color-mix(in oklab, var(--warm) 13%, transparent), transparent 68%),
        radial-gradient(ellipse 64% 38% at 50% 100%, color-mix(in oklab, var(--room-accent) 9%, transparent), transparent 72%),
        var(--bg);
      color: var(--fg);
      font-kerning: normal;
      -webkit-font-smoothing: antialiased;
      transition: background 320ms ease;
    }
    body > header { width: min(47rem, 100% - 2rem); margin-inline: auto; padding-inline: env(safe-area-inset-left) env(safe-area-inset-right); padding-top: max(.5rem, env(safe-area-inset-top)); padding-bottom: 0; border-bottom: 1px solid var(--line); }
    main, body > footer { width: min(var(--measure), 100% - 2rem); margin-inline: auto; padding-inline: env(safe-area-inset-left) env(safe-area-inset-right); }
    main { padding: 1rem 0 4.25rem; }
    /* Cluster-shared pinch-to-scale steps & transient badge. */
    html[data-text-scale="70"] { font-size: 70%; }
    html[data-text-scale="80"] { font-size: 80%; }
    html[data-text-scale="90"] { font-size: 90%; }
    html[data-text-scale="110"] { font-size: 110%; }
    html[data-text-scale="120"] { font-size: 120%; }
    .text-scale-badge { position: fixed; left: 50%; top: max(14px, env(safe-area-inset-top)); z-index: 60; margin: 0; padding: 7px 14px; border-radius: 999px; border: 1px solid var(--line-strong); background: color-mix(in oklab, var(--panel) 94%, black); color: var(--fg); font: 600 12px/1 ui-monospace, SFMono-Regular, Menlo, monospace; transform: translateX(-50%); opacity: 0; pointer-events: none; transition: opacity .2s ease; }
    .text-scale-badge.on { opacity: 1; }
    .reading-thread { position: fixed; inset: 0 0 auto; height: 2px; z-index: 50; background: linear-gradient(90deg, color-mix(in oklab, var(--room-accent) 65%, var(--warm)), var(--room-accent)); transform-origin: left center; transform: scaleX(var(--read-progress, 0)); opacity: .82; pointer-events: none; box-shadow: 0 0 10px color-mix(in oklab, var(--room-accent) 50%, transparent); }
    html[data-move="still"] .reading-thread { display: none; }
    main > section + section { margin-top: 1.85rem; }
    h1, h2, h3 { font-weight: 400; line-height: 1.1; letter-spacing: -.024em; margin: 0 0 .45rem; text-wrap: balance; color: var(--fg); }
    h1 { font-size: clamp(2.05rem, 6vw, 3rem); }
    h2 { font-size: 1.45rem; }
    h3 { font-size: 1.32rem; }
    p { margin: 0 0 1rem; text-wrap: pretty; }
    a { color: color-mix(in oklab, var(--fg) 38%, var(--room-accent)); text-underline-offset: .24em; text-decoration-thickness: 1px; }
    a:hover { color: var(--fg); }
    :focus-visible { outline: 1.5px solid var(--room-accent); outline-offset: 3px; border-radius: .2rem; }
    .kicker, .note, .meta, .badge, .topbar, body > footer, .cta, .room-dial, .scene-stage, .beat-note summary, .read-link, .stage-pill, .story-pairing, .fold-kicker, .fold-preview, .stage-veil summary, .slot-popover, .beat-cue {
      font: .86rem/1.45 ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
    }
    .kicker, .note, .meta, body > footer { color: var(--muted); }
    .kicker { text-transform: uppercase; letter-spacing: .14em; font-size: .69rem; margin: 0 0 .55rem; font-weight: 600; }
    .lede { font-size: 1.14rem; line-height: 1.5; max-width: 44ch; color: color-mix(in oklab, var(--fg) 88%, var(--muted)); }
    .lede-heat { font-style: italic; font-size: clamp(1.16rem, 3.2vw, 1.38rem); line-height: 1.38; max-width: 34ch; margin: 0 0 .55rem; color: color-mix(in oklab, var(--fg) 80%, var(--room-accent)); }
    .skip { position: absolute; left: -9999px; top: 0; padding: .6rem .9rem; background: var(--room-accent); color: var(--accent-ink); font-weight: 600; text-decoration: none; }
    .skip:focus { left: 1rem; top: 1rem; z-index: 2; }

    /* Chrome: single-row intimate editorial header + scrollbar-free corridor ribbon */
    .topbar { display: flex; flex-wrap: nowrap; align-items: center; gap: .6rem; padding-bottom: .35rem; }
    .wordmark { flex: none; font: 500 1.12rem/1 "Iowan Old Style", Georgia, serif; letter-spacing: -.015em; color: var(--fg); text-decoration: none; display: inline-flex; align-items: center; min-height: 36px; }
    .wordmark b { color: var(--room-accent); font-weight: 600; font-style: italic; padding-right: .04em; text-shadow: 0 0 18px color-mix(in oklab, var(--room-accent) 45%, transparent); }
    .topbar nav { display: flex; flex-wrap: nowrap; align-items: center; gap: .15rem; margin-left: auto; overflow-x: auto; scrollbar-width: none; -webkit-overflow-scrolling: touch; mask-image: linear-gradient(90deg, #000 0, #000 92%, transparent 100%); padding-right: .5rem; }
    .topbar nav::-webkit-scrollbar { display: none; }
    .topbar nav a, .leave { flex: none; display: inline-flex; align-items: center; min-height: 36px; padding: 0 .5rem; color: var(--muted); text-decoration: none; font-size: .8rem; letter-spacing: .02em; white-space: nowrap; border-radius: 999px; transition: color 160ms ease, background-color 160ms ease, border-color 160ms ease; }
    .topbar nav a[aria-current="page"] { color: var(--fg); background: color-mix(in oklab, var(--room-accent) 14%, transparent); }
    .topbar nav a:hover, .leave:hover { color: var(--fg); }
    .leave { color: color-mix(in oklab, var(--fg) 76%, var(--muted)); border: 1px solid var(--line); padding: 0 .7rem; margin-left: .2rem; }
    .leave:hover { border-color: var(--room-accent); background: color-mix(in oklab, var(--room-accent) 14%, transparent); }

    .hero-top { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: .25rem 1rem; margin-bottom: .2rem; }
    .hero-top h1 { margin: 0; }
    .age { font-size: .78rem; margin: 0; color: var(--muted); letter-spacing: .02em; }

    /* Corridor ribbon: sleek glowing room doors with hidden scrollbar */
    .corridor { display: flex; flex-wrap: nowrap; gap: .2rem; overflow-x: auto; scrollbar-width: none; -webkit-overflow-scrolling: touch; margin: 0; padding: .2rem 0 .4rem; border-top: 1px solid color-mix(in oklab, var(--line) 55%, transparent); mask-image: linear-gradient(90deg, #000 0, #000 94%, transparent 100%); }
    .corridor::-webkit-scrollbar { display: none; }
    .corridor-door { display: inline-flex; align-items: center; gap: .32rem; min-height: 34px; padding: 0 .54rem; flex: 0 0 auto; border-radius: 999px; border: 1px solid transparent; color: var(--muted); text-decoration: none; white-space: nowrap; transition: color 180ms ease, background-color 180ms ease, border-color 180ms ease; }
    @media (min-width: 44rem) {
      .topbar nav, .corridor { mask-image: none; padding-right: 0; }
    }
    .corridor-door:hover { color: var(--fg); background: color-mix(in oklab, var(--panel-2) 70%, transparent); }
    .corridor-door[aria-current="page"] { color: var(--fg); border-color: color-mix(in oklab, var(--room-accent) 45%, transparent); background: color-mix(in oklab, var(--room-accent) 14%, var(--panel)); }
    /* relative: the hidden words inside stay in the scroller, not past the page's edge. */
    .corridor-lit { position: relative; width: .42rem; height: .42rem; border-radius: 50%; flex: none; background: currentColor; box-shadow: 0 0 .55rem currentColor; }
    .corridor-door[data-register="slow"] .corridor-lit { color: var(--slow); }
    .corridor-door[data-register="dirty"] .corridor-lit { color: var(--dirty); }
    .corridor-door[data-register="warm"] .corridor-lit { color: var(--warm); }
    .corridor-door[data-register="sharp"] .corridor-lit { color: var(--sharp); }
    .hidden-words { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
    .corridor-index { font-size: .7rem; font-variant-numeric: tabular-nums; opacity: .65; }
    .corridor-title { font-size: .84rem; font-family: "Iowan Old Style", Georgia, serif; }

    /* Mood dial: tactile satin pills */
    .room-dial { display: flex; flex-wrap: wrap; gap: .4rem; margin: .65rem 0 0; }
    .dial-pill {
      display: inline-flex; align-items: center; justify-content: center; min-height: var(--touch); padding: 0 .85rem;
      color: var(--muted); text-decoration: none; text-transform: uppercase; letter-spacing: .09em; font-size: .72rem; font-weight: 600;
      border-radius: 999px; border: 1px solid var(--line); background: var(--panel);
    }
    @media (max-width: 32rem) {
      .dial-pill { flex: 1 1 auto; padding-inline: .35rem; letter-spacing: .04em; }
    }
    .dial-pill, .card-today .cta { min-height: 44px; }
    .dial-pill:hover { color: var(--fg); border-color: var(--line-strong); }
    .dial-pill[aria-current="true"] { color: var(--fg); border-color: var(--room-accent); background: color-mix(in oklab, var(--room-accent) 20%, var(--panel)); box-shadow: 0 0 18px color-mix(in oklab, var(--room-accent) 24%, transparent); }
    .dial-pill[data-mood="slow"][aria-current="true"] { border-color: var(--slow); color: var(--slow); }
    .dial-pill[data-mood="dirty"][aria-current="true"] { border-color: var(--dirty); color: var(--dirty); }
    .dial-pill[data-mood="warm"][aria-current="true"] { border-color: var(--warm); color: var(--warm); }
    .dial-pill[data-mood="sharp"][aria-current="true"] { border-color: var(--sharp); color: var(--sharp); }

    /* Velvet cards & home shelf grid */
    .home-lead { margin-top: .75rem; }
    .card { margin: .45rem 0; }
    .card-slow { --room-accent: var(--slow); }
    .card-dirty { --room-accent: var(--dirty); }
    .card-warm { --room-accent: var(--warm); }
    .card-sharp { --room-accent: var(--sharp); }
    .cover { float: right; width: 22%; margin: 0 0 .6rem 1rem; color: var(--room-accent); }
    @media (min-width: 42rem) {
      .card-today { display: grid; grid-template-columns: minmax(0, 1fr) 29%; column-gap: 1.5rem; }
      .card-today > :not(.cover) { grid-column: 1; }
      .cover { grid-column: 2; grid-row: 1 / span 7; width: 100%; align-self: center; margin: 0; }
    }
    .card-today {
      position: relative;
      border: 1px solid color-mix(in oklab, var(--room-accent) 38%, rgba(255, 234, 228, .09));
      border-radius: 1.05rem;
      padding: clamp(1rem, 3vw, 1.5rem);
      background:
        radial-gradient(ellipse 72% 62% at 92% 4%, color-mix(in oklab, var(--room-accent) 24%, transparent), transparent 64%),
        radial-gradient(ellipse 46% 52% at 6% 96%, color-mix(in oklab, var(--warm) 10%, transparent), transparent 68%),
        linear-gradient(168deg, color-mix(in oklab, var(--panel-2) 92%, var(--room-accent)), var(--panel));
      box-shadow: 0 22px 54px color-mix(in oklab, black 55%, transparent), inset 0 1px 0 color-mix(in oklab, var(--fg) 10%, transparent);
    }
    .card-row {
      display: flex; flex-direction: column; height: 100%;
      padding: 1.05rem 1.1rem 1rem; margin: 0;
      border: 1px solid var(--line); border-radius: .85rem;
      background: linear-gradient(165deg, color-mix(in oklab, var(--panel-2) 64%, var(--panel)), var(--panel));
      transition: border-color 200ms ease, transform 180ms ease, box-shadow 200ms ease;
    }
    .card-row:hover { border-color: var(--line-strong); transform: translateY(-2px); box-shadow: 0 14px 32px color-mix(in oklab, black 44%, transparent); }
    .card-title { font-size: 1.45rem; margin-bottom: .25rem; }
    .card-today .card-title { font-size: clamp(1.85rem, 5vw, 2.45rem); margin-bottom: .35rem; }
    .card-title a { color: var(--fg); text-decoration: none; }
    .card-title a:hover, .card-title a:focus-visible { color: var(--room-accent); }
    .card-kicker { color: var(--muted); font-style: italic; font-size: .98rem; margin-bottom: .45rem; }
    .heat-line {
      margin: .35rem 0 .85rem; padding: .15rem 0 .15rem 1rem;
      border: 0; border-left: 2px solid color-mix(in oklab, var(--room-accent) 68%, transparent);
      font-size: clamp(1.26rem, 3.6vw, 1.65rem); font-style: italic; font-weight: 400; line-height: 1.38; letter-spacing: -.016em; text-wrap: pretty;
      color: color-mix(in oklab, var(--fg) 84%, var(--room-accent));
    }
    .card-summary { font-size: 1rem; line-height: 1.56; color: color-mix(in oklab, var(--fg) 88%, var(--muted)); margin-bottom: .5rem; }
    .card-pairing { font-size: .84rem; color: var(--muted); margin: 0 0 .75rem; font-family: ui-sans-serif, system-ui, sans-serif; }
    .cta-row { margin: .8rem 0 0; }
    .card-row .cta-row { margin-top: auto; padding-top: .5rem; }
    .cta {
      display: inline-flex; align-items: center; gap: .5rem; min-height: var(--touch); padding: 0 1.4rem;
      border-radius: 999px;
      background: linear-gradient(135deg, color-mix(in oklab, var(--room-accent) 95%, #fff 8%), color-mix(in oklab, var(--room-accent) 82%, #240712));
      color: var(--accent-ink); font-weight: 700; font-size: .84rem; letter-spacing: .04em; text-decoration: none;
      box-shadow: 0 10px 26px color-mix(in oklab, var(--room-accent) 34%, transparent);
      transition: transform 150ms ease, box-shadow 180ms ease, filter 180ms ease;
    }
    .cta:hover { filter: brightness(1.06); transform: translateY(-1px); color: var(--accent-ink); box-shadow: 0 14px 32px color-mix(in oklab, var(--room-accent) 44%, transparent); }
    .cta-quiet { background: transparent; color: var(--fg); border: 1px solid var(--line-strong); box-shadow: none; font-weight: 600; }
    .cta-quiet:hover { background: color-mix(in oklab, var(--room-accent) 14%, transparent); border-color: var(--room-accent); color: var(--fg); box-shadow: none; }
    .read-link {
      display: inline-flex; align-items: center; gap: .35rem; min-height: 36px;
      color: color-mix(in oklab, var(--fg) 68%, var(--room-accent)); font-weight: 600; font-size: .84rem; letter-spacing: .02em; text-decoration: none;
    }
    .read-link:hover { color: var(--fg); text-decoration: underline; text-underline-offset: .25em; }

    /* Meta: crisp typographic colophon */
    .meta { display: grid; grid-template-columns: max-content 1fr; gap: .25rem .9rem; margin: .5rem 0 0; font-size: .82rem; }
    .meta dt { color: var(--muted); text-transform: uppercase; letter-spacing: .09em; font-size: .66rem; padding-top: .22rem; }
    .meta dd { margin: 0; color: color-mix(in oklab, var(--fg) 88%, var(--muted)); }
    .tags-line { color: var(--muted); }
    .badge { display: inline-block; font-weight: 700; font-size: .68rem; letter-spacing: .13em; text-transform: uppercase; }
    .badge-slow { color: var(--slow); }
    .badge-dirty { color: var(--dirty); }
    .badge-warm { color: var(--warm); }
    .badge-sharp { color: var(--sharp); }

    /* Collapsible velvet fold sections on home */
    .fold-section { border: 1px solid var(--line); border-radius: .85rem; background: color-mix(in oklab, var(--panel) 84%, transparent); overflow: hidden; }
    .fold-section > summary { display: flex; flex-wrap: wrap; align-items: baseline; gap: .25rem .85rem; padding: .8rem 1.05rem; min-height: var(--touch); cursor: pointer; list-style: none; }
    .fold-section > summary::-webkit-details-marker { display: none; }
    .fold-section > summary::before { content: "◦"; color: var(--room-accent); font-size: 1rem; margin-right: -.25rem; }
    .fold-section[open] > summary::before { content: "●"; }
    .fold-kicker { text-transform: uppercase; letter-spacing: .13em; font-size: .7rem; font-weight: 700; color: var(--fg); }
    .fold-preview { color: var(--muted); font-size: .82rem; font-style: italic; font-family: "Iowan Old Style", Georgia, serif; }
    .fold-body { padding: 0 1.05rem 1rem; border-top: 1px solid color-mix(in oklab, var(--line) 65%, transparent); }

    /* Register guide on the index */
    .registers { display: grid; gap: .75rem 1rem; grid-template-columns: repeat(auto-fit, minmax(12.5rem, 1fr)); margin: .45rem 0 1rem; padding: 0; list-style: none; }
    .registers li { border: 1px solid var(--line); border-radius: .75rem; padding: .8rem .9rem .65rem; background: color-mix(in oklab, var(--panel) 78%, transparent); display: grid; gap: .22rem; align-content: start; }
    .registers .badge { justify-self: start; }
    .registers p { margin: 0; color: var(--muted); font-size: .88rem; line-height: 1.48; }
    .register-link { display: inline-flex; align-items: center; min-height: 34px; font: 600 .78rem/1 ui-sans-serif, system-ui, sans-serif; text-decoration: none; color: color-mix(in oklab, var(--fg) 70%, var(--room-accent)); }
    .register-link:hover { color: var(--fg); text-decoration: underline; text-underline-offset: .25em; }

    /* Story opening & intimate reading chamber */
    .piece-head { margin-bottom: 1.15rem; }
    .story-head { margin-bottom: .75rem; padding-bottom: .65rem; border-bottom: 1px solid var(--line); }
    .story-head h1 { margin-bottom: .2rem; }
    .story-head .card-kicker { font-size: 1.04rem; margin-bottom: .55rem; color: color-mix(in oklab, var(--fg) 76%, var(--room-accent)); }
    .story-whisper-bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .45rem .85rem; }
    .story-pairing { margin: 0; font-size: .82rem; color: var(--muted); }
    .story-quick-actions { display: flex; align-items: center; gap: .4rem; }
    .stage-pill {
      display: inline-flex; align-items: center; gap: .4rem; min-height: 34px; padding: 0 .95rem;
      border-radius: 999px; border: 1px solid color-mix(in oklab, var(--room-accent) 52%, transparent);
      background: color-mix(in oklab, var(--room-accent) 16%, var(--panel));
      color: var(--fg); font-size: .78rem; font-weight: 600; letter-spacing: .03em; cursor: pointer;
      transition: background-color 180ms ease, border-color 180ms ease, box-shadow 180ms ease;
    }
    .stage-pill:hover, .stage-pill[aria-pressed="true"] { background: color-mix(in oklab, var(--room-accent) 28%, var(--panel)); border-color: var(--room-accent); box-shadow: 0 0 18px color-mix(in oklab, var(--room-accent) 28%, transparent); }
    .stage-pill[hidden] { display: none; }
    .stage-veil { margin-top: .45rem; }
    .stage-veil > summary { display: inline-flex; align-items: center; gap: .4rem; min-height: 32px; color: var(--muted); font-size: .78rem; letter-spacing: .02em; cursor: pointer; list-style: none; }
    .stage-veil > summary::-webkit-details-marker { display: none; }
    .stage-veil > summary::before { content: "◦"; color: var(--room-accent); }
    .stage-veil[open] > summary::before { content: "●"; }
    .stage-veil > summary:hover, .stage-veil[open] > summary { color: var(--fg); }
    .slot-hint { font-size: .76rem; margin: 0 0 .95rem; color: color-mix(in oklab, var(--muted) 86%, var(--room-accent)); font-style: italic; font-family: "Iowan Old Style", Georgia, serif; letter-spacing: .01em; }
    .before { border-top: 1px solid var(--line); padding: .75rem 0 .25rem; margin: .4rem 0 0; }
    .room-notes { margin-top: 1.5rem; }
    .before .kicker { margin-bottom: .45rem; }
    .before .note { margin: .55rem 0 0; font-size: .82rem; }
    .scene-stage { display: flex; flex-wrap: wrap; align-items: center; gap: .38rem .55rem; margin-top: .7rem; padding-top: .65rem; border-top: 1px dashed var(--line); }
    .scene-stage .stage-link { display: inline-flex; align-items: center; min-height: 36px; padding-right: .35rem; font-weight: 600; font-size: .8rem; text-decoration: none; color: var(--fg); }
    .scene-stage .stage-link:hover { color: var(--room-accent); text-decoration: underline; text-underline-offset: .25em; }
    .breath-count { font: 600 .76rem/1 ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--room-accent); }
    .prose { font-size: 1.18rem; line-height: 1.84; max-width: 36.5rem; }
    .prose > p, .beat-wrap > p { margin: 0 0 1.45rem; }
    .prose > p:first-of-type::first-letter,
    .prose > .beat-wrap:first-child > p:first-of-type::first-letter { font-size: 3.25em; line-height: .8; float: left; padding: .08em .18em 0 0; color: var(--room-accent); font-style: normal; text-shadow: 0 0 24px color-mix(in oklab, var(--room-accent) 42%, transparent); }
    .prose.is-focused > p, .prose.is-focused .beat-wrap > p:first-of-type { opacity: .22; cursor: pointer; transition: opacity .25s ease; }
    .prose.is-focused > p.is-lit, .prose.is-focused .beat-wrap > p.is-lit { opacity: 1; }
    .prose.is-focused .beat-wrap:not(:has(> p.is-lit)) .beat-note,
    .prose.is-focused .beat-wrap:not(:has(> p.is-lit)) .craft-gloss { opacity: .22; transition: opacity .25s ease; }
    .prose.is-voices > p:not(.has-voice), .prose.is-voices .beat-wrap > p:not(.has-voice) { opacity: .34; transition: opacity .25s ease; }
    .prose.is-voices .beat-wrap:not(:has(> p.has-voice)) .beat-note { opacity: .34; transition: opacity .25s ease; }
    .prose.is-voices > p.has-voice, .prose.is-voices .beat-wrap > p.has-voice { opacity: 1; border-left: 1.5px solid color-mix(in oklab, var(--room-accent) 55%, transparent); padding-left: .95rem; }
    .timed-bar[data-held="true"] { border-color: var(--room-accent); }
    .timed-bar[data-held="true"] .timed-fill { opacity: .55; }
    .craft-gloss { display: none; margin: -.55rem 0 .85rem; padding: .45rem .8rem; border-left: 1.5px solid color-mix(in oklab, var(--room-accent) 42%, transparent); font: .84rem/1.55 ui-sans-serif, system-ui, sans-serif; color: var(--muted); }
    .prose.is-craft .craft-gloss { display: block; }
    .craft-phase { display: inline-block; text-transform: uppercase; letter-spacing: .1em; font: 600 .68rem/1 ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--room-accent); margin-right: .45rem; }
    .craft-sense { font-style: italic; color: color-mix(in oklab, var(--fg) 72%, var(--muted)); margin-right: .45rem; }
    .craft-line { display: block; margin-top: .2rem; color: color-mix(in oklab, var(--fg) 84%, var(--muted)); }

    /* Inline margin beats (~ linger / ! sharpen) */
    .beat-wrap { margin: 0 0 1.35rem; }
    .beat-wrap > p { margin-bottom: .5rem; }
    .beat-note {
      margin: 0 0 .25rem .35rem; padding-left: .9rem;
      border-left: 1.5px solid color-mix(in oklab, var(--room-accent) 36%, transparent);
    }
    .beat-note[data-turn="true"] { border-left-color: var(--room-accent); }
    .beat-note summary {
      display: inline-flex; align-items: center; gap: .45rem; min-height: var(--touch);
      padding: .1rem .3rem; color: var(--muted); cursor: pointer; list-style: none; font-size: .82rem; letter-spacing: .02em;
    }
    .beat-note summary::-webkit-details-marker { display: none; }
    .beat-note summary:hover, .beat-note[open] summary { color: var(--fg); }
    .beat-glyph {
      color: var(--room-accent); font: 700 .88rem/1 ui-monospace, SFMono-Regular, Menlo, monospace;
      width: 1.1rem; text-align: center;
    }
    .beat-note p {
      margin: .3rem 0 .25rem; font-size: 1.02rem; line-height: 1.68; font-style: italic;
      color: color-mix(in oklab, var(--fg) 84%, var(--room-accent));
    }

    .end { margin: 1.5rem 0 0; color: var(--muted); text-align: center; letter-spacing: .5em; }
    .linger { margin: 2rem 0 0; border-top: 1px solid var(--line); padding-top: 1.15rem; }
    .linger .note { margin-bottom: .35rem; font-size: .84rem; }
    .linger-item { border-bottom: 1px solid var(--line); }
    .linger-item summary { display: flex; align-items: center; gap: .65rem; min-height: var(--touch); padding: .4rem 0; cursor: pointer; font-style: italic; font-size: 1.08rem; list-style: none; }
    .linger-item summary::-webkit-details-marker { display: none; }
    .linger-item summary::before { content: "○"; color: var(--room-accent); font-style: normal; flex: none; font-size: .85em; }
    .linger-item[open] summary::before { content: "●"; }
    .linger-item summary:hover { color: var(--room-accent); }
    .linger-item p { margin: 0 0 1rem 1.4rem; color: color-mix(in oklab, var(--fg) 90%, var(--muted)); line-height: 1.68; }
    .murmur { font-style: italic; color: var(--muted); text-align: center; margin: .85rem 0 .25rem; font-size: .98rem; }
    .shift { display: grid; }
    .shift > span { grid-area: 1 / 1; transition: opacity 1.1s ease; }
    .shift-alt { opacity: 0; }
    article:has(#linger-0[open]) .shift-base, article:has(#linger-1[open]) .shift-base, article:has(#linger-2[open]) .shift-base { opacity: 0; }
    article:has(#linger-0[open]) [data-shift="0"], article:has(#linger-1[open]) [data-shift="1"], article:has(#linger-2[open]) [data-shift="2"] { opacity: 1; }
    @media (prefers-reduced-motion: reduce) { .shift > span { transition: none; } }
    html[data-type="larger"] { font-size: 118%; }
    html[data-type="larger"] body { line-height: 1.72; }
    html[data-move="still"] .prose > p:first-of-type::first-letter,
    html[data-move="still"] .prose > .beat-wrap:first-child > p:first-of-type::first-letter { font-size: inherit; float: none; padding: 0; color: inherit; line-height: inherit; }
    html[data-move="still"] .shift > span { transition: none; }
    html[data-move="still"] body { background: var(--bg); }
    .settle fieldset { border: 1px solid var(--line); border-radius: .55rem; padding: .8rem 1.05rem .55rem; margin: 0 0 1.1rem; background: var(--panel); }
    .settle legend { padding: 0 .45rem; font-style: italic; color: var(--fg); }
    .settle label { display: flex; align-items: flex-start; gap: .75rem; min-height: var(--touch); padding: .5rem 0; cursor: pointer; }
    .settle input[type="radio"] { width: 1.1rem; height: 1.1rem; accent-color: var(--room-accent); margin: .25rem 0 0; flex: none; }
    .settle .actions { display: flex; flex-wrap: wrap; gap: .65rem; align-items: center; }
    .settle button { font: inherit; cursor: pointer; }
    .settle .cta { border: 0; }
    .settle .cta-quiet { background: transparent; }
    .settled { border-left: 2px solid var(--room-accent); padding: .25rem .8rem; margin: 1rem 0 0; }
    .keeps { margin: 2rem 0 0; border-top: 1px dashed var(--line); padding-top: 1.1rem; }
    .keeps ul { margin: 0; padding-left: 1.1rem; columns: 2 12rem; column-gap: 1.75rem; }
    .keeps li { margin: .2rem 0; break-inside: avoid; }
    /* The building: the hour through each door, and what came after. */
    .band-line { font-style: italic; margin: .35rem 0 .7rem; color: color-mix(in oklab, var(--fg) 88%, var(--muted)); }
    .doors-now { list-style: none; margin: 0; padding: 0; }
    .doors-now li { border-top: 1px solid var(--line); padding: .65rem 0 .4rem; }
    .doors-now p { margin: 0; }
    .door-where, .through-band, .crossing-head { color: var(--muted); text-transform: uppercase; letter-spacing: .08em; font-size: .68rem; }
    .doors-now li[data-register="slow"] .door-lit { color: var(--slow); }
    .doors-now li[data-register="dirty"] .door-lit { color: var(--dirty); }
    .doors-now li[data-register="warm"] .door-lit { color: var(--warm); }
    .doors-now li[data-register="sharp"] .door-lit { color: var(--sharp); }
    .door-line { margin-top: .2rem; line-height: 1.6; }
    .door-line .read-link { white-space: nowrap; }
    .through { margin: .85rem 0 0; line-height: 1.6; font-size: .92rem; }
    .through-band { margin-right: .35rem; }
    .through-when { color: var(--muted); }
    .afterward { margin: 2rem 0 0; border-top: 1px solid var(--line); padding-top: 1.15rem; }
    .afterward-text { margin: .45rem 0 0; line-height: 1.72; font-size: 1.04rem; }
    .crossing { margin: 1.1rem 0 0; padding-left: .8rem; border-left: 2px solid var(--line); line-height: 1.6; }
    .crossing-head { display: block; margin-bottom: .15rem; }
    .afterward .note { margin-top: .9rem; font-size: .84rem; }
    /* Tactile transitions */
    .card-today, .registers li, .linger-item summary, .keeps li, .beat-note {
      transition: transform 140ms ease, border-color 200ms ease, background-color 200ms ease;
      -webkit-tap-highlight-color: transparent;
    }
    .card-today:active { transform: scale(.996); border-color: var(--room-accent); }
    .focus-toggle, .keep-jump, .end-btn {
      font: inherit; color: var(--muted); background: color-mix(in oklab, var(--panel) 65%, transparent); border: 1px solid var(--line); border-radius: 999px;
      padding: .15rem .82rem; min-height: 36px; cursor: pointer; font-size: .78rem; letter-spacing: .02em;
      transition: color 160ms ease, border-color 160ms ease, background-color 160ms ease;
    }
    .focus-toggle:hover, .keep-jump:hover, .end-btn:hover { color: var(--fg); border-color: var(--room-accent); background: color-mix(in oklab, var(--room-accent) 14%, transparent); }
    .focus-toggle[aria-pressed="true"] { background: color-mix(in oklab, var(--room-accent) 26%, var(--panel)); color: var(--fg); border-color: var(--room-accent); font-weight: 600; }
    .keep-jump { color: color-mix(in oklab, var(--fg) 88%, var(--muted)); border: 0; border-bottom: 1px dotted var(--line); border-radius: 0; background: transparent; padding: .15rem .15rem; text-align: left; font-size: .98rem; font-family: inherit; min-height: 36px; }
    .keep-jump:hover { border-bottom-color: var(--room-accent); color: var(--fg); background: transparent; }
    mark.prose-echo { background: color-mix(in oklab, var(--room-accent) 26%, transparent); color: var(--fg); padding: .04em .2em; border-radius: .2rem; border-bottom: 1px solid var(--room-accent); }

    /* Discoverable, scalable gradient word slots inside prose and tease cards */
    .word-slot {
      font: inherit;
      color: color-mix(in oklab, var(--fg) calc(74% - var(--slot-level, 50%) * 0.28), var(--room-accent));
      background: linear-gradient(180deg, transparent 62%, color-mix(in oklab, var(--room-accent) calc(8% + var(--slot-level, 50%) * 0.14), transparent) 100%);
      border: 0;
      border-bottom: 1.5px dotted color-mix(in oklab, var(--room-accent) calc(46% + var(--slot-level, 50%) * 0.44), transparent);
      border-radius: .16rem; padding: 0 .1em; margin: 0 -.03em; cursor: pointer; line-height: inherit;
      transition: color 180ms ease, background 180ms ease, border-color 180ms ease, box-shadow 180ms ease;
    }
    .word-slot:hover, .word-slot:focus-visible, .word-slot[data-pop-open="true"] {
      color: var(--fg);
      background: color-mix(in oklab, var(--room-accent) 20%, transparent);
      border-bottom-color: var(--room-accent); border-bottom-style: solid;
      box-shadow: 0 0 16px color-mix(in oklab, var(--room-accent) 26%, transparent);
    }
    .word-slot[data-turn="true"] { color: var(--room-accent); background: color-mix(in oklab, var(--room-accent) 26%, transparent); }

    /* Floating inline gradient tuner capsule for tapped sentence words */
    .slot-popover {
      position: fixed; z-index: 55;
      padding: .75rem .85rem .7rem;
      border-radius: .95rem;
      border: 1px solid var(--line-strong);
      background: color-mix(in oklab, var(--panel-2) 94%, var(--bg));
      -webkit-backdrop-filter: blur(16px); backdrop-filter: blur(16px);
      box-shadow: 0 18px 46px color-mix(in oklab, black 68%, transparent), 0 0 24px color-mix(in oklab, var(--room-accent) 18%, transparent);
    }
    .slot-popover[hidden] { display: none; }
    .slot-pop-head { display: flex; align-items: center; justify-content: space-between; gap: .5rem; margin-bottom: .5rem; }
    .slot-pop-axis { font-size: .7rem; font-weight: 700; text-transform: uppercase; letter-spacing: .11em; color: var(--room-accent); }
    .slot-pop-close { border: 0; background: transparent; color: var(--muted); font-size: 1.05rem; line-height: 1; padding: .15rem .35rem; cursor: pointer; border-radius: 999px; }
    .slot-pop-close:hover { color: var(--fg); background: color-mix(in oklab, var(--room-accent) 18%, transparent); }
    .slot-pop-pills { display: flex; flex-wrap: wrap; gap: .32rem; }
    .slot-pop-pill {
      font: .8rem/1.2 "Iowan Old Style", Georgia, serif;
      color: color-mix(in oklab, var(--fg) 84%, var(--muted));
      background: color-mix(in oklab, var(--bg) 62%, transparent);
      border: 1px solid var(--line); border-radius: 999px;
      padding: .3rem .65rem; cursor: pointer;
      transition: background-color 140ms ease, border-color 140ms ease, color 140ms ease;
    }
    .slot-pop-pill:hover { border-color: var(--room-accent); color: var(--fg); }
    .slot-pop-pill[aria-pressed="true"] {
      background: color-mix(in oklab, var(--room-accent) 28%, var(--panel));
      border-color: var(--room-accent); color: var(--fg); font-style: italic;
    }
    .slot-pop-scale { margin-top: .58rem; padding-top: .5rem; border-top: 1px solid var(--line); }
    .slot-pop-scale input[type="range"] { width: 100%; margin: 0; accent-color: var(--room-accent); cursor: pointer; min-height: 28px; }
    .slot-pop-poles { display: flex; justify-content: space-between; font-size: .68rem; color: var(--muted); letter-spacing: .03em; margin-top: .1rem; }

    /* Variable-timeout prose reveal & inline trailing beat cue */
    .timed-bar {
      display: grid; grid-template-columns: 1fr auto; gap: .35rem .75rem; align-items: center;
      margin: 0 0 1.1rem; padding: .55rem .85rem; border: 1px solid var(--line); border-radius: .8rem; background: color-mix(in oklab, var(--panel) 88%, transparent);
      font: .8rem/1.3 ui-sans-serif, system-ui, sans-serif; color: var(--muted);
    }
    .timed-bar[hidden] { display: none; }
    .timed-track { grid-column: 1 / -1; height: 2px; background: color-mix(in oklab, var(--line) 45%, transparent); overflow: hidden; border-radius: 999px; }
    .timed-fill { height: 100%; background: linear-gradient(90deg, color-mix(in oklab, var(--room-accent) 60%, var(--warm)), var(--room-accent)); transform-origin: left center; transform: scaleX(0); }
    .prose.is-timed .is-veiled { display: none; }
    .prose.is-timed .is-current-beat { animation: beatIn .42s ease; }
    @keyframes beatIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
    .beat-cue {
      display: flex; flex-wrap: wrap; align-items: center; gap: .38rem .42rem;
      margin: -.35rem 0 1.4rem; padding: .55rem .8rem;
      border-radius: 1rem; border: 1px solid color-mix(in oklab, var(--room-accent) 34%, transparent);
      background: color-mix(in oklab, var(--panel-2) 82%, transparent);
      color: var(--muted); font-size: .76rem;
    }
    .beat-cue-status { margin-right: auto; font-style: italic; font-family: "Iowan Old Style", Georgia, serif; font-size: .88rem; color: color-mix(in oklab, var(--fg) 76%, var(--room-accent)); padding-left: .2rem; }
    .cue-btn {
      font: 600 .74rem/1 ui-sans-serif, system-ui, sans-serif;
      color: var(--fg); background: color-mix(in oklab, var(--bg) 60%, transparent);
      border: 1px solid var(--line); border-radius: 999px; padding: .35rem .68rem; min-height: 30px; cursor: pointer;
    }
    .cue-btn:hover { border-color: var(--room-accent); background: color-mix(in oklab, var(--room-accent) 18%, transparent); }
    .cue-next { background: color-mix(in oklab, var(--room-accent) 22%, var(--panel)); border-color: color-mix(in oklab, var(--room-accent) 55%, transparent); }

    /* Chapbook-framed editorial & screenshotable prompt plates */
    .tease-grid { display: grid; gap: 1.05rem; margin: .75rem 0 0; }
    .tease-shot {
      margin: 1.75rem 0 0; padding: 1.35rem 1.35rem 1.25rem; border-radius: .55rem;
      border: 1px solid color-mix(in oklab, var(--room-accent) 26%, rgba(238, 225, 219, .08));
      background:
        radial-gradient(circle at 90% 10%, color-mix(in oklab, var(--room-accent) 9%, transparent), transparent 55%),
        var(--panel);
    }
    .shot-head { display: flex; flex-wrap: wrap; align-items: center; gap: .4rem .65rem; margin-bottom: .85rem; padding-bottom: .6rem; border-bottom: 1px solid var(--line); font: .8rem/1.3 ui-sans-serif, system-ui, sans-serif; color: var(--muted); }
    .shot-brand { margin-right: auto; letter-spacing: .02em; }
    .shot-tease { margin: 0 0 1rem; padding: 0 0 0 1rem; border-left: 1.5px solid var(--room-accent); font-size: 1.15rem; font-style: italic; line-height: 1.6; color: var(--fg); }
    .shot-notes { display: grid; grid-template-columns: max-content 1fr; gap: .4rem .9rem; margin: 0; padding-top: .75rem; border-top: 1px dashed var(--line); font: .86rem/1.5 ui-sans-serif, system-ui, sans-serif; }
    .shot-notes dt { color: var(--muted); text-transform: uppercase; letter-spacing: .09em; font-size: .68rem; padding-top: .22rem; }
    .shot-notes dd { margin: 0; color: color-mix(in oklab, var(--fg) 88%, var(--muted)); }
    .shot-foot { margin: .85rem 0 0; }
    html[data-shot="clean"] body > header,
    html[data-shot="clean"] body > footer,
    html[data-shot="clean"] main > :not([data-shot-focus]):not(:has([data-shot-focus])),
    html[data-shot="clean"] article > :not([data-shot-focus]):not(:has([data-shot-focus])),
    html[data-shot="clean"] .tease-grid > :not([data-shot-focus]) { opacity: .04; }
    html[data-shot="clean"] [data-shot-focus="true"] { position: relative; z-index: 30; border-color: color-mix(in oklab, var(--room-accent) 45%, transparent); box-shadow: 0 24px 64px color-mix(in oklab, black 78%, transparent); }

    .murmur { cursor: pointer; border-radius: .3rem; padding: .2rem .5rem; transition: opacity 180ms ease, color 180ms ease; }
    .murmur:hover, .murmur[data-turn="true"] { color: var(--fg); }
    .end-btn { border: 0; color: var(--muted); letter-spacing: .5em; padding-inline: .8rem; }
    .end-whisper { text-align: center; margin: .4rem 0 0; }
    .pi-wink { text-decoration-style: dotted; }
    .pace-drawer { margin: .85rem 0; padding: .8rem .95rem; border: 1px solid var(--line); border-radius: .5rem; background: var(--panel); }
    .pace-drawer[hidden] { display: none; }
    .pace-drawer label { display: flex; flex-wrap: wrap; align-items: center; gap: .4rem .8rem; font-size: .86rem; }
    .pace-drawer input[type="range"] { flex: 1 1 8rem; min-height: 44px; accent-color: var(--room-accent); }
    .colophon-row { display: flex; flex-wrap: wrap; align-items: center; gap: .35rem .75rem; margin-top: .35rem; }
    #footer-colophon { cursor: pointer; text-decoration: underline dotted var(--line); text-underline-offset: .25em; margin: 0; }
    .spw-door {
      font: 500 .78rem/1 ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--muted);
      background: transparent; border: 1px solid transparent; border-radius: .3rem;
      min-height: 36px; padding: 0 .45rem; cursor: pointer; margin-left: auto;
    }
    .spw-door:hover, .spw-door[aria-expanded="true"] { color: var(--room-accent); border-color: var(--line); }

    /* Hidden syntactically-highlighted Spw configuration panel */
    .spw-panel { margin: .95rem 0 0; padding: .95rem; border: 1px solid var(--line); border-radius: .55rem; background: color-mix(in oklab, var(--bg) 55%, var(--panel)); }
    .spw-panel[hidden] { display: none; }
    .spw-presets { display: flex; flex-wrap: wrap; gap: .35rem; margin: 0 0 .65rem; }
    .spw-editor { position: relative; border: 1px solid var(--line); border-radius: .45rem; background: color-mix(in oklab, var(--bg) 90%, black); overflow: hidden; }
    .spw-hl, .spw-input {
      margin: 0; padding: .75rem .85rem; width: 100%; min-height: 9.5rem;
      font: 400 .84rem/1.55 ui-monospace, SFMono-Regular, Menlo, monospace; tab-size: 2;
      white-space: pre-wrap; word-wrap: break-word; overflow: auto; border: 0;
    }
    .spw-hl { pointer-events: none; color: var(--fg); }
    .spw-input {
      position: absolute; inset: 0; resize: vertical; background: transparent; color: transparent; caret-color: var(--room-accent);
      outline: none;
    }
    .spw-tok.spw-op { color: var(--accent); font-weight: 700; }
    .spw-tok.spw-brace { color: var(--warm); }
    .spw-tok.spw-head { color: var(--fg); font-weight: 600; }
    .spw-tok.spw-key { color: var(--slow); }
    .spw-tok.spw-string { color: var(--sharp); }
    .spw-tok.spw-number { color: var(--dirty); }
    .spw-tok.spw-comment { color: var(--muted); font-style: italic; }
    .spw-tok.spw-error { color: #e46b7d; text-decoration: wavy underline; }
    .spw-bar { display: flex; flex-wrap: wrap; align-items: center; gap: .45rem .65rem; margin-top: .65rem; font: .82rem/1.4 ui-sans-serif, system-ui, sans-serif; color: var(--muted); }
    .spw-status { margin-right: auto; }
    .spw-status[data-valid="false"] { color: var(--dirty); }

    .pwa-note { margin: .5rem 0 0; }
    @media (pointer: coarse) { .focus-toggle, .keep-jump, .end-btn, .beat-note summary, .tune-drawer summary, .craft-drawer summary, .behind > summary, .dock-steer, .dock-exit, .spw-door, .dial-pill, .corridor-door { min-height: 44px; } }
    html[data-move="still"] *, html[data-move="still"] *::before, html[data-move="still"] *::after { transition: none !important; transform: none !important; animation: none !important; }
    @media (prefers-reduced-motion: reduce) {
      .card-today, .registers li, .linger-item summary, .keeps li, .text-scale-badge, .prose > p, .beat-wrap > p, .dial-pill, .tease-shot, .word-slot, body { transition: none; transform: none !important; animation: none !important; }
    }
    .next { margin: 2.25rem 0 0; }
    .next .card { margin-top: .5rem; }

    ul.pieces { list-style: none; padding: 0; margin: 0; display: grid; gap: .85rem; grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr)); }

    .also { display: grid; gap: .85rem 1.25rem; grid-template-columns: repeat(auto-fit, minmax(13.5rem, 1fr)); margin: .5rem 0 0; }
    .also .card { margin: 0; border-top: 1px solid var(--line); padding: .75rem 0 0; }
    .also h3 { font-size: 1.18rem; }
    .also a { display: inline-flex; align-items: center; min-height: 36px; }

    body > footer { padding: 1.25rem 0 calc(var(--touch) + 3.4rem); border-top: 1px solid var(--line); font-size: .82rem; }
    body > footer nav { display: flex; flex-wrap: wrap; gap: .1rem .35rem; margin: 0 -.5rem; }
    body > footer nav a { display: inline-flex; align-items: center; min-height: 36px; padding: 0 .5rem; }

    @media (max-width: 30rem) {
      .meta, .shot-notes { grid-template-columns: 1fr; gap: .05rem; }
      .meta dt, .shot-notes dt { margin-top: .45rem; font-size: .7rem; text-transform: uppercase; letter-spacing: .08em; }
    }
    @media (hover: hover) and (pointer: fine) {
      :root { --touch: 38px; }
    }
    .story-paths { margin-block: 1.85rem; padding: 1.15rem 1.2rem; border: 1px solid var(--line); border-radius: .95rem; background: color-mix(in oklab, var(--panel) 88%, transparent); }
    .story-paths[hidden] { display: none; }
    .path-choices { display: grid; gap: .55rem; margin-block: .9rem; }
    .path-choices details { border: 1px solid var(--line); border-radius: .65rem; padding: .7rem .85rem; background: color-mix(in oklab, var(--bg) 52%, transparent); }
    .path-choices summary { cursor: pointer; font-weight: 600; }
    .path-choices summary:focus-visible { outline: 2px solid currentColor; outline-offset: 3px; }
    .path-memory { margin-block-start: .9rem; }
    .path-memory label { display: flex; align-items: baseline; gap: .5rem; }

    /* The bedside dock: pace, steer, and leave always within thumb reach */
    html { scroll-padding-bottom: calc(var(--touch) + 2rem); }
    .dock { position: fixed; inset: auto 0 0; z-index: 40; display: flex; flex-direction: column; align-items: center; gap: .45rem; padding: 0 .6rem max(.6rem, env(safe-area-inset-bottom)); pointer-events: none; }
    body:not([data-page="story"]) .dock { align-items: flex-end; padding-inline: max(.85rem, calc((100% - var(--measure)) / 2)); }
    body:not([data-page="story"]) .dock-bar { width: auto; }
    .dock-bar, .steer { pointer-events: auto; width: min(var(--measure), 100%); border: 1px solid var(--line-strong); background: color-mix(in oklab, var(--panel) 88%, var(--bg)); -webkit-backdrop-filter: blur(18px); backdrop-filter: blur(18px); box-shadow: 0 14px 36px color-mix(in oklab, black 62%, transparent); }
    .dock-bar { position: relative; overflow: hidden; border-radius: 999px; display: flex; align-items: center; gap: .2rem; padding: .22rem .35rem; font: .8rem/1.3 ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif; }
    .dock-bar.is-held { border-color: var(--room-accent); box-shadow: 0 12px 32px color-mix(in oklab, black 62%, transparent), 0 0 22px color-mix(in oklab, var(--room-accent) 30%, transparent); }
    .dock-breath { position: absolute; inset: 0 0 auto; height: 2px; background: color-mix(in oklab, var(--line) 35%, transparent); pointer-events: none; }
    .dock-breath-fill { height: 100%; background: linear-gradient(90deg, color-mix(in oklab, var(--room-accent) 65%, var(--warm)), var(--room-accent)); transform-origin: left center; transform: scaleX(0); }
    .dock-pace-group { display: inline-flex; align-items: center; gap: .18rem; min-width: 0; }
    .dock-pace-group[hidden] { display: none; }
    .dock-btn { display: inline-flex; align-items: center; justify-content: center; min-height: 34px; padding: 0 .68rem; border: 1px solid transparent; border-radius: 999px; background: transparent; color: var(--fg); font: 600 .78rem/1 ui-sans-serif, system-ui, sans-serif; cursor: pointer; white-space: nowrap; transition: background-color 150ms ease, border-color 150ms ease, color 150ms ease; }
    .dock-btn[hidden] { display: none; }
    .dock-pace-play { background: color-mix(in oklab, var(--room-accent) 22%, var(--panel-2)); border-color: color-mix(in oklab, var(--room-accent) 46%, transparent); color: var(--fg); }
    .dock-pace-play:hover, .dock-pace-play[aria-pressed="true"] { background: color-mix(in oklab, var(--room-accent) 32%, var(--panel-2)); border-color: var(--room-accent); }
    .dock-step { min-width: 32px; padding: 0 .45rem; border-color: var(--line); color: var(--fg); font-size: .92rem; }
    .dock-hold, .dock-next { border-color: var(--line); color: var(--fg); padding: 0 .6rem; }
    .dock-hold[aria-pressed="true"] { border-color: var(--room-accent); background: color-mix(in oklab, var(--room-accent) 24%, transparent); }
    .dock-btn:hover { border-color: var(--room-accent); background: color-mix(in oklab, var(--room-accent) 16%, transparent); }
    .dock-pace-readout { font: 500 .72rem/1 ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--room-accent); padding: 0 .3rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .dock-pace-readout[hidden] { display: none; }
    .dock-steer, .dock-exit { display: inline-flex; align-items: center; gap: .4rem; min-height: 34px; padding: 0 .7rem; color: var(--muted); text-decoration: none; background: none; border: 0; font: inherit; letter-spacing: .02em; cursor: pointer; border-radius: 999px; white-space: nowrap; }
    .dock-steer[hidden] { display: none; }
    .dock-steer:hover, .dock-exit:hover, .dock-steer[aria-expanded="true"] { color: var(--fg); background: color-mix(in oklab, var(--room-accent) 14%, transparent); }
    .dock-exit { margin-left: auto; color: color-mix(in oklab, var(--fg) 78%, var(--muted)); }
    .steer { border-radius: 1.05rem; max-height: min(60vh, 28rem); overflow: auto; padding: .95rem 1.05rem .7rem; background: color-mix(in oklab, var(--panel-2) 95%, var(--bg)); }
    .steer[hidden] { display: none; }
    .steer .note { margin: 0 0 .5rem; font-size: .82rem; }
    .steer .tune-presets { margin: .35rem 0 .7rem; }
    .steer-foot { margin: .6rem 0 0; }
    @media (max-width: 30rem) {
      .dock-bar.is-pacing .dock-steer .tune-summary-state,
      .dock-bar.is-pacing .dock-pace-readout { display: none; }
    }
    html[data-veil] body { display: none; }
    html[data-veil] { background: #fff; }
    html[data-shot="clean"] .dock { display: none; }
    .story-paths details[data-fit-best="true"] { border-color: color-mix(in oklab, var(--room-accent) 60%, transparent); }
    .story-paths details[data-fit-best="true"] summary::after { content: " · leans your way"; font-weight: 400; font-size: .84em; color: var(--room-accent); }
    .behind { margin: 2rem 0 0; border-top: 1px solid var(--line); }
    .behind > summary { display: flex; align-items: center; gap: .6rem; min-height: var(--touch); cursor: pointer; list-style: none; font: 500 .84rem/1.4 ui-sans-serif, system-ui, sans-serif; color: var(--muted); letter-spacing: .02em; }
    .behind > summary::-webkit-details-marker { display: none; }
    .behind > summary::before { content: "◦"; color: var(--room-accent); }
    .behind[open] > summary::before { content: "●"; }
    .behind > summary:hover, .behind[open] > summary { color: var(--fg); }
    .behind > .room-notes { margin-top: .6rem; }

    /* Preference gradient tuner, somatic craft drawer, and fantasy lexicon */
    html[data-gradient-tuned="true"] body {
      background:
        radial-gradient(ellipse 68% 36% at 80% -6%, color-mix(in oklab, var(--room-accent) calc(12% + var(--dial-pressure, 0) * 5%), transparent), transparent 64%),
        radial-gradient(ellipse 58% 42% at 15% 18%, color-mix(in oklab, var(--warm) calc(7% + var(--dial-warmth, 0) * 6%), transparent), transparent 70%),
        var(--bg);
    }
    .tune-drawer, .craft-drawer {
      margin: 1rem 0 0; border: 1px solid var(--line); border-radius: .5rem; padding: .65rem .95rem;
      background: color-mix(in oklab, var(--panel) 88%, var(--bg));
    }
    .craft-drawer { margin-top: 2rem; }
    .tune-drawer summary, .craft-drawer summary {
      display: flex; flex-wrap: wrap; align-items: center; gap: .4rem .65rem; min-height: var(--touch);
      cursor: pointer; font: 500 .84rem/1.4 ui-sans-serif, system-ui, sans-serif; color: var(--fg); list-style: none;
    }
    .tune-drawer summary::-webkit-details-marker, .craft-drawer summary::-webkit-details-marker { display: none; }
    .tune-drawer summary::before, .craft-drawer summary::before { content: "◦"; color: var(--room-accent); font-size: .95em; }
    .tune-drawer[open] summary::before, .craft-drawer[open] summary::before { content: "●"; }
    .tune-summary-state { margin-left: auto; font: 500 .74rem/1 ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--room-accent); }
    .tune-presets { display: flex; flex-wrap: wrap; gap: .35rem; margin: .55rem 0 .85rem; }
    .tune-grid { display: grid; gap: .8rem 1.25rem; grid-template-columns: repeat(auto-fit, minmax(13.5rem, 1fr)); padding-bottom: .35rem; }
    .tune-axis { display: grid; gap: .18rem; }
    .tune-head { display: flex; justify-content: space-between; align-items: baseline; font: .82rem/1.3 ui-sans-serif, system-ui, sans-serif; }
    .tune-head label { color: var(--fg); font-weight: 500; }
    .tune-head output { font: 600 .74rem/1 ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--room-accent); }
    .tune-axis input[type="range"] { width: 100%; min-height: 36px; accent-color: var(--room-accent); cursor: pointer; }
    .tune-poles { display: flex; justify-content: space-between; font: .72rem/1.2 ui-sans-serif, system-ui, sans-serif; color: var(--muted); }
    .gradient-sig { margin: .35rem 0 .45rem; font: .74rem/1.4 ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: .04em; color: var(--muted); }
    .fit-note { margin: .45rem 0 .55rem; padding: .35rem .7rem; border-left: 2px solid var(--room-accent); font: .84rem/1.5 ui-sans-serif, system-ui, sans-serif; color: color-mix(in oklab, var(--fg) 90%, var(--room-accent)); }
    .fit-note[hidden] { display: none; }
    .card[data-fit-best="true"] { border-color: color-mix(in oklab, var(--room-accent) 55%, transparent); }
    .card-row[data-fit-best="true"] { border-top-color: var(--room-accent); }
    .room-fit-bar { display: flex; flex-wrap: wrap; align-items: center; gap: .45rem .75rem; margin-top: .55rem; }
    .room-fit-bar .fit-note { margin: 0; flex: 1 1 16rem; }
    .timed-actions { display: flex; flex-wrap: wrap; gap: .4rem; justify-self: end; }
    .gradient-bars { list-style: none; margin: .4rem 0 1.1rem; padding: 0; display: grid; gap: .42rem; }
    .gradient-bars li { display: grid; grid-template-columns: 4.8rem 1fr 5.5rem; align-items: center; gap: .65rem; font: .8rem/1.3 ui-sans-serif, system-ui, sans-serif; }
    .gbar-label { color: var(--muted); text-transform: uppercase; letter-spacing: .08em; font-size: .68rem; }
    .gbar-track { height: 3px; border-radius: 999px; background: color-mix(in oklab, var(--line) 80%, transparent); overflow: hidden; }
    .gbar-fill { display: block; height: 100%; background: var(--room-accent); border-radius: 999px; }
    .gbar-word { font: 500 .74rem/1 ui-monospace, SFMono-Regular, Menlo, monospace; color: var(--fg); text-align: right; }
    .craft-body { padding-top: .55rem; }
    .craft-body .kicker { margin-top: 1.05rem; }
    .craft-body .kicker:first-child { margin-top: .25rem; }
    .arc-list { margin: .4rem 0 1rem; padding-left: 1.25rem; font: .88rem/1.6 ui-sans-serif, system-ui, sans-serif; color: color-mix(in oklab, var(--fg) 88%, var(--muted)); }
    .arc-list li { margin: .45rem 0; }
    .arc-link { text-decoration: none; }
    .arc-link:hover .craft-phase { text-decoration: underline; }
    .lexicon-grid { display: grid; gap: 1rem; margin: .5rem 0 0; }
    .lexicon-card { border-top: 1px solid var(--line); padding: .9rem 0 .25rem; }
    .lexicon-card h3 { font-size: 1.22rem; margin-bottom: .3rem; }
    .station-row { display: flex; flex-wrap: wrap; gap: .35rem .55rem; margin: .45rem 0 .65rem; padding: 0; list-style: none; font: .78rem/1.2 ui-monospace, SFMono-Regular, Menlo, monospace; }
    .station-row li { padding: .22rem .5rem; border: 1px solid var(--line); border-radius: .3rem; color: var(--fg); background: var(--panel); }
    .lexicon-list { list-style: none; margin: .5rem 0 0; padding: 0; display: grid; gap: .65rem; }
    .lexicon-list li { padding-left: .8rem; border-left: 1.5px solid var(--line); }
    .lexicon-phrase { font-style: italic; color: var(--fg); }
    @media print {
      body > header, body > footer, .before, .next, .cta-row, .room-dial, .corridor, .beat-note, .timed-bar, .shot-btn, .tune-drawer, .dock { display: none; }
      body { background: #fff; color: #000; }
      h1, h2, h3, a { color: #000; }
    }
  </style>
</head>
<body data-page="${escapeHtml(crumb || (slug ? "story" : ""))}">
  <div class="reading-thread" aria-hidden="true"></div>
  <a class="skip" href="#main">Skip to content</a>
  <header>
    <div class="topbar">
      <a class="wordmark" href="/" aria-label="smut.today home"><b>smut</b>.today</a>
      <nav aria-label="Site">
        <a href="/"${current("home")}>Today</a>
        <a href="/lexicon/"${current("lexicon")}>Lexicon</a>
        <a href="/to-you/"${current("letter")}>The letter</a>
        <a href="/pitches/"${current("pitches")}>The shelf</a>
        <a href="/settle/"${current("settle")}>Settle in</a>
        <a class="leave" data-exit href="${escapeHtml(LEAVE_URL)}" rel="noreferrer">Leave</a>
      </nav>
    </div>
    ${corridorNav(slug, carried, clock)}
  </header>
  <main id="main">
    ${body}
  </main>
  <footer>
    <p>For adults. Everyone in these pieces is grown and says yes. No ads, no accounts, nothing watching you read. <a data-exit href="${escapeHtml(LEAVE_URL)}" rel="noreferrer">Leave</a> whenever you like; the door does not lock behind you.</p>
    <nav aria-label="Footer">
      <a href="/">Today</a>
      <a href="/lexicon/">Lexicon</a>
      <a href="/to-you/">The letter</a>
      <a href="/pitches/">The shelf</a>
      <a href="/settle/">Settle in</a>
      <a href="/today.json">today.json</a>
      <a href="https://wap.mom/">Wondering About Pi</a>
    </nav>
    <div class="colophon-row">
      <p class="note" id="footer-colophon">smut.today ${escapeHtml(VERSION)}. The periodical is next door.</p>
      <button type="button" class="spw-door" id="spw-door" aria-expanded="false" aria-controls="spw-panel" title="Room configuration">[ ~ ]</button>
    </div>
    <aside class="pace-drawer" id="pace-drawer" hidden>
      <label><span>Your reading pace</span><input type="range" min="150" max="320" step="10" value="220" aria-label="Reading pace in words per minute"><output>220 wpm</output></label>
      <p class="note">Recalculates reading time locally. Choosing Forget me in Settle in clears offline copies too.</p>
    </aside>
    <section class="spw-panel" id="spw-panel" hidden aria-label="Spw room configuration">
      <p class="kicker">Room dynamics · Spw</p>
      <div class="spw-presets">
        <button type="button" class="focus-toggle" data-spw-preset="couple">Couple in bed</button>
        <button type="button" class="focus-toggle" data-spw-preset="circle">Writing circle</button>
        <button type="button" class="focus-toggle" data-spw-preset="urgent">Urgent cadence</button>
        <button type="button" class="focus-toggle" data-spw-preset="protocol">Strict protocol</button>
        <button type="button" class="focus-toggle" data-spw-preset="craft">Craft &amp; tune</button>
      </div>
      <div class="spw-editor">
        <pre class="spw-hl" id="spw-hl" aria-hidden="true">${highlightSpw(DEFAULT_SPW_PRESETS.couple)}</pre>
        <textarea class="spw-input" id="spw-input" spellcheck="false" rows="7" aria-label="Spw room expression">${escapeHtml(DEFAULT_SPW_PRESETS.couple)}</textarea>
      </div>
      <div class="spw-bar">
        <span class="spw-status" id="spw-status">4 Spw frames · pause 2200ms</span>
        <button type="button" class="focus-toggle" id="spw-reset">Reset</button>
        <button type="button" class="focus-toggle" id="spw-hide">Hide</button>
      </div>
    </section>
  </footer>
  ${renderDock(slug)}
</body>
</html>`;
}

/* The building at the reader's hour: folded into a velvet drawer on the front
   page so the four rooms lead without repeating themselves five times. */
function renderHour(clock, mood = "") {
  const doors = STORIES.map((story) => {
    const world = ROOM_WORLD[story.slug];
    if (!world) return "";
    const reg = registerOf(story);
    const lit = isLit(world, clock.band);
    return `<li data-register="${escapeHtml(reg.name)}"${lit ? ' data-lit="true"' : ""}>
      <p class="door-where">${escapeHtml(world.where)}${lit ? ' · <span class="door-lit">lit now</span>' : ""}</p>
      <p class="door-line">${escapeHtml(world.atHour[clock.band])} <a class="read-link" href="${storyHref(story.slug, mood)}">${escapeHtml(story.title)} <span aria-hidden="true">→</span></a></p>
    </li>`;
  }).join("");
  return `<section aria-labelledby="hour-title">
  <details class="fold-section">
    <summary><span id="hour-title" class="fold-kicker">Through the doors · ${escapeHtml(clock.band)}</span> <span class="fold-preview">${escapeHtml(BAND_LINES[clock.band])}</span></summary>
    <div class="fold-body">
      <ul class="doors-now">${doors}</ul>
      <p class="note">The doors follow your hour and the afterwards your day. Read once, kept nowhere.</p>
    </div>
  </details>
</section>`;
}

/* Through this room's door at the reader's hour, and when it is lit. */
function renderThrough(story, clock) {
  const world = ROOM_WORLD[story.slug];
  if (!world) return "";
  const when = isLit(world, clock.band) ? "Its door is lit now." : `Its door is lit ${world.lit.map((band) => BAND_WHEN[band]).join(" and ")}.`;
  return `<p class="through"><span class="through-band">${escapeHtml(clock.band)}</span> ${escapeHtml(world.atHour[clock.band])} <span class="through-when">${escapeHtml(when)}</span></p>`;
}

/* After the scene: what happened once it was over (one of three, by the
   reader's day), and a neighbor glimpsed from this room, with the way to
   their door. The scene itself never changes. */
function renderAfter(story, clock, mood = "") {
  const world = ROOM_WORLD[story.slug];
  if (!world) return "";
  const after = pickOf(world.afterward, clock.date, `${story.slug}:afterward`);
  const crossing = pickOf(world.crossings, clock.date, `${story.slug}:crossing`);
  const neighbor = crossing && storyBySlug(crossing.to);
  return `<section class="afterward" aria-labelledby="afterward-title">
    <h2 id="afterward-title" class="kicker">Afterward</h2>
    <p class="afterward-text">${escapeHtml(after)}</p>
    ${neighbor ? `<p class="crossing"><span class="crossing-head">In passing</span> ${escapeHtml(crossing.line)} <a class="read-link" href="${storyHref(neighbor.slug, mood)}">${escapeHtml(neighbor.title)} <span aria-hidden="true">→</span></a></p>` : ""}
    <p class="note">Tomorrow, another afterward and someone else in passing. The scene stays as it is.</p>
  </section>`;
}

function renderIndex(clock, prefs, mood = "") {
  const activeMood = mood && Object.hasOwn(REGISTER, mood) ? mood : "";
  const featured = leadStory(clock, prefs, activeMood);
  const others = STORIES.filter((s) => s.slug !== featured.slug);
  const settled = isSettled(prefs)
    ? `<p class="settled note">The room remembers: ${escapeHtml(settleLine(prefs))}. <a href="/settle/">Change it</a>, or forget it there.</p>`
    : `<p class="note">Want a different default room or larger words? <a href="/settle/">Settle in</a> and this device remembers.</p>`;

  const dialPills = [
    `<a class="dial-pill" data-mood="all" href="/"${!activeMood ? ' aria-current="true"' : ""}>All</a>`,
    ...Object.values(REGISTER).map(
      (reg) => `<a class="dial-pill" data-mood="${escapeHtml(reg.name)}" href="/?mood=${escapeHtml(reg.name)}"${activeMood === reg.name ? ' aria-current="true"' : ""}>${escapeHtml(reg.name)}</a>`
    ),
  ].join("");

  const registers = Object.values(REGISTER)
    .map(
      (reg) => `<li>
    <span class="badge badge-${escapeHtml(reg.name)}">${escapeHtml(reg.name)}</span> <span class="note">${escapeHtml(reg.promise)}</span>
    <p>${escapeHtml(reg.pick)}</p>
    <a class="register-link" data-mood="${escapeHtml(reg.name)}" href="/?mood=${escapeHtml(reg.name)}">${escapeHtml(reg.audience)} →</a>
  </li>`
    )
    .join("");

  const list = others
    .map((s) => `<li>${renderStoryCard(s, { mood: activeMood })}</li>`)
    .join("");

  const editorialTeases = STORIES.map((s) => renderEditorialShot(s, { showLink: true, mood: activeMood })).join("");

  return layout({
    prefs,
    mood: activeMood,
    clock,
    crumb: "home",
    title: "smut.today — four rooms down one corridor",
    description: "Explicit fiction for adults who shut the door on purpose. Four rooms: slow, dirty, warm, and sharp.",
    canonical: "https://smut.today/",
    body: `<section class="home-hero" aria-labelledby="site-title">
  <div class="hero-top">
    <h1 id="site-title">Read with the door shut.</h1>
    <p class="age">18+ · explicit fiction · <a data-exit href="${escapeHtml(LEAVE_URL)}" rel="noreferrer">leave anytime</a></p>
  </div>
  <p class="lede lede-heat">Four stories. Pick a mood.</p>
  <nav class="room-dial" id="room-dial" aria-label="Choose the featured story by mood">${dialPills}</nav>
</section>
${RETURN_PATH}
<section class="home-lead" aria-labelledby="today-title">
  <h2 id="today-title" class="kicker">${activeMood ? `${escapeHtml(activeMood)} · ${escapeHtml(REGISTER[activeMood].audience)}` : `Today · ${escapeHtml(clock.date)}`}</h2>
  ${renderStoryCard(featured, { today: true, mood: activeMood })}
  <p class="murmur">${escapeHtml(murmur(clock))}</p>
</section>
<section class="home-shelf" aria-labelledby="pieces-title">
  <h2 id="pieces-title" class="kicker">The other three rooms</h2>
  <ul class="pieces">${list}</ul>
</section>
${renderGradientTuner()}
${renderHour(clock, activeMood)}
<section aria-labelledby="teases-title">
  <details class="fold-section">
    <summary><span id="teases-title" class="fold-kicker">Across the pillow</span> <span class="fold-preview">Four lines to read aloud — tap glowing phrases to turn them</span></summary>
    <div class="fold-body">
      <div class="tease-grid">${editorialTeases}</div>
    </div>
  </details>
</section>
<section aria-labelledby="registers-title">
  <h2 id="registers-title" class="kicker">Four ways in</h2>
  <ul class="registers">${registers}</ul>
  ${settled}
</section>
<section aria-labelledby="also-title">
  <h2 id="also-title" class="kicker">Down the hall</h2>
  <div class="also">
    <article class="card">
      <h3><a href="/lexicon/">A lexicon for fantasy</a></h3>
      <p class="note">Six gradients, thirty stations, and the phrases these rooms keep.</p>
    </article>
    <article class="card">
      <h3><a href="/to-you/">${escapeHtml(LETTER.title)}</a></h3>
      <p class="note">A letter to the person who sits for the drawings. Not smut. Not not.</p>
    </article>
    <article class="card">
      <h3><a href="/pitches/">Three book pitches</a></h3>
      <p class="note">Premises for the periodical next door, <a href="https://wap.mom/">Wondering About Pi</a>.</p>
    </article>
  </div>
</section>`,
  });
}

function renderLetter(prefs, clock = null) {
  return layout({
    prefs,
    clock,
    crumb: "letter",
    mood: Object.hasOwn(REGISTER, prefs.pace) ? prefs.pace : "",
    title: `${LETTER.title} — smut.today`,
    description: LETTER.kicker,
    canonical: "https://smut.today/to-you/",
    body: `<article>
  <header class="piece-head">
    <p class="kicker">A letter · ${escapeHtml(LETTER.kicker)}</p>
    <h1>${escapeHtml(LETTER.title)}</h1>
    <div class="scene-stage">
      <button type="button" class="focus-toggle" id="focus-toggle" aria-pressed="false" hidden>One breath</button>
      <span class="breath-count" id="breath-count" hidden></span>
      <button type="button" class="focus-toggle" id="scale-step" hidden>Text 100%</button>
    </div>
  </header>
  <div class="prose">${renderParagraphs(LETTER.body)}</div>
  <p class="end" aria-hidden="true">· · ·</p>
</article>
<nav class="next" aria-label="Where next">
  <p class="cta-row"><a class="cta cta-quiet" href="/">Back to today’s piece</a></p>
</nav>`,
  });
}

function renderPitches(prefs, clock = null) {
  const cards = PITCHES.map(
    (p) => `<article class="card">
  <h2>${escapeHtml(p.title)}</h2>
  <p>${escapeHtml(p.hook)}</p>
  <p class="note">${escapeHtml(p.why)}</p>
</article>`
  ).join("");
  return layout({
    prefs,
    clock,
    crumb: "pitches",
    mood: Object.hasOwn(REGISTER, prefs.pace) ? prefs.pace : "",
    title: "The shelf — smut.today",
    description: "Three book premises for a shelf that already knows how to caption.",
    canonical: "https://smut.today/pitches/",
    body: `<header class="piece-head">
  <p class="kicker">For the shelf</p>
  <h1>Three books that would be good to be seen holding.</h1>
  <p class="lede">Premises, not manuscripts. Each one fits in a caption and survives being held up to a lens. None of them explain the domain next door: <a href="https://wap.mom/">wap.mom</a> is the periodical, and this side of the wall is the heat.</p>
</header>
${cards}
<nav class="next" aria-label="Where next">
  <p class="cta-row"><a class="cta cta-quiet" href="/">Back to today’s piece</a></p>
</nav>`,
  });
}

function renderLexicon(prefs, clock = null) {
  const gradientCards = GRADIENTS.map((g) => {
    const stations = g.stations.map((word) => `<li>${escapeHtml(word)}</li>`).join("");
    const rooms = [...STORIES]
      .sort((a, b) => (a.gradient?.[g.key] ?? 50) - (b.gradient?.[g.key] ?? 50))
      .map((s) => `<a href="/${escapeHtml(s.slug)}/">${escapeHtml(s.title)}</a> <span class="note">(${escapeHtml(stationWord(g.key, s.gradient?.[g.key] ?? 50))})</span>`)
      .join(" · ");
    return `<article class="lexicon-card">
      <p class="kicker">${escapeHtml(g.low)} ↔ ${escapeHtml(g.high)}</p>
      <h3>${escapeHtml(g.name)}</h3>
      <ul class="station-row" aria-label="${escapeHtml(g.name)} stations">${stations}</ul>
      <p>${escapeHtml(g.authorNote)}</p>
      <p class="note"><strong>Critique test:</strong> ${escapeHtml(g.criticAsk)}</p>
      <p class="note">Across the corridor: ${rooms}</p>
    </article>`;
  }).join("");

  const phaseRows = PHASES.map(
    (p, idx) => `<li><span class="craft-phase">${idx + 1}. ${escapeHtml(p.label)}</span> ${escapeHtml(p.role)}</li>`
  ).join("");

  const familyCards = LEXICON_FAMILIES.map((fam) => {
    const items = fam.entries
      .map((entry) => {
        const story = storyBySlug(entry.room);
        return `<li><span class="lexicon-phrase">“${escapeHtml(entry.phrase)}”</span> — ${escapeHtml(entry.note)}${story ? ` <a class="read-link" href="/${escapeHtml(story.slug)}/">${escapeHtml(story.title)} →</a>` : ""}</li>`;
      })
      .join("");
    return `<article class="lexicon-card">
      <h3>${escapeHtml(fam.title)}</h3>
      <p class="note">${escapeHtml(fam.gloss)}</p>
      <ul class="lexicon-list">${items}</ul>
    </article>`;
  }).join("");

  const critiqueRows = CRITIQUE_QUESTIONS.map(
    (q) => `<article class="lexicon-card">
      <h3>${escapeHtml(q.title)}</h3>
      <p>${escapeHtml(q.ask)}</p>
    </article>`
  ).join("");

  return layout({
    prefs,
    clock,
    crumb: "lexicon",
    mood: Object.hasOwn(REGISTER, prefs.pace) ? prefs.pace : "",
    title: "Lexicon — smut.today",
    description: "A working vocabulary for adult fantasy: six preference gradients, seven somatic phases, kept phrases, and workshop critique questions.",
    canonical: "https://smut.today/lexicon/",
    body: `<header class="piece-head">
  <p class="kicker">Language for fantasy</p>
  <h1>Words for what actually happens in the room.</h1>
  <p class="lede">Most adult writing gets trapped between clinical nouns and flattened tags. This is a working vocabulary—six continuums, seven somatic phases, and the phrases four rooms earned—for authors drafting heat, readers critiquing craft, and anyone learning to name what their own body answers to.</p>
</header>
<section aria-labelledby="lex-gradients">
  <h2 id="lex-gradients" class="kicker">Six preference gradients · thirty stations</h2>
  <div class="lexicon-grid">${gradientCards}</div>
</section>
<section aria-labelledby="lex-phases">
  <h2 id="lex-phases" class="kicker">Seven phases of a somatic arc</h2>
  <p class="note">Every scene on smut.today moves through these seven beats. Turn on Craft inside any room to read the mechanics in the margin, or turn on Timed unfold to feel how the page slows at the hinge and holds at the brink.</p>
  <ol class="arc-list">${phaseRows}</ol>
</section>
<section aria-labelledby="lex-keeps">
  <h2 id="lex-keeps" class="kicker">Phrases the rooms keep</h2>
  <div class="lexicon-grid">${familyCards}</div>
</section>
<section aria-labelledby="lex-critique">
  <h2 id="lex-critique" class="kicker">Five questions for the workshop table</h2>
  <div class="lexicon-grid">${critiqueRows}</div>
</section>
<nav class="next" aria-label="Where next">
  <p class="cta-row"><a class="cta cta-quiet" href="/">Back to today’s piece</a></p>
</nav>`,
  });
}

function renderStory(story, prefs, mood = "", clock) {
  const other = otherStory(story);
  const reg = registerOf(story);
  const asked = mood && Object.hasOwn(REGISTER, mood) ? mood : "";
  const tint = asked || reg.name;
  const place = STORIES.findIndex((item) => item.slug === story.slug) + 1;
  const cadence = story.cadence || { baseMs: 2200, jitterMs: 650 };
  return layout({
    prefs,
    mood: tint,
    carry: asked,
    clock,
    slug: story.slug,
    title: `${story.title} — smut.today`,
    description: `${story.summary} ${reg.name[0].toUpperCase()}${reg.name.slice(1)}, ${readLength(story)}.`,
    canonical: `https://smut.today/${story.slug}/`,
    body: `<article data-story-slug="${escapeHtml(story.slug)}"${story.gradient ? ` data-gradient="${escapeHtml(JSON.stringify(story.gradient))}"` : ""}>
  <header class="piece-head story-head">
    <p class="kicker"><span class="badge badge-${escapeHtml(reg.name)}">${escapeHtml(reg.name)}</span> · ${escapeHtml(reg.promise)} · <span data-words="${wordCount(story)}">${escapeHtml(readLength(story))}</span></p>
    <h1>${escapeHtml(story.title)}</h1>
    ${renderShift(story)}
    <div class="story-whisper-bar">
      <p class="story-pairing">${escapeHtml(story.pairing)}</p>
      <div class="story-quick-actions">
        <button type="button" class="stage-pill" id="timed-toggle" aria-pressed="false" data-base-ms="${escapeHtml(cadence.baseMs)}" data-jitter-ms="${escapeHtml(cadence.jitterMs)}" hidden>Pace this scene</button>
      </div>
    </div>
    <div class="room-fit-bar">
      <p class="fit-note room-fit" id="room-fit" hidden></p>
      <button type="button" class="focus-toggle" id="align-slots-btn" aria-pressed="false" hidden>Use my words</button>
    </div>
    <details class="stage-veil">
      <summary>Room note &amp; reading modes</summary>
      <aside class="before" aria-label="Who is here, before the scene">
        ${renderMeta(story, { brief: true, people: true, room: false })}
        ${renderThrough(story, clock)}
        <p class="note">Everyone here is grown and says yes. Tap any glowing phrase in a sentence to scale its gradient and steer the pace.</p>
        <div class="scene-stage" role="group" aria-label="Reading controls">
          <a class="stage-link" href="#text">Go straight in</a>
          <button type="button" class="focus-toggle" id="focus-toggle" aria-pressed="false" hidden>One breath</button>
          <span class="breath-count" id="breath-count" hidden></span>
          <button type="button" class="focus-toggle" id="voices-toggle" aria-pressed="false" hidden>Voices</button>
          <button type="button" class="focus-toggle" id="craft-toggle" aria-pressed="false" hidden>Craft</button>
          <button type="button" class="focus-toggle" id="scale-step" hidden>Text 100%</button>
        </div>
      </aside>
    </details>
  </header>
  <div class="timed-bar" id="timed-bar" hidden>
    <span id="timed-label">Pacing...</span>
    <div class="timed-actions">
      <button type="button" class="focus-toggle" id="timed-hold" aria-pressed="false">Hold here</button>
      <button type="button" class="focus-toggle" id="timed-skip">Take it now</button>
    </div>
    <div class="timed-track"><div class="timed-fill" id="timed-fill"></div></div>
  </div>
  <p class="slot-hint note">Tap any glowing phrase to tune its intensity &amp; pace.</p>
  <div class="prose" id="text">${renderParagraphs(story.body, todaysWords(story, clock.date))}</div>
  <p class="end" aria-hidden="true">· · ·</p>
  ${renderAfter(story, clock, asked)}
  ${renderStoryPaths(story.slug, STORIES)}
  ${renderLinger(story)}
  <details class="behind" id="behind">
    <summary>Behind the scene</summary>
    <aside class="before room-notes" aria-labelledby="room-notes-title">
      <h2 id="room-notes-title" class="kicker">The room around it</h2>
      ${renderMeta(story, { brief: true, where: true, people: false, room: true })}
      <p class="note">Door ${place} of ${STORIES.length}${other ? `. Next door: <a href="${storyHref(other.slug, asked)}">${escapeHtml(other.title)}</a>, ${escapeHtml(registerOf(other).name)}.` : ""}</p>
    </aside>
    ${renderCraftDrawer(story, asked)}
    ${renderKeeps(story)}
  </details>
  ${renderEditorialShot(story)}
</article>`,
  });
}

const SETTLE_ASK = Object.freeze({
  pace: "Which room leads for you?",
  type: "How big should the words be?",
  move: "How much should the page move?",
});
const SETTLE_HINT = Object.freeze({
  pace: {
    day: "let today's calendar pick; all four are one tap away",
    slow: "make me wait — hands stay still until you ask",
    dirty: "now — direct dialogue and heat first",
    warm: "stay inside — laughter and domestic closeness first",
    sharp: "keep score — negotiated authority and precision first",
  },
  type: { set: "", larger: "a size up, everywhere" },
  move: { breathe: "the drop cap, the line that turns, the timed pulse", still: "no fades, no waits, just the static page" },
});

function renderSettle(prefs, clock = null) {
  const groups = Object.keys(SETTLE)
    .map((key) => {
      const options = Object.entries(SETTLE[key])
        .map(([value, label]) => {
          const hint = SETTLE_HINT[key][value];
          return `<label><input type="radio" name="${key}" value="${value}"${prefs[key] === value ? " checked" : ""}> <span>${escapeHtml(label)}${hint ? ` <span class="note">· ${escapeHtml(hint)}</span>` : ""}</span></label>`;
        })
        .join("");
      return `<fieldset><legend>${escapeHtml(SETTLE_ASK[key])}</legend>${options}</fieldset>`;
    })
    .join("");
  const remembered = isSettled(prefs)
    ? `<p class="settled note">Kept on this device: ${escapeHtml(settleLine(prefs))}.</p>`
    : "";
  return layout({
    prefs,
    clock,
    crumb: "settle",
    mood: Object.hasOwn(REGISTER, prefs.pace) ? prefs.pace : "",
    title: "Settle in — smut.today",
    description: "Tell the room how you like it: which register leads, how big the words are, whether the page moves. Kept on this device until you say forget.",
    canonical: "https://smut.today/settle/",
    body: `<header class="piece-head">
  <p class="kicker">Settle in</p>
  <h1>Tell the room how you like it.</h1>
  <p class="lede">It remembers on this device only, in one small cookie, and only because you asked. Come back and the room is already the way you left it. Say forget and the cookie, gradient dial, weekly paths, and offline copies are all gone.</p>
  ${remembered}
</header>
<form class="settle" method="post" action="/settle/">
  ${groups}
  <p class="actions">
    <button class="cta" type="submit" name="keep" value="1">Keep this</button>
    <button class="cta cta-quiet" type="submit" name="forget" value="1">Forget me</button>
  </p>
  <p class="keep"><button type="button" class="cta cta-quiet" id="keep-app" hidden>Keep smut.today offline on this device</button></p>
  <p class="note pwa-note" id="pwa-status" aria-live="polite" hidden></p>
</form>`,
  });
}

function settleFromForm(form) {
  const prefs = { ...SETTLE_DEFAULT };
  for (const key of Object.keys(SETTLE)) {
    const value = String(form.get(key) || "");
    if (SETTLE[key][value]) prefs[key] = value;
  }
  return prefs;
}

function jsonToday(clock) {
  const featured = featuredStory(clock);
  return {
    site: "smut.today",
    date: clock.date,
    band: clock.band,
    bands: BANDS.map((band) => band.name),
    featured: featured.slug,
    lit: STORIES.filter((s) => isLit(ROOM_WORLD[s.slug], clock.band)).map((s) => s.slug),
    registers: Object.keys(REGISTER),
    murmur: murmur(clock),
    corridor: BAND_LINES[clock.band],
    stories: STORIES.map((s) => ({
      slug: s.slug,
      title: s.title,
      summary: s.summary,
      register: s.register,
      audience: s.audience,
      since: s.since,
      minutes: readMinutes(s),
      pairing: s.pairing,
      tags: s.tags,
      cadence: s.cadence,
      gradient: s.gradient,
      critique: s.critique,
      arc: (s.body || []).map((item, idx) =>
        typeof item === "string" ? { beat: idx + 1 } : { beat: idx + 1, phase: item.phase, sense: item.sense }
      ),
      linger: (s.linger || []).map((l) => l.ask),
      edition: s.edition,
      where: ROOM_WORLD[s.slug]?.where,
      throughTheDoor: ROOM_WORLD[s.slug]?.atHour[clock.band],
      afterward: pickOf(ROOM_WORLD[s.slug]?.afterward, clock.date, `${s.slug}:afterward`),
      words: todaysWords(s, clock.date),
    })),
    gradients: GRADIENTS.map(({ key, name, low, high, stations }) => ({ key, name, low, high, stations })),
    phases: PHASES.map(({ key, label, paceFactor }) => ({ key, label, paceFactor })),
    language: LEXICON,
  };
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    /* The reader's own day and hour, from the time zone the request comes
       from; read for this response and kept nowhere. */
    const clock = readerClock(Date.now(), request.cf?.timezone);
    /* Pages and today.json follow the reader's hour, so only their own
       browser keeps a copy, and not past five minutes. */
    const cache = "private, max-age=300";

    if (url.hostname.startsWith("www.")) {
      return Response.redirect(`https://smut.today${url.pathname}${url.search}`, 302);
    }

    if (url.pathname === "/favicon.svg") {
      return new Response(FAVICON, {
        headers: {
          ...BASE_SECURITY,
          "Content-Type": "image/svg+xml; charset=UTF-8",
          "Cache-Control": "public, max-age=86400",
        },
      });
    }

    if (url.pathname === "/manifest.webmanifest") {
      return new Response(`${JSON.stringify(MANIFEST, null, 2)}\n`, {
        headers: {
          ...BASE_SECURITY,
          "Content-Type": "application/manifest+json; charset=UTF-8",
          "Cache-Control": cache,
        },
      });
    }

    if (url.pathname === "/text-scale-head.js") {
      return new Response(CARRIED_TEXT_SCALE_HEAD, {
        headers: {
          ...BASE_SECURITY,
          "Content-Type": "text/javascript; charset=UTF-8",
          "Cache-Control": "public, max-age=3600",
        },
      });
    }

    if (url.pathname === "/text-scale.js") {
      return new Response(CARRIED_TEXT_SCALE, {
        headers: {
          ...BASE_SECURITY,
          "Content-Type": "text/javascript; charset=UTF-8",
          "Cache-Control": "public, max-age=3600",
        },
      });
    }

    if (url.pathname === "/text-scale.css") {
      return new Response(CARRIED_TEXT_SCALE_CSS, {
        headers: {
          ...BASE_SECURITY,
          "Content-Type": "text/css; charset=UTF-8",
          "Cache-Control": "public, max-age=3600",
        },
      });
    }

    if (PINCH_PATH && url.pathname === PINCH_PATH) {
      return new Response(CARRIED_PINCH, {
        headers: {
          ...BASE_SECURITY,
          "Content-Type": "text/javascript; charset=UTF-8",
          "Cache-Control": "public, max-age=3600",
        },
      });
    }

    if (url.pathname === "/story-paths.js") {
      return new Response(storyPathsClient(STORIES), {
        headers: { ...BASE_SECURITY, "Content-Type": "text/javascript; charset=UTF-8", "Cache-Control": "public, max-age=3600" },
      });
    }

    if (url.pathname === "/app.js") {
      return new Response(APP_JS, {
        headers: {
          ...BASE_SECURITY,
          "Content-Type": "text/javascript; charset=UTF-8",
          "Cache-Control": "public, max-age=3600",
        },
      });
    }

    if (url.pathname === "/sw.js") {
      return new Response(SW_JS, {
        headers: {
          ...BASE_SECURITY,
          "Content-Type": "text/javascript; charset=UTF-8",
          "Cache-Control": "no-cache",
        },
      });
    }

    if (url.pathname === "/robots.txt") {
      return new Response("User-agent: *\nDisallow: /\n", {
        headers: {
          ...BASE_SECURITY,
          "Content-Type": "text/plain; charset=UTF-8",
          "Cache-Control": cache,
        },
      });
    }

    if (url.pathname === "/today.json") {
      return new Response(JSON.stringify({ version: VERSION, ...jsonToday(clock) }, null, 2), {
        headers: {
          ...BASE_SECURITY,
          "Content-Type": "application/json; charset=UTF-8",
          "Cache-Control": cache,
          "X-Robots-Tag": "noindex",
        },
      });
    }

    const prefs = readSettle(request);
    const htmlHeaders = {
      ...BASE_SECURITY,
      "Content-Type": "text/html; charset=UTF-8",
      "Cache-Control": cache,
      Vary: "Cookie",
      "X-Robots-Tag": "noindex, nofollow",
    };

    if (url.pathname === "/settle" || url.pathname === "/settle/") {
      if (request.method === "POST") {
        const form = await request.formData();
        const forget = form.has("forget");
        return new Response(null, {
          status: 303,
          headers: {
            ...BASE_SECURITY,
            Location: "/",
            "Cache-Control": "no-store",
            "Set-Cookie": forget ? SETTLE_CLEAR : settleCookie(settleFromForm(form)),
          },
        });
      }
      return new Response(renderSettle(prefs, clock), { headers: { ...htmlHeaders, "Cache-Control": "no-store" } });
    }

    if (url.pathname === "/" || url.pathname === "") {
      const mood = url.searchParams.get("mood") || "";
      return new Response(renderIndex(clock, prefs, mood), { headers: htmlHeaders });
    }

    if (url.pathname === "/lexicon" || url.pathname === "/lexicon/") {
      return new Response(renderLexicon(prefs, clock), { headers: htmlHeaders });
    }

    if (url.pathname === "/to-you" || url.pathname === "/to-you/") {
      return new Response(renderLetter(prefs, clock), { headers: htmlHeaders });
    }

    if (url.pathname === "/pitches" || url.pathname === "/pitches/") {
      return new Response(renderPitches(prefs, clock), { headers: htmlHeaders });
    }

    const slug = url.pathname.replace(/^\/+|\/+$/g, "");
    const story = storyBySlug(slug);
    if (story) {
      return new Response(renderStory(story, prefs, url.searchParams.get("mood") || "", clock), { headers: htmlHeaders });
    }

    return new Response("No door here. The way in is https://smut.today/\n", {
      status: 404,
      headers: {
        ...BASE_SECURITY,
        "Content-Type": "text/plain; charset=UTF-8",
        "Cache-Control": "no-store",
      },
    });
  },
};
