// texture.website: a studio for building material prompts. The address is the
import { mountCleanStill } from "/clean-still.js";
import { bindSlotScrub } from "/slot-scrub.js";
import { DAY_KEYS, MODE_KEYS, daily, dayNumber, isoOf, laddersFor, lightFromVector, lineOf, materialTreatment, mix, parseMidjourneyInput, slug, stepScale } from "/daily.js";
import { craftFor, craftGradients, craftValues } from "/craft.js";
import { deleteStudy, exportStudy, listStudies, prepareStudy, saveStudy } from "/study-library.js";
import { buildFilterMarkup } from "/filters.js";
import { SHADER_DEFAULTS, STUDY_INGREDIENTS, createStageShader, gradientPhrases, readShaderGradients, stagedScene, studySrcFor } from "/shader.js";
import { mountTilt } from "/tilt.js";
import { nearWord, readNote } from "/lib/near-word.js";
import { attachPinch, wasPinch } from "/pinch.js";
import { hasSetRing, mountSetRing, openSetRing, spw64 } from "/set-ring.js";
import { mountTextScale } from "/text-scale.js";
import { patternPhrase, patternSvg, patterns, readPattern } from "/folio-pattern.js";
// prompt. Each word in the path is a material, bottom first; a mark before a word
// is how it meets the one before (~ drifting through, * heavy with). Each ladder
// (scale, light, wear, process, scene, format) is a row of words written into the
// sentence as they stand. An empty path is the day's picture (daily.js): the pair
// and the look both come from the date. The stage sketches the words: each
// material's class gives a drawn base and its word gives the hue, and an SVG
// filter built from the ladders lights it, wears it and prints it. On a phone the
// picture, the sentence, the line and six steppers are the whole panel. The line
// is the same one factshift.center and spw.quest open. Nothing here runs
// on a server.

const MARKS = ".^*~=@?!%";
const NO = "--no text, letters, logo, watermark";
const LEARNED = "texture.learned";
const STUDIO_BRIEF = "Two materials, a Midjourney reference pool, and a lamp you can aim across the plate.";
const SOCIAL_FRAMES = Object.freeze({
  square: { label: "1:1 square", w: 1080, h: 1080 },
  og: { label: "1.91:1 OG", w: 1200, h: 630 },
  portrait: { label: "4:5 sheet", w: 1080, h: 1350 },
  story: { label: "9:16 story", w: 1080, h: 1920 },
  cinema: { label: "16:9 slide", w: 1920, h: 1080 },
});
const SOCIAL_SLICES = Object.freeze({
  full: "full plate",
  split: "editorial split",
  inset: "gallery mat",
  filmstrip: "triptych slice",
  corner: "living edge",
});
const $ = (selector) => document.querySelector(selector);
const reduceMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches === true;
const withTransition = (fn) => {
  if (!reduceMotion() && typeof document.startViewTransition === "function") document.startViewTransition(fn);
  else fn();
};

/** True when the property has a setter. `list` on an input is a getter only; assigning it throws and used to drop the whole studio. */
function writable(obj, key) {
  for (let at = obj; at; at = Object.getPrototypeOf(at)) {
    const desc = Object.getOwnPropertyDescriptor(at, key);
    if (desc) return Boolean(desc.set || desc.writable);
  }
  return false;
}

function node(tag, props = {}, children = []) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "class") n.className = v;
    else if (writable(n, k)) n[k] = v;
    else n.setAttribute(k, v);
  }
  for (const c of children.flat()) if (c !== "" && c != null) n.append(c);
  return n;
}

const hash = (text) => [...text].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);

/* ── reading the address ─────────────────────────────────────── */

/** The view a first path word names (minimalist@), or none. */
function viewOf(vocab, pathname, q) {
  const first = decodeURIComponent(pathname.split("/").filter(Boolean)[0] ?? "");
  const named = first.endsWith("@") ? slug(first.slice(0, -1)) : slug(q.get("view") ?? "");
  return named in vocab.views ? named : "";
}

/**
 * Each path word as a material. Any word is one: a word the list does not hold
 * stays the reader's own, drawn without a class. When it is a slip or the start
 * of a listed word (moqette, terraz), `near` names that word, so the page can
 * offer it without taking the reader's word away.
 */
function readPath(vocab, pathname) {
  const bySlug = new Map(vocab.materials.map((m) => [m.slug, m]));
  const listed = vocab.materials.map((m) => m.slug);
  return pathname.split("/").filter(Boolean).filter((raw) => !decodeURIComponent(raw).endsWith("@")).map((raw) => {
    const part = decodeURIComponent(raw);
    const mark = MARKS.includes(part[0]) ? part[0] : "";
    const key = slug(mark ? part.slice(1) : part);
    const known = bySlug.get(key);
    if (known || !key) return { mark, material: known ?? { slug: "" } };
    const near = nearWord(key, listed);
    const offer = near && (near.how === "slip" || near.how === "prefix") ? bySlug.get(near.word) : null;
    return { mark, material: { word: key.replace(/-/g, " "), slug: key, cls: null }, near: offer ?? null };
  }).filter(({ material }) => material.slug);
}

function stateOf(url, vocab) {
  const q = url.searchParams;
  const now = new Date();
  const today = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const day = /^\d{4}-\d{2}-\d{2}$/.test(q.get("day") ?? "") ? q.get("day") : isoOf(dayNumber(today) + (Number.parseInt(q.get("d") ?? "0", 10) || 0));
  const roll = Number.parseInt(q.get("r") ?? "", 10);
  const view = viewOf(vocab, url.pathname, q);
  const read = readPath(vocab, url.pathname);
  const byDay = read.length === 0;
  const reads = [];
  const ladders = laddersFor(vocab, { day, roll, query: q, byDay, reads });
  if (view === "story-designer" && !q.get("format")) ladders.format = "plate";
  const num = (key, lo, hi) => { const n = Number.parseInt(q.get(key) ?? "", 10); return Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : null; };
  const rawSref = slug(q.get("sref") ?? "");
  const sref = rawSref && vocab.styleRefs && rawSref in vocab.styleRefs ? rawSref : null;
  const rawPosture = slug(q.get("posture") ?? "");
  const posture = rawPosture && vocab.postures && rawPosture in vocab.postures ? rawPosture : null;
  const layers = read.length ? read : daily(vocab, dayNumber(day));
  const profile = craftFor(layers[0]?.material);
  const craft = profile ? { profile, values: craftValues(profile, q) } : null;
  const baseGradients = readShaderGradients(q, Boolean(sref));
  const gradients = craftGradients(profile, craft?.values, baseGradients);
  const srefCustom = parseMidjourneyInput(q.get("sref-url"))["sref-url"] ?? null;
  const mix = Number.parseFloat(q.get("palMix") ?? "1");
  const parsedSeed = num("seed", 0, 4294967295);
  const symmetry = readPattern(q, { pattern: "", order: 6, depth: 3, seed: parsedSeed ?? (dayNumber(day) * 97 + 13) });
  const rawFrame = slug(q.get("frame") ?? "");
  const frame = rawFrame in SOCIAL_FRAMES ? rawFrame : "square";
  const rawSlice = slug(q.get("slice") ?? "");
  const slice = rawSlice in SOCIAL_SLICES ? rawSlice : "full";
  return {
    day, ladders, view, posture, gradients, baseGradients, craft, symmetry, frame, slice, paletteMix: Number.isFinite(mix) ? Math.max(0, Math.min(1, mix)) : 1,
    params: { chaos: num("chaos", 0, 100), weird: num("weird", 0, 3000), stylize: num("stylize", 0, 1000), seed: parsedSeed, sw: num("sw", 0, 1000), raw: q.has("raw"), v82: q.get("v") === "8.2", sref, srefCustom },
    perm: q.get("perm") in vocab.ladders ? q.get("perm") : null,
    weigh: q.has("weigh"),
    exclude: (q.get("exclude") ?? "").replace(/[^a-z0-9 -]+/gi, "").trim().slice(0, 40),
    layers,
    byDay, reads,
    say: (q.get("say") ?? "").slice(0, 140), as: q.get("as") ?? ".",
    // Where the light falls from, set with attention.productions' lamp; none keeps the light word's own direction.
    from: nearWord(q.get("from"), Object.keys(vocab.lightFrom ?? {}), { aliases: { top: "above", back: "behind", bottom: "below" } })?.word ?? null,
    gatheredFor: (q.get("for") ?? "").slice(0, 80),
  };
}

/* ── the prompt ──────────────────────────────────────────────── */

/** Two qualities, one from each class in play, chosen by the words so they hold still. */
function qualities(vocab, layers) {
  const picked = [];
  for (const { material } of layers) {
    const pool = material.cls ? vocab.classes[material.cls].qualities : [];
    if (pool.length && picked.length < 2) picked.push(pool[hash(material.slug) % pool.length]);
  }
  return picked;
}

function sentence(vocab, layers) {
  return layers.map(({ material, mark }, i) => (i ? `${vocab.relations[mark]?.says ?? "with"} ${material.word}` : material.word)).join(" ");
}

/** The prompt's parts in order, each named, so PromptEngineer@ can show its anatomy. */
function anatomy(vocab, state) {
  const { scale, light, wear, process, palette, scene, format, lens, beat, trace } = state.ladders;
  const p = vocab.phrases;
  const phrase = (key, word) => {
    if (state.perm !== key) return p[key][word];
    const words = vocab.ladders[key].filter((w) => p[key][w]);
    const start = Math.max(0, words.indexOf(word));
    return `{${[0, 1, 2, 3].map((i) => p[key][words[(start + i) % words.length]]).join(", ")}}`;
  };
  const lit = (word) => [phrase("light", word), vocab.lightFrom?.[state.from]?.says].filter(Boolean).join(" ");
  const materialSubject = state.weigh && state.layers.length > 1
    ? state.layers.map(({ material }, i) => `${material.word}::${i ? 1 : 2}`).join(" ")
    : sentence(vocab, state.layers);
  const subject = [materialSubject, ...Object.entries(state.craft?.values ?? {}).map(([key, value]) => `${value} ${key}`)].join(", ");
  const posturePhrase = [state.posture ? vocab.postures?.[state.posture]?.phrase ?? "" : "", ...gradientPhrases(state.gradients ?? SHADER_DEFAULTS)].filter(Boolean).join(", ");
  const symPhrase = state.symmetry?.pattern ? patternPhrase(state.symmetry) : "";
  // The palette is a look, so every view names it when it is set.
  if (state.view === "minimalist") return [["subject", `${vocab.formats[format].lead} ${subject}`], ["symmetry", symPhrase], ["light", lit(light)], ["posture", posturePhrase], ["palette", p.palette?.[palette] ?? ""]];
  if (state.view === "story-designer") {
    // A story opens on its setting, then what it is made of: "a floor of rain on glass heavy with moquette".
    const SETTING = { wall: "a wall", floor: "a floor", table: "a tabletop", costume: "a costume", sky: "a sky", page: "a page" };
    return [["setting", `${SETTING[scene]} of ${subject}`], ["symmetry", symPhrase], ["light", lit(light)], ["posture", posturePhrase],
      ["wear", p.wear[wear]], ["palette", p.palette?.[palette] ?? ""], ["trace", p.trace[trace]], ["moment", p.beat[beat]], ["lens", p.lens[lens]]];
  }
  return [["subject", `${vocab.formats[format].lead} ${subject}`], ["symmetry", symPhrase], ["scale", phrase("scale", scale)], ["light", lit(light)], ["posture", posturePhrase],
    ["wear", [p.wear[wear], ...qualities(vocab, state.layers)].join(", ")], ["process", phrase("process", process)], ["palette", phrase("palette", palette)],
    ["scene", phrase("scene", scene)], ["lens", phrase("lens", lens)]];
}

/** Resolve the active --sref URL and style weight (or empty when none selected). */
function resolveSref(vocab, state) {
  if (state.params.srefCustom) return { url: state.params.srefCustom, sw: state.params.sw ?? 250 };
  const key = state.params.sref;
  if (!key || !vocab.styleRefs?.[key]) return { url: "", sw: 250 };
  const ref = vocab.styleRefs[key];
  const firstSlug = state.layers[0]?.material?.slug || "vellum";
  const url = key === "self" ? `https://texture.website/${firstSlug}.png` : ref.url;
  const sw = state.params.sw ?? ref.sw ?? 250;
  return { url, sw };
}

/** The parameters a prompt ends with: the format's, then each pivot that is set. */
function parameters(vocab, state, styleImages = null) {
  const { chaos, weird, stylize, seed, raw, v82 } = state.params;
  const no = state.exclude ? `${NO}, ${state.exclude}` : NO;
  const selected = resolveSref(vocab, state);
  const srefUrl = styleImages ? styleImages.join(" ") : selected.url;
  const sw = state.params.sw ?? (styleImages ? 250 : selected.sw);
  const activeSeed = seed !== null ? seed : (state.symmetry?.pattern ? state.symmetry.seed : null);
  return [vocab.formats[state.ladders.format].params, no,
    chaos ? `--chaos ${chaos}` : "", weird ? `--weird ${weird}` : "", stylize !== null && stylize !== 100 ? `--stylize ${stylize}` : "",
    raw ? "--raw" : "", srefUrl ? `--sref ${srefUrl} --sw ${sw}` : "", v82 ? "--v 8.2" : "", activeSeed !== null ? `--seed ${activeSeed}` : ""].filter(Boolean).join(" ");
}

function prompts(vocab, state, styleImages = null) {
  const parts = anatomy(vocab, state).map(([, text]) => text).filter(Boolean);
  const { url: srefUrl, sw } = resolveSref(vocab, state);
  return {
    midjourney: `${parts.join(", ")} ${parameters(vocab, state, styleImages)}`,
    plain: `${parts.join(", ").replace(/::\d/g, "").replace(/[{}]/g, "")}.`,
    srefFlag: srefUrl ? `--sref ${srefUrl} --sw ${sw}` : "",
  };
}

