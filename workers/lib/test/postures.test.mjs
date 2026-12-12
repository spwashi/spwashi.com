// workers/lib/postures.js: one set of postures, each site phrasing all seven in its own medium.
import test from "node:test";
import assert from "node:assert/strict";
import { POSTURE_MARKS, posturesOf } from "../../lib/postures.js";
import { POSTURES as ATTENTION } from "../../attention-productions/src/vocabulary.js";
import { POSTURES as TEXTURE } from "../../texture-website/src/vocabulary.js";

test("attention.productions and texture.website offer the same seven postures, each phrased for its medium", () => {
  for (const site of [ATTENTION, TEXTURE]) {
    assert.deepEqual(Object.keys(site), Object.keys(POSTURE_MARKS), "every posture, in one order");
    for (const [key, mark] of Object.entries(POSTURE_MARKS)) {
      assert.equal(site[key].sigil, mark.sigil);
      assert.equal(site[key].label, mark.label);
      assert.ok(!/[#~?!^&<>]/.test(site[key].phrase), `${key}: a phrase never prints a mark`);
    }
  }
  for (const key of Object.keys(POSTURE_MARKS)) assert.notEqual(ATTENTION[key].phrase, TEXTURE[key].phrase, `${key}: each site says it its own way`);
  assert.equal(POSTURE_MARKS.frame.sigil, "#>", "the frame posture wears the frame address, as the operator table reads it; # alone is a vibration");
});

test("a site that leaves a posture unphrased is refused", () => {
  assert.throws(() => posturesOf({ frame: "edges" }), /posture potential has no phrase/);
});
