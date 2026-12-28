// mutex.buzz's pages: which hold is open, which hour of it, and how long it
// has left are worked out here, in the reader's browser, from the lock
// (lock.js, carried from src/ by carry.mjs). Written by hand. With scripts off
// the pages list the month's three holds and draw the mutex at rest.
import { DIAL, FOLIO_SYNERGIES, MIDJOURNEY_ASPECTS, MIDJOURNEY_LENSES, MIDJOURNEY_OPTICS, clockLine, countdown, dayOf, dialOf, folioSynergyOf, holderFor, isoWeek, lastDay, midjourneyPacket, monthDay, nowLine, registerOf, seedLine, seedOf, seenAt, sinceWords, turnLine, turnOf } from "/lock.js";
import { patternPhrase, patternSvg, patterns, readPattern } from "/folio-pattern.js";
import { hasSetRing, mountSetRing, openSetRing, slug as pathWord, spw64 } from "/set-ring.js";
import { attachPinch } from "/pinch.js";
import { mountTextScale } from "/text-scale.js";

/** Go to a page once the pinch's cue has been seen. */
const goTo = (href) => setTimeout(() => window.location.assign(href), 260);

const $ = (id) => document.getElementById(id);
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const holder = holderFor(new Date());
const since = Date.parse(holder.since);
const until = Date.parse(holder.releasesAt);

/** A place on the ring, by its angle from the top, clockwise. */
const onRing = (angle) => {
  const a = ((angle - 90) * Math.PI) / 180;
  return [DIAL.size / 2 + DIAL.r * Math.cos(a), DIAL.size / 2 + DIAL.r * Math.sin(a)];
};

/** Set the bee down on the ring at an angle, facing the way the month runs. */
const perch = (bee, angle) => {
  const [x, y] = onRing(angle);
  bee.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angle.toFixed(1)}) scale(1.5)`);
};

/** A line of Spw beneath lock.spw, painted as the file is. */
function writeLine(el, text) {
  el.replaceChildren();
  for (const m of text.matchAll(/(#[>:!]?[A-Za-z0-9_-]+)|([A-Za-z0-9_-]+)(?=@)|([*@~?!^%=&$])|(\[[^\]]*\])|(\{[^}]*\})|(\([^)]*\))|("[^"]*")|([^\s#@~?!^%=&$*\[{("]+|\s+|[^\S\r\n]*.)/g)) {
    const span = document.createElement("span");
    span.className = m[1] ? "m" : m[2] ? "m-at" : m[3] ? "m" : m[4] ? "b-mode" : m[5] ? "b-body" : m[6] ? "b-scene" : m[7] ? "s" : "w";
    span.textContent = m[0];
    el.append(span);
  }
  el.hidden = false;
}

if ($("holder-title")) $("holder-title").textContent = holder.title;

/**
 * The reader's last look, kept in this browser and nowhere else, so a return
 * says what changed since (sinceWords). The look is taken on arrival: a
 * refresh measures from the visit before it. visit-head.js reads the same key
 * before first paint to lay the page out for a return.
 */
const SEEN_KEY = "mutex.buzz:seen";
let lastLook = null;
if ($("since")) {
  try {
    lastLook = JSON.parse(localStorage.getItem(SEEN_KEY) || "null");
    localStorage.setItem(SEEN_KEY, JSON.stringify(seenAt(new Date())));
  } catch {
    lastLook = null;
  }
}

const dial = $("dial");
if (dial) {
  const d = dialOf(new Date());
  for (const path of dial.querySelectorAll(".hold")) {
    const hold = d.holds.find((h) => h.cycle === path.dataset.cycle);
    path.setAttribute("d", hold.path);
    path.classList.toggle("current", hold.cycle === d.current);
  }
  for (const text of dial.querySelectorAll(".labels text")) {
    const hold = d.holds.find((h) => h.cycle === text.dataset.cycle);
    text.setAttribute("x", hold.label.x);
    text.setAttribute("y", hold.label.y);
    text.classList.toggle("current", hold.cycle === d.current);
  }
  $("rest").setAttribute("d", d.rest);
  $("holder-image").setAttribute("href", holder.image);
  $("window-word").classList.add("gone");
  $("dial-desc").textContent = `${holder.title} holds the lock for cycle ${holder.cycle}, ${monthDay(holder.since)} through ${lastDay(holder)}.`;
  for (const item of document.querySelectorAll(".holds li")) {
    if (item.dataset.cycle === holder.cycle) item.setAttribute("aria-current", "true");
    else item.removeAttribute("aria-current");
  }
  // The bee flies from where this hold began to now, then rests there.
  const bee = $("bee");
  const from = d.holds.find((h) => h.cycle === d.current).from;
  const to = d.needle.angle;
  if (reduce) perch(bee, to);
  else {
    const start = performance.now();
    const fly = (t) => {
      const k = Math.min(1, (t - start) / 1400);
      perch(bee, from + (to - from) * (1 - (1 - k) ** 3));
      if (k < 1) requestAnimationFrame(fly);
    };
    perch(bee, from);
    requestAnimationFrame(fly);
  }
  // Each line of the rule lights the part of the lock it governs. Tap or press Enter to pin.
  const lines = [...document.querySelectorAll("#lock-spw .line")];
  let pinned = null;
  const light = (part) => { document.body.dataset.part = part ?? ""; };
  const syncPin = () => {
    for (const line of lines) line.setAttribute("aria-pressed", String(Boolean(pinned && line === pinned)));
    light(pinned ? pinned.dataset.part : null);
  };
  const togglePin = (line) => {
    pinned = pinned === line ? null : line;
    syncPin();
  };
  lines.forEach((line, index) => {
    line.tabIndex = 0;
    line.setAttribute("role", "button");
    line.setAttribute("aria-pressed", "false");
    line.addEventListener("pointerenter", () => { if (!pinned) light(line.dataset.part); });
    line.addEventListener("pointerleave", () => light(pinned ? pinned.dataset.part : null));
    line.addEventListener("focus", () => { if (!pinned) light(line.dataset.part); });
    line.addEventListener("blur", () => light(pinned ? pinned.dataset.part : null));
    line.addEventListener("click", () => togglePin(line));
    line.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        togglePin(line);
      } else if (event.key === "Escape" && pinned) {
        pinned = null;
        syncPin();
      } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const next = lines[(index + (event.key === "ArrowDown" ? 1 : -1) + lines.length) % lines.length];
        if (pinned) {
          pinned = next;
          syncPin();
        }
        next.focus();
      }
    });
  });
  if ($("now-line")) writeLine($("now-line"), nowLine(holder));
  // The tab names what holds the lock, so a tab left open says it too.
  document.title = `${holder.title} holds the lock — mutex.buzz`;
  // Back again: the explanation is folded (mutex.css), and its summary opens it.
  const explain = $("explain");
  explain?.querySelector("summary")?.addEventListener("click", (event) => {
    if (!document.documentElement.classList.contains("return") || explain.classList.contains("read")) return;
    event.preventDefault();
    explain.open = true;
    explain.classList.add("read");
  });
  // The set's ring, on the lock's own page (never /now/, which other pages frame): where the lock goes from here.
  mountSetRing("mutex.buzz", () => {
    const syn = folioSynergyOf(holder, new Date());
    return {
      "factshift.center": { href: syn.links.canvas, says: `this beat's seed (${syn.seed}) on the canvas` },
      "tealstripesvibes.com": { href: syn.links.vibes, says: "the stripes this hold fills in, an hour at a time" },
      "attention.productions": { href: syn.links.attention, says: `${holder.title}, staged in ${syn.light} light` },
      "spw.quest": { href: `https://spw.quest/build#spw64=${spw64($("lock-spw")?.textContent ?? "")}`, says: "the rule, taken apart a slot at a time" },
      "texture.website": { href: syn.links.texture, says: `${syn.material} + ${syn.companion} seeded by beat ${syn.seed}` },
    };
  }, { getSnippet: () => $("lock-spw")?.textContent ?? "" });
  // Pinch defaults to smooth dial framing scale (or octave jump into /now/ when Jump mode is chosen); never hijacks into the set ring.
  attachPinch(dial, {
    plane: "lock",
    toward: (direction) => (direction === "in" ? "the holder" : null),
    go: (direction) => { if (direction === "in") goTo("/now/"); },
  });
}

