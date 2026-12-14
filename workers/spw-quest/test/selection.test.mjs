import test from "node:test";
import assert from "node:assert/strict";
import { selectionKit } from "../src/selection.js";
import { formatScript, readSpw64, toolActions } from "../src/build.js";

const kit = selectionKit();
const source = '"🫙"\nremember{remember{rain}}';
const start = source.lastIndexOf("remember");

test("restore the second word through the actual tool link and editor", t => {
  let click, href, range, clear;
  const link = { matches: () => false, addEventListener: (_, fn) => click = fn, setAttribute: (_, value) => href = value };
  const field = {
    value: source, selectionStart: start, selectionEnd: start + 8, selectionDirection: "backward",
    dataset: {}, spwSelectionRole: () => "word", focus() {}, dispatchEvent() {},
    addEventListener(name, fn) { if (name === "input") clear = fn; },
    setSelectionRange(...args) { range = args; },
  };
  const box = { elements: { script: field }, querySelectorAll: () => [link], querySelector: s => s.startsWith("textarea") ? field : null };
  globalThis.document = { querySelector: s => s.endsWith("textarea") ? field : box };
  globalThis.history = { replaceState() {} };
  t.after(() => { delete globalThis.document; delete globalThis.history; delete globalThis.location; });
  toolActions(kit, "2026.12.13-pre.1");
  click();
  globalThis.location = new URL(href);
  field.value = "";
  readSpw64(kit);
  assert.equal(field.value, source);
  assert.deepEqual(range, [start, start + 8, "backward"]);
  assert.deepEqual(field.dataset, { selectionRole: "word", selectionReader: "2026.12.13-pre.1" });
  clear();
  assert.deepEqual(field.dataset, {});
  field.selectionEnd = start;
  click();
  assert.doesNotMatch(href, /focus/);
});

test("ignore stale, malformed and split-surrogate selections", () => {
  const token = kit.encode(source, start, start + 8, "forward", "word", "rev");
  assert.equal(kit.decode(source + " ", token), null);
  assert.equal(kit.decode(source, token + '"'), null);
  assert.equal(kit.encode(source, 2, 3), "");
  assert.equal(kit.encode(source, 1, source.length + 1), "");
});

test("format preserves placement across reader versions", () => {
  for (const line of ["maya@cut[rough]{rain}", "remember{rain}?", "=x{1} -> $[form] -> .[word]", "~ door", "~!rain", "rain{  "]) {
    assert.equal(formatScript(line), line);
  }
});
