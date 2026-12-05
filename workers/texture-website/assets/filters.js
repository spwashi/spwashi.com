// Physically grounded SVG filter pipeline for texture.website.
// Pure, zero-DOM module imported by assets/texture.js and tested directly in Node.
//
// Pipeline stages:
//   1. Wear: deterministic stitchable fractalNoise + scale-aware displacement
//      (skipped at pristine so sharp tiles stay razor-crisp).
//   2. Heightfield: extracts real material luminance (luminanceToAlpha) from the
//      worn layers and blends it with wear pitting/tooth, then denoises slightly
//      so surface normals catch real seams, grains, and cracks.
//   3. Dual-lobe lighting: atmospheric diffuse lighting + material-class-aware
//      specular highlights (lustrous metal/glass/ceramic vs satin vs matte),
//      all driven by synchronized <feDistantLight> elements so live stage lamp
//      dragging updates diffuse shadows, specular glints, and relief together.
//   4. Print & optical processes: 2-plate riso separation, copperplate intaglio
//      engraving (convolve + anisotropic hatching), dynamic bas-relief,
//      pre-smoothed 5-band silkscreen posterize, and 4-stop Prussian cyanotype.
//   5. Palette gradient map: perceptual Rec.709 luminance mapped cleanly across
//      the chosen palette stops.

export const LIGHT_MODELS = Object.freeze({
  "raking dawn": { az: 15, el: 12, color: "#ffd0a0", diff: 1.18, k1: 0.86, ambient: 0.34, specTint: "#ffe3c2" },
  overcast: { az: 90, el: 72, color: "#eef2f6", diff: 0.92, k1: 0.52, ambient: 0.58, specTint: "#f5f8fa" },
  noon: { az: 180, el: 84, color: "#fffef9", diff: 1.04, k1: 0.66, ambient: 0.50, specTint: "#ffffff" },
  lamplight: { az: 230, el: 28, color: "#ffc67a", diff: 1.15, k1: 0.84, ambient: 0.30, specTint: "#ffdfad" },
  "sodium night": { az: 300, el: 18, color: "#ff9233", diff: 1.24, k1: 0.90, ambient: 0.20, specTint: "#ffbb73" },
});

export const WEAR_MODELS = Object.freeze({
  pristine: { freq: 0.82, warp: 0, relief: 1.4, noiseMix: 0.12, blur: 0.45 },
  handled: { freq: 0.52, warp: 2.5, relief: 2.1, noiseMix: 0.22, blur: 0.55 },
  worn: { freq: 0.28, warp: 7.5, relief: 3.1, noiseMix: 0.34, blur: 0.65 },
  weathered: { freq: 0.15, warp: 15, relief: 4.2, noiseMix: 0.46, blur: 0.75 },
  ruined: { freq: 0.08, warp: 26, relief: 5.4, noiseMix: 0.58, blur: 0.85 },
});

/** Relative surface-relief & specular response by material class. */
export const MATERIAL_OPTICS = Object.freeze({
  paper: { spec: 0.08, exp: 10, reliefMult: 0.78 },
  textile: { spec: 0.07, exp: 9, reliefMult: 0.95 },
  wood: { spec: 0.15, exp: 14, reliefMult: 1.08 },
  organic: { spec: 0.14, exp: 13, reliefMult: 1.12 },
  stone: { spec: 0.24, exp: 20, reliefMult: 1.22 },
  pigment: { spec: 0.18, exp: 16, reliefMult: 0.88 },
  polymer: { spec: 0.34, exp: 26, reliefMult: 1.00 },
  phenomenon: { spec: 0.30, exp: 24, reliefMult: 0.96 },
  ceramic: { spec: 0.48, exp: 34, reliefMult: 1.15 },
  glass: { spec: 0.62, exp: 44, reliefMult: 1.05 },
  metal: { spec: 0.58, exp: 38, reliefMult: 1.18 },
});

const DEFAULT_OPTICS = Object.freeze({ spec: 0.18, exp: 18, reliefMult: 1.0 });