const image = $("now-image");
if (image) {
  image.src = holder.image;
  image.alt = holder.alt;
  image.width = holder.width;
  image.height = holder.height;
  image.hidden = false;
  document.title = `${holder.title} holds the lock — mutex.buzz`;
  // Out from the holder is the lock, unless another page frames this one: then the frame stays where it is.
  if (window.top === window) attachPinch($("frame"), { plane: "holder", toward: (direction) => (direction === "out" ? "the lock" : null), go: () => goTo("/") });
}

/** Show an hour's detail of the holder: in the dial's cell, or across /now/. */
function showTurn(turn) {
  const picture = $("holder-image");
  if (picture) {
    const x = Number(picture.getAttribute("x")), y = Number(picture.getAttribute("y"));
    const w = Number(picture.getAttribute("width")), h = Number(picture.getAttribute("height"));
    const c = DIAL.size / 2;
    picture.style.transform = `translate(${c}px, ${c}px) scale(${turn.zoom}) translate(${-(x + w * turn.fx)}px, ${-(y + h * turn.fy)}px)`;
    const reticle = $("turn-reticle");
    if (reticle) {
      const rx = (turn.fx - 0.5) * 140;
      const ry = (turn.fy - 0.5) * 140;
      reticle.style.transform = `translate(${rx.toFixed(1)}px, ${ry.toFixed(1)}px)`;
      reticle.classList.toggle("active", turn.zoom > 1);
    }
  }
  if (image) {
    image.style.transformOrigin = `${(turn.fx * 100).toFixed(1)}% ${(turn.fy * 100).toFixed(1)}%`;
    image.style.transform = `scale(${turn.zoom})`;
  }
  if ($("turn-line")) writeLine($("turn-line"), turnLine(turn));
  if ($("clock-line")) writeLine($("clock-line"), clockLine(holder, new Date()));
  if (dial) {
    const d = dialOf(new Date());
    perch($("bee"), d.needle.angle);
    $("rest").setAttribute("d", d.rest);
  }
}

// The clock: the countdown each second, a new turn each hour, a prime beat every 13 minutes, the next holder at the close.
let lastTurn = -1;
let lastBeat = -1;
let lastBreath = -1;
let liveAcquires = 1;
let activeSeedText = "";
let pulseTimer = 0;
let onLiveBeatAdvance = null;

