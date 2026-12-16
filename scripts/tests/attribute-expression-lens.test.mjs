import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  decodeEntities, expressionChecks, expressionDigest, openingOperator, readExpression, slotLine,
} from '../attribute-cloud/expression-lens.js';
import { partsOf, readingOf } from '../attribute-cloud/readings.js';

test('an expression reads as the browser reads its attribute', () => {
  assert.equal(decodeEntities('#&gt;card{ a; b }&lt;next&gt; &amp; &#39;x&#x27;'), "#>card{ a; b }<next> & 'x'");
  const reading = readExpression('#&gt;components[hook]{anatomy}&lt;kit&gt;');
  assert.equal(reading.operator.type, 'frame');
  assert.deepEqual([reading.subject, reading.mode, reading.projection, reading.join], ['components', 'hook', 'kit', 'none']);
  assert.equal(slotLine(reading), '#> frame address · components · [hook] · {one part} · <kit>');
  assert.equal(slotLine(readExpression('rail[dimension]{scan; open; ask}')), 'rail · [dimension] · {3 parts, sequence (;)}');
});

test('a sigil opens an expression only when it binds a word', () => {
  assert.equal(openingOperator('?topics{a, b}').type, 'wonder');
  assert.equal(openingOperator('>glossary[component]{return{hub}}').type, 'concept-edge');
  assert.equal(openingOperator('model[x]{y}'), null);
  assert.equal(openingOperator('{"a": 1}'), null);
  assert.equal(openingOperator('#>'), null);
});

test('the checks follow the authoring rules: dots for field access, short names, sigils that agree', () => {
  const rules = line => expressionChecks(line).map(({ rule, token }) => `${rule}:${token}`);
  assert.deepEqual(rules('panel[faces]{compress.signal}'), ['dots:compress.signal']);
  assert.deepEqual(rules('policy[event]{eventPolicy.tokenSpans}'), [], 'a camelCase field is field access');
  assert.deepEqual(rules('theory[analects](2.4){learning}'), [], 'numbers are not names');
  assert.deepEqual(rules('principle[littles_law]{work_in_progress, arrival_rate}'), ['glue:work_in_progress']);
  assert.deepEqual(rules('model[folk_high_school]{working_memory}'), [], 'two words, or three for an established compound');
  assert.deepEqual(rules('x{one_two_three_four}'), ['glue:one_two_three_four']);
  assert.deepEqual(rules('model[`theatre of the oppressed`]{rehearsal}'), [], 'a phrase literal is a phrase');
  assert.deepEqual(expressionChecks('@designer{dm}', { authored: 'frame' }).map(({ rule }) => rule), ['operator']);
  assert.deepEqual(expressionChecks('?topics{a}', { authored: 'probe' }), [], 'an alias names the same operator');
});

test('a digest counts openings and joins and keeps the lines to check', () => {
  const digest = expressionDigest([
    { value: '#&gt;card{a; b}' }, { value: '?topics{a, b}' }, { value: 'x{compress.signal}' },
    { value: '@designer{dm}', operator: 'frame' }, { path: 'a.css' },
  ]);
  assert.equal(digest.count, 4);
  assert.equal(digest.opened, 3);
  assert.deepEqual(digest.joins, [['ordinal', 1], ['common', 1], ['ident', 1], ['none', 1]]);
  assert.deepEqual(digest.flagged.map(({ ref }) => ref.value), ['x{compress.signal}', '@designer{dm}']);
});

test('readings keep a framed expression and split a sequence into its parts', () => {
  const reading = readingOf('#>card{claim; state}<next>');
  assert.equal(reading.thing, 'card');
  assert.equal(reading.charge, '#>');
  assert.equal(readingOf('#>notes'), null, 'a frame mark alone places a file');
  assert.equal(readingOf('?topics{a, b}').thing, 'topics');
  assert.deepEqual(partsOf('scan; open, ask'), ['scan', 'open', 'ask']);
});