/** The line daily.js builds. Scale is in the mode, so the look survives the trip. */
const spwLine = lineOf;
const OP_KIND = { "~": "potential", "?": "wonder", "*": "value", ".": "ground", "^": "integration", "@": "perspective", "!": "action", "&": "measure", "%": "measure", "=": "configuration", "#": "frame" };

function spwLayersNode(layers) {
  if (!layers.length) return [];
  const [{ material, mark }, ...rest] = layers;
  const children = [
    node("span", { class: "spw-op", "data-op": OP_KIND[mark] || "potential" }, [mark]),
    node("span", { class: "spw-word" }, [material.slug]),
  ];
  if (rest.length) {
    children.push(
      node("span", { class: "spw-br", "data-op": "direction" }, ["{"]),
      ...spwLayersNode(rest),
      node("span", { class: "spw-br", "data-op": "direction" }, ["}"]),
    );
  }
  return children;
}

function spwSlotButton(vocab, state, key, onStep) {
  const craftKey = key.startsWith("craft-") ? key.slice(6) : null;
  const words = craftKey ? state.craft.profile.dimensions.find((dim) => dim.key === craftKey).words : vocab.ladders[key];
  const current = craftKey ? state.craft.values[craftKey] : state.ladders[key];
  const idx = Math.max(0, words.indexOf(current));
  const btn = node("button", {
    type: "button",
    class: "spw-slot",
    role: "slider",
    "data-key": key,
    "aria-label": key,
    "aria-valuemin": "0",
    "aria-valuemax": String(Math.max(0, words.length - 1)),
    "aria-valuenow": String(idx),
    "aria-valuetext": current,
    "aria-describedby": "line-gesture-hint",
    title: `${key}: drag sideways, or click to step`,
  }, [slug(current)]);
  // Hold the width of the ladder's longest word, so scrubbing through words of different lengths never shifts the line.
  btn.style.minInlineSize = `${Math.max(...words.map((w) => slug(w).length))}ch`;
  bindSlotScrub(btn, {
    selector: ".spw-slot",
    commit: "live",
    onStep: (k, dir) => onStep(k, dir, true),
    onRelease: (k) => onStep(k, 0, false),
    onTap: (k, e) => onStep(k, e.shiftKey ? -1 : 1, false),
    onKey: (k, dir) => onStep(k, dir, false),
  });
  return btn;
}

function spwLineNode(vocab, state, onStep, onCycleView) {
  const [first, ...rest] = state.layers;
  const parts = [];
  const viewLabel = state.view && vocab.views[state.view] ? vocab.views[state.view].name.slice(0, -1) : "studio";
  const personaBtn = node("button", {
    type: "button",
    class: "spw-persona-btn",
    title: "Switch perspective view",
    "aria-label": `Perspective view: ${viewLabel}. Click to cycle.`,
  }, [
    node("span", { class: "spw-persona", "data-op": "perspective" }, [viewLabel]),
    node("span", { class: "spw-op", "data-op": "perspective" }, ["@"]),
  ]);
  personaBtn.addEventListener("click", () => onCycleView?.());
  parts.push(personaBtn, " ");
  parts.push(
    node("span", { class: "spw-op", "data-op": OP_KIND[first.mark || state.craft?.profile.sigil] || "potential" }, [first.mark || state.craft?.profile.sigil || ""]),
    node("span", { class: "spw-word" }, [first.material.slug]),
    node("span", { class: "spw-br", "data-op": "mode" }, ["["]),
    ...MODE_KEYS.flatMap((key, i) => [i ? node("span", { class: "spw-sep" }, [", "]) : "", spwSlotButton(vocab, state, key, onStep)]),
    ...["palette", "lens", "beat", "trace"].filter((key) => state.ladders[key] && !["none", "as drawn"].includes(state.ladders[key])).flatMap((key) => [", ", `${key}-`, spwSlotButton(vocab, state, key, onStep)]),
    ...(state.params.sref ? [`, study-${slug(state.params.sref)}`] : state.params.srefCustom ? [", study-custom"] : state.localStudySrc ? [", study-local"] : []),
    node("span", { class: "spw-br", "data-op": "mode" }, ["]"]),
  );
  if (rest.length || state.craft) {
    parts.push(
      node("span", { class: "spw-br", "data-op": "direction" }, ["{"]),
      ...spwLayersNode(rest),
      ...Object.entries(state.craft?.values ?? {}).flatMap(([key], i) => [rest.length || i ? ", " : "", `${key}=`, spwSlotButton(vocab, state, `craft-${key}`, onStep)]),
      node("span", { class: "spw-br", "data-op": "direction" }, ["}"]),
    );
  }
  parts.push(
    node("span", { class: "spw-br", "data-op": "scene" }, ["("]),
    spwSlotButton(vocab, state, "scene", onStep),
    node("span", { class: "spw-br", "data-op": "scene" }, [")"]),
    node("span", { class: "spw-br", "data-op": "concept" }, ["<"]),
    spwSlotButton(vocab, state, "format", onStep),
    node("span", { class: "spw-br", "data-op": "concept" }, [">"]),
  );
  return node("code", { class: "spw-expr" }, parts);
}

/* ── the sketch ──────────────────────────────────────────────── */

const PERIOD = { macro: 96, close: 48, "arm's length": 28, room: 16, far: 9 };
/**
 * The focal radius, drawn. The ground (the first word) is the subject and holds
 * focus; each material layered over it sits a step nearer the lens and softens
 * by this many px a step, the closer the camera stands. At far everything is
 * in focus. attention.productions' lens law: the subject sheet sharp, the
 * sheets around it falling away. The tiled view stays sharp to show its seams.
 */
const DEPTH_BLUR = { macro: 2.4, close: 1.2, "arm's length": 0.5, room: 0.2, far: 0 };
const ASPECT = { tile: "1 / 1", plate: "16 / 9", sheet: "4 / 5" };

const ORIGIN = "https://texture.website";

/** A material's image: the file texture.website draws for it (src/raster.js), the one a reader copies for Midjourney. */
const imageOf = (material) => `${ORIGIN}/${material.slug}.png`;

/**
 * A layer's base at period p: a listed material draws from its image, tiled at
 * the scale's size; a word of no listed class is a quiet check in its own hue,
 * so the prompt leads and the sketch only hints.
 */
function base(material, p) {
  if (material.cls) return [[`url("/${material.slug}.png")`, `${p * 8}px ${p * 8}px`]];
  const h = hash(material.slug) % 360;
  const c = (l) => `hsl(${h} 30% ${l}%)`;
  return [[`conic-gradient(${c(86)} 25%, ${c(78)} 0 50%, ${c(86)} 0 75%, ${c(78)} 0)`, `${p}px ${p}px`]];
}

/** The SVG filter for these ladders: wear, real material heightfield, dual-lobe lighting, process, and palette (assets/filters.js). */
const filterMarkup = buildFilterMarkup;

function drawStage(vocab, state, stageGl = null) {
  const stage = $(".stage");
  const tiled = stage.classList.contains("tiled");
  const p = tiled ? Math.max(6, Math.round(PERIOD[state.ladders.scale] / 2)) : PERIOD[state.ladders.scale];
  const phone = window.matchMedia("(max-width: 40rem)").matches && !document.body.classList.contains("studio-open");
  stage.style.aspectRatio = phone ? "auto" : (tiled ? "1 / 1" : ASPECT[state.ladders.format]);
  $(".layers").replaceChildren(...state.layers.map(({ material, mark }, i) => {
    const pairs = base(material, p);
    const layer = node("div", { class: `layer${vocab.relations[mark]?.drift ? " drift" : ""}` });
    layer.style.backgroundImage = pairs.map(([image]) => image).join(", ");
    layer.style.backgroundSize = pairs.map(([, size]) => size).join(", ");
    if (i > 0) { layer.style.mixBlendMode = vocab.relations[mark]?.blend ?? "normal"; layer.style.opacity = String(vocab.relations[mark]?.opacity ?? 0.6); }
    const soft = tiled ? 0 : (DEPTH_BLUR[state.ladders.scale] ?? 0) * i;
    if (soft) {
      layer.style.filter = `blur(${soft.toFixed(1)}px)`;
      // Past the stage's clip, so the softened edge does not show as a halo.
      layer.style.inset = `-${Math.ceil(soft * 3)}px`;
    }
    return layer;
  }));
  $("#material").innerHTML = filterMarkup(state, vocab.palettes, vocab.lightFrom);
  $(".layers").style.filter = "url(#material)";
  const glOk = Boolean(stageGl?.update(vocab, state, { tiled, gradients: state.gradients ?? SHADER_DEFAULTS }));
  stage.dataset.gl = glOk ? "on" : "";
  const foldPrint = $(".fold-print");
  if (foldPrint) {
    if (state.symmetry?.pattern) {
      const svg = patternSvg({ ...state.symmetry, stroke: "currentColor" });
      foldPrint.dataset.tiled = tiled ? "1" : "";
      foldPrint.innerHTML = tiled ? svg.repeat(4) : svg;
    } else {
      foldPrint.dataset.tiled = "";
      foldPrint.replaceChildren();
    }
  }
  // Split: the same layers with no filter, clipped to the left of the line, so the tuning reads as a before and after.
  const drawn = $(".layers-drawn");
  if (drawn) drawn.replaceChildren(...(stage.classList.contains("split") ? [...$(".layers").children].map((layer) => layer.cloneNode(true)) : []));
  const bubble = $(".bubble");
  bubble.hidden = !state.say;
  bubble.textContent = state.say;
  bubble.dataset.shape = { "~": "thought", "?": "question", "!": "burst" }[state.as] ?? "statement";
}

/** Symmetric radial-cut controls shared with mutex.buzz (folio-pattern.js). */
function drawFoldRail(state, url, onCommit) {
  const rail = $(".fold-rail");
  if (!rail) return;
  const pick = (name) => rail.querySelector(`select[name="${name}"]`);
  const patternSel = pick("pattern");
  const orderSel = pick("order");
  const depthSel = pick("depth");
  const nextBtn = rail.querySelector(".fold-next");
  if (!rail.dataset.bound) {
    rail.dataset.bound = "1";
    for (const [k, [name]] of Object.entries(patterns)) patternSel.add(new Option(name, k));
    for (let i = 3; i <= 12; i += 1) orderSel.add(new Option(`${i}-fold`, String(i)));
    for (let i = 1; i <= 5; i += 1) depthSel.add(new Option(`${i}`, String(i)));
    const commit = () => {
      const kind = patternSel.value;
      if (!kind) {
        url.searchParams.delete("pattern");
        url.searchParams.delete("order");
        url.searchParams.delete("depth");
      } else {
        url.searchParams.set("pattern", kind);
        url.searchParams.set("order", orderSel.value);
        url.searchParams.set("depth", depthSel.value);
        if (!url.searchParams.has("seed")) url.searchParams.set("seed", String(state.symmetry?.seed ?? 13));
      }
      onCommit();
    };
    for (const sel of [patternSel, orderSel, depthSel]) sel.addEventListener("change", commit);
    nextBtn?.addEventListener("click", () => {
      const cur = Number.parseInt(url.searchParams.get("seed") ?? "", 10);
      const base = Number.isFinite(cur) ? cur : (state.symmetry?.seed ?? 13);
      const next = (((Math.imul(base, 1664525) + 1013904223) >>> 0) % 999_983) + 1;
      if (!patternSel.value) url.searchParams.set("pattern", "seam");
      url.searchParams.set("order", orderSel.value);
      url.searchParams.set("depth", depthSel.value);
      url.searchParams.set("seed", String(next));
      onCommit();
    });
  }
  const sym = state.symmetry ?? { pattern: "", order: 6, depth: 3 };
  patternSel.value = sym.pattern || "";
  orderSel.value = String(sym.order);
  depthSel.value = String(sym.depth);
  orderSel.disabled = !sym.pattern;
  depthSel.disabled = !sym.pattern;
}