function renderAlgoRegister(now, { pulse = false } = {}) {
  const reg = registerOf(holder, now, { acquires: liveAcquires });
  document.body.dataset.cycle = reg.holder.cycle;
  document.body.dataset.p13 = String(reg.chord.p13);
  document.body.dataset.breath = String(reg.breath % 7);
  document.body.dataset.rev = reg.revHex;
  if ($("algo-rev")) $("algo-rev").textContent = `0x${reg.revHex}`;
  if ($("algo-crt")) $("algo-crt").textContent = `${reg.crt.toLocaleString("en-US")}/${reg.crtModulus.toLocaleString("en-US")}`;
  if ($("algo-acq")) $("algo-acq").textContent = `#${liveAcquires}`;
  if ($("now-seed")) $("now-seed").textContent = `0x${reg.revHex} · s${reg.seed}`;
  const glyph = $("algo-glyph");
  if (glyph) {
    const cells = glyph.querySelectorAll("rect[data-cell]");
    for (const cell of cells) cell.classList.toggle("on", Boolean(reg.glyph[Number(cell.dataset.cell)]));
  }
  for (const pip of document.querySelectorAll("#beat-bits i")) {
    const idx = Number(pip.dataset.beatPip);
    pip.classList.toggle("lit", idx === reg.chord.p13);
    pip.classList.toggle("past", idx < reg.chord.p13);
  }
  const breathIdx = reg.breath % 7;
  for (const pip of document.querySelectorAll("#breath-bar i")) {
    pip.classList.toggle("lit", Number(pip.dataset.breathPip) === breathIdx);
  }
  for (const tick of document.querySelectorAll("#vernier-ring line")) {
    tick.classList.toggle("lit", Number(tick.dataset.p37) === reg.chord.p37);
  }
  if (pulse && $("algo-register")) {
    const el = $("algo-register");
    el.classList.add("pulse");
    window.clearTimeout(pulseTimer);
    pulseTimer = window.setTimeout(() => el.classList.remove("pulse"), 520);
  }
}

function showPrimeAnchor(now) {
  const s = seedOf(holder, now);
  const syn = folioSynergyOf(holder, now);
  const day = dayOf(holder, now);
  const line = seedLine(holder, now);
  activeSeedText = `${s.number} (${s.hex}) · ${line}`;
  if ($("seed-line")) writeLine($("seed-line"), line);
  if ($("seed-value")) $("seed-value").textContent = `${s.number} · 0x${s.hex}`;
  if ($("seed-chord")) $("seed-chord").textContent = `p3=${s.chord.p3} · p7=${s.chord.p7} · p13=${s.chord.p13} · p37=${s.chord.p37} · p97=${s.chord.p97}`;
  if ($("grain-hold")) $("grain-hold").textContent = `cycle ${holder.cycle}, day ${day.index}/${day.of}`;
  if ($("grain-watch")) $("grain-watch").textContent = `${s.watch.name.replaceAll("_", " ")} (${s.watch.index + 1}/8 · ${s.watch.light})`;
  if ($("grain-turn")) $("grain-turn").textContent = `turn ${s.turn + 1}/${turnOf(holder, now).of} (mod 97 = ${s.chord.p97})`;
  const m = Math.floor(s.beat.nextSec / 60);
  const sec = String(s.beat.nextSec % 60).padStart(2, "0");
  if ($("grain-beat")) $("grain-beat").textContent = `beat ${s.beat.index + 1}/${s.beat.of} · next in ${m}m ${sec}s`;
  if ($("grain-breath")) $("grain-breath").textContent = `pulse ${(s.breath % 7) + 1}/7`;
  if ($("syn-texture")) $("syn-texture").setAttribute("href", syn.links.texture);
  if ($("syn-vibes")) $("syn-vibes").setAttribute("href", syn.links.vibes);
  if ($("syn-attention")) $("syn-attention").setAttribute("href", syn.links.attention);
  if ($("syn-canvas")) $("syn-canvas").setAttribute("href", syn.links.canvas);
  for (const li of document.querySelectorAll(".folio-map li")) {
    if (li.dataset.cycle === holder.cycle) li.setAttribute("aria-current", "true");
    else li.removeAttribute("aria-current");
  }
  for (const tick of document.querySelectorAll("#prime-ticks line")) {
    tick.classList.toggle("lit", Number(tick.dataset.p13) === s.chord.p13);
  }
  renderAlgoRegister(now, { pulse: true });
}

function tick() {
  const now = new Date();
  if (now.getTime() >= until) return window.location.reload();
  const turn = turnOf(holder, now);
  if (turn.index !== lastTurn) {
    lastTurn = turn.index;
    showTurn(turn);
  }
  const s = seedOf(holder, now);
  if (s.beat.index !== lastBeat) {
    const hadBeat = lastBeat !== -1;
    lastBeat = s.beat.index;
    lastBreath = s.breath;
    showPrimeAnchor(now);
    if (hadBeat && typeof onLiveBeatAdvance === "function") onLiveBeatAdvance();
  } else {
    const m = Math.floor(s.beat.nextSec / 60);
    const sec = String(s.beat.nextSec % 60).padStart(2, "0");
    if ($("grain-beat")) $("grain-beat").textContent = `beat ${s.beat.index + 1}/${s.beat.of} · next in ${m}m ${sec}s`;
    if ($("grain-breath")) $("grain-breath").textContent = `pulse ${(s.breath % 7) + 1}/7`;
    if (s.breath !== lastBreath) {
      lastBreath = s.breath;
      renderAlgoRegister(now);
    }
  }
  const share = (now.getTime() - since) / (until - since);
  const away = navigator.onLine === false ? " · offline, kept by this device" : "";
  const day = dayOf(holder, now);
  if ($("holder-when")) $("holder-when").textContent = `holds the lock · cycle ${holder.cycle}, day ${day.index} of ${day.of} · week ${isoWeek(now).week} · turn ${turn.index + 1} of ${turn.of} · releases in ${countdown(holder, now)}${away}`;
  const sinceLine = $("since");
  if (sinceLine) {
    const words = sinceWords(lastLook, now);
    if (sinceLine.textContent !== words) sinceLine.textContent = words;
  }
  if ($("spent")) $("spent").setAttribute("x2", (share * 100).toFixed(2));
  const rider = $("rider");
  if (rider) {
    rider.style.setProperty("--k", share.toFixed(4));
    // An SVG element has no hidden property: the attribute itself has to go.
    rider.removeAttribute("hidden");
  }
  // In the last day and a half the shackle starts to lift: the hand-off is the loud moment.
  document.body.classList.toggle("letting-go", until - now.getTime() < 36 * 3_600_000);
}
tick();
window.setInterval(tick, 1000);

