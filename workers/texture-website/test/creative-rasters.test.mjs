import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MATERIALS } from "../src/vocabulary.js";
import { materialPng, TILE } from "../src/raster.js";
import { indexes, sameImage } from "./png.mjs";

const CREATIVE_SLUGS = [
  "kintsugi",
  "stained-glass",
  "brocade",
  "risograph-ink",
  "suminagashi-marbling",
  "marbled-endpaper",
  "dichroic-glass",
  "patinated-copper",
  "zellige",
  "moth-wing-scales",
  "mother-of-pearl",
  "frost-ferns",
  "oil-sheen-on-water",
  "rain-on-glass",
  "walnut-burl",
  "holographic-foil",
  "frosted-glass",
];

for (const slug of CREATIVE_SLUGS) {
  test(`${slug} is deterministic, under 40 KiB, and wraps seamlessly across tile edges`, () => {
    const material = MATERIALS.find((item) => item.slug === slug);
    assert.ok(material, `material ${slug} exists in vocabulary`);
    const output = materialPng(material);
    assert.ok(output.length < 40 * 1024, `${slug}.png is ${output.length} bytes (< 40 KiB)`);
    assert.ok(sameImage(output, readFileSync(new URL(`../assets/${slug}.png`, import.meta.url))), `${slug}.png holds the image raster.js draws`);

    const pixel = indexes(output, TILE);
    let seam = 0;
    let interior = 0;
    for (let i = 0; i < TILE; i += 1) {
      seam += Math.abs(pixel(0, i) - pixel(TILE - 1, i)) + Math.abs(pixel(i, 0) - pixel(i, TILE - 1));
      interior += Math.abs(pixel(0, i) - pixel(1, i)) + Math.abs(pixel(i, 0) - pixel(i, 1));
    }
    assert.ok(seam <= interior * 2 + TILE * 0.3, `${slug} wrapped seam (${seam}) stays continuous vs interior (${interior})`);
  });
}