/** Tactile Midjourney study ingredients & 4 continuous optical gradient sliders (live at 60fps in WebGL). */
function drawShaderConsole(vocab, state, url, stageGl, onCommit, library) {
  const host = $(".shader-console");
  if (!host) return;
  host.hidden = false;
  const g = state.baseGradients ?? SHADER_DEFAULTS;
  const hasStudy = Boolean(studySrcFor(vocab, state));
  const activeSref = state.params.sref ?? "";

  const studyStrip = node("div", { class: "study-strip", role: "group", "aria-label": "Midjourney study ingredients" }, [
    node("span", { class: "key" }, ["study"]),
    ...STUDY_INGREDIENTS.map((study) => {
      const pressed = !library.active && activeSref === study.id;
      const btn = node("button", { type: "button", class: "study-pill", "aria-pressed": String(pressed), title: `${study.note} (infuse into stage + --sref)` }, [
        node("img", { src: study.preview, alt: "", width: 24, height: 24, loading: "lazy" }),
        node("span", {}, [study.label]),
      ]);
      btn.addEventListener("click", () => {
        library.clear();
        if (pressed) {
          url.searchParams.delete("sref");
          url.searchParams.delete("infuse");
        } else {
          url.searchParams.set("sref", study.id);
          url.searchParams.delete("sref-url");
          if (!url.searchParams.has("infuse") || Number(url.searchParams.get("infuse")) <= 0) {
            url.searchParams.set("infuse", "0.55");
          }
        }
        onCommit();
      });
      return btn;
    }),
  ]);
  const file = node("input", { type: "file", accept: "image/png,image/jpeg,image/webp", class: "study-file", "aria-label": "Add a local render" });
  file.addEventListener("change", () => { if (file.files?.[0]) library.add(file.files[0]); });
  const local = node("div", { class: "local-studies" }, [
    node("label", { class: "study-add" }, ["+ add render", file]),
    ...library.items.map((item) => node("span", { class: "local-study" }, [
      node("button", { type: "button", "aria-pressed": String(item.id === library.active?.id), onclick: () => library.select(item.id) }, [item.name]),
      node("button", { type: "button", "aria-label": `Remove ${item.name}`, onclick: () => library.remove(item.id) }, ["×"]),
    ])),
    node("p", { class: "dock-note", role: "status" }, [library.message || "Images stay in this browser. Drop or paste an image to add it; remove it here."]),
    ...(library.active ? [node("button", { type: "button", onclick: () => library.usePalette() }, ["Use colors from render"]), node("button", { type: "button", onclick: () => library.export() }, ["Export study pack"]) ] : []),
  ]);
  const modes = node("div", { class: "study-modes", role: "group", "aria-label": "How the study meets the texture" }, [
    ...["infuse", "relight", "blend"].map((mode) => node("button", { type: "button", "aria-pressed": String(state.studyMode === mode), onclick: () => { url.searchParams.set("study-mode", mode); onCommit(); } }, [mode])),
  ]);

  const labels = {
    kintsugi: ["seam depth", "gold sheen", "glaze breath"],
    "stained-glass": ["came relief", "glass luster", "caustic drift"],
    "suminagashi-marbling": ["paper tooth", "wet sheen", "water drift"],
  }[state.layers[0]?.material?.slug] ?? ["relief", "luster", "drift"];
  const sliders = [
    { key: "infuse", label: "infusion", value: hasStudy ? g.infuse : 0, dim: !hasStudy, title: "Blend Midjourney study optics into the material (syncs --sw)" },
    { key: "relief", label: labels[0], value: g.relief, dim: false, title: "Continuous normal-map depth from flat honed to deeply sculpted" },
    { key: "luster", label: labels[1], value: g.luster, dim: false, title: "Continuous sheen from dry chalk matte to iridescent glaze" },
    { key: "drift", label: labels[2], value: g.drift, dim: false, title: "Subtle living caustic shimmer and parallax breath" },
  ];

  const grid = node("div", { class: "gradient-grid" }, sliders.map((s) => {
    const out = node("output", {}, [`${Math.round(s.value * 100)}%`]);
    const input = node("input", {
      type: "range",
      min: "0",
      max: "1",
      step: "0.01",
      value: String(s.value),
      "aria-label": s.label,
      title: s.title,
    });
    input.addEventListener("input", () => {
      const v = Number(input.value);
      out.textContent = `${Math.round(v * 100)}%`;
      if (s.key === "infuse" && !hasStudy && v > 0.02) {
        url.searchParams.set("sref", STUDY_INGREDIENTS[0].id);
        url.searchParams.set("infuse", v.toFixed(2));
        onCommit();
        return;
      }
      stageGl?.setLiveGradients(craftGradients(state.craft?.profile, state.craft?.values, { ...g, [s.key]: v }));
    });
    input.addEventListener("change", () => {
      const v = Number(input.value);
      url.searchParams.set(s.key, v.toFixed(2));
      if (s.key === "infuse" && hasStudy) {
        url.searchParams.set("sw", String(Math.round(50 + v * 700)));
      }
      onCommit();
    });
    return node("label", { class: "gradient-field", "data-dim": String(s.dim) }, [
      node("span", {}, [s.label]),
      input,
      out,
    ]);
  }));

  const mixOut = node("output", {}, [`${Math.round(state.paletteMix * 100)}%`]);
  const mixInput = node("input", { type: "range", min: "0", max: "1", step: "0.01", value: String(state.paletteMix), "aria-label": "Palette intensity" });
  mixInput.addEventListener("input", () => { const value = Number(mixInput.value); mixOut.textContent = `${Math.round(value * 100)}%`; stageGl?.setPaletteMix(value); });
  mixInput.addEventListener("change", () => { url.searchParams.set("palMix", Number(mixInput.value).toFixed(2)); onCommit(); });

  // UI jazz bar: playful, reversible improvisations over the 8-piece Midjourney reference pool.
  const sliceKeys = Object.keys(SOCIAL_SLICES);
  const studyModes = ["infuse", "relight", "blend"];
  const lampDirs = ["left", "above", "right", "below"];
  const riffStudy = (stride) => {
    const idx = STUDY_INGREDIENTS.findIndex((s) => s.id === activeSref);
    return STUDY_INGREDIENTS[(idx < 0 ? 0 : idx + stride) % STUDY_INGREDIENTS.length];
  };
  const jazzBar = node("div", { class: "jazz-bar", role: "group", "aria-label": "Midjourney reference pool jazz moves" }, [
    node("span", { class: "key" }, ["ui jazz"]),
    node("button", { type: "button", class: "jazz-btn jazz-btn--lead", title: "Sample the next Midjourney study with its paired symmetry cut and light", onclick: () => {
      library.clear();
      const next = riffStudy(3);
      const nextSeed = (((Math.imul(state.symmetry?.seed ?? 13, 1664525) + 1013904223) >>> 0) % 999_983) + 1;
      url.searchParams.set("sref", next.id);
      url.searchParams.delete("sref-url");
      url.searchParams.set("infuse", "0.58");
      url.searchParams.set("sw", "320");
      url.searchParams.set("pattern", next.cut || "seam");
      url.searchParams.set("seed", String(nextSeed));
      if (next.light) url.searchParams.set("light", slug(next.light));
      withTransition(onCommit);
    } }, ["riff pool"]),
    node("button", { type: "button", class: "jazz-btn", title: "Hold material and seed steady; trade Midjourney study, repeats, and lamp angle", onclick: () => {
      library.clear();
      const next = riffStudy(1);
      const orders = [6, 8, 5, 10, 4];
      const nextOrder = orders[(orders.indexOf(state.symmetry?.order ?? 6) + 1) % orders.length];
      const nextFrom = lampDirs[(lampDirs.indexOf(state.from) + 1) % lampDirs.length];
      url.searchParams.set("sref", next.id);
      url.searchParams.set("infuse", "0.52");
      url.searchParams.set("pattern", next.cut || "pane");
      url.searchParams.set("order", String(nextOrder));
      url.searchParams.set("from", nextFrom);
      withTransition(onCommit);
    } }, ["call & response"]),
    node("button", { type: "button", class: "jazz-btn", title: "Flip figure/ground study mode and cycle the social card slice", onclick: () => {
      const nextMode = studyModes[(studyModes.indexOf(state.studyMode) + 1) % studyModes.length];
      const nextSlice = sliceKeys[(sliceKeys.indexOf(state.slice) + 1) % sliceKeys.length];
      url.searchParams.set("study-mode", nextMode);
      url.searchParams.set("slice", nextSlice);
      if (!hasStudy) {
        url.searchParams.set("sref", STUDY_INGREDIENTS[4]?.id ?? STUDY_INGREDIENTS[0].id);
        url.searchParams.set("infuse", "0.55");
      }
      withTransition(onCommit);
    } }, ["invert slice"]),
    node("button", { type: "button", class: "jazz-btn", title: "Return to a calm, uninflected paper plate", onclick: () => {
      library.clear();
      for (const k of ["sref", "sref-url", "infuse", "pattern", "order", "depth", "from"]) url.searchParams.delete(k);
      url.searchParams.set("slice", "full");
      withTransition(onCommit);
    } }, ["quiet rest"]),
    node("span", { class: "jazz-note" }, [`${STUDY_INGREDIENTS.length} studies · ${state.slice}`]),
  ]);

  host.replaceChildren(studyStrip, jazzBar, local, modes, grid, node("label", { class: "gradient-field palette-mix" }, [node("span", {}, ["palette mix"]), mixInput, mixOut]));
}

/* ── the slide, the ladders, the prompts ─────────────────────── */

const figureOf = (iso) => dayNumber(iso) - dayNumber(`${iso.slice(0, 4)}-01-01`) + 1;

function drawSlide(vocab, state, onDay) {
  const brief = $(".mode-brief");
  if (brief) brief.textContent = vocab.views[state.view]?.brief ?? STUDIO_BRIEF;
  $(".slide .fig").textContent = `Fig. ${figureOf(state.day)}`;
  $(".slide .title").textContent = state.layers.map(({ material }) => material.word).join(" · ");
  const when = $(".slide .when");
  if (state.byDay && onDay) {
    const step = (delta, label) => node("button", { type: "button", class: "day-step", "aria-label": label, onclick: () => onDay(delta) }, [delta < 0 ? "‹" : "›"]);
    when.replaceChildren(step(-1, "Previous day"), document.createTextNode(` ${state.day} `), step(1, "Next day"));
  } else {
    when.textContent = state.byDay ? state.day : "";
  }
  const first = state.layers[0].material;
  $(".caption").textContent = [first.cls ? vocab.classes[first.cls].science : `${first.word}: a material of no listed class; the prompt takes the word as it is.`, state.gatheredFor ? `Gathered for ${state.gatheredFor}.` : ""].filter(Boolean).join(" ");
  const stillCtx = $(".still-context");
  if (stillCtx) {
    const { plain } = prompts(vocab, state);
    stillCtx.replaceChildren(
      node("p", { class: "still-prompt" }, [plain]),
      node("code", { class: "still-spw" }, [spwLine(state)]),
    );
  }
}

/** Two neighbours in a material's class: the words beside it. */
function neighbours(vocab, material) {
  if (!material.cls) return [];
  const kin = vocab.materials.filter((m) => m.cls === material.cls);
  const i = kin.findIndex((m) => m.slug === material.slug);
  return [kin[(i + 1) % kin.length], kin[(i + kin.length - 1) % kin.length]].filter((m, j, all) => m.slug !== material.slug && all.indexOf(m) === j);
}

function swapHref(state, index, other) {
  const path = state.layers.map(({ material, mark }, i) => `${mark === "?" ? "%3F" : mark}${i === index ? other.slug : material.slug}`).join("/");
  const view = decodeURIComponent(location.pathname.split("/").filter(Boolean)[0] ?? "").endsWith("@") ? `/${location.pathname.split("/").filter(Boolean)[0]}` : "";
  return `${view}/${path}${location.search}`;
}

/** Write an updated layers array back into url.pathname while preserving any view prefix. */
function writeLayersPath(url, state, nextLayers) {
  // Leaving the day writes its look into the query, so the picture the reader
  // had stays when the path starts naming materials.
  if (state.byDay) for (const key of DAY_KEYS) if (!url.searchParams.has(key)) url.searchParams.set(key, slug(state.ladders[key]));
  const view = state.view ? `/${state.view}@` : "";
  if (!nextLayers.length) { url.pathname = view ? `${view}/` : "/"; return; }
  const segments = nextLayers.map(({ material, mark }, i) => {
    const m = i === 0 ? "" : (mark === "?" ? "%3F" : mark);
    return `${m}${material.slug}`;
  });
  url.pathname = `${view}/${segments.join("/")}`;
}

/** Inline Material Layer Composer: inspect, reorder relations, remove, or stack new materials without editing the URL bar. */
function drawLayerBar(vocab, state, url, onUpdate) {
  const bar = $(".layer-bar");
  if (!bar) return;
  bar.hidden = false;
  const chips = state.layers.map(({ material, mark }, i) => {
    const items = [];
    if (i > 0) {
      const sel = node("select", { class: "rel-select", "aria-label": `Relation before ${material.word}` },
        Object.entries(vocab.relations).map(([sym, info]) => {
          const opt = node("option", { value: sym }, [`${sym || "·"} ${info.says}`]);
          if (sym === mark) opt.selected = true;
          return opt;
        }));
      sel.addEventListener("change", () => {
        const next = state.layers.map((l, idx) => (idx === i ? { ...l, mark: sel.value } : l));
        writeLayersPath(url, state, next);
        onUpdate();
      });
      items.push(sel);
    }
    items.push(node("span", { class: "layer-word" }, [material.word]));
    if (state.layers.length > 1) {
      const rm = node("button", { type: "button", class: "layer-remove", "aria-label": `Remove ${material.word}` }, ["×"]);
      rm.addEventListener("click", () => {
        const next = state.layers.filter((_, idx) => idx !== i);
        writeLayersPath(url, state, next);
        onUpdate();
      });
      items.push(rm);
    }
    return node("span", { class: "layer-chip" }, items);
  });
  const input = node("input", { type: "text", class: "layer-input", list: "material-list", placeholder: "Add material…", "aria-label": "Add material layer" });
  const addBtn = node("button", { type: "submit", class: "layer-add" }, ["+ add"]);
  const form = node("form", { class: "layer-form" }, [input, addBtn]);
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const key = slug(input.value);
    if (!key) return;
    const found = vocab.materials.find((m) => m.slug === key) ?? { word: input.value.trim(), slug: key, cls: null };
    const next = [...state.layers, { mark: state.layers.length ? "~" : "", material: found }];
    writeLayersPath(url, state, next);
    input.value = "";
    onUpdate();
  });
  const extras = [form];
  if (!state.byDay) {
    const reset = node("button", { type: "button", class: "layer-reset" }, ["today"]);
    reset.addEventListener("click", () => {
      writeLayersPath(url, state, []);
      onUpdate();
    });
    extras.push(reset);
  }
  bar.replaceChildren(node("span", { class: "key" }, ["layers"]), ...chips, ...extras);
}

/* ── configuration: ladders in three bands ────────────────────── */

const BANDS = [["look", ["scale", "light", "wear"]], ["make", ["process", "palette", "format", "lens"]], ["use", ["scene"]], ["story", ["beat", "trace"]], ["card", ["face", "tone"]]];

/** Each perspective brings its most useful controls to the picture. The studio keeps the complete set. */
const TUNE_KEYS = {
  minimalist: ["scale", "light", "palette"],
  "prompt-engineer": ["scale", "light", "process", "palette", "format", "lens"],
  "story-designer": ["scene", "beat", "trace", "light", "palette"],
};

/** One stepper per look. Tap the word to step forward, the mark beside it to step back. */
function drawTune(vocab, state, onStep) {
  const tune = $(".tune");
  if (!tune) return;
  tune.hidden = false;
  const stepper = (key) => {
    const words = vocab.ladders[key];
    const at = Math.max(0, words.indexOf(state.ladders[key]));
    const word = node("button", {
      type: "button", class: "step-word", role: "slider", "data-key": key, "data-step-word": key,
      "aria-label": key, "aria-valuemin": "0", "aria-valuemax": String(words.length - 1),
      "aria-valuenow": String(at), "aria-valuetext": state.ladders[key],
      "aria-describedby": "line-gesture-hint", title: "Drag sideways or tap to change",
    }, [state.ladders[key]]);
    bindSlotScrub(word, {
      selector: ".step-word", commit: "live",
      onStep: (k, dir) => onStep(k, dir, true, "tune"),
      onRelease: (k) => onStep(k, 0, false, "tune"),
      onTap: (k, e) => onStep(k, e.shiftKey ? -1 : 1, false, "tune"),
      onKey: (k, dir) => onStep(k, dir, false, "tune"),
    });
    return node("div", { class: "stepper" }, [
      node("span", { class: "key" }, [key]),
      node("button", { type: "button", "aria-label": `previous ${key}`, onclick: () => onStep(key, -1, false, "tune") }, ["‹"]),
      word,
    ]);
  };
  tune.replaceChildren(...(TUNE_KEYS[state.view] ?? [...DAY_KEYS, "palette"]).filter((key) => vocab.ladders[key]).map(stepper));
}