// Installed, mutex.buzz keeps the lock with no network (sw.js); framed on attention.productions, /now/ installs nothing.
if ("serviceWorker" in navigator && window.top === window) navigator.serviceWorker.register("/sw.js").catch(() => {});
const keep = $("keep-app");
let offer = null;
window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  offer = event;
  if (keep) keep.hidden = false;
});
keep?.addEventListener("click", async () => {
  if (!offer) return;
  offer.prompt();
  await offer.userChoice.catch(() => null);
  offer = null;
  keep.hidden = true;
});
window.addEventListener("appinstalled", () => { if (keep) keep.hidden = true; });

/**
 * The mutex you can watch. Bees are threads: they arrive, wait in line, take
 * the cell one at a time while the ring fills (the critical section), and
 * leave by the far side as the next one goes in. Send a bee adds a thread.
 * It runs only while it can be seen; with motion reduced it steps instead of flying.
 */
const threads = $("threads");
if (threads) {
  const layer = $("threads-bees");
  const ring = $("threads-ring");
  const cell = $("threads-cell");
  const count = $("threads-count");
  const send = $("send-bee");
  const CELL = [520, 90];
  const slot = (i) => [430 - i * 44, 90];
  const MAX_WAITING = 6;
  const HOLD_MS = 1600;
  const bees = [];
  let inside = null;
  let heldSince = 0;
  let acquired = 0;
  let lastSpawn = 0;
  let visible = true;

  const make = (x, y) => {
    const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
    use.setAttribute("href", "#bee-shape");
    layer.append(use);
    return { use, x, y, tx: x, ty: y, angle: 0, gone: false, leaving: false };
  };
  const draw = (b) => b.use.setAttribute("transform", `translate(${b.x.toFixed(1)} ${b.y.toFixed(1)}) rotate(${b.angle.toFixed(0)}) scale(1.3)`);
  const waiting = () => bees.filter((b) => b !== inside && !b.leaving);
  const say = () => {
    const n = waiting().length;
    count.textContent = `${acquired} ${acquired === 1 ? "acquire" : "acquires"} · ${inside ? "one inside" : "the cell is free"} · ${n} waiting`;
  };
  const arrive = (now) => {
    lastSpawn = now;
    if (waiting().length >= MAX_WAITING) return;
    bees.push(make(-30, 40 + ((acquired * 37 + bees.length * 23) % 100)));
  };
  const place = () => {
    waiting().forEach((b, i) => { [b.tx, b.ty] = slot(i); b.use.setAttribute("class", "waiting"); });
    if (inside) { [inside.tx, inside.ty] = CELL; inside.use.setAttribute("class", "inside"); }
  };
  const step = (now, instant = false) => {
    // Release: the holder leaves by the far side, and the head of the line acquires.
    if (inside && (instant || now - heldSince >= HOLD_MS)) {
      inside.leaving = true;
      inside.tx = 640;
      inside.ty = 18;
      inside = null;
    }
    if (!inside) {
      const next = waiting()[0];
      if (next) {
        inside = next;
        heldSince = now;
        acquired += 1;
        liveAcquires = acquired;
        renderAlgoRegister(new Date(), { pulse: true });
      }
    }
    cell.classList.toggle("held", Boolean(inside));
    ring.style.strokeDashoffset = inside && !reduce ? String(1 - Math.min(1, (now - heldSince) / HOLD_MS)) : inside ? "0" : "1";
    place();
    say();
  };
  const move = (b, k) => {
    const dx = b.tx - b.x, dy = b.ty - b.y;
    if (Math.abs(dx) + Math.abs(dy) > 0.5) b.angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    else b.angle *= 0.9;
    b.x += dx * k;
    b.y += dy * k;
    if (b.leaving && b.x > 620) { b.use.remove(); b.gone = true; }
    else draw(b);
  };
  const sweep = () => { for (let i = bees.length - 1; i >= 0; i -= 1) if (bees[i].gone) bees.splice(i, 1); };

  // Start from what the page drew: one inside, two waiting.
  layer.replaceChildren();
  for (const [x, y] of [CELL, slot(0), slot(1)]) bees.push(make(x, y));
  inside = bees[0];
  heldSince = performance.now();
  acquired = 1;
  place();
  bees.forEach(draw);
  say();

  send.hidden = false;
  send.addEventListener("click", () => {
    const now = performance.now();
    arrive(now);
    if (reduce) {
      // No flight: the line moves up one place, and every bee is set down where it belongs.
      step(now, true);
      for (const b of bees) move(b, 1);
      sweep();
    }
  });

  if (!reduce) {
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }).observe(threads);
    const frame = (now) => {
      if (visible && document.visibilityState === "visible") {
        if (now - lastSpawn > 2300) arrive(now);
        step(now);
        for (const b of bees) move(b, 0.07);
        sweep();
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }
}

// Use the lock: the embed's code and active prime seed, copied whole.
const copyEmbed = $("copy-embed");
if (copyEmbed && navigator.clipboard) {
  copyEmbed.hidden = false;
  copyEmbed.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText($("embed-code").textContent);
      copyEmbed.textContent = "Copied";
    } catch {
      copyEmbed.textContent = "Select it above";
    }
    setTimeout(() => { copyEmbed.textContent = "Copy"; }, 1800);
  });
}
const copySeed = $("copy-seed");
if (copySeed && navigator.clipboard) {
  copySeed.hidden = false;
  copySeed.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(activeSeedText || $("seed-value")?.textContent || "");
      copySeed.textContent = "Copied";
    } catch {
      copySeed.textContent = "Select seed";
    }
    setTimeout(() => { copySeed.textContent = "Copy seed"; }, 1800);
  });
}

// spwashi.com's pinch on the words sizes them; the dial and the holder keep their own pinch (text-scale.js).
mountTextScale(document.querySelector("main"), { ignore: ".pinchable" });

