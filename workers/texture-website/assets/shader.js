// Real-time WebGL optical shader stage for texture.website.
// Blends procedural material layers with Midjourney reference studies along
// four continuous, physically meaningful gradients:
//   - infusion (0..1): optical cross-synthesis with a Midjourney reference study
//   - relief   (0..1): tangent-space Sobel normal relief & raking micro-shadow
//   - luster   (0..1): matte chalk → oiled satin → glazed specular + thin-film rim
//   - drift    (0..1): living caustic breath and subtle optical parallax
//
// Zero external dependencies; pure helpers stay testable in Node without a DOM.

import { LIGHT_MODELS, MATERIAL_OPTICS, WEAR_MODELS } from "./filters.js";
import { STUDY_INGREDIENTS } from "./studies.js";
export { STUDY_INGREDIENTS } from "./studies.js";

/** Featured Midjourney study ingredients served locally from assets/. */

export const SHADER_DEFAULTS = Object.freeze({
  infuse: 0,
  relief: 0.56,
  luster: 0.34,
  drift: 0.22,
});

const clamp01 = (v, fallback) => {
  const n = Number.parseFloat(v);
  return Number.isFinite(n) ? Math.max(0, Math.min(1, Math.round(n * 100) / 100)) : fallback;
};

/** Parse continuous optical gradient parameters from URLSearchParams. */
export function readShaderGradients(params, hasStudy = false) {
  const infuseDefault = hasStudy ? 0.55 : SHADER_DEFAULTS.infuse;
  return {
    infuse: params.has("infuse") ? clamp01(params.get("infuse"), infuseDefault) : infuseDefault,
    relief: params.has("relief") ? clamp01(params.get("relief"), SHADER_DEFAULTS.relief) : SHADER_DEFAULTS.relief,
    luster: params.has("luster") ? clamp01(params.get("luster"), SHADER_DEFAULTS.luster) : SHADER_DEFAULTS.luster,
    drift: params.has("drift") ? clamp01(params.get("drift"), SHADER_DEFAULTS.drift) : SHADER_DEFAULTS.drift,
  };
}

/** Resolve a same-origin image path for the active Midjourney study ingredient (or null). */
export function studySrcFor(vocab, state) {
  if (state.localStudySrc) return state.localStudySrc;
  const key = state.params?.sref;
  if (!key) return null;
  const hit = STUDY_INGREDIENTS.find((s) => s.id === key);
  if (hit) return hit.src;
  const ref = vocab.styleRefs?.[key];
  if (ref?.url && ref.url.startsWith("https://texture.website/")) {
    return ref.url.slice("https://texture.website".length);
  }
  return null;
}

/** Map continuous optical gradients to concise prompt phrases (empty near defaults). */
export function gradientPhrases(g) {
  const out = [];
  if (g.relief >= 0.76) out.push("deeply sculpted tactile relief");
  else if (g.relief <= 0.18) out.push("honed flat surface");
  if (g.luster >= 0.72) out.push("iridescent glazed specular sheen");
  else if (g.luster >= 0.48) out.push("soft satin mineral luster");
  else if (g.luster <= 0.12) out.push("chalky dry matte finish");
  return out;
}

const RELATION_INDEX = { "": 0, ".": 1, "^": 2, "*": 1, "~": 3, "=": 0, "@": 4, "?": 5, "!": 6, "%": 3 };
const PROCESS_INDEX = { "as found": 0, riso: 1, engraving: 2, relief: 3, posterized: 4, cyanotype: 5 };
const SCALE_TILES = { macro: 0.72, close: 1.25, "arm's length": 2.05, room: 3.3, far: 5.2 };

const hexToVec3 = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

const VERT_SRC = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  v_uv.y = 1.0 - v_uv.y;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