/** Scale-aware wear frequency multiplier so wear grain matches viewing distance. */
const SCALE_FREQ_MULT = Object.freeze({
  macro: 0.62,
  close: 0.85,
  "arm's length": 1.0,
  room: 1.28,
  far: 1.55,
});

function hashString(text) {
  let h = 2166136261;
  for (const ch of String(text ?? "")) h = Math.imul(h ^ ch.codePointAt(0), 16777619);
  return h >>> 0;
}

const channelHex = (hex, i) => (parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255).toFixed(3);

/** Map luminance across 2 or more hex stops from shadow to highlight. */
export function gradientMapMarkup(stops, attrs = "") {
  if (!stops?.length) return "";
  const channel = (i) => stops.map((hex) => channelHex(hex, i)).join(" ");
  return `<feComponentTransfer${attrs ? ` ${attrs}` : ""}>${["R", "G", "B"].map((c, i) => `<feFunc${c} type="table" tableValues="${channel(i)}"/>`).join("")}</feComponentTransfer>`;
}

/**
 * A palette as a gradient map: perceptual Rec.709 luminance stretched to reach
 * both ink extremes, then mapped across the palette's stops.
 */
export function paletteMarkup(stops, mix = 1) {
  if (!stops?.length) return "";
  const amount = Math.max(0, Math.min(1, Number.isFinite(mix) ? mix : 1));
  const luma = "0.2126 0.7152 0.0722 0 0";
  return `<feGaussianBlur stdDeviation="0" result="paletteSource"/><feColorMatrix type="matrix" values="${luma} ${luma} ${luma} 0 0 0 1 0"/>`
    + `<feComponentTransfer>${["R", "G", "B"].map((c) => `<feFunc${c} type="linear" slope="1.38" intercept="-0.16"/>`).join("")}</feComponentTransfer>`
    + gradientMapMarkup(stops, 'result="paletteMapped"')
    + `<feComposite in="paletteMapped" in2="paletteSource" operator="arithmetic" k1="0" k2="${amount}" k3="${1 - amount}" k4="0"/>`;
}

const linearStretch = (slope, intercept, attrs = "") =>
  `<feComponentTransfer${attrs ? ` ${attrs}` : ""}>${["R", "G", "B"].map((c) => `<feFunc${c} type="linear" slope="${slope}" intercept="${intercept}"/>`).join("")}</feComponentTransfer>`;