// Deterministic Midjourney Seed Forge & algopunk calibration plate (shares folio-pattern.js with texture.website).
const imageSeed = $("image-seed");
if (imageSeed) {
  const LIGHTS = ["daylight", "lamplight", "candlelight", "dusk", "dawn", "noon", "sunlit", "night"];
  const SCALES = ["macro", "close", "arm's length", "room", "far"];
  const PLATES = [["algopunk", "Algopunk plate"], ["clean", "Clean geometry"]];
  const ASPECT_DIMS = {
    "1:1": [1024, 1024],
    "4:5": [1024, 1280],
    "16:9": [1280, 720],
    "9:16": [720, 1280],
    "21:9": [1344, 576],
  };
  const TEXTURE_FRAME = {
    "1:1": "square",
    "4:5": "portrait",
    "16:9": "og",
    "9:16": "story",
    "21:9": "cinema",
  };
  const PATTERN_SLICE = {
    seam: "filmstrip",
    pane: "inset",
    braid: "split",
    cell: "corner",
  };
  const pick = (name) => imageSeed.querySelector(`select[name="${name}"]`);
  const fill = (select, entries) => {
    select.replaceChildren();
    for (const [value, label] of entries) select.add(new Option(label, value));
  };
  fill(pick("lens"), Object.values(MIDJOURNEY_LENSES).map((l) => [l.id, l.label]));
  fill(pick("pattern"), Object.entries(patterns).map(([k, [name]]) => [k, name]));
  fill(pick("order"), Array.from({ length: 10 }, (_, i) => [String(i + 3), `${i + 3}-fold`]));
  fill(pick("depth"), Array.from({ length: 5 }, (_, i) => [String(i + 1), `${i + 1} ${i ? "contours" : "contour"}`]));
  fill(pick("optics"), Object.values(MIDJOURNEY_OPTICS).map((o) => [o.id, o.label]));
  fill(pick("light"), LIGHTS.map((l) => [l, l]));
  fill(pick("cycle"), Object.entries(FOLIO_SYNERGIES).map(([k, f]) => [k, `${k} · ${f.material.replace(/-/g, " ")}`]));
  fill(pick("aspect"), MIDJOURNEY_ASPECTS.map((a) => [a, a]));
  fill(pick("scale"), SCALES.map((s) => [s, s]));
  fill(pick("plate"), PLATES);

  const liveBeat = (beatOffset = 0) => {
    const reg = registerOf(holder, new Date(), { acquires: liveAcquires, beatOffset });
    return { seed: reg.seed, light: reg.watch.light, cycle: reg.holder.cycle, beatOffset };
  };
  const q = new URLSearchParams(window.location.search);
  const parsedOffset = /^-?\d{1,3}$/.test(q.get("offset") ?? "") ? Math.max(-96, Math.min(96, Number(q.get("offset")))) : 0;
  const beat = liveBeat(parsedOffset);
  const base = readPattern(q, { pattern: "seam", order: 6, depth: 3, seed: beat.seed });
  const initialLens = Object.hasOwn(MIDJOURNEY_LENSES, q.get("lens")) ? q.get("lens") : "algopunk";
  const st = {
    ...base,
    pattern: base.pattern || "seam",
    lens: initialLens,
    optics: Object.hasOwn(MIDJOURNEY_OPTICS, q.get("optics")) ? q.get("optics") : "macro",
    light: LIGHTS.includes(q.get("light")) ? q.get("light") : beat.light,
    cycle: Object.hasOwn(FOLIO_SYNERGIES, q.get("cycle")) ? q.get("cycle") : beat.cycle,
    aspect: MIDJOURNEY_ASPECTS.includes(q.get("aspect")) ? q.get("aspect") : MIDJOURNEY_LENSES[initialLens].defaultAspect,
    scale: SCALES.includes(q.get("scale")) ? q.get("scale") : "close",
    plate: q.get("plate") === "clean" ? "clean" : "algopunk",
    beatOffset: parsedOffset,
    customSeed: q.has("seed"),
  };

  /** Compose an algopunk calibration plate wrapping the exact shared folio-pattern geometry. */
  function buildPlateSvg(state, packet) {
    const reg = packet.register;
    const stroke = reg.signal.hex;
    const rawSvg = patternSvg({ pattern: state.pattern, order: state.order, depth: state.depth, seed: state.seed, stroke });
    if (state.plate === "clean") return rawSvg;
    const inner = rawSvg.replace(/^<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
    const ticks13 = Array.from({ length: 13 }, (_, i) => {
      const a = ((i * 360) / 13 - 90) * (Math.PI / 180);
      const lit = i === reg.chord.p13;
      const r1 = lit ? 105 : 107;
      const r2 = 114;
      return `<line x1="${(r1 * Math.cos(a)).toFixed(1)}" y1="${(r1 * Math.sin(a)).toFixed(1)}" x2="${(r2 * Math.cos(a)).toFixed(1)}" y2="${(r2 * Math.sin(a)).toFixed(1)}" stroke="${lit ? "#ffc53d" : stroke}" stroke-opacity="${lit ? "0.95" : "0.28"}" stroke-width="${lit ? "1.6" : "0.7"}"/>`;
    }).join("");
    const ticks37 = Array.from({ length: 37 }, (_, i) => {
      const a = ((i * 360) / 37 - 90) * (Math.PI / 180);
      const lit = i === reg.chord.p37;
      const r1 = 99;
      const r2 = lit ? 104 : 101.8;
      return `<line x1="${(r1 * Math.cos(a)).toFixed(1)}" y1="${(r1 * Math.sin(a)).toFixed(1)}" x2="${(r2 * Math.cos(a)).toFixed(1)}" y2="${(r2 * Math.sin(a)).toFixed(1)}" stroke="${stroke}" stroke-opacity="${lit ? "0.95" : "0.18"}" stroke-width="${lit ? "1.3" : "0.5"}"/>`;
    }).join("");
    const glyphCells = reg.glyph.map((on, i) => {
      if (!on) return "";
      const col = i % 5;
      const row = Math.floor(i / 5);
      return `<rect x="${-114 + col * 4}" y="${95 + row * 4}" width="3" height="3" fill="${i === 12 ? "#ffc53d" : stroke}" fill-opacity="0.85"/>`;
    }).join("");
    const corners = [
      "M-116 -104V-116H-104",
      "M104 -116H116V-104",
      "M-116 104V116H-104",
      "M104 116H116V104",
    ].map((d) => `<path d="${d}" stroke="${stroke}" stroke-opacity="0.5" stroke-width="1"/>`).join("");
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-124 -124 248 248" fill="none">
      <rect x="-124" y="-124" width="248" height="248" fill="#0b0805"/>
      <circle cx="0" cy="0" r="106" stroke="${stroke}" stroke-opacity="0.14" stroke-width="0.6" stroke-dasharray="2 4"/>
      ${ticks37}${ticks13}${corners}
      <g stroke="${stroke}" stroke-width=".62" stroke-linejoin="round">${inner}</g>
      ${glyphCells}
      <g font-family="ui-monospace, Menlo, monospace" font-size="7" fill="#cfc2a3" fill-opacity="0.78">
        <text x="-114" y="-105">CYC:${state.cycle} · ${state.lens.toUpperCase()}</text>
        <text x="114" y="-105" text-anchor="end">0x${reg.revHex}</text>
        <text x="114" y="109" text-anchor="end">SEED ${state.seed}</text>
        <text x="114" y="117" text-anchor="end" fill="${stroke}">CRT ${reg.crt}</text>
      </g>
    </svg>`;
  }

  /**
   * Native Canvas2D PNG renderer (100% CSP img-src 'self' safe — never loads blob:/data: into <img>).
   * Reproduces the exact folio-pattern.js LCG sector geometry + optional algopunk vernier plate.
   */
  function drawPatternCanvas(state, packet) {
    const [cw, ch] = ASPECT_DIMS[state.aspect] ?? [1024, 1024];
    const canvas = document.createElement("canvas");
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext("2d");
    const reg = packet.register;
    const stroke = reg.signal.hex;

    // Ground & radial depth vignette
    ctx.fillStyle = "#0b0805";
    ctx.fillRect(0, 0, cw, ch);
    const grad = ctx.createRadialGradient(cw / 2, ch / 2, 10, cw / 2, ch / 2, Math.max(cw, ch) * 0.56);
    grad.addColorStop(0, "rgba(255, 197, 61, 0.09)");
    grad.addColorStop(1, "rgba(11, 8, 5, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cw, ch);

    // Subtle algopunk dot lattice
    if (state.plate === "algopunk") {
      ctx.fillStyle = "rgba(248, 239, 217, 0.06)";
      const step = Math.round(Math.min(cw, ch) / 28);
      for (let y = step; y < ch; y += step) {
        for (let x = step; x < cw; x += step) ctx.fillRect(x, y, 2, 2);
      }
    }

    // Exact LCG matching workers/lib/folio-pattern.js
    let rng = state.seed >>> 0;
    const sample = () => {
      rng = (Math.imul(1664525, rng) + 1013904223) >>> 0;
      return rng / 4294967296;
    };
    const b = Math.round(12 + sample() * 29);
    const r = Math.round(78 + sample() * 17);
    const w = Math.round(Math.tan(Math.PI / state.order) * (24 + sample() * 16));
    const rib = Math.round(41 + sample() * 23);

    const scaleUnit = Math.min(cw, ch) / (state.plate === "algopunk" ? 260 : 215);
    ctx.save();
    ctx.translate(cw / 2, ch / 2);
    ctx.scale(scaleUnit, scaleUnit);
    ctx.strokeStyle = stroke;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.lineWidth = 0.7;

    // Outer & inner rings
    ctx.beginPath(); ctx.arc(0, 0, r + 2, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, b * 0.4, 0, Math.PI * 2); ctx.stroke();

    const traceSector = () => {
      ctx.beginPath();
      if (state.pattern === "seam") {
        ctx.moveTo(0, b); ctx.lineTo(w / 3, rib); ctx.lineTo(2, rib + 6); ctx.lineTo(w, r);
        ctx.moveTo(w / 3, rib); ctx.lineTo(w, rib - 6);
      } else if (state.pattern === "pane") {
        ctx.moveTo(0, b);
        ctx.quadraticCurveTo(w * 1.9, rib, 0, r);
        ctx.quadraticCurveTo(w * 0.7, rib, 0, b);
        ctx.closePath();
      } else if (state.pattern === "braid") {
        ctx.moveTo(0, b);
        ctx.bezierCurveTo(w * 2, rib, -w * 1.2, r, 0, r);
        ctx.bezierCurveTo(w * 1.2, r, w * 2, rib, 0, b);
        ctx.closePath();
      } else {
        ctx.moveTo(0, b); ctx.lineTo(w, rib - 4); ctx.lineTo(w, r - 12); ctx.lineTo(0, r);
      }
      ctx.stroke();
    };

    for (let k = 0; k < state.order; k += 1) {
      ctx.save();
      ctx.rotate((Math.PI * 2 * k) / state.order);
      for (const mirror of [1, -1]) {
        ctx.save();
        ctx.scale(mirror, 1);
        for (let d = 0; d < state.depth; d += 1) {
          const sc = 1 - d * 0.127;
          ctx.save();
          ctx.scale(sc, sc);
          traceSector();
          ctx.restore();
        }
        ctx.restore();
      }
      ctx.restore();
    }

    if (state.plate === "algopunk") {
      // 37-tick & 13-tick vernier rings
      for (let i = 0; i < 37; i += 1) {
        const a = ((i * 360) / 37 - 90) * (Math.PI / 180);
        const lit = i === reg.chord.p37;
        ctx.strokeStyle = stroke;
        ctx.globalAlpha = lit ? 0.95 : 0.22;
        ctx.lineWidth = lit ? 1.5 : 0.6;
        ctx.beginPath();
        ctx.moveTo(99 * Math.cos(a), 99 * Math.sin(a));
        ctx.lineTo((lit ? 105 : 102) * Math.cos(a), (lit ? 105 : 102) * Math.sin(a));
        ctx.stroke();
      }
      for (let i = 0; i < 13; i += 1) {
        const a = ((i * 360) / 13 - 90) * (Math.PI / 180);
        const lit = i === reg.chord.p13;
        ctx.strokeStyle = lit ? "#ffc53d" : stroke;
        ctx.globalAlpha = lit ? 0.96 : 0.34;
        ctx.lineWidth = lit ? 1.8 : 0.8;
        ctx.beginPath();
        ctx.moveTo((lit ? 106 : 108) * Math.cos(a), (lit ? 106 : 108) * Math.sin(a));
        ctx.lineTo(116 * Math.cos(a), 116 * Math.sin(a));
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    if (state.plate === "algopunk") {
      const pad = Math.round(Math.min(cw, ch) * 0.045);
      const tick = Math.round(pad * 0.6);
      ctx.strokeStyle = stroke;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 2;
      // Corner registration brackets
      for (const [x, y, dx, dy] of [
        [pad, pad, tick, tick],
        [cw - pad, pad, -tick, tick],
        [pad, ch - pad, tick, -tick],
        [cw - pad, ch - pad, -tick, -tick],
      ]) {
        ctx.beginPath(); ctx.moveTo(x + dx, y); ctx.lineTo(x, y); ctx.lineTo(x, y + dy); ctx.stroke();
      }
      // 5x5 cellular glyph stamp bottom-left
      const cellSz = Math.max(8, Math.round(Math.min(cw, ch) * 0.012));
      const gx = pad + 8;
      const gy = ch - pad - cellSz * 6 - 4;
      reg.glyph.forEach((on, idx) => {
        if (!on) return;
        ctx.fillStyle = idx === 12 ? "#ffc53d" : stroke;
        ctx.globalAlpha = 0.88;
        ctx.fillRect(gx + (idx % 5) * (cellSz + 2), gy + Math.floor(idx / 5) * (cellSz + 2), cellSz, cellSz);
      });
      // Calibration labels
      ctx.globalAlpha = 0.85;
      ctx.font = `600 ${Math.max(16, Math.round(Math.min(cw, ch) * 0.019))}px ui-monospace, Menlo, monospace`;
      ctx.fillStyle = "#cfc2a3";
      ctx.textAlign = "left";
      ctx.fillText(`MUTEX.BUZZ // CYC:${state.cycle} · ${state.lens.toUpperCase()}`, pad + 10, pad + 26);
      ctx.textAlign = "right";
      ctx.fillText(`REV 0x${reg.revHex} · AR ${state.aspect}`, cw - pad - 10, pad + 26);
      ctx.fillText(`SEED ${state.seed} · CRT ${reg.crt}/${reg.crtModulus}`, cw - pad - 10, ch - pad - 14);
      ctx.fillStyle = stroke;
      ctx.fillText(packet.spw, cw - pad - 10, ch - pad - 40);
    }
    return canvas;
  }

  let blobUrl = "";
  let lastPacket = null;
  const tape = [];
  const plate = imageSeed.querySelector(".seed-plate");
  const tapeEl = $("seed-tape");

  const renderTape = () => {
    if (!tapeEl) return;
    tapeEl.replaceChildren();
    tape.forEach((entry, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = `#${idx + 1} ${entry.seed} · ${entry.lens}`;
      if (entry.seed === st.seed && entry.lens === st.lens && entry.pattern === st.pattern) {
        btn.setAttribute("aria-current", "true");
      }
      btn.addEventListener("click", () => {
        Object.assign(st, entry);
        drawSeed(true, false);
      });
      tapeEl.append(btn);
    });
  };

  const recordTape = () => {
    const snap = {
      lens: st.lens, pattern: st.pattern, order: st.order, depth: st.depth,
      optics: st.optics, light: st.light, cycle: st.cycle, aspect: st.aspect,
      scale: st.scale, plate: st.plate, seed: st.seed, beatOffset: st.beatOffset, customSeed: st.customSeed,
    };
    const key = `${snap.seed}:${snap.lens}:${snap.pattern}:${snap.order}`;
    const existing = tape.findIndex((t) => `${t.seed}:${t.lens}:${t.pattern}:${t.order}` === key);
    if (existing !== -1) tape.splice(existing, 1);
    tape.unshift(snap);
    if (tape.length > 6) tape.pop();
    renderTape();
  };

  const drawSeed = (syncUrl = false, pushTape = true) => {
    pick("lens").value = st.lens;
    pick("pattern").value = st.pattern;
    pick("order").value = String(st.order);
    pick("depth").value = String(st.depth);
    pick("optics").value = st.optics;
    pick("light").value = st.light;
    pick("cycle").value = st.cycle;
    pick("aspect").value = st.aspect;
    pick("scale").value = st.scale;
    pick("plate").value = st.plate;

    const phrase = patternPhrase(st);
    const [, , question, prop] = patterns[st.pattern];
    const folio = FOLIO_SYNERGIES[st.cycle] ?? FOLIO_SYNERGIES.A;
    const packet = midjourneyPacket(holder, new Date(), {
      cycle: st.cycle,
      lens: st.lens,
      optics: st.optics,
      aspect: st.aspect,
      seed: st.seed,
      light: st.light,
      scale: st.scale,
      pattern: st.pattern,
      order: st.order,
      depth: st.depth,
      phrase,
      acquires: liveAcquires,
      beatOffset: st.beatOffset,
    });
    lastPacket = packet;

    const svg = buildPlateSvg(st, packet);
    plate.innerHTML = svg;
    plate.setAttribute("aria-label", `${phrase}, ${st.lens} lens, seed ${st.seed}`);
    $("seed-question").textContent = question;
    $("seed-prompt").value = packet.prompt;
    if ($("mj-flags")) {
      const wPart = packet.weird ? ` --w ${packet.weird}` : "";
      const tPart = packet.tile ? " --tile" : "";
      $("mj-flags").textContent = `--ar ${packet.aspect}${tPart} --s ${packet.stylize} --c ${packet.chaos}${wPart} --seed ${packet.seed} --v 8.2`;
    }
    if ($("mj-spw")) $("mj-spw").textContent = packet.spw;
    if ($("mj-beat-tag")) {
      $("mj-beat-tag").textContent = st.customSeed
        ? `CUSTOM · 0x${packet.register.revHex}`
        : st.beatOffset === 0
          ? `LIVE BEAT · 0x${packet.register.revHex}`
          : `BEAT ${st.beatOffset > 0 ? `+${st.beatOffset}` : st.beatOffset} · 0x${packet.register.revHex}`;
    }

    const params = new URLSearchParams({
      lens: st.lens, pattern: st.pattern, order: String(st.order), depth: String(st.depth),
      optics: st.optics, seed: String(st.seed), light: st.light, cycle: st.cycle,
      aspect: st.aspect, scale: st.scale, plate: st.plate,
    });
    if (st.beatOffset) params.set("offset", String(st.beatOffset));
    const holdHref = `/?${params}#image-seed`;
    $("seed-hold").setAttribute("href", holdHref);
    if (syncUrl) history.replaceState(null, "", holdHref);

    const texParams = new URLSearchParams({
      pattern: st.pattern, order: String(st.order), depth: String(st.depth),
      seed: String(st.seed), light: st.light, scale: st.scale,
      sref: packet.srefStudy,
      frame: TEXTURE_FRAME[st.aspect] ?? "square",
      slice: PATTERN_SLICE[st.pattern] ?? "full",
      format: packet.tile ? "tile" : "card",
    });
    $("seed-use").setAttribute("href", `https://texture.website/${folio.material}/~${folio.companion}?${texParams}`);
    $("seed-prop").setAttribute("href", `https://spwashi.com/play/rpg-wednesday/#prop-${prop}`);

    if (blobUrl) URL.revokeObjectURL(blobUrl);
    blobUrl = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    const printLink = $("seed-print");
    printLink.setAttribute("href", blobUrl);
    printLink.setAttribute("download", `mutex-seed-${st.lens}-${st.pattern}-${st.order}x${st.depth}-${st.seed}.svg`);
    if (pushTape) recordTape();
    else renderTape();
  };

  for (const name of ["lens", "pattern", "order", "depth", "optics", "light", "cycle", "aspect", "scale", "plate"]) {
    pick(name).addEventListener("change", () => {
      const val = pick(name).value;
      st[name] = (name === "order" || name === "depth") ? Number(val) : val;
      if (name === "lens") st.aspect = MIDJOURNEY_LENSES[st.lens].defaultAspect;
      drawSeed(true);
    });
  }
  const stepBeat = (delta) => {
    st.beatOffset = Math.max(-96, Math.min(96, st.beatOffset + delta));
    st.customSeed = false;
    const next = liveBeat(st.beatOffset);
    st.seed = next.seed;
    st.light = next.light;
    st.cycle = next.cycle;
    drawSeed(true);
  };
  $("prev-beat")?.addEventListener("click", () => stepBeat(-1));
  $("next-beat")?.addEventListener("click", () => stepBeat(1));
  $("new-seed")?.addEventListener("click", () => {
    st.seed = (((Math.imul(st.seed, 1664525) + 1013904223) >>> 0) % 999_983) + 1;
    st.customSeed = true;
    drawSeed(true);
  });
  $("mutate-chord")?.addEventListener("click", () => {
    const lensKeys = Object.keys(MIDJOURNEY_LENSES);
    const patKeys = Object.keys(patterns);
    const optKeys = Object.keys(MIDJOURNEY_OPTICS);
    const nextSeed = (((Math.imul(st.seed ^ (liveAcquires * 2654435761), 1664525) + 1013904223) >>> 0) % 999_983) + 1;
    st.seed = nextSeed;
    st.lens = lensKeys[nextSeed % lensKeys.length];
    st.pattern = patKeys[(nextSeed >> 3) % patKeys.length];
    st.optics = optKeys[(nextSeed >> 5) % optKeys.length];
    st.order = 3 + ((nextSeed >> 7) % 10);
    st.depth = 1 + ((nextSeed >> 11) % 5);
    st.aspect = MIDJOURNEY_LENSES[st.lens].defaultAspect;
    st.customSeed = true;
    drawSeed(true);
  });
  $("live-seed")?.addEventListener("click", () => {
    st.customSeed = false;
    Object.assign(st, liveBeat(0));
    drawSeed(true);
  });
  $("copy-prompt")?.addEventListener("click", async () => {
    const btn = $("copy-prompt");
    if (!navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText($("seed-prompt").value);
      btn.textContent = "Copied prompt";
    } catch {
      btn.textContent = "Select below";
    }
    setTimeout(() => { btn.textContent = "Copy prompt"; }, 1800);
  });
  $("seed-png")?.addEventListener("click", () => {
    if (!lastPacket) return;
    const canvas = drawPatternCanvas(st, lastPacket);
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `mutex-mj-${st.lens}-${st.pattern}-${st.seed}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    }, "image/png");
  });
  onLiveBeatAdvance = () => {
    if (!st.customSeed && st.beatOffset === 0) {
      Object.assign(st, liveBeat(0));
      drawSeed(false, false);
    }
  };
  imageSeed.hidden = false;
  drawSeed(false);
}