/**
 * While a finger is still on a slot, move the word, the sentence and the picture
 * without building the page again. Building it again would replace the slot the
 * finger is holding.
 */
function paintLive(vocab, state, slotKey, stageGl) {
  const craftKey = slotKey.startsWith("craft-") ? slotKey.slice(6) : null;
  const words = craftKey ? state.craft?.profile.dimensions.find((dim) => dim.key === craftKey)?.words ?? [] : vocab.ladders[slotKey] || [];
  const current = craftKey ? state.craft?.values[craftKey] : state.ladders[slotKey];
  const idx = Math.max(0, words.indexOf(current));
  for (const btn of document.querySelectorAll(`.spw-slot[data-key="${slotKey}"]`)) {
    btn.textContent = slug(current);
    btn.setAttribute("aria-valuenow", String(idx));
    btn.setAttribute("aria-valuetext", current);
    btn.classList.add("scrubbing");
  }
  for (const word of document.querySelectorAll(`[data-step-word="${slotKey}"]`)) {
    word.textContent = current;
    word.setAttribute("aria-valuenow", String(idx));
    word.setAttribute("aria-valuetext", current);
  }
  const prompt = $(".day-prompt");
  if (prompt) prompt.textContent = prompts(vocab, state).plain;
  const still = $(".still-spw");
  if (still) still.textContent = spwLine(state);
  drawStage(vocab, state, stageGl);
}

/** The phone panel's sentence, its line, style-ref/posture dock, and actions. The studio holds the rest. */
function drawPanel(vocab, state, onStep, onCycleView, onParam, stageGl, onPair) {
  const prompt = $(".day-prompt");
  const actions = $(".panel-actions");
  const lineHost = $(".panel-line");
  const dock = $(".prompt-dock");
  if (!prompt || !actions) return;
  const { midjourney, plain, srefFlag } = prompts(vocab, state);
  prompt.hidden = false;
  prompt.textContent = plain;
  if (lineHost && onStep) {
    lineHost.hidden = false;
    lineHost.replaceChildren(spwLineNode(vocab, state, onStep, onCycleView), node("p", { id: "line-gesture-hint", class: "line-gesture-hint" }, ["Drag ↔ to explore · tap for next · arrows to step"]));
  }
  if (dock && onParam && vocab.styleRefs && vocab.postures) {
    dock.hidden = false;
    const srefButtons = [
      node("button", { type: "button", class: "dock-chip", "aria-pressed": String(!state.params.sref && !state.params.srefCustom), onclick: () => onParam({ sref: null, "sref-url": null, sw: null }) }, ["off"]),
      ...Object.entries(vocab.styleRefs).map(([key, ref]) => node("button", {
        type: "button", class: "dock-chip", "aria-pressed": String(state.params.sref === key), title: ref.note,
        onclick: () => onParam({ sref: state.params.sref === key ? null : key, "sref-url": null }),
      }, [ref.preview ? node("img", { src: ref.preview, alt: "", width: 28, height: 28, loading: "lazy" }) : "", `${ref.sigil} ${ref.label}`])),
    ];
    const postureButtons = [
      node("button", { type: "button", class: "dock-chip", "aria-pressed": String(!state.posture), onclick: () => onParam({ posture: null }) }, ["plain"]),
      ...Object.entries(vocab.postures).map(([key, p]) => node("button", {
        type: "button", class: "dock-chip", "aria-pressed": String(state.posture === key), title: p.phrase,
        onclick: () => onParam({ posture: state.posture === key ? null : key }),
      }, [`${p.sigil} ${p.label}`])),
    ];
    const curSw = state.params.sw ?? (state.params.sref ? vocab.styleRefs[state.params.sref]?.sw : 250) ?? 250;
    const swSteps = [100, 250, 500, 750];
    const detSeed = (hash(`${spwLine(state)}|${state.posture ?? ""}|${state.params.sref ?? ""}`) % 4294967294) + 1;
    const flagButtons = [
      node("button", { type: "button", class: "dock-chip", "aria-pressed": String(state.params.sw !== null), title: "Cycle --sw style weight", onclick: () => onParam({ sw: String(swSteps[(swSteps.indexOf(curSw) + 1) % swSteps.length]), ...(state.params.sref || state.params.srefCustom ? {} : { sref: "self" }) }) }, [`--sw ${curSw}`]),
      node("button", { type: "button", class: "dock-chip", "aria-pressed": String(state.params.raw), title: "Toggle --raw", onclick: () => onParam({ raw: state.params.raw ? null : "1" }) }, ["--raw"]),
      node("button", { type: "button", class: "dock-chip", "aria-pressed": String(state.params.v82), title: "Pin --v 8.2", onclick: () => onParam({ v: state.params.v82 ? null : "8.2" }) }, ["--v 8.2"]),
      node("button", { type: "button", class: "dock-chip", "aria-pressed": String(state.params.seed !== null), title: "Lock deterministic --seed from this material line", onclick: () => onParam({ seed: state.params.seed !== null ? null : String(detSeed) }) }, [state.params.seed !== null ? `--seed ${state.params.seed}` : "--seed"]),
    ];
    const references = node("div", { class: "dock-group" }, [
      node("div", { class: "dock-row" }, [node("span", { class: "dock-label" }, ["sref"]), ...srefButtons]),
      ...(state.params.sref ? [node("p", { class: "dock-note" }, [
        vocab.styleRefs[state.params.sref].note,
        ...(vocab.styleRefs[state.params.sref].preview ? [" · ", node("a", { href: vocab.styleRefs[state.params.sref].url, target: "_blank", rel: "noopener" }, ["view reference"])] : []),
      ])] : []),
    ]);
    const material = state.layers[0]?.material;
    const treatment = materialTreatment(material);
    const suggestion = treatment ? node("button", {
      type: "button", class: "material-suggestion", title: `Sets palette, light and process for ${material.word}`,
      onclick: () => onParam(Object.fromEntries(Object.entries(treatment).map(([key, value]) => [key, slug(value)]))),
    }, [`Try ${treatment.palette} · ${treatment.light} ↗`]) : "";
    const craft = state.craft ? node("div", { class: "craft-bar", role: "group", "aria-label": `${material.word} craft` }, [
      node("span", { class: "key" }, [`${material.word} craft`]),
      ...state.craft.profile.dimensions.map(({ key }) => node("span", { class: "craft-field" }, [
        node("span", { class: "craft-label" }, [`${key} `]), spwSlotButton(vocab, state, `craft-${key}`, onStep),
      ])),
      ...(state.craft.profile.pairing && !state.layers.some(({ material: item }) => item.slug === state.craft.profile.pairing) ? [node("button", { type: "button", class: "craft-pair", onclick: () => onPair(state.craft.profile.pairing) }, [`pair + ${state.craft.profile.pairing.replaceAll("-", " ")}`])] : []),
    ]) : "";
    const refInput = node("input", { type: "text", class: "reference-input", placeholder: "Paste a URL, style code or Midjourney prompt", value: state.params.srefCustom ?? "", "aria-label": "Public Midjourney image URL, style code or prompt" });
    const refStatus = node("span", { class: "dock-note", role: "status" }, ["Use a public HTTPS image or a numeric style code. External references appear in the prompt, not the preview."]);
    const refForm = node("form", { class: "reference-form" }, [refInput, node("button", { type: "submit", title: "Use this reference" }, ["use"]), refStatus]);
    refForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const changes = parseMidjourneyInput(refInput.value);
      if (!Object.keys(changes).length) { refStatus.textContent = "Enter a public HTTPS image URL, numeric style code, or prompt with supported flags."; return; }
      onParam(changes);
    });
    const posture = node("div", { class: "dock-row" }, [node("span", { class: "dock-label" }, ["posture"]), ...postureButtons]);
    const flags = node("div", { class: "dock-row" }, [node("span", { class: "dock-label" }, ["mj"]), ...flagButtons]);
    dock.replaceChildren(suggestion, craft, ...(state.view === "story-designer" ? [posture, references, refForm, flags] : [references, refForm, posture, flags]));
  }
  const studio = node("button", {
    type: "button",
    class: "studio-toggle",
    "aria-pressed": String(document.body.classList.contains("studio-open")),
    onclick: () => {
      const open = document.body.classList.toggle("studio-open");
      if (!open) window.scrollTo(0, 0);
      drawStage(vocab, state, stageGl);
      // The ladders were drawn while hidden, with no width to centre in; now they have one.
      if (open) centreRungs($(".ladders"));
      studio.setAttribute("aria-pressed", String(open));
      studio.textContent = open ? "picture" : "studio";
    },
  }, [document.body.classList.contains("studio-open") ? "picture" : "studio"]);
  actions.hidden = false;
  actions.replaceChildren(
    copyButton("MJ", midjourney, "Copy the Midjourney prompt"),
    ...(srefFlag ? [copyButton("sref", srefFlag, "Copy --sref")] : []),
    studio,
  );
}

/** What a ladder's current word adds to the sentence, said beside it. */
function phraseOf(vocab, key, word) {
  if (key === "format") return `${vocab.formats[word].lead} … ${vocab.formats[word].params}`;
  if (key === "face") return `the square card's band says the ${word}`;
  if (key === "tone") return `the band is ${word}`;
  return vocab.phrases[key]?.[word] || "adds nothing";
}

/**
 * Each ladder is a row of words, a radio group the arrow keys walk. The phrase it
 * adds stands beside it; a lock keeps it through "roll all". Every choice is
 * written into the address, so a configuration is a link.
 */
/** On a phone each ladder is one row that scrolls sideways; bring its word to the middle without moving the page. */
function centreRungs(section) {
  for (const rungs of section.querySelectorAll(".rungs[role=radiogroup]")) {
    if (rungs.scrollWidth <= rungs.clientWidth) continue;
    const on = rungs.querySelector('[aria-checked="true"]');
    if (on) rungs.scrollLeft = on.offsetLeft - (rungs.clientWidth - on.offsetWidth) / 2;
  }
}

/** Ladders the picture draws, so pointing at one of their words can show it before the click. */
const STAGE_KEYS = new Set(["scale", "light", "wear", "process", "palette", "format", "scene"]);

function drawLadders(vocab, state, locks, set, preview = null) {
  const section = $(".ladders");
  section.hidden = false;
  const ladder = (key) => {
    const words = vocab.ladders[key];
    const rungs = words.map((word) => node("button", {
      type: "button", role: "radio", tabIndex: word === state.ladders[key] ? 0 : -1,
      "aria-checked": String(word === state.ladders[key]), onclick: () => set({ [key]: slug(word) }),
      onpointerenter: (event) => { if (event.pointerType === "mouse") preview?.(key, word); },
      onpointerleave: (event) => { if (event.pointerType === "mouse") preview?.(key, null); },
    }, [key === "palette" && vocab.palettes[word] ? node("span", { class: "palette-ribbon", "aria-hidden": "true" }, vocab.palettes[word].map((color) => { const stop = node("i"); stop.style.backgroundColor = color; return stop; })) : "", word]));
    const group = node("div", { class: "rungs", role: "radiogroup", "aria-label": key }, rungs);
    group.addEventListener("keydown", (event) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
      if (!step) return;
      event.preventDefault();
      const next = words[(words.indexOf(state.ladders[key]) + step + words.length) % words.length];
      set({ [key]: slug(next) }, key);
    });
    const locked = locks.has(key);
    // The name and its two tools sit together, so "keep" and "roll" are read with the ladder they act on.
    return node("div", { class: `ladder${locked ? " locked" : ""}`, "data-key": key }, [
      node("div", { class: "ladder-head" }, [
        node("span", { class: "key" }, [key]),
        node("span", { class: "tools" }, [
          node("button", { type: "button", class: "lock", "aria-pressed": String(locked), title: locked ? `${key} is kept through roll all` : `keep ${key} through roll all`, onclick: () => set({ lock: key }) }, [locked ? "kept" : "keep"]),
          node("button", { type: "button", class: "roll", title: `a different ${key}`, disabled: locked, onclick: () => { const others = words.filter((w) => w !== state.ladders[key]); set({ [key]: slug(others[Math.floor(Math.random() * others.length)]) }); } }, ["roll"]),
          // The light's direction is turned on attention.productions with its lamp; its link back carries from=.
          ...(key === "light" ? [
            node("a", { class: "lamp", href: shotHrefOf(state), title: "Turn this light with attention.productions' lamp; its link back brings the direction here" }, ["lamp ↗"]),
            ...(state.from ? [node("button", { type: "button", class: "lamp-clear", title: `clear the lamp: the light falls ${vocab.lightFrom[state.from].says}`, onclick: () => set({ from: null }) }, [`${state.from} ✕`])] : []),
          ] : []),
        ]),
      ]),
      node("div", { class: "rung-column" }, [group, node("span", { class: "phrase" }, [`→ ${phraseOf(vocab, key, state.ladders[key])}${key === "light" && state.from ? ` ${vocab.lightFrom[state.from].says}` : ""}${key === "scene" && state.ladders.format === "tile" ? " · seen in place on a plate or sheet" : ""}`])]),
    ]);
  };
  section.replaceChildren(
    ...BANDS.map(([band, keys]) => node("div", { class: `band band-${band}` }, [node("h2", { class: "band-name" }, [band]), ...keys.map(ladder)])),
    node("div", { class: "band" }, [
      node("h2", { class: "band-name" }, ["swap"]),
      node("div", { class: "ladder neighbours" }, [
        node("div", { class: "ladder-head" }, [
          node("span", { class: "key" }, ["kin"]),
          node("span", { class: "tools" }, [node("button", { type: "button", class: "roll all", title: "roll every ladder not kept", onclick: () => set(null) }, ["roll all"])]),
        ]),
        node("div", { class: "rungs" }, state.layers.flatMap(({ material }, i) => neighbours(vocab, material).map((other) => node("a", { href: swapHref(state, i, other) }, [`${material.word} → ${other.word}`])))),
      ]),
    ]),
  );
  centreRungs(section);
}