/** Build the process-specific filter stage operating on `lit` (and `height` for relief). */
function processMarkup(process, light, seed) {
  switch (process) {
    case "riso": {
      // True two-plate separation: warm/red channel → fluorescent pink plate;
      // cool/blue channel → federal blue plate, printed slightly out of register.
      const warmLuma = "0.62 0.30 0.08 0 0";
      const coolLuma = "0.10 0.34 0.56 0 0";
      return `<feColorMatrix in="lit" type="matrix" values="${warmLuma} ${warmLuma} ${warmLuma} 0 0 0 1 0" result="risoWarmRaw"/>`
        + linearStretch(1.95, -0.46, 'in="risoWarmRaw" result="risoWarm"')
        + gradientMapMarkup(["#ff48b0", "#f6f1e7"], 'in="risoWarm" result="risoPink"')
        + `<feOffset in="risoPink" dx="-1" dy="-1" result="risoPinkReg"/>`
        + `<feColorMatrix in="lit" type="matrix" values="${coolLuma} ${coolLuma} ${coolLuma} 0 0 0 1 0" result="risoCoolRaw"/>`
        + linearStretch(1.95, -0.44, 'in="risoCoolRaw" result="risoCool"')
        + gradientMapMarkup(["#0078bf", "#f6f1e7"], 'in="risoCool" result="risoBlue"')
        + `<feOffset in="risoBlue" dx="3" dy="2" result="risoBlueReg"/>`
        + `<feBlend in="risoPinkReg" in2="risoBlueReg" mode="multiply"/>`;
    }
    case "engraving": {
      // Copperplate intaglio: edge-enhancing convolution + anisotropic burin
      // hatching lines blended into luminance before crisp ink transfer.
      const luma = "0.2126 0.7152 0.0722 0 0";
      return `<feColorMatrix in="lit" type="matrix" values="${luma} ${luma} ${luma} 0 0 0 1 0" result="engGrey"/>`
        + `<feConvolveMatrix in="engGrey" order="3" kernelMatrix="0 -1 0 -1 5.2 -1 0 -1 0" edgeMode="duplicate" result="engEdge"/>`
        + `<feTurbulence type="fractalNoise" baseFrequency="0.016 0.54" numOctaves="2" stitchTiles="stitch" seed="${(seed + 19) % 97}" result="engHatchRaw"/>`
        + `<feColorMatrix in="engHatchRaw" type="saturate" values="0" result="engHatch"/>`
        + `<feComposite in="engEdge" in2="engHatch" operator="arithmetic" k1="0" k2="0.80" k3="0.42" k4="-0.17" result="engMixed"/>`
        + gradientMapMarkup(["#161513", "#2b2926", "#dcd6ca", "#f5f1e8"], 'in="engMixed"');
    }
    case "relief": {
      // Sculptural bas-relief directly from the smoothed material+wear heightfield,
      // driven live by the active light azimuth and elevation.
      const relEl = Math.max(12, Math.min(48, Math.round(light.el)));
      return `<feDiffuseLighting in="height" surfaceScale="6.5" diffuseConstant="1.15" lighting-color="#f3efe6" result="relDiff"><feDistantLight azimuth="${light.az}" elevation="${relEl}"/></feDiffuseLighting>`
        + `<feSpecularLighting in="height" surfaceScale="5.2" specularConstant="0.26" specularExponent="20" lighting-color="${light.specTint}" result="relSpec"><feDistantLight azimuth="${light.az}" elevation="${relEl}"/></feSpecularLighting>`
        + `<feComposite in="relDiff" in2="relSpec" operator="arithmetic" k1="0" k2="0.96" k3="0.42" k4="0.02"/>`;
    }
    case "posterized": {
      // Pre-smooth micro-noise into clean silkscreen shapes, lift chroma, then
      // quantize into 5 crisp tonal bands.
      const steps = ["R", "G", "B"].map((c) => `<feFunc${c} type="discrete" tableValues="0.08 0.30 0.52 0.75 0.95"/>`).join("");
      return `<feGaussianBlur in="lit" stdDeviation="0.85" edgeMode="duplicate" result="postSoft"/>`
        + `<feColorMatrix in="postSoft" type="saturate" values="1.26" result="postSat"/>`
        + `<feComponentTransfer in="postSat">${steps}</feComponentTransfer>`;
    }
    case "cyanotype": {
      // Sun-printed Prussian blue: blue-weighted luminance + rich gamma curve
      // across a 4-stop Prussian blue to cotton-paper ramp.
      const cyanLuma = "0.18 0.58 0.24 0 0";
      return `<feColorMatrix in="lit" type="matrix" values="${cyanLuma} ${cyanLuma} ${cyanLuma} 0 0 0 1 0" result="cyanGrey"/>`
        + `<feComponentTransfer in="cyanGrey" result="cyanCurve">${["R", "G", "B"].map((c) => `<feFunc${c} type="gamma" amplitude="1.16" exponent="1.24" offset="-0.06"/>`).join("")}</feComponentTransfer>`
        + gradientMapMarkup(["#081933", "#154278", "#4f85ba", "#eef4f9"], 'in="cyanCurve"');
    }
    default:
      return "";
  }
}

/**
 * Compile the complete SVG <filter> inner markup for a texture.website state:
 * wear displacement, material+wear heightfield, dual-lobe lighting (diffuse +
 * material-class specular), process print pass, and optional palette map.
 */