export const FRAG_SRC = `
precision highp float;
varying vec2 v_uv;

uniform sampler2D u_tex0;
uniform sampler2D u_tex1;
uniform sampler2D u_ref;
uniform float u_has1;
uniform float u_hasRef;
uniform float u_relMode;
uniform float u_relOpacity;
uniform float u_scale;
uniform float u_tiled;
uniform float u_aspect;
uniform float u_time;

uniform float u_infuse;
uniform float u_relief;
uniform float u_luster;
uniform float u_drift;
uniform float u_wear;
uniform float u_matSpec;

uniform vec3 u_lampDir;
uniform vec3 u_lampColor;
uniform float u_ambient;
uniform float u_diffStrength;

uniform float u_process;
uniform float u_usePal;
uniform float u_palMix;
uniform float u_refMode;
uniform vec3 u_pal0;
uniform vec3 u_pal1;
uniform vec3 u_pal2;
uniform vec3 u_pal3;

float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * vnoise(p);
    p *= 2.02;
    a *= 0.5;
  }
  return v;
}

vec2 tileUv(vec2 uv) {
  return fract(uv);
}

vec2 mirrorUv(vec2 uv) {
  vec2 m = mod(uv, 2.0);
  return vec2(m.x > 1.0 ? 2.0 - m.x : m.x, m.y > 1.0 ? 2.0 - m.y : m.y);
}

vec3 blendRel(vec3 base, vec3 top, float mode, float op) {
  vec3 res = top;
  if (mode < 0.5) {
    res = top;
  } else if (mode < 1.5) {
    res = base * top;
  } else if (mode < 2.5) {
    res = 1.0 - (1.0 - base) * (1.0 - top);
  } else if (mode < 3.5) {
    res = mix(2.0 * base * top, 1.0 - 2.0 * (1.0 - base) * (1.0 - top), step(0.5, base));
  } else if (mode < 4.5) {
    res = mix(2.0 * base * top, 1.0 - 2.0 * (1.0 - base) * (1.0 - top), step(0.5, top));
  } else if (mode < 5.5) {
    res = abs(base - top);
  } else {
    res = mix(2.0 * base * top, 1.0 - 2.0 * (1.0 - base) * (1.0 - top), step(0.5, top));
  }
  return mix(base, res, op);
}

// Thin-film iridescent interference tint along grazing angles.
vec3 thinFilm(float cosTheta, float phase) {
  vec3 shift = vec3(0.0, 2.094, 4.188);
  return 0.5 + 0.5 * cos(6.28318 * (cosTheta * 1.45 + phase) + shift);
}

vec3 sampleComposite(vec2 uv, vec2 refUv, float wearAmt, float t, out float hOut) {
  vec2 driftOff = vec2(sin(t * 0.35 + uv.y * 2.1), cos(t * 0.28 + uv.x * 2.1)) * (0.012 * u_drift);
  vec2 wearOff = vec2(fbm(uv * 3.8 + 1.3) - 0.5, fbm(uv * 3.8 + 7.7) - 0.5) * (wearAmt * 0.045);

  vec3 refCol = vec3(0.5);
  float refL = 0.5;
  vec2 refractOff = vec2(0.0);
  if (u_hasRef > 0.5 && u_infuse > 0.001) {
    vec2 ruv = mirrorUv(refUv + driftOff * 0.8);
    refCol = texture2D(u_ref, ruv).rgb;
    refL = luma(refCol);
    // Optical refraction: study's local luminance gradient gently bends the base material.
    float rx = luma(texture2D(u_ref, mirrorUv(refUv + vec2(0.004, 0.0) + driftOff * 0.8)).rgb) - refL;
    float ry = luma(texture2D(u_ref, mirrorUv(refUv + vec2(0.0, 0.004) + driftOff * 0.8)).rgb) - refL;
    refractOff = vec2(rx, ry) * (0.14 * u_infuse);
  }

  vec2 uv0 = tileUv(uv + wearOff + refractOff);
  vec3 c0 = texture2D(u_tex0, uv0).rgb;
  vec3 col = c0;

  if (u_has1 > 0.5) {
    vec2 uv1 = tileUv(uv * 1.03 + wearOff * 1.2 + driftOff * 1.8 - refractOff * 0.6);
    vec3 c1 = texture2D(u_tex1, uv1).rgb;
    col = blendRel(c0, c1, u_relMode, u_relOpacity);
  }

  // Optical cross-synthesis with the Midjourney study: blends rich painterly color,
  // soft-light glaze depth, and luminous study highlights into the material.
  if (u_hasRef > 0.5 && u_infuse > 0.001) {
    vec3 glazed = mix(2.0 * col * refCol, 1.0 - 2.0 * (1.0 - col) * (1.0 - refCol), step(0.5, col));
    vec3 chromaInfused = mix(col, glazed, smoothstep(0.0, 0.75, u_infuse));
    if (u_refMode > 1.5) col = blendRel(col, refCol, u_relMode, u_infuse);
    else if (u_refMode > 0.5) col = refCol;
    else col = mix(chromaInfused, mix(glazed, refCol, 0.78), smoothstep(0.28, 1.0, u_infuse));
  }

  float pit = fbm(uv * 8.5 + 4.1);
  float baseH = luma(col);
  hOut = mix(baseH, pit, clamp(wearAmt * 0.42, 0.05, 0.45));
  if (u_hasRef > 0.5 && u_infuse > 0.001) {
    hOut = mix(hOut, refL, u_refMode > 0.5 && u_refMode < 1.5 ? 1.0 : u_infuse * 0.58);
  }
  return col;
}

void main() {
  vec2 centered = v_uv - 0.5;
  vec2 aspectUv = vec2(centered.x * max(1.0, u_aspect), centered.y / min(1.0, u_aspect)) + 0.5;
  float repeatScale = u_scale * (u_tiled > 0.5 ? 2.0 : 1.0);
  vec2 uv = aspectUv * repeatScale;
  vec2 refUv = aspectUv * mix(1.0, 1.45, clamp((u_scale - 0.7) / 4.5, 0.0, 1.0)) * (u_tiled > 0.5 ? 2.0 : 1.0);

  float hC = 0.0, hR = 0.0, hL = 0.0, hU = 0.0, hD = 0.0;
  float eps = 0.0032 * repeatScale;
  float refEps = 0.0032;

  vec3 albedo = sampleComposite(uv, refUv, u_wear, u_time, hC);
  sampleComposite(uv + vec2(eps, 0.0), refUv + vec2(refEps, 0.0), u_wear, u_time, hR);
  sampleComposite(uv - vec2(eps, 0.0), refUv - vec2(refEps, 0.0), u_wear, u_time, hL);
  sampleComposite(uv + vec2(0.0, eps), refUv + vec2(0.0, refEps), u_wear, u_time, hU);
  sampleComposite(uv - vec2(0.0, eps), refUv - vec2(0.0, refEps), u_wear, u_time, hD);

  // Tangent-space normal from combined material + study heightfield.
  float bumpStrength = mix(0.6, 7.5, u_relief) * (0.75 + u_wear * 0.65);
  vec3 N = normalize(vec3((hL - hR) * bumpStrength, (hD - hU) * bumpStrength, 1.0));
  vec3 V = normalize(vec3((0.5 - v_uv.x) * 0.35, (v_uv.y - 0.5) * 0.35, 1.0));
  vec3 L = normalize(u_lampDir + vec3(sin(u_time * 0.45) * 0.08 * u_drift, cos(u_time * 0.38) * 0.08 * u_drift, 0.0));
  vec3 H = normalize(L + V);

  float NdotL = max(dot(N, L), 0.0);
  float wrapDiff = clamp((dot(N, L) + 0.32) / 1.32, 0.0, 1.0);
  float NdotH = max(dot(N, H), 0.0);
  float NdotV = max(dot(N, V), 0.0);

  // Micro-ambient occlusion in carved crevices.
  float ao = mix(1.0, 0.76 + 0.24 * smoothstep(0.08, 0.72, hC), u_relief);

  // Warm key + cool shadow bounce + specular + subtle thin-film iridescence.
  vec3 shadowFill = mix(vec3(0.22, 0.25, 0.31), vec3(0.42, 0.44, 0.48), u_ambient);
  vec3 diffuse = albedo * (shadowFill * u_ambient + u_lampColor * wrapDiff * u_diffStrength) * ao;

  float effectiveLuster = clamp(u_luster * 0.85 + u_matSpec * 0.45, 0.02, 1.0);
  float shininess = mix(10.0, 96.0, effectiveLuster * effectiveLuster);
  float specPeak = pow(NdotH, shininess) * (0.12 + 0.92 * effectiveLuster * effectiveLuster);
  float fresnel = pow(1.0 - NdotV, 3.2) * effectiveLuster;

  vec3 irid = thinFilm(NdotV, hC * 0.55 + u_time * 0.05 * u_drift);
  vec3 specTint = mix(u_lampColor, mix(u_lampColor, irid, 0.55), smoothstep(0.45, 1.0, u_luster));
  vec3 color = diffuse + specTint * (specPeak * (0.35 + 0.65 * NdotL) + fresnel * 0.32);

  // Optical & print processes.
  if (u_process > 0.5 && u_process < 1.5) {
    // Riso: warm pink & cool federal blue plates slightly out of register.
    float wPlate = clamp((dot(color, vec3(0.62, 0.30, 0.08)) - 0.16) * 1.45, 0.0, 1.0);
    float cPlate = clamp((dot(sampleComposite(uv + vec2(0.008, 0.006), refUv + vec2(0.008, 0.006), u_wear, u_time, hR), vec3(0.10, 0.34, 0.56)) - 0.16) * 1.45, 0.0, 1.0);
    vec3 pink = mix(vec3(1.0, 0.282, 0.690), vec3(0.965, 0.945, 0.906), wPlate);
    vec3 blue = mix(vec3(0.0, 0.471, 0.749), vec3(0.965, 0.945, 0.906), cPlate);
    color = pink * blue;
  } else if (u_process >= 1.5 && u_process < 2.5) {
    // Copperplate engraving: directional burin hatching + sculpted ridge contrast.
    float g = luma(color);
    float hatch = 0.5 + 0.5 * sin(v_uv.y * 290.0 + (hC - 0.5) * 12.0 + vnoise(uv * 16.0) * 3.5);
    float crossH = 0.5 + 0.5 * sin((v_uv.x + v_uv.y * 0.6) * 240.0 + hC * 8.0);
    float ink = smoothstep(0.24, 0.78, g + (hatch - 0.5) * 0.42 + (crossH - 0.5) * 0.22 * (1.0 - g));
    color = mix(vec3(0.09, 0.085, 0.08), vec3(0.96, 0.945, 0.91), ink);
  } else if (u_process >= 2.5 && u_process < 3.5) {
    // Sculptural plaster bas-relief driven live by the lamp.
    vec3 plaster = vec3(0.94, 0.92, 0.88) * (0.28 + 0.82 * wrapDiff) * ao;
    color = plaster + u_lampColor * specPeak * 0.42;
  } else if (u_process >= 3.5 && u_process < 4.5) {
    // 5-band silkscreen posterize with chroma lift.
    float g = luma(color);
    vec3 lifted = mix(vec3(g), color, 1.28);
    color = floor(clamp(lifted, 0.0, 0.999) * 5.0) / 4.0;
  } else if (u_process >= 4.5) {
    // 4-stop Prussian blue cyanotype sun-print.
    float g = pow(clamp(dot(color, vec3(0.18, 0.58, 0.24)), 0.0, 1.0), 1.12);
    vec3 cA = vec3(0.031, 0.098, 0.200);
    vec3 cB = vec3(0.082, 0.259, 0.471);
    vec3 cC = vec3(0.310, 0.522, 0.729);
    vec3 cD = vec3(0.933, 0.957, 0.976);
    color = g < 0.33 ? mix(cA, cB, g * 3.0) : g < 0.66 ? mix(cB, cC, (g - 0.33) * 3.0) : mix(cC, cD, (g - 0.66) * 3.0);
  }

  // Optional studio palette gradient map.
  if (u_usePal > 0.5) {
    float g = clamp((luma(color) - 0.12) * 1.32, 0.0, 1.0);
    vec3 mapped = g < 0.333333 ? mix(u_pal0, u_pal1, g * 3.0) : g < 0.666667 ? mix(u_pal1, u_pal2, (g - 0.333333) * 3.0) : mix(u_pal2, u_pal3, (g - 0.666667) * 3.0);
    color = mix(color, mapped, u_palMix);
  }

  // Gentle editorial vignette for depth without darkening edges harshly.
  float vig = 1.0 - dot(centered, centered) * 0.24;
  gl_FragColor = vec4(clamp(color * vig, 0.0, 1.0), 1.0);
}
`;