/* ── pivots: moves that teach a technique ────────────────────── */

/** Techniques tried, kept in this browser only, shown and forgettable. */
function learned() { try { return new Set(JSON.parse(localStorage.getItem(LEARNED) ?? "[]")); } catch { return new Set(); } }
function learn(id) { try { const tried = learned(); tried.add(id); localStorage.setItem(LEARNED, JSON.stringify([...tried])); } catch { /* a private window keeps nothing */ } }
function forget() { try { localStorage.removeItem(LEARNED); } catch { /* nothing kept */ } }

function pivotValue(state, id) {
  return { chaos: state.params.chaos, weird: state.params.weird, stylize: state.params.stylize, seed: state.params.seed, sw: state.params.sw,
    raw: state.params.raw ? "on" : null, v82: state.params.v82 ? "8.2" : null, sref: state.params.sref, posture: state.posture,
    permute: state.perm, weigh: state.weigh ? "on" : null,
    tile: state.ladders.format === "tile" ? "on" : null, exclude: state.exclude || null,
    lens: state.ladders.lens !== "none" ? state.ladders.lens : null }[id] ?? null;
}

function drawPivots(vocab, state, pivot) {
  const section = $(".pivots");
  section.hidden = false;
  const tried = learned();
  section.replaceChildren(
    node("h2", { class: "band-name" }, ["pivot"]),
    node("div", { class: "pivot-row" }, vocab.pivots.map((p) => {
      const t = vocab.techniques[p.technique];
      const value = pivotValue(state, p.id);
      return node("div", { class: `pivot${value !== null ? " set" : ""}` }, [
        node("button", { type: "button", onclick: () => { learn(p.technique); pivot(p); } }, [p.label, value !== null ? node("span", { class: "value" }, [` ${value}`]) : ""]),
        node("span", { class: "says" }, [p.says]),
        node("span", { class: "technique" }, [node("code", {}, [t.syntax]), ` ${t.note} `, node("a", { href: t.source, rel: "noopener", target: "_blank" }, ["source"])]),
      ]);
    })),
    node("div", { class: "learned" }, [
      node("span", { class: "key" }, ["learned here"]),
      ...Object.entries(vocab.techniques).map(([id, t]) => node("span", { class: `chip${tried.has(id) ? " tried" : ""}`, title: `${t.syntax}: ${t.note}` }, [t.name])),
      node("span", { class: "count" }, [`${[...tried].filter((id) => id in vocab.techniques).length} of ${Object.keys(vocab.techniques).length} tried, kept in this browser`]),
      node("button", { type: "button", onclick: () => { forget(); pivot(null); } }, ["forget"]),
    ]),
  );
}

/** Apply one pivot to the address. */
function applyPivot(vocab, state, url, p) {
  const q = url.searchParams;
  const cycle = (key, steps, fallback) => {
    const current = state.params[key] ?? fallback;
    const next = steps[(steps.indexOf(current) + 1) % steps.length] ?? steps[0];
    if (next === fallback) q.delete(key); else q.set(key, String(next));
  };
  if (p.id === "invert") {
    const marks = state.layers.map(({ mark }) => (mark === "?" ? "%3F" : mark));
    const view = state.view ? `/${state.view}@` : "";
    url.pathname = `${view}/${state.layers.map(({ material }) => material.slug).reverse().map((word, i) => `${marks[i]}${word}`).join("/")}`;
  } else if (p.id === "tile") {
    q.set("format", state.ladders.format === "tile" ? "plate" : "tile");
  } else if (p.id === "exclude") {
    const first = state.layers[0]?.material;
    const pool = first?.cls ? vocab.classes[first.cls].qualities : ["glare", "grain", "blur"];
    const next = pool[pool.indexOf(state.exclude) + 1];
    if (next) q.set("exclude", next); else q.delete("exclude");
  } else if (p.id === "permute") {
    const keys = ["light", "scale", "process", "scene", "lens"];
    const next = keys[(keys.indexOf(state.perm) + 1)];
    if (next) q.set("perm", next); else q.delete("perm");
  } else if (p.id === "weigh" || p.id === "raw") {
    if (q.has(p.id)) q.delete(p.id); else q.set(p.id, "1");
  } else if (p.id === "v82") {
    if (q.get("v") === "8.2") q.delete("v"); else q.set("v", "8.2");
  } else if (p.id === "sref") {
    const keys = Object.keys(vocab.styleRefs ?? { self: 1, random: 1 });
    const next = keys[keys.indexOf(state.params.sref) + 1];
    if (next) q.set("sref", next); else q.delete("sref");
  } else if (p.id === "posture") {
    const keys = Object.keys(vocab.postures ?? {});
    const next = keys[keys.indexOf(state.posture) + 1];
    if (next) q.set("posture", next); else q.delete("posture");
  } else if (p.id === "seed") {
    q.set("seed", String(Math.floor(Math.random() * 4294967295)));
  } else if (p.id === "lens") {
    const others = vocab.ladders.lens.filter((w) => w !== state.ladders.lens && w !== "none");
    q.set("lens", slug(others[Math.floor(Math.random() * others.length)]));
  } else if (p.steps) {
    cycle(p.id, p.steps, p.id === "stylize" ? 100 : 0);
  }
}

/* ── the card: one composition across its modes ──────────────── */

/** A button that copies, and says so for a moment. */
function copyButton(label, text, title = "") {
  const button = node("button", { type: "button", class: "action", ...(title ? { title } : {}) }, [label]);
  button.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(text); button.textContent = "copied"; } catch { button.textContent = "select"; }
    setTimeout(() => { button.textContent = label; }, 640);
  });
  return button;
}

/** A reading made here, in the browser, and handed over as a file. */
function takeAs(ext, filename, text, type) {
  return node("button", { type: "button", class: "ext", onclick: () => {
    const link = node("a", { href: URL.createObjectURL(new Blob([text], { type })), download: `${filename}.${ext}` });
    document.body.append(link);
    link.click();
    link.remove();
  } }, [`.${ext}`]);
}

/* ── the square style card: one composition, marked with its day ── */

const TONES = { paper: { band: "#f2f0eb", ink: "#1d1d1b", mark: "#c8402a" }, ink: { band: "#1d1d1b", ink: "#f2f0eb", mark: "#ef6a52" }, signal: { band: "#c8402a", ink: "#fdfcf8", mark: "#1d1d1b" } };

/** What the band says, by the face ladder. */
function faceText(vocab, state) {
  const { plain } = prompts(vocab, state);
  return { title: state.layers.map(({ material }) => material.word).join(" · "), prompt: plain, spw: spwLine(state),
    facets: Object.keys(vocab.ladders).filter((k) => !["face", "tone"].includes(k)).map((k) => state.ladders[k]).filter((w) => w !== "none" && w !== "as drawn").join(" · ") }[state.ladders.face];
}