export function buildFilterMarkup(state, palettes = {}, lightFrom = {}) {
  const lamp = lightFrom[state.from];
  const baseLight = LIGHT_MODELS[state.ladders.light] ?? LIGHT_MODELS.overcast;
  const L = {
    ...baseLight,
    ...(lamp ? { az: lamp.az, ...(lamp.el !== undefined ? { el: lamp.el } : {}) } : {}),
  };
  const W = WEAR_MODELS[state.ladders.wear] ?? WEAR_MODELS.handled;
  const primaryCls = state.layers?.[0]?.material?.cls ?? "";
  const opt = MATERIAL_OPTICS[primaryCls] ?? DEFAULT_OPTICS;
  const freqScale = SCALE_FREQ_MULT[state.ladders.scale] ?? 1;
  const noiseFreq = Math.min(1.6, Math.max(0.03, W.freq * freqScale)).toFixed(3);
  const seed = hashString((state.layers ?? []).map((l) => l.material?.slug ?? "").join("|")) % 97;

  // Stage 1: stitchable wear turbulence + optional displacement (skipped at pristine).
  const noiseNode = `<feTurbulence type="fractalNoise" baseFrequency="${noiseFreq}" numOctaves="4" stitchTiles="stitch" seed="${seed}" result="wearNoise"/>`;
  const wornNode = W.warp > 0
    ? `<feDisplacementMap in="SourceGraphic" in2="wearNoise" scale="${W.warp}" xChannelSelector="R" yChannelSelector="G" result="worn"/>`
    : `<feOffset in="SourceGraphic" dx="0" dy="0" result="worn"/>`;

  // Stage 2: real heightfield = normalized blend of material luminance and wear pitting, gently smoothed.
  const matWeight = (1 - W.noiseMix).toFixed(2);
  const heightNodes = `<feColorMatrix in="worn" type="luminanceToAlpha" result="matHeight"/>`
    + `<feComposite in="matHeight" in2="wearNoise" operator="arithmetic" k1="0" k2="${matWeight}" k3="${W.noiseMix}" k4="0" result="heightRaw"/>`
    + `<feGaussianBlur in="heightRaw" stdDeviation="${W.blur}" edgeMode="duplicate" result="height"/>`;

  // Stage 3: dual-lobe lighting (diffuse + class-aware specular).
  const reliefScale = (W.relief * opt.reliefMult).toFixed(2);
  const specScale = (W.relief * opt.reliefMult * 0.85).toFixed(2);
  // Low grazing elevation amplifies specular glints naturally (Fresnel-like cue).
  const grazingBoost = L.el <= 22 ? 1.25 : 1.0;
  const specK = (opt.spec * grazingBoost).toFixed(2);
  const lightingNodes = `<feDiffuseLighting in="height" surfaceScale="${reliefScale}" diffuseConstant="${L.diff}" lighting-color="${L.color}" result="diffLight"><feDistantLight azimuth="${L.az}" elevation="${L.el}"/></feDiffuseLighting>`
    + `<feComposite in="worn" in2="diffLight" operator="arithmetic" k1="${L.k1}" k2="${L.ambient}" k3="0" k4="0" result="litBase"/>`
    + `<feSpecularLighting in="height" surfaceScale="${specScale}" specularConstant="${specK}" specularExponent="${opt.exp}" lighting-color="${L.specTint}" result="specLight"><feDistantLight azimuth="${L.az}" elevation="${L.el}"/></feSpecularLighting>`
    + `<feComposite in="litBase" in2="specLight" operator="arithmetic" k1="0" k2="1" k3="0.55" k4="0" result="lit"/>`;

  // Stage 4 & 5: print/optical process + optional palette gradient map.
  const proc = processMarkup(state.ladders.process, L, seed);
  const pal = paletteMarkup(palettes[state.ladders.palette], state.paletteMix);

  return `${noiseNode}\n${wornNode}\n${heightNodes}\n${lightingNodes}${proc ? `\n${proc}` : ""}${pal ? `\n${pal}` : ""}`;
}
