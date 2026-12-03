// WebGL optical shader helpers & Midjourney study ingredient contracts for texture.website.
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { STYLE_REFS } from "../src/vocabulary.js";
import { FRAG_SRC, SHADER_DEFAULTS, STUDY_INGREDIENTS, gradientPhrases, readShaderGradients, studySrcFor } from "../assets/shader.js";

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