/** Mount the live WebGL optical shader onto a <canvas> inside .stage. Returns null if WebGL is unavailable. */
export function createStageShader(canvas) {
  if (!canvas) return null;
  const gl = canvas.getContext("webgl", { alpha: false, antialias: true, preserveDrawingBuffer: true });
  if (!gl) return null;

  const compile = (type, src) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) return null;
    return sh;
  };
  const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
  const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
  if (!vs || !fs) return null;

  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const posLoc = gl.getAttribLocation(prog, "a_pos");
  gl.enableVertexAttribArray(posLoc);
  gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

  const loc = (name) => gl.getUniformLocation(prog, name);
  const U = Object.fromEntries([
    "u_tex0", "u_tex1", "u_ref", "u_has1", "u_hasRef", "u_relMode", "u_relOpacity",
    "u_scale", "u_tiled", "u_aspect", "u_time", "u_infuse", "u_relief", "u_luster",
    "u_drift", "u_wear", "u_matSpec", "u_lampDir", "u_lampColor", "u_ambient",
    "u_diffStrength", "u_process", "u_usePal", "u_palMix", "u_refMode", "u_pal0", "u_pal1", "u_pal2", "u_pal3",
  ].map((n) => [n, loc(n)]));

  const makeTex = (unit) => {
    const tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([180, 176, 168, 255]));
    return tex;
  };
  const texSlots = [makeTex(0), makeTex(1), makeTex(2)];
  const loadedUrls = ["", "", ""];
  const imageCache = new Map();
  const reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;

  gl.uniform1i(U.u_tex0, 0);
  gl.uniform1i(U.u_tex1, 1);
  gl.uniform1i(U.u_ref, 2);

  let currentParams = null;
  let lampOverride = null;
  let rafId = 0;
  const t0 = performance.now();

  const upload = (slot, img) => {
    gl.activeTexture(gl.TEXTURE0 + slot);
    gl.bindTexture(gl.TEXTURE_2D, texSlots[slot]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    drawNow();
  };

  const loadSlot = (slot, src) => {
    if (!src) { loadedUrls[slot] = ""; return false; }
    if (loadedUrls[slot] === src) return true;
    loadedUrls[slot] = src;
    const cached = imageCache.get(src);
    if (cached && cached.complete && cached.naturalWidth) {
      upload(slot, cached);
      return true;
    }
    const img = cached ?? new Image();
    img.crossOrigin = "anonymous";
    if (!cached) {
      imageCache.set(src, img);
      img.src = src;
    }
    img.addEventListener("load", () => {
      if (loadedUrls[slot] === src) upload(slot, img);
    }, { once: true });
    return Boolean(img.complete && img.naturalWidth);
  };

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return false;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(rect.width * dpr));
    const h = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform1f(U.u_aspect, rect.width / rect.height);
    return true;
  };

  const setLampUniforms = (az, el) => {
    const azRad = (az * Math.PI) / 180;
    const elRad = (Math.max(5, Math.min(88, el)) * Math.PI) / 180;
    const lx = Math.cos(azRad) * Math.cos(elRad);
    const ly = Math.sin(azRad) * Math.cos(elRad);
    const lz = Math.sin(elRad);
    gl.uniform3f(U.u_lampDir, lx, ly, lz);
  };

  const drawNow = () => {
    if (!currentParams || !resize()) return;
    const t = reduceMotion ? 0 : (performance.now() - t0) / 1000;
    gl.uniform1f(U.u_time, t);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  const loop = () => {
    rafId = 0;
    if (!currentParams) return;
    drawNow();
    if (!reduceMotion && currentParams.drift > 0.01) {
      rafId = requestAnimationFrame(loop);
    }
  };

  const syncLoop = () => {
    drawNow();
    if (!reduceMotion && currentParams?.drift > 0.01 && !rafId) {
      rafId = requestAnimationFrame(loop);
    }
  };

  const update = (vocab, state, { tiled = false, gradients = SHADER_DEFAULTS } = {}) => {
    const primary = state.layers?.[0]?.material;
    const secondary = state.layers?.[1];
    if (!primary?.cls) return false;

    const src0 = `/${primary.slug}.png`;
    const src1 = secondary?.material?.cls ? `/${secondary.material.slug}.png` : "";
    const refSrc = studySrcFor(vocab, state);

    loadSlot(0, src0);
    const has1 = Boolean(src1);
    if (has1) loadSlot(1, src1);
    const hasRef = Boolean(refSrc);
    if (hasRef) loadSlot(2, refSrc);

    const lamp = vocab.lightFrom?.[state.from];
    const baseLight = LIGHT_MODELS[state.ladders.light] ?? LIGHT_MODELS.overcast;
    const az = lampOverride?.az ?? lamp?.az ?? baseLight.az;
    const el = lampOverride?.el ?? lamp?.el ?? baseLight.el;
    const wearMap = { pristine: 0.0, handled: 0.22, worn: 0.50, weathered: 0.78, ruined: 1.0 };
    const opt = MATERIAL_OPTICS[primary.cls] ?? { spec: 0.18 };
    const rel = vocab.relations?.[secondary?.mark ?? ""] ?? { opacity: 0.55 };

    gl.uniform1f(U.u_has1, has1 ? 1 : 0);
    gl.uniform1f(U.u_hasRef, hasRef ? 1 : 0);
    gl.uniform1f(U.u_relMode, RELATION_INDEX[secondary?.mark ?? ""] ?? 0);
    gl.uniform1f(U.u_relOpacity, rel.opacity ?? 0.55);
    gl.uniform1f(U.u_scale, SCALE_TILES[state.ladders.scale] ?? 1.25);
    gl.uniform1f(U.u_tiled, tiled ? 1 : 0);

    gl.uniform1f(U.u_infuse, hasRef ? gradients.infuse : 0);
    gl.uniform1f(U.u_refMode, { infuse: 0, relight: 1, blend: 2 }[state.studyMode] ?? 0);
    gl.uniform1f(U.u_relief, gradients.relief);
    gl.uniform1f(U.u_luster, gradients.luster);
    gl.uniform1f(U.u_drift, reduceMotion ? 0 : gradients.drift);
    gl.uniform1f(U.u_wear, wearMap[state.ladders.wear] ?? 0.22);
    gl.uniform1f(U.u_matSpec, opt.spec);

    setLampUniforms(az, el);
    const lc = hexToVec3(baseLight.color);
    gl.uniform3f(U.u_lampColor, lc[0], lc[1], lc[2]);
    gl.uniform1f(U.u_ambient, baseLight.ambient);
    gl.uniform1f(U.u_diffStrength, baseLight.k1 * 1.18);
    gl.uniform1f(U.u_process, PROCESS_INDEX[state.ladders.process] ?? 0);

    const pal = vocab.palettes?.[state.ladders.palette];
    gl.uniform1f(U.u_palMix, state.paletteMix ?? 1);
    if (pal?.length >= 2) {
      const at = (n) => {
        const pos = (pal.length - 1) * n / 3;
        const lo = Math.floor(pos), hi = Math.min(pal.length - 1, lo + 1), t = pos - lo;
        return hexToVec3(pal[lo]).map((v, i) => v * (1 - t) + hexToVec3(pal[hi])[i] * t);
      };
      const [p0, p1, p2, p3] = [0, 1, 2, 3].map(at);
      gl.uniform1f(U.u_usePal, 1);
      gl.uniform3f(U.u_pal0, p0[0], p0[1], p0[2]);
      gl.uniform3f(U.u_pal1, p1[0], p1[1], p1[2]);
      gl.uniform3f(U.u_pal2, p2[0], p2[1], p2[2]);
      gl.uniform3f(U.u_pal3, p3[0], p3[1], p3[2]);
    } else {
      gl.uniform1f(U.u_usePal, 0);
    }

    currentParams = { ...gradients };
    syncLoop();
    return true;
  };

  const setLiveLamp = (az, el) => {
    lampOverride = az == null ? null : { az, el };
    if (lampOverride) {
      setLampUniforms(lampOverride.az, lampOverride.el);
      drawNow();
    }
  };

  const setLiveGradients = (g) => {
    if (!currentParams) return;
    currentParams = { ...currentParams, ...g };
    if (g.infuse !== undefined) gl.uniform1f(U.u_infuse, loadedUrls[2] ? g.infuse : 0);
    if (g.relief !== undefined) gl.uniform1f(U.u_relief, g.relief);
    if (g.luster !== undefined) gl.uniform1f(U.u_luster, g.luster);
    if (g.drift !== undefined) gl.uniform1f(U.u_drift, reduceMotion ? 0 : g.drift);
    syncLoop();
  };

  const setPaletteMix = (mix) => { gl.uniform1f(U.u_palMix, Math.max(0, Math.min(1, mix))); drawNow(); };

  window.addEventListener("resize", drawNow, { passive: true });
  return { update, setLiveLamp, setLiveGradients, setPaletteMix, drawNow };
}
