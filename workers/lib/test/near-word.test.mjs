// workers/lib/near-word.js: a neighbour's word, read as the nearest rung of a ladder.
import test from "node:test";
import assert from "node:assert/strict";
import { editDistance, measureOf, nearWord, readNote } from "../near-word.js";

test("the reader goes exact, alias, measure, shared, prefix, slip, and leaves the rest unread", () => {
  const lens = ["24mm", "35mm", "50mm", "85mm", "macro"];
  const measures = { "24mm": 24, "35mm": 35, "50mm": 50, "85mm": 85 };
  assert.equal(nearWord("85mm", lens).how, "exact");
  assert.deepEqual(nearWord("100mm", lens, { aliases: { "100mm": "macro" }, measures }), { word: "macro", how: "alias", asked: "100mm" });
  assert.equal(nearWord("28mm", lens, { measures }).word, "24mm");
  assert.equal(nearWord("70mm", lens, { measures }).word, "85mm");
  assert.equal(nearWord("north_window", ["golden hour", "window light"]).word, "window light");
  assert.equal(nearWord("key-light", ["golden hour", "window light"]).how, "unread", "a ladder's kind word is not a rung");
  assert.equal(nearWord("candle", ["lamplight", "candlelight"]).how, "prefix");
  assert.equal(nearWord("moqette", ["moquette", "mosaic"]).word, "moquette");
  assert.equal(nearWord("moss", ["moquette"]).how, "unread", "four letters carry no slip");
  assert.equal(nearWord("", lens), null);
  assert.equal(measureOf("2.39:1"), 2.39);
  assert.equal(measureOf("16:9").toFixed(3), "1.778");
  assert.equal(editDistance("teh", "the"), 1);
  assert.equal(editDistance("abcdef", "uvwxyz", 2), 3);
  assert.equal(readNote([{ how: "exact" }]), "");
  assert.equal(readNote([{ how: "alias", asked: "raking_sun", word: "golden hour" }, { how: "unread", asked: "orbit", word: null }]), "read raking sun as golden hour · orbit: no rung");
});
