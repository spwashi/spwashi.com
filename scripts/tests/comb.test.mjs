import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { dayWindow } from '../../public/js/kernel/day-seed.js';
import { dated, hedgeIn, pageSentences, selectorNeedle } from '../lib/comb.mjs';
import { livePlanFolders, planTreeProblems, readPlanTree } from '../lib/plan-tree.mjs';

const PLANS = path.resolve('.agents/plans');

test('every live plan has one line in the tree, and the line leads to a file', () => {
  const plans = readPlanTree(readFileSync(path.join(PLANS, 'index.spw'), 'utf8'));
  assert.ok(plans.length > 40, `the tree reads as ${plans.length} plans`);
  assert.deepEqual(planTreeProblems(plans, livePlanFolders(PLANS), (file) => existsSync(path.join(PLANS, file))), []);
});

test('a folder left out, a plan named twice and a file that moved are each named', () => {
  const plans = [{ slug: 'a', file: 'PLAN.md' }, { slug: 'a', file: 'PLAN.md' }];
  assert.deepEqual(planTreeProblems(plans, ['a', 'b'], () => false), ['b/ has no line in the tree', 'a has two lines', 'a/PLAN.md is not there', 'a/PLAN.md is not there']);
});

test('every cache is filed in one branch, and no branch names a file that is gone', () => {
  const caches = path.resolve('.spw/caches');
  const branches = readdirSync(path.join(caches, 'clusters')).map((name) => readFileSync(path.join(caches, 'clusters', name), 'utf8'));
  const cold = /\^"cold"\{[\s\S]*?\n\}/.exec(readFileSync(path.join(caches, 'index.spw'), 'utf8'))[0].replaceAll('~"./', '~"../');
  const filed = [...branches, cold].flatMap((text) => [...new Set([...text.matchAll(/~"\.\.\/([^"/]+\.spw)"/g)].map((match) => match[1]))]).filter((name) => name !== 'index.spw');
  const files = readdirSync(caches).filter((name) => name.endsWith('.spw') && name !== 'index.spw');
  assert.deepEqual(files.filter((name) => !filed.includes(name)), [], 'filed nowhere');
  assert.deepEqual(filed.filter((name, index) => filed.indexOf(name) !== index), [], 'filed twice');
  assert.deepEqual(filed.filter((name) => !files.includes(name)), [], 'gone');
});

test('sentences come from inside main, once each, on the line they stand on', () => {
  const html = '<p>Outside the main part of it</p>\n<main>\n<li><p>One pot, <em>three</em> days &amp; a lid</p></li>\n<script>const a = "<p>not words on the page</p>"</script>\n<p>\n  Put the beans in\n  the night before.\n</p>\n</main>';
  assert.deepEqual(pageSentences(html), [
    { line: 3, end: 3, text: 'One pot, three days & a lid' },
    { line: 5, end: 8, text: 'Put the beans in the night before.' },
  ]);
});

test('a sentence is as old as its newest line', () => {
  assert.equal(dated([{ line: 2, end: 3, text: '' }], ['2026-01-01', '2026-02-02', '2026-03-03'])[0].day, '2026-03-03');
});

test('a softened sentence is found, and a kind or a month is not', () => {
  assert.equal(hedgeIn('It probably needs another pass.'), 'probably');
  assert.equal(hedgeIn('What kind of cake, in May?'), '');
});

test('a selector gives the handle its pages are found by', () => {
  assert.equal(selectorNeedle('[data-recipe-steps]'), 'data-recipe-steps');
  assert.equal(selectorNeedle('.pie-dial'), 'pie-dial');
});

test('a year of days reaches every module and every page', () => {
  const modules = JSON.parse(readFileSync('public/data/runtime-atlas.json', 'utf8')).modules.map((module) => module.id);
  const pages = Array.from({ length: 246 }, (_, index) => index);
  const start = new Date(2027, 0, 1);
  for (const [list, salt] of [[modules, 'module'], [pages, 'page']]) {
    const met = new Set(dayWindow(list, start, 2 * list.length, salt).map((day) => day.item));
    assert.equal(met.size, list.length, `${salt} order`);
  }
});
