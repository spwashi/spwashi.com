import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/* The canvas behind an accented panel is sized from the panel. Laid out in flow
   it sizes the panel in turn, and Recipes once opened 37,000 pixels tall. */
const read = (file) => readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8');

for (const file of ['public/css/ornament/canvas-accents.css', 'public/css/bundles/core.css']) {
  test(`${file}: no route rule can put an accent canvas in flow`, () => {
    const rule = /:where\(\.spw-accent-host > canvas\)\s*\{([^}]*)\}/.exec(read(file));
    assert.ok(rule, 'the rule that takes the canvas out of flow is missing');
    assert.match(rule[1], /position:\s*absolute\s*!important/);
  });
}
