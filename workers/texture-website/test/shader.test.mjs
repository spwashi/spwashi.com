// WebGL optical shader helpers & Midjourney study ingredient contracts for texture.website.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LADDERS, STYLE_REFS } from "../src/vocabulary.js";
import { FRAG_SRC, SHADER_DEFAULTS, STUDY_INGREDIENTS, gradientPhrases, readShaderGradients, stagedScene, studySrcFor, cssRgb, tiltVector } from "../assets/shader.js";

const ASSETS = path.dirname(fileURLToPath(new URL("../assets/index.html", import.meta.url)));

test("every featured Midjourney study ingredient exists on disk and aligns with STYLE_REFS", () => {
  assert.ok(STUDY_INGREDIENTS.length >= 4);
  for (const study of STUDY_INGREDIENTS) {
    assert.ok(study.id in STYLE_REFS, study.id);
    assert.ok(existsSync(path.join(ASSETS, study.src.replace(/^\//, ""))), study.src);
    assert.ok(existsSync(path.join(ASSETS, study.preview.replace(/^\//, ""))), study.preview);
  }
});

test("continuous optical gradients clamp cleanly, default sensibly, and speak into prompts", () => {
  assert.deepEqual(readShaderGradients(new URLSearchParams(""), false), SHADER_DEFAULTS);
  assert.equal(readShaderGradients(new URLSearchParams(""), true).infuse, 0.55);
  assert.deepEqual(
    readShaderGradients(new URLSearchParams("infuse=2.5&relief=-1&luster=0.82&drift=0.4"), true),
    { infuse: 1, relief: 0, luster: 0.82, drift: 0.4 },
  );
  assert.deepEqual(gradientPhrases(SHADER_DEFAULTS), [], "defaults add no extra prompt clutter");
  assert.ok(gradientPhrases({ relief: 0.88, luster: 0.85 }).some((p) => /sculpted/.test(p)));
  assert.ok(gradientPhrases({ relief: 0.88, luster: 0.85 }).some((p) => /iridescent/.test(p)));
  assert.ok(gradientPhrases({ relief: 0.1, luster: 0.05 }).some((p) => /matte/.test(p)));
});

test("studySrcFor resolves local Midjourney studies and shader source carries optical stages", () => {
  const vocab = { styleRefs: STYLE_REFS };
  assert.equal(studySrcFor(vocab, { params: { sref: "tidal-enamel" } }), "/tidal-enamel-style.jpg");
  assert.equal(studySrcFor(vocab, { params: { sref: "vellum" } }), "/vellum.png");
  assert.equal(studySrcFor(vocab, { params: { sref: "random" } }), null);
  assert.match(FRAG_SRC, /uniform sampler2D u_ref;/);
  assert.match(FRAG_SRC, /thinFilm/);
  assert.match(FRAG_SRC, /u_infuse/);
  const page = readFileSync(path.join(ASSETS, "index.html"), "utf8");
  assert.ok(page.includes('class="stage-gl"') && page.includes('class="shader-console"'));
});

test("a plate or sheet is staged in its scene; a tile and the 2x2 seam check stay flat", () => {
  const at = (format, scene) => ({ ladders: { format, scene } });
  for (const scene of LADDERS.scene) {
    assert.equal(stagedScene(at("tile", scene)), 0, `a ${scene} tile stays the flat repeat`);
    assert.equal(stagedScene(at("plate", scene), true), 0, `the 2x2 check of a ${scene} plate stays flat`);
    assert.ok(stagedScene(at("plate", scene)) > 0, `a plate is staged ${scene}`);
    assert.equal(stagedScene(at("sheet", scene)), stagedScene(at("plate", scene)), `a sheet is staged ${scene} as a plate is`);
  }
  assert.equal(new Set(LADDERS.scene.map((scene) => stagedScene(at("plate", scene)))).size, LADDERS.scene.length, "each scene has its own staging");
  assert.match(FRAG_SRC, /uniform float u_scene;/);
});

test("the stage reads the page's room as the browser resolves it", () => {
  assert.deepEqual(cssRgb("rgb(23, 24, 24)"), [23 / 255, 24 / 255, 24 / 255]);
  assert.deepEqual(cssRgb("rgba(255, 0, 0, 0.5)"), [1, 0, 0]);
  assert.deepEqual(cssRgb("color(srgb 0.96 0.95 0.92)"), [0.96, 0.95, 0.92], "a color-mix() ground, as Chrome gives it");
  assert.deepEqual(cssRgb("transparent"), [0.96, 0.95, 0.92], "anything else reads as the studio's paper");
  assert.match(FRAG_SRC, /uniform vec3 u_ground;/);
});

test("tilting a held device points the lamp as a drag across the picture would", () => {
  assert.deepEqual(tiltVector(45, 0), { x: 0, y: 0 }, "held at a reading tilt, the lamp is overhead");
  assert.equal(tiltVector(45, -40).x, -1, "tipped left, the light comes from the left");
  assert.equal(tiltVector(45, 90).x, 1, "past the stop it stays at the edge");
  assert.ok(tiltVector(80, 0).y > 0 && tiltVector(10, 0).y < 0, "tipped toward and away, it moves down and up");
  assert.deepEqual(tiltVector(null, null), { x: 0, y: 0 }, "a sensor with no reading leaves the lamp where it is");
});