/** Words broken into lines of about n characters, for SVG text. */
const lines = (text, n) => text.split(" ").reduce((out, word) => { const last = out[out.length - 1]; if (last && (last + " " + word).length <= n) out[out.length - 1] = `${last} ${word}`; else out.push(word); return out; }, []);
const esc = (text) => String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** The card as one SVG file at the selected social frame ratio. */
function styleCardSvg(vocab, state, address) {
  const tone = TONES[state.ladders.tone];
  const { w, h } = SOCIAL_FRAMES[state.frame] ?? SOCIAL_FRAMES.square;
  const layers = [...$(".layers").children].map((layer) => `<div xmlns="http://www.w3.org/1999/xhtml" style="${esc(`position:absolute;inset:0;background-repeat:repeat;${layer.style.cssText.replaceAll('url("/', `url("${ORIGIN}/`)}`)}"></div>`).join("");
  const text = faceText(vocab, state);
  const big = state.ladders.face === "title";
  const split = state.slice === "split";
  const pad = Math.round(w * 0.045);
  const colW = split ? Math.round(w * 0.38) : w;
  const chars = big ? Math.max(14, Math.round(colW / 38)) : Math.max(24, Math.round(colW / 22));
  const body = lines(text, chars).slice(0, big ? 4 : 6);
  const size = big ? Math.round(Math.min(w, h) * 0.056) : Math.round(Math.min(w, h) * 0.031);
  const lead = Math.round(size * 1.24);
  const artW = split ? Math.round(w * 0.62) : w;
  const bandTop = split ? 88 : h - Math.round(h * 0.09) - body.length * lead - 34;
  const textX = split ? artW + pad : pad;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<defs><filter id="material" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">${filterMarkup(state, vocab.palettes, vocab.lightFrom)}</filter></defs>
<rect width="${w}" height="${h}" fill="${tone.band}"/>
<foreignObject x="0" y="0" width="${artW}" height="${h}"><div xmlns="http://www.w3.org/1999/xhtml" style="position:relative;width:${artW}px;height:${h}px;filter:url(#material)">${layers}</div></foreignObject>
<rect x="${split ? artW : 0}" y="0" width="${colW}" height="88" fill="${tone.band}"/>
<text x="${textX}" y="56" font-family="ui-monospace, Menlo, monospace" font-size="26" letter-spacing="3" fill="${tone.mark}">FIG. ${figureOf(state.day)}</text>
<text x="${w - pad}" y="56" text-anchor="end" font-family="ui-monospace, Menlo, monospace" font-size="26" letter-spacing="3" fill="${tone.ink}">${state.day}</text>
<rect x="${split ? artW : 0}" y="${bandTop}" width="${colW}" height="${h - bandTop}" fill="${tone.band}"/>
${body.map((line, i) => `<text x="${textX}" y="${bandTop + Math.round(size * 1.45) + i * lead}" font-family="Georgia, serif" font-size="${size}" fill="${tone.ink}">${esc(line)}</text>`).join("\n")}
<text x="${textX}" y="${h - 28}" font-family="ui-monospace, Menlo, monospace" font-size="20" fill="${tone.mark}">${esc(address.replace(/^https?:\/\//, "").slice(0, split ? 36 : 80))}</text>
</svg>
`;
}

/** Rasterize the active social frame preset directly to PNG (no foreignObject issues when posting). */
async function exportSocialPng(vocab, state, address, filename) {
  const { w, h } = SOCIAL_FRAMES[state.frame] ?? SOCIAL_FRAMES.square;
  const tone = TONES[state.ladders.tone];
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const loadImg = (src) => new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
  const coverDraw = (img, x, y, dw, dh) => {
    if (!img) return;
    const r = Math.max(dw / img.width, dh / img.height);
    const sw = dw / r, sh = dh / r;
    ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, dw, dh);
  };
  const tileDraw = (img, x, y, dw, dh) => {
    if (!img) return;
    const pat = ctx.createPattern(img, "repeat");
    if (!pat) return coverDraw(img, x, y, dw, dh);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, dw, dh);
    ctx.clip();
    ctx.fillStyle = pat;
    ctx.fillRect(x, y, dw, dh);
    ctx.restore();
  };

  const primary = state.layers.find(({ material }) => material.cls)?.material ?? null;
  const studyUrl = studySrcFor(vocab, state);
  const symSvg = state.symmetry?.pattern ? patternSvg({ ...state.symmetry, stroke: tone.ink }) : "";
  const symUrl = symSvg ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(symSvg)}` : "";
  const [matImg, studyImg, symImg] = await Promise.all([
    loadImg(primary ? `/${primary.slug}.png` : ""),
    loadImg(studyUrl),
    loadImg(symUrl),
  ]);

  ctx.fillStyle = tone.band;
  ctx.fillRect(0, 0, w, h);

  const split = state.slice === "split";
  const inset = state.slice === "inset";
  const filmstrip = state.slice === "filmstrip";
  const corner = state.slice === "corner";
  const pad = Math.round(w * 0.045);
  const headerH = Math.round(Math.min(w, h) * 0.082);
  const text = faceText(vocab, state);
  const big = state.ladders.face === "title";
  const colW = split ? Math.round(w * 0.38) : (corner ? Math.round(w * 0.78) : w);
  const fontSize = big ? Math.round(Math.min(w, h) * 0.054) : Math.round(Math.min(w, h) * 0.03);
  const lineH = Math.round(fontSize * 1.28);
  const bodyLines = lines(text, big ? Math.max(14, Math.round(colW / (fontSize * 0.58))) : Math.max(22, Math.round(colW / (fontSize * 0.56)))).slice(0, big ? 4 : 6);
  const footerH = Math.round(bodyLines.length * lineH + Math.min(w, h) * 0.11);

  const drawComposite = (x, y, dw, dh) => {
    tileDraw(matImg, x, y, dw, dh);
    if (studyImg) {
      ctx.save();
      ctx.globalAlpha = Math.max(0.42, state.baseGradients?.infuse ?? 0.55);
      coverDraw(studyImg, x, y, dw, dh);
      ctx.restore();
    }
    if (symImg) {
      const s = Math.min(dw, dh) * 0.86;
      ctx.save();
      ctx.globalAlpha = 0.78;
      ctx.drawImage(symImg, x + (dw - s) / 2, y + (dh - s) / 2, s, s);
      ctx.restore();
    }
  };

  if (filmstrip) {
    const y = headerH, dh = h - headerH - footerH, gap = 6, pw = (w - gap * 2) / 3;
    tileDraw(matImg, 0, y, pw, dh);
    coverDraw(studyImg || matImg, pw + gap, y, pw, dh);
    drawComposite((pw + gap) * 2, y, pw, dh);
  } else if (split) {
    drawComposite(0, 0, Math.round(w * 0.62), h);
  } else if (inset) {
    const mx = Math.round(w * 0.06), my = headerH + Math.round(h * 0.025);
    const dw = w - mx * 2, dh = h - my - footerH - Math.round(h * 0.025);
    drawComposite(mx, my, dw, dh);
    ctx.strokeStyle = tone.ink;
    ctx.globalAlpha = 0.28;
    ctx.lineWidth = 2;
    ctx.strokeRect(mx, my, dw, dh);
    ctx.globalAlpha = 1;
  } else {
    drawComposite(0, 0, w, h);
  }

  // Register bar + typographic band
  const bandX = split ? Math.round(w * 0.62) : (corner ? Math.round(w * 0.11) : 0);
  const bandW = split ? w - bandX : (corner ? Math.round(w * 0.78) : w);
  if (!corner) {
    ctx.fillStyle = tone.band;
    ctx.fillRect(split ? bandX : 0, 0, split ? bandW : w, headerH);
    ctx.fillRect(bandX, split ? headerH : h - footerH, bandW, split ? h - headerH : footerH);
  } else {
    const cy = Math.round(h * 0.16), ch = Math.round(h * 0.68);
    ctx.fillStyle = tone.band;
    ctx.globalAlpha = 0.92;
    ctx.fillRect(bandX, cy, bandW, ch);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = tone.ink;
    ctx.globalAlpha = 0.25;
    ctx.lineWidth = 2;
    ctx.strokeRect(bandX, cy, bandW, ch);
    ctx.globalAlpha = 1;
  }

  const monoSize = Math.round(Math.min(w, h) * 0.023);
  ctx.font = `600 ${monoSize}px ui-monospace, Menlo, monospace`;
  ctx.fillStyle = tone.mark;
  const markX = split ? bandX + pad : (corner ? bandX + pad : pad);
  const markY = corner ? Math.round(h * 0.16) + monoSize + pad : Math.round(headerH * 0.64);
  ctx.fillText(`FIG. ${figureOf(state.day)}`, markX, markY);
  ctx.fillStyle = tone.ink;
  ctx.textAlign = "right";
  ctx.fillText(state.day, (corner ? bandX + bandW : w) - pad, markY);
  ctx.textAlign = "left";

  ctx.font = `${big ? 500 : 400} ${fontSize}px Georgia, serif`;
  ctx.fillStyle = tone.ink;
  const textStartY = split
    ? Math.round(h * 0.44) - Math.round((bodyLines.length * lineH) / 2)
    : corner
      ? Math.round(h * 0.5) - Math.round((bodyLines.length * lineH) / 2)
      : h - footerH + Math.round(fontSize * 1.45);
  bodyLines.forEach((line, i) => ctx.fillText(line, markX, textStartY + i * lineH));

  ctx.font = `500 ${Math.round(monoSize * 0.85)}px ui-monospace, Menlo, monospace`;
  ctx.fillStyle = tone.mark;
  const footY = corner ? Math.round(h * 0.84) - pad : h - Math.round(monoSize * 1.1);
  ctx.fillText(address.replace(/^https?:\/\//, "").slice(0, split ? 34 : 72), markX, footY);

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) return;
  const href = URL.createObjectURL(blob);
  const link = node("a", { href, download: `${filename}-${state.frame}-${state.slice}.png` });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(href), 1500);
}

/** The social card preview + framing & slice preset studio. */
function drawStyleCard(vocab, state, url, address, filename, onCommit) {
  const tone = TONES[state.ladders.tone];
  const studyUrl = studySrcFor(vocab, state);
  const symSvg = state.symmetry?.pattern ? patternSvg({ ...state.symmetry, stroke: "currentColor" }) : "";

  const makeArt = () => {
    if (state.slice === "filmstrip") {
      const p1 = node("div", { class: "style-pane" }, [$(".layers").cloneNode(true)]);
      const p2 = node("div", { class: "style-pane" }, [studyUrl ? node("img", { src: studyUrl, alt: "" }) : $(".layers").cloneNode(true)]);
      const p3Fold = node("div", { class: "style-fold", "aria-hidden": "true" });
      if (symSvg) p3Fold.innerHTML = symSvg;
      const p3 = node("div", { class: "style-pane" }, [$(".layers").cloneNode(true), p3Fold]);
      return node("div", { class: "style-art" }, [p1, p2, p3]);
    }
    const children = [$(".layers").cloneNode(true)];
    if (studyUrl) children.push(node("img", { class: "style-study", src: studyUrl, alt: "" }));
    const fold = node("div", { class: "style-fold", "aria-hidden": "true" });
    if (symSvg) fold.innerHTML = symSvg;
    children.push(fold);
    return node("div", { class: "style-art" }, children);
  };

  const card = node("figure", { class: `style-card face-${state.ladders.face} frame-${state.frame} slice-${state.slice}`, "aria-label": `${SOCIAL_FRAMES[state.frame]?.label ?? "Square"} style card` }, [
    makeArt(),
    node("figcaption", { class: "style-mark" }, [node("span", {}, [`Fig. ${figureOf(state.day)}`]), node("span", {}, [state.day])]),
    node("p", { class: "style-band" }, [faceText(vocab, state)]),
  ]);
  card.style.setProperty("--band", tone.band);
  card.style.setProperty("--band-ink", tone.ink);
  card.style.setProperty("--band-mark", tone.mark);
  card.style.setProperty("--study-alpha", studyUrl ? String(Math.max(0.4, state.baseGradients?.infuse ?? 0.55)) : "0");

  const studio = node("div", { class: "social-studio", role: "group", "aria-label": "Social framing and slice presets" }, [
    node("div", { class: "social-row" }, [
      node("span", { class: "key" }, ["frame"]),
      ...Object.entries(SOCIAL_FRAMES).map(([key, info]) => node("button", {
        type: "button",
        class: "social-chip",
        "aria-pressed": String(state.frame === key),
        onclick: () => {
          url.searchParams.set("frame", key);
          withTransition(onCommit);
        },
      }, [info.label])),
      node("button", {
        type: "button",
        class: "social-chip social-export",
        onclick: () => { void exportSocialPng(vocab, state, address, filename); },
      }, [`save ${SOCIAL_FRAMES[state.frame]?.w}×${SOCIAL_FRAMES[state.frame]?.h} png`]),
    ]),
    node("div", { class: "social-row" }, [
      node("span", { class: "key" }, ["slice"]),
      ...Object.entries(SOCIAL_SLICES).map(([key, label]) => node("button", {
        type: "button",
        class: "social-chip",
        "aria-pressed": String(state.slice === key),
        onclick: () => {
          url.searchParams.set("slice", key);
          withTransition(onCommit);
        },
      }, [label])),
    ]),
  ]);

  return [studio, node("div", { class: "social-stage" }, [card])];
}

/**
 * The composition framed on attention.productions. It reads these in texture's
 * words (scale as its shot, format as its frame) as its nearest rungs; light,
 * wear and process are words it holds as they are, so the look arrives whole.
 */
function shotHrefOf(state) {
  const primary = state.layers.find(({ material }) => material.cls)?.material ?? null;
  // The layers as texture writes them (/vellum/~moss); attention.productions reads them as one composite subject.
  const layers = state.layers.map(({ material, mark }) => `${mark === "?" ? "%3F" : mark}${material.slug}`).join("/");
  const query = [...[["shot", "scale"], ["light", "light"], ["ratio", "format"], ["wear", "wear"], ["process", "process"], ["palette", "palette"]]
    .map(([theirs, ours]) => `${theirs}=${slug(state.ladders[ours])}`), ...(state.from ? [`from=${state.from}`] : []), "via=texture.website",
    // The address left behind, so attention.productions' way back changes only what was tuned there.
    `back=${encodeURIComponent(location.pathname + location.search)}`].join("&");
  return `https://attention.productions/${layers}?${primary ? `material=${primary.slug}&` : ""}${query}`;
}

/** Teal Stripes Vibes' seed for a light: a lamp through teal glass, a harbor at dusk, ink on a ledger line. */
const SEED_BY_LIGHT = { lamplight: "lantern", "raking dawn": "lantern", "sodium night": "harbor", overcast: "harbor", noon: "ledger" };

/**
 * The set's ring and the set's pinch on words. The ring asks what to carry when
 * it opens, so each site receives the composition as it stands: framed as a
 * shot, held on the canvas, taken apart on spw.quest, captioned on the stripes.
 */
function joinTheSet(vocab, url) {
  const currentSnippet = () => (vocab ? spwLine(stateOf(url, vocab)) : "");
  mountSetRing("texture.website", () => {
    if (!vocab) return {};
    const state = stateOf(url, vocab);
    const line = spwLine(state);
    const words = state.layers.map(({ material }) => material.word).join(" · ");
    const seed = SEED_BY_LIGHT[state.ladders.light] ?? "ledger";
    const questHref = !line.includes("\n") && line.length <= 200
      ? `https://spw.quest/pivot?line=${encodeURIComponent(line)}`
      : `https://spw.quest/build#spw64=${spw64(line)}`;
    return {
      "attention.productions": { href: shotHrefOf(state), says: `${words}, framed as a shot at this distance and light` },
      "factshift.center": { href: `https://factshift.center/?spw=${encodeURIComponent(line)}`, says: "this composition's line, held on the canvas" },
      "spw.quest": { href: questHref, says: "this line, to pivot and develop a slot at a time" },
      "tealstripesvibes.com": { href: `https://tealstripesvibes.com/${seed}?say=${encodeURIComponent(words.slice(0, 60))}`, says: `${seed}'s stripes, captioned "${words}"` },
    };
  }, { getSnippet: currentSnippet });
  // Opt-in copy pinch via Tune; explicit Copy controls scale text independently of the material stage.
  mountTextScale(document.querySelector("main"), { ignore: ".stage" });
}

function drawCard(vocab, state, url, address, onStep, onCycleView, onCommit) {
  const { midjourney, plain } = prompts(vocab, state);
  const line = spwLine(state);
  const name = state.layers.map(({ material, mark }) => `${mark === "?" ? "q" : mark === "." ? "" : mark}${material.slug}`).join("").replace(/[^a-z0-9~*^=@!%-]/g, "") || "texture";
  // The facets that shape the prompt, leaving out the card's own and any left at none.
  const images = state.layers.filter(({ material }) => material.cls).map(({ material }) => imageOf(material));
  const facets = Object.keys(vocab.ladders).filter((key) => !["face", "tone"].includes(key)).map((key) => state.ladders[key]).filter((word) => word !== "none" && word !== "as drawn");
  const json = JSON.stringify({ address, layers: state.layers.map(({ material, mark }) => ({ word: material.word, class: material.cls, mark })), ladders: state.ladders, prompts: { midjourney, plain }, spw: line }, null, 2);
  const md = `## ${state.layers.map(({ material }) => material.word).join(" · ")}\n\n${plain}\n\n\`\`\`\n${midjourney}\n\`\`\`\n\n\`${line}\`\n\n${address}\n`;
  const spwFile = `#>texture_card\n#:texture #!${state.ladders.format}\n\n${line}\n\nprompt: "${plain.replaceAll('"', "'")}"\naddress: "${address}"\n`;
  const primaryListed = state.layers.find(({ material }) => material.cls)?.material ?? null;
  const cssSnippet = primaryListed
    ? `background-image: url("${imageOf(primaryListed)}");\nbackground-size: ${PERIOD[state.ladders.scale] * 8}px ${PERIOD[state.ladders.scale] * 8}px;\nbackground-repeat: repeat;`
    : "";
  const shotHref = shotHrefOf(state);
  const canvasHref = `https://factshift.center/?spw=${encodeURIComponent(line)}`;
  const questHref = `https://spw.quest/build?script=${encodeURIComponent(line)}`;
  const thumb = node("div", { class: "thumb", "aria-hidden": "true" }, [$(".layers").cloneNode(true)]);
  thumb.style.aspectRatio = $(".stage").style.aspectRatio;
  $(".card").replaceChildren(
    node("header", { class: "card-head" }, [node("span", { class: "key" }, [$(".slide .fig").textContent]), node("span", { class: "card-title" }, [state.layers.map(({ material }) => material.word).join(" · ")])]),
    node("div", { class: "card-body" }, [
      thumb,
      node("div", { class: "card-words" }, [
        node("p", { class: "card-prompt" }, [plain]),
        node("ol", { class: "anatomy" }, [...anatomy(vocab, state).filter(([, text]) => text).map(([part, text]) => node("li", {}, [node("span", { class: "key" }, [part]), " ", text])), node("li", {}, [node("span", { class: "key" }, ["parameters"]), " ", parameters(vocab, state)])]),
        node("p", { class: "card-facets" }, [facets.join(" · ")]),
        node("p", { class: "card-line" }, [onStep ? spwLineNode(vocab, state, onStep, onCycleView) : node("code", {}, [line])]),
      ]),
    ]),
    ...drawStyleCard(vocab, state, url, address, name, onCommit),
    node("div", { class: "card-actions" }, [
      copyButton("MJ", midjourney, "Copy the Midjourney prompt"),
      ...(images.length ? [copyButton("MJ+img", prompts(vocab, state, images).midjourney, "Copy the prompt with image urls")] : []),
      copyButton("prompt", plain, "Copy the sentence"), copyButton("spw", line, "Copy the Spw"),
      ...(cssSnippet ? [copyButton("css", cssSnippet, "Copy the CSS")] : []),
      copyButton("link", address, "Copy the address"),
    ]),
    node("div", { class: "card-doors" }, [
      node("span", { class: "key" }, ["open in"]),
      node("a", { href: shotHref, title: "Frame this material as a shot" }, ["attention ↗"]),
      node("a", { href: canvasHref, title: "Open on the canvas" }, ["factshift ↗"]),
      node("a", { href: questHref, title: "Open in the builder" }, ["quest ↗"]),
    ]),
    node("p", { class: "card-address" }, ["A shot carries the material and supported light, wear, process and palette. Your return link keeps the texture address; local images stay in this browser."]),
    images.length ? node("div", { class: "images" }, [node("span", { class: "key" }, ["images"]), ...state.layers.filter(({ material }) => material.cls).map(({ material }) =>
      node("span", { class: "image-link" }, [node("img", { src: `/${material.slug}.png`, alt: "", width: 40, height: 40 }), node("a", { href: `/${material.slug}.png` }, [material.word]), copyButton("img", imageOf(material), "Copy the image link")]))]) : "",
    node("footer", { class: "card-foot" }, [
      node("div", { class: "take" }, [node("span", { class: "key" }, ["take it as"]), takeAs("txt", name, `${plain}\n\n${midjourney}\n`, "text/plain"), takeAs("spw", name, spwFile, "text/plain"), takeAs("json", name, json, "application/json"), takeAs("md", name, md, "text/markdown"), takeAs("svg", `${name}-${state.day}`, styleCardSvg(vocab, state, address), "image/svg+xml")]),
      node("div", { class: "readings" }, [node("span", { class: "key" }, ["each material"]), ...state.layers.filter(({ material }) => material.cls).map(({ material }) => node("span", { class: "reading" }, [material.word, " ", node("a", { href: `/${material.slug}.png` }, [".png"]), " ", node("a", { href: `/${material.slug}.txt` }, [".txt"]), " ", node("a", { href: `/${material.slug}.spw` }, [".spw"])]))]),
      node("p", { class: "card-address" }, [address.replace(/^https?:\/\//, "")]),
    ]),
  );
}

/**
 * Words shared from another app (the manifest's share_target sends /share). A
 * texture.website address opens as itself; otherwise each phrase, split at a
 * comma or a line, is a material, up to three, in the order they were shared.
 */
function readShare(url) {
  const said = ["url", "text", "title"].map((key) => url.searchParams.get(key) ?? "").join("\n");
  const own = said.match(/https:\/\/texture\.website(\/[^\s]*)?/);
  if (own) {
    const there = new URL(own[0]);
    url.pathname = there.pathname;
    url.search = there.search;
  } else {
    const phrases = said.replace(/https?:\/\/\S+/g, "").split(/[,;\n]+/).map((phrase) => slug(phrase).slice(0, 40).replace(/-$/, "")).filter(Boolean).slice(0, 3);
    url.pathname = `/${phrases.join("/")}`;
    url.search = "";
  }
  history.replaceState(null, "", url);
}

/**
 * Register the service worker, then, once the page is idle, ask it to keep
 * every material's picture (about a megabyte) so the catalog opens offline.
 * Not on a connection saving data, and not offline; the catalog says how many
 * are kept.
 */
function keepOffline() {
  if (!("serviceWorker" in navigator) || window.top !== window) return;
  navigator.serviceWorker.register("/sw.js").catch(() => {});
  const connection = navigator.connection;
  if (!navigator.onLine || connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType ?? "")) return;
  navigator.serviceWorker.addEventListener("message", (event) => {
    if (event.data?.type !== "pictures-kept") return;
    const note = $(".catalog-kept");
    if (!note) return;
    const { kept, of } = event.data;
    note.textContent = kept >= of ? `All ${of} materials are kept on this device; the catalog opens offline.` : `${kept} of ${of} materials kept on this device so far.`;
    note.hidden = false;
  });
  const ask = () => navigator.serviceWorker.ready.then((registration) => registration.active?.postMessage({ type: "keep-pictures" }));
  if ("requestIdleCallback" in window) requestIdleCallback(ask, { timeout: 8000 });
  else setTimeout(ask, 2500);
}

/**
 * How the address was read, said once on arrival. A neighbour's ladder word
 * (attention.productions' close-up) is taken as its nearest rung, and the
 * address is rewritten in this site's words, so what is shared from here reads
 * the same. A path word that is a slip from a listed material keeps the
 * reader's word and offers the listed one.
 */
function sayArrival(vocab, url) {
  const note = $(".read-note");
  if (!note) return;
  const state = stateOf(url, vocab);
  for (const r of state.reads) {
    if (r.word) url.searchParams.set(r.key, slug(r.word));
    else url.searchParams.delete(r.key);
  }
  if (state.reads.length) history.replaceState(null, "", url);
  const view = state.view ? `/${state.view}@` : "";
  const pathWith = (swap) => `${view}/${state.layers.map((l) => `${l.mark === "?" ? "%3F" : l.mark}${l === swap ? swap.near.slug : l.material.slug}`).join("/")}`;
  const offers = state.layers.filter((layer) => layer.near).map((layer) =>
    [`${layer.material.word}: near `, node("a", { href: `${pathWith(layer)}${url.search}` }, [layer.near.word]), " "]);
  const line = readNote(state.reads);
  if (!line && !offers.length) return;
  note.replaceChildren(...(line ? [line, offers.length ? " · " : ""] : []), ...offers.flat());
  note.hidden = false;
}

function wireCatalog() {
  let activeClass = "all";
  const catalogSearch = document.querySelector("[data-catalog-search]");
  const catalogCount = document.querySelector("[data-catalog-count]");
  const applyCatalogFilter = () => {
    const q = (catalogSearch?.value ?? "").trim().toLowerCase();
    const parts = q ? q.split(/\s+/) : [];
    let visible = 0;
    const total = document.querySelectorAll(".catalog .swatch-item").length;
    for (const article of document.querySelectorAll(".catalog .class[data-class]")) {
      const cls = article.dataset.class || "";
      const classOk = activeClass === "all" || cls === activeClass;
      if (!classOk) {
        article.hidden = true;
        continue;
      }
      const classMeta = `${cls} ${article.dataset.qualities || ""} ${article.querySelector("p")?.textContent || ""}`.toLowerCase();
      let anyInClass = false;
      for (const item of article.querySelectorAll(".swatch-item")) {
        const hay = `${item.dataset.word || item.textContent || ""} ${classMeta}`;
        const ok = !parts.length || parts.every((p) => hay.includes(p));
        item.hidden = !ok;
        if (ok) { anyInClass = true; visible += 1; }
      }
      article.hidden = !anyInClass;
    }
    if (catalogCount) catalogCount.textContent = q || activeClass !== "all" ? `${visible} of ${total} materials` : `${total} materials`;
  };
  document.querySelector(".catalog-filters")?.addEventListener("click", (e) => {
    const btn = e.target.closest?.("button[data-class]");
    if (!btn) return;
    activeClass = btn.dataset.class || "all";
    for (const b of document.querySelectorAll(".catalog-filters button")) b.setAttribute("aria-pressed", String(b === btn));
    applyCatalogFilter();
  });
  catalogSearch?.addEventListener("input", applyCatalogFilter);
  catalogSearch?.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && catalogSearch.value) {
      event.preventDefault();
      catalogSearch.value = "";
      applyCatalogFilter();
    }
  });
  return catalogSearch;
}

async function main() {
  const vocab = await (await fetch("/vocabulary.json")).json();
  document.body.classList.add("composed");
  const catalogSearch = wireCatalog();
  const url = new URL(location.href);
  if (url.pathname === "/share") readShare(url);
  if (url.pathname === "/catalog" || url.pathname === "/catalog/") { $(".slide").hidden = true; $(".card").hidden = true; joinTheSet(null, url); keepOffline(); return; }
  sayArrival(vocab, url);
  const stageGl = createStageShader($(".stage-gl"));
  let studies = await listStudies().catch(() => []);
  let activeStudy = null;
  let activeStudyUrl = "";
  let studyMessage = "";
  const activateStudy = (id) => {
    if (activeStudyUrl) URL.revokeObjectURL(activeStudyUrl);
    activeStudy = studies.find((item) => item.id === id) ?? null;
    activeStudyUrl = activeStudy ? URL.createObjectURL(activeStudy.blob) : "";
    try { if (activeStudy) localStorage.setItem("texture.study", activeStudy.id); else localStorage.removeItem("texture.study"); } catch { /* session still works */ }
  };
  try { activateStudy(localStorage.getItem("texture.study")); } catch { /* session starts without a study */ }
  const library = {
    get items() { return studies; }, get active() { return activeStudy; }, get message() { return studyMessage; },
    clear() { activateStudy(null); },
    select(id) { activateStudy(id); url.searchParams.set("infuse", "0.55"); history.replaceState(null, "", url); render(); },
    async add(file) {
      try {
        if (studies.length >= 12) throw new Error("Remove a study before adding another; the local library holds 12.");
        const item = await prepareStudy(file);
        await saveStudy(item);
        studies = [...studies, item];
        studyMessage = "Saved in this browser. Local images are not included in shared links.";
        library.select(item.id);
      } catch (error) { studyMessage = error.message || "Could not save the image in this browser."; render(); }
    },
    async remove(id) {
      try {
        await deleteStudy(id);
        studies = studies.filter((item) => item.id !== id);
        if (activeStudy?.id === id) activateStudy(null);
        studyMessage = "Removed from this browser.";
      } catch { studyMessage = "Could not remove the image from this browser."; }
      render();
    },
    usePalette() { if (activeStudy?.palette?.length) { url.searchParams.set("palette", "from-render"); history.replaceState(null, "", url); render(); } },
    async export() {
      try {
        const pack = await exportStudy(activeStudy);
        const href = URL.createObjectURL(pack.blob), link = node("a", { href, download: pack.name });
        link.click(); setTimeout(() => URL.revokeObjectURL(href), 1000);
      } catch (error) { studyMessage = error.message || "Could not export this study."; render(); }
    },
  };
  const render = (focusKey) => {
    if (activeStudy?.palette?.length) {
      vocab.palettes["from render"] = activeStudy.palette;
      vocab.phrases.palette["from render"] = "in colors sampled from the local render";
      if (!vocab.ladders.palette.includes("from render")) vocab.ladders.palette.push("from render");
    } else {
      delete vocab.palettes["from render"];
      delete vocab.phrases.palette["from render"];
      vocab.ladders.palette = vocab.ladders.palette.filter((word) => word !== "from render");
    }
    const state = stateOf(url, vocab);
    state.localStudySrc = activeStudyUrl;
    state.studyMode = ["infuse", "relight", "blend"].includes(url.searchParams.get("study-mode")) ? url.searchParams.get("study-mode") : "infuse";
    const locks = new Set((url.searchParams.get("lock") ?? "").split(",").filter((key) => key in vocab.ladders));
    document.body.dataset.view = state.view || "studio";
    const themes = ["adaptive", "atelier", "darkroom", "gallery", "blueprint", "kiln"];
    let remembered = "";
    try { remembered = localStorage.getItem("texture.theme") ?? ""; } catch { /* storage may be disabled */ }
    const theme = themes.includes(url.searchParams.get("theme")) ? url.searchParams.get("theme") : themes.includes(remembered) ? remembered : "adaptive";
    document.body.dataset.theme = theme;
    const tint = activeStudy?.palette?.[0] ?? vocab.palettes[materialTreatment(state.layers[0]?.material)?.palette]?.[0];
    if (theme === "adaptive" && tint) document.body.style.setProperty("--adaptive-accent", `color-mix(in srgb, ${tint} 40%, #111)`);
    else document.body.style.removeProperty("--adaptive-accent");
    let themeSelect = $(".theme-select");
    if (!themeSelect) {
      themeSelect = node("select", { class: "theme-select", "aria-label": "Studio theme" }, themes.map((name) => node("option", { value: name }, [name])));
      themeSelect.addEventListener("change", () => {
        url.searchParams.set("theme", themeSelect.value);
        try { localStorage.setItem("texture.theme", themeSelect.value); } catch { /* URL still carries the choice */ }
        history.replaceState(null, "", url);
        render();
      });
      $(".views").append(node("label", { class: "theme-control" }, [node("span", {}, ["room "]), themeSelect]));
    }
    themeSelect.value = theme;
    const words = state.byDay ? "" : state.layers.map(({ material, mark }) => `${mark === "?" ? "%3F" : mark}${material.slug}`).join("/");
    for (const link of document.querySelectorAll(".views a")) {
      const key = (link.getAttribute("href").match(/^\/([a-z-]+)@/) ?? [])[1] ?? "";
      link.href = `${key ? `/${key}@` : ""}/${words}${url.search}`;
      link.title = vocab.views[key]?.says ?? "The full texture studio";
      if (key === state.view) link.setAttribute("aria-current", "page"); else link.removeAttribute("aria-current");
    }
    const onDay = (delta) => {
      url.searchParams.set("day", isoOf(dayNumber(state.day) + delta));
      url.searchParams.delete("d");
      history.replaceState(null, "", url);
      render();
    };
    const onSlot = (slotKey, delta, scrubbing, source = "slot") => {
      if (delta) {
        const live = stateOf(url, vocab);
        const craftKey = slotKey.startsWith("craft-") ? slotKey.slice(6) : null;
        const words = craftKey ? live.craft?.profile.dimensions.find((dim) => dim.key === craftKey)?.words ?? [] : vocab.ladders[slotKey] || [];
        const current = craftKey ? live.craft?.values[craftKey] : live.ladders[slotKey];
        const idx = Math.max(0, words.indexOf(current));
        const next = words[(idx + delta + words.length) % words.length];
        if (next) url.searchParams.set(slotKey, slug(next));
        history.replaceState(null, "", url);
      }
      if (scrubbing && delta) {
        const nextState = stateOf(url, vocab);
        nextState.localStudySrc = activeStudyUrl;
        nextState.studyMode = state.studyMode;
        paintLive(vocab, nextState, slotKey, stageGl);
        return;
      }
      render(`${source}:${slotKey}`);
    };
    const onCycleView = () => {
      const viewKeys = ["", ...Object.keys(vocab.views)];
      const nextKey = viewKeys[(viewKeys.indexOf(state.view) + 1) % viewKeys.length];
      url.pathname = `${nextKey ? `/${nextKey}@` : ""}${words ? `/${words}` : "/"}`;
      history.replaceState(null, "", url);
      render("persona");
    };
    drawStage(vocab, state, stageGl);
    drawFoldRail(state, url, () => {
      history.replaceState(null, "", url);
      render();
    });
    drawShaderConsole(vocab, state, url, stageGl, () => {
      history.replaceState(null, "", url);
      render();
    }, library);
    drawSlide(vocab, state, onDay);
    drawTune(vocab, state, onSlot);
    drawPanel(vocab, state, onSlot, onCycleView, (changes) => {
      if (changes.sref && activeStudy) library.clear();
      for (const [k, value] of Object.entries(changes)) {
        if (value == null) url.searchParams.delete(k);
        else url.searchParams.set(k, value);
      }
      history.replaceState(null, "", url);
      render();
    }, stageGl, (pair) => {
      const material = vocab.materials.find((item) => item.slug === pair);
      if (!material) return;
      writeLayersPath(url, state, [...state.layers, { material, mark: "~" }]);
      history.replaceState(null, "", url);
      render();
    });
    drawLayerBar(vocab, state, url, () => {
      history.replaceState(null, "", url);
      render();
    });
    drawPivots(vocab, state, (p) => {
      if (p) applyPivot(vocab, state, url, p);
      history.replaceState(null, "", url);
      render();
    });
    let previewing = false;
    drawLadders(vocab, state, locks, (change, key) => {
      if (change === null) {
        // Roll every unlocked ladder; a locked one keeps its word in the address.
        const seed = Math.floor(Math.random() * 1e6);
        Object.entries(vocab.ladders).forEach(([k, words], i) => {
          if (locks.has(k)) url.searchParams.set(k, slug(state.ladders[k]));
          else url.searchParams.set(k, slug(words[mix(seed + i * 97) % words.length]));
        });
        url.searchParams.delete("r");
      } else if (change.lock) {
        if (locks.has(change.lock)) locks.delete(change.lock); else { locks.add(change.lock); url.searchParams.set(change.lock, slug(state.ladders[change.lock])); }
        if (locks.size) url.searchParams.set("lock", [...locks].join(",")); else url.searchParams.delete("lock");
      } else {
        for (const [k, value] of Object.entries(change)) { if (value == null) url.searchParams.delete(k); else url.searchParams.set(k, value); }
      }
      history.replaceState(null, "", url);
      render(key);
    }, (key, word) => {
      // Pointing at a word paints it on the picture; leaving puts the kept look back.
      // Only where the click would change the picture: a scene on a tile would not.
      if (word == null) {
        if (previewing) { previewing = false; drawStage(vocab, state, stageGl); }
        return;
      }
      const shown = { ...state, ladders: { ...state.ladders, [key]: word } };
      if (!STAGE_KEYS.has(key) || word === state.ladders[key] || (key === "scene" && !stagedScene(shown))) return;
      previewing = true;
      drawStage(vocab, shown, stageGl);
      showStageHud(`@${key} · ${word} · click to keep`);
    });
    drawCard(vocab, state, url, url.href, onSlot, onCycleView, () => {
      history.replaceState(null, "", url);
      render();
    });
    if (focusKey === "persona") {
      const personas = [...document.querySelectorAll(".spw-persona-btn")];
      (personas.find((el) => el.offsetParent) ?? personas[0])?.focus();
    } else if (focusKey && focusKey.startsWith("slot:")) {
      const key = focusKey.slice(5);
      const slots = [...document.querySelectorAll(`.spw-slot[data-key="${key}"]`)];
      (slots.find((el) => el.offsetParent) ?? slots[0])?.focus();
    } else if (focusKey && focusKey.startsWith("tune:")) {
      document.querySelector(`.step-word[data-step-word="${focusKey.slice(5)}"]`)?.focus();
    } else if (focusKey) {
      document.querySelector(`.rungs[aria-label="${focusKey}"] [aria-checked="true"]`)?.focus();
    }
  };
  // Split view: the drawn materials left of a line, the tuned picture right of it. Drag across the picture, or use the arrows on the line.
  const stageEl = $(".stage");
  stageEl.addEventListener("dragover", (event) => { if ([...event.dataTransfer.types].includes("Files")) event.preventDefault(); });
  stageEl.addEventListener("drop", (event) => { const file = [...event.dataTransfer.files].find((item) => item.type.startsWith("image/")); if (file) { event.preventDefault(); library.add(file); } });
  document.addEventListener("paste", (event) => {
    if (event.target.closest?.("input, textarea, [contenteditable=true]")) return;
    const file = [...(event.clipboardData?.files ?? [])].find((item) => item.type.startsWith("image/"));
    if (file) { event.preventDefault(); library.add(file); return; }
    const text = event.clipboardData?.getData("text/plain") ?? "";
    if (!/(?:^|\s)--(?:sref|sw|stylize|weird|chaos|seed|raw|v)(?:\s|$)/i.test(text)) return;
    const changes = parseMidjourneyInput(text);
    if (!Object.keys(changes).length) return;
    event.preventDefault();
    for (const [key, value] of Object.entries(changes)) { if (value == null) url.searchParams.delete(key); else url.searchParams.set(key, value); }
    history.replaceState(null, "", url);
    studyMessage = "Read the supported Midjourney flags into the studio.";
    render();
  });
  const stageHud = $(".stage-hud");
  let stageHudTimer = 0;
  const showStageHud = (text, sticky = false) => {
    if (!stageHud) return;
    stageHud.textContent = text;
    stageHud.hidden = false;
    clearTimeout(stageHudTimer);
    if (!sticky) stageHudTimer = setTimeout(() => { stageHud.hidden = true; }, 1100);
  };
  const stepStageScale = (direction) => {
    const live = stateOf(url, vocab);
    const next = stepScale(live.ladders.scale, direction);
    if (!next) return false;
    url.searchParams.set("scale", slug(next));
    history.replaceState(null, "", url);
    render();
    showStageHud(`@scale · ${next} (${PERIOD[next]}px)`);
    return true;
  };
  const splitToggle = $(".split-toggle");
  const splitHandle = $(".split-handle");
  const setSplit = (pct) => {
    const at = Math.max(4, Math.min(96, Math.round(pct)));
    stageEl.style.setProperty("--split", `${at}%`);
    splitHandle?.setAttribute("aria-valuenow", String(at));
  };
  splitToggle?.addEventListener("click", () => {
    const on = stageEl.classList.toggle("split");
    splitToggle.setAttribute("aria-pressed", String(on));
    if (splitHandle) splitHandle.hidden = !on;
    render();
  });
  let splitting = null;
  let relight = null;
  const stageTouches = new Set();
  const splitTo = (event) => { const box = stageEl.getBoundingClientRect(); setSplit(((event.clientX - box.left) / box.width) * 100); };
  const previewLamp = (event) => {
    const box = stageEl.getBoundingClientRect();
    if (!box.width || !box.height) return null;
    const px = Math.max(0, Math.min(1, (event.clientX - box.left) / box.width));
    const py = Math.max(0, Math.min(1, (event.clientY - box.top) / box.height));
    return aimLamp(px, py);
  };
  /** Points the lamp at a place on the picture (0–1 across and down), live; the address keeps it only when committed. */
  const aimLamp = (px, py) => {
    const hit = lightFromVector((px - 0.5) * 2, (py - 0.5) * 2);
    stageEl.style.setProperty("--lamp-x", `${(px * 100).toFixed(1)}%`);
    stageEl.style.setProperty("--lamp-y", `${(py * 100).toFixed(1)}%`);
    for (const lamp of document.querySelectorAll("#material feDistantLight")) {
      lamp.setAttribute("azimuth", String(hit.az));
      lamp.setAttribute("elevation", String(hit.el));
    }
    stageGl?.setLiveLamp(hit.az, hit.el);
    showStageHud(hit.from === "behind" ? "@light · behind · grazing" : `@light · ${hit.from} · ${hit.az}° · el ${hit.el}°`, true);
    return hit;
  };
  stageEl?.addEventListener("pointerdown", (event) => {
    if (event.button && event.button !== 0) return;
    if (event.pointerType === "touch") {
      stageTouches.add(event.pointerId);
      if (stageTouches.size > 1) {
        relight = null;
        delete stageEl.dataset.relighting;
        return;
      }
    }
    // The tilt button is pressed, not dragged: neither the split line nor the lamp moves.
    if (event.target.closest?.(".tilt-toggle")) return;
    if (stageEl.classList.contains("split")) {
      splitting = event.pointerId;
      try { stageEl.setPointerCapture(event.pointerId); } catch { /* a pointer the stage cannot hold still moves the line once */ }
      splitTo(event);
      return;
    }
    if (event.target.closest?.(".split-handle")) return;
    relight = { id: event.pointerId, x0: event.clientX, y0: event.clientY, engaged: false, hit: null };
  });
  stageEl?.addEventListener("pointermove", (event) => {
    if (splitting === event.pointerId) { splitTo(event); return; }
    if (!relight || event.pointerId !== relight.id || stageTouches.size > 1 || wasPinch()) return;
    if (!relight.engaged) {
      if (Math.hypot(event.clientX - relight.x0, event.clientY - relight.y0) < 8) return;
      relight.engaged = true;
      stageEl.dataset.relighting = "1";
      try { stageEl.setPointerCapture(event.pointerId); } catch { /* optional capture */ }
    }
    relight.hit = previewLamp(event);
  });
  for (const type of ["pointerup", "pointercancel"]) {
    stageEl?.addEventListener(type, (event) => {
      if (event.pointerType === "touch") stageTouches.delete(event.pointerId);
      splitting = null;
      if (!relight || event.pointerId !== relight.id) return;
      const committed = relight.engaged ? relight.hit : null;
      relight = null;
      delete stageEl.dataset.relighting;
      if (committed) {
        stageGl?.setLiveLamp(null);
        url.searchParams.set("from", committed.from);
        history.replaceState(null, "", url);
        render();
        showStageHud(`@light · ${vocab.lightFrom[committed.from]?.says ?? committed.from}`);
      } else {
        stageGl?.setLiveLamp(null);
      }
    });
  }
  // On a device that knows how it is held, tilting it moves the lamp the way a
  // drag across the picture does; pressing tilt again keeps the light there.
  let tiltHit = null;
  mountTilt($(".tilt-toggle"), {
    aim: (x, y) => { tiltHit = aimLamp((x + 1) / 2, (y + 1) / 2); },
    keep: () => {
      stageGl?.setLiveLamp(null);
      if (stageHud) stageHud.hidden = true;
      if (!tiltHit) return;
      url.searchParams.set("from", tiltHit.from);
      history.replaceState(null, "", url);
      render();
      showStageHud(`@light · ${vocab.lightFrom[tiltHit.from]?.says ?? tiltHit.from}`);
      tiltHit = null;
    },
    stop: () => { tiltHit = null; stageGl?.setLiveLamp(null); if (stageHud) stageHud.hidden = true; },
    say: (text, sticky) => showStageHud(`@light · ${text}`, sticky),
  });
  stageEl?.addEventListener("dblclick", (event) => {
    if (stageEl.classList.contains("split") || event.target.closest?.(".split-handle, .tilt-toggle")) return;
    if (url.searchParams.has("from")) {
      url.searchParams.delete("from");
      history.replaceState(null, "", url);
      render();
      showStageHud("@light · natural");
      return;
    }
    tileToggle?.click();
    showStageHud(stageEl.classList.contains("tiled") ? "@stage · 2×2 tile" : "@stage · single frame");
  });
  let scaleWheelAcc = 0;
  stageEl?.addEventListener("wheel", (event) => {
    if (!event.shiftKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    scaleWheelAcc += event.deltaY;
    if (Math.abs(scaleWheelAcc) < 42) return;
    const dir = scaleWheelAcc < 0 ? "in" : "out";
    scaleWheelAcc = 0;
    stepStageScale(dir);
  }, { passive: false });
  splitHandle?.addEventListener("keydown", (event) => {
    const by = { ArrowLeft: -5, ArrowDown: -5, ArrowRight: 5, ArrowUp: 5, Home: -100, End: 100 }[event.key];
    if (!by) return;
    event.preventDefault();
    setSplit(Number(splitHandle.getAttribute("aria-valuenow")) + by);
  });
  const tileToggle = $(".tile-toggle");
  tileToggle?.addEventListener("click", () => {
    const next = !$(".stage").classList.toggle("tiled");
    tileToggle.setAttribute("aria-pressed", String(!next));
    render();
  });
  // Studio keyboard shortcuts: t = 2x2 tile, s = split compare, [ / ] = previous/next day, + / - = scale, l = light angle, / = search catalog.
  const LIGHT_CYCLE = ["left", "above", "right", "below", "behind", ""];
  document.addEventListener("keydown", (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.target.closest?.("input, textarea, select, [contenteditable]")) return;
    if (event.key === "t") { event.preventDefault(); tileToggle?.click(); }
    else if (event.key === "s") { event.preventDefault(); splitToggle?.click(); }
    else if (event.key === "+" || event.key === "=") { event.preventDefault(); stepStageScale("in"); }
    else if (event.key === "-") { event.preventDefault(); stepStageScale("out"); }
    else if (event.key === "l") {
      event.preventDefault();
      const live = stateOf(url, vocab);
      const nextFrom = LIGHT_CYCLE[(LIGHT_CYCLE.indexOf(live.from) + 1) % LIGHT_CYCLE.length];
      if (nextFrom) url.searchParams.set("from", nextFrom);
      else url.searchParams.delete("from");
      history.replaceState(null, "", url);
      render();
      showStageHud(nextFrom ? `@light · ${vocab.lightFrom[nextFrom]?.says ?? nextFrom}` : "@light · natural");
    } else if (event.key === "/") {
      if (catalogSearch && catalogSearch.offsetParent) {
        event.preventDefault();
        catalogSearch.focus();
      }
    } else if (event.key === "[" || event.key === "]") {
      const stepBtn = document.querySelectorAll(".day-step")[event.key === "[" ? 0 : 1];
      if (stepBtn) { event.preventDefault(); stepBtn.click(); }
    }
  });
  render();
  attachPinch([stageEl], {
    plane: "stage",
    toward: (direction) => (stageEl.classList.contains("split") ? null : stepScale(stateOf(url, vocab).ladders.scale, direction)),
    go: (direction) => {
      stepStageScale(direction);
    },
  });
  mountCleanStill({ key: "p", idleMs: 4500, getSnippet: () => (vocab ? spwLine(stateOf(url, vocab)) : "") });
  joinTheSet(vocab, url);
  keepOffline();
}

main().catch(() => document.body.classList.remove("composed"));
