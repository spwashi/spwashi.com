// Physically grounded SVG filter pipeline tests for texture.website (assets/filters.js).
import test from "node:test";
import assert from "node:assert/strict";
import { LADDERS, LIGHT_FROM, MATERIALS, PALETTES } from "../src/vocabulary.js";
import { LIGHT_MODELS, MATERIAL_OPTICS, WEAR_MODELS, buildFilterMarkup } from "../assets/filters.js";

const makeState = (overrides = {}) => ({
  layers: [{ mark: "", material: MATERIALS.find((m) => m.slug === "brushed-steel") }],
  from: "",
  ladders: {
    scale: "close",
    light: "raking dawn",
    wear: "handled",
    process: "as found",
    palette: "as drawn",
    ...overrides.ladders,
  },
  ...overrides,
});

test("every ladder word for light, wear, and material class has a filter model and compiles without NaN or undefined", () => {
  for (const light of LADDERS.light) assert.ok(light in LIGHT_MODELS, light);
  for (const wear of LADDERS.wear) assert.ok(wear in WEAR_MODELS, wear);
  for (const cls of new Set(MATERIALS.map((m) => m.cls))) assert.ok(cls in MATERIAL_OPTICS, cls);

  for (const light of LADDERS.light) {
    for (const wear of LADDERS.wear) {
      for (const process of LADDERS.process) {
        const xml = buildFilterMarkup(
          makeState({ ladders: { scale: "close", light, wear, process, palette: "lantern" } }),
          PALETTES,
          LIGHT_FROM,
        );
        assert.doesNotMatch(xml, /\bNaN\b|\bundefined\b/, `${light}/${wear}/${process}`);
        assert.match(xml, /stitchTiles="stitch"/, "wear noise tiles seamlessly");
        assert.match(xml, /type="luminanceToAlpha" result="matHeight"/, "material luminance drives real relief heightfield");
      }
    }
  }
});

test("dual-lobe lighting adapts specular sharpness to material class and skips displacement at pristine", () => {
  const metalXml = buildFilterMarkup(makeState({ layers: [{ mark: "", material: MATERIALS.find((m) => m.slug === "brushed-steel") }], ladders: { wear: "pristine" } }), PALETTES, LIGHT_FROM);
  const paperXml = buildFilterMarkup(makeState({ layers: [{ mark: "", material: MATERIALS.find((m) => m.slug === "vellum") }], ladders: { wear: "worn" } }), PALETTES, LIGHT_FROM);

  assert.doesNotMatch(metalXml, /<feDisplacementMap/, "pristine skips displacement so tiles stay crisp");
  assert.match(paperXml, /<feDisplacementMap[^>]+scale="7\.5"/, "worn applies controlled displacement");

  const specOf = (xml) => Number(xml.match(/specularConstant="([0-9.]+)"/)[1]);
  assert.ok(specOf(metalXml) > specOf(paperXml) * 4, "metal catches stronger specular glint than paper");
});

test("each upgraded process algorithm uses its physical optics and relief honors custom light direction", () => {
  const riso = buildFilterMarkup(makeState({ ladders: { process: "riso" } }), PALETTES, LIGHT_FROM);
  assert.match(riso, /result="risoPinkReg"/);
  assert.match(riso, /result="risoBlueReg"/);
  assert.match(riso, /mode="multiply"/);

  const engraving = buildFilterMarkup(makeState({ ladders: { process: "engraving" } }), PALETTES, LIGHT_FROM);
  assert.match(engraving, /<feConvolveMatrix[^>]+edgeMode="duplicate"/);
  assert.match(engraving, /result="engHatchRaw"/);
  assert.match(engraving, /type="saturate" values="0" result="engHatch"/);

  const relief = buildFilterMarkup(makeState({ from: "left", ladders: { process: "relief" } }), PALETTES, LIGHT_FROM);
  const azMatches = [...relief.matchAll(/azimuth="(\d+)"/g)].map((m) => Number(m[1]));
  assert.ok(azMatches.length >= 4 && azMatches.every((az) => az === 180), `all lights including relief honor from=left (got ${azMatches})`);

  const posterized = buildFilterMarkup(makeState({ ladders: { process: "posterized" } }), PALETTES, LIGHT_FROM);
  assert.match(posterized, /<feGaussianBlur in="lit" stdDeviation="0\.85" edgeMode="duplicate"/);
  assert.match(posterized, /type="discrete" tableValues="0\.08 0\.30 0\.52 0\.75 0\.95"/);

  const cyanotype = buildFilterMarkup(makeState({ ladders: { process: "cyanotype" } }), PALETTES, LIGHT_FROM);
  assert.match(cyanotype, /type="gamma" amplitude="1\.16"/);
  assert.match(cyanotype, /result="cyanCurve"/);
});
