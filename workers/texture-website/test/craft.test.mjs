import test from "node:test";
import assert from "node:assert/strict";
import { craftFor, craftGradients, craftValues } from "../assets/craft.js";
import { DEFAULTS, customStyleReference, lineOf, materialTreatment, parseMidjourneyInput } from "../assets/daily.js";
import { extractPalette, zipFiles } from "../assets/study-library.js";
import { LADDERS, MATERIALS } from "../src/vocabulary.js";
import { parse } from "../../../public/js/semantic/spw-workbench-reader.js";

test("every material has valid native craft words, a treatment, and a parseable expression", () => {
  for (const material of MATERIALS) {
    const profile = craftFor(material), values = craftValues(profile, new URLSearchParams());
    assert.equal(profile.dimensions.length, 3, material.slug);
    assert.equal(new Set(profile.dimensions.map((item) => item.key)).size, 3, material.slug);
    const treatment = materialTreatment(material);
    for (const [key, word] of Object.entries(treatment)) assert.ok(LADDERS[key].includes(word), `${material.slug}: ${key}`);
    const expression = lineOf({ layers: [{ material, mark: "" }], ladders: { ...DEFAULTS, palette: treatment.palette }, craft: { profile, values } });
    const result = parse(expression, { eventPolicy: "none" });
    assert.ok(result.success && !result.completeness?.proseFallback && !result.errors.length, expression);
  }
  assert.equal(craftFor({ slug: "unknown", cls: null }), null);
  const material = MATERIALS.find((item) => item.slug === "kintsugi");
  const profile = craftFor(material);
  const expression = lineOf({ layers: [{ material, mark: "" }, { material: MATERIALS.find((item) => item.slug === "walnut-burl"), mark: "~" }], ladders: DEFAULTS, craft: { profile, values: craftValues(profile, new URLSearchParams()) } });
  const layered = parse(expression, { eventPolicy: "none" });
  assert.ok(layered.success && !layered.completeness?.proseFallback && !layered.errors.length, expression);
});

test("native words are selected by URL and change the corresponding optical approximation", () => {
  const profile = craftFor({ slug: "kintsugi", cls: "ceramic" });
  const first = craftValues(profile, new URLSearchParams());
  const changed = craftValues(profile, new URLSearchParams("craft-seam=flooded&craft-alloy=24k-gold"));
  assert.equal(changed.seam, "flooded");
  const base = { relief: 0.3, luster: 0.3, drift: 0.3, infuse: 0 };
  const a = craftGradients(profile, first, base), b = craftGradients(profile, changed, base);
  assert.ok(b.relief > a.relief && b.luster > a.luster);
  assert.equal(b.drift, a.drift);
});

test("public style references and supported Midjourney flags are read safely", () => {
  assert.equal(customStyleReference("123456"), "123456");
  assert.equal(customStyleReference("https://example.com/image.png"), "https://example.com/image.png");
  for (const value of ["javascript:alert(1)", "https://user:secret@example.com/a", "https://example.com/a --raw", "file:///a"]) assert.equal(customStyleReference(value), null);
  assert.deepEqual(parseMidjourneyInput("glass --sref 123456 --sw 450 --chaos 20 --weird 300 --stylize 200 --seed 12 --raw --v 8.2"), { "sref-url": "123456", sref: null, sw: "450", chaos: "20", weird: "300", stylize: "200", seed: "12", v: "8.2", raw: "1" });
  assert.deepEqual(parseMidjourneyInput("--chaos 999 --sref javascript:alert(1)"), {});
});

test("local palette extraction and study packs are bounded and deterministic", async () => {
  const pixels = new Uint8ClampedArray([0, 0, 0, 255, 255, 255, 255, 255, 200, 60, 20, 255, 0, 0, 0, 0]);
  const palette = extractPalette(pixels);
  assert.equal(palette.length, 4);
  assert.equal(palette[0], "#000000");
  assert.equal(palette[3], "#ffffff");
  const bytes = new Uint8Array(await zipFiles([{ name: "a.txt", bytes: new TextEncoder().encode("hello") }]).arrayBuffer());
  const view = new DataView(bytes.buffer);
  assert.equal(view.getUint32(0, true), 0x04034b50);
  assert.equal(view.getUint32(bytes.length - 22, true), 0x06054b50);
  assert.equal(new TextDecoder().decode(bytes.slice(35, 40)), "hello");
});
