/**
 * The site's instruments: one table of what each one asks, what it costs, and
 * which changed files make its answer worth having. `npm run sense` reads it
 * to say what to run for a diff, to run it, and to search by plain words, so
 * the markdown does not have to list which check follows which edit.
 *
 * Fields:
 *   asks     the question it answers, in words a newcomer has
 *   script   the npm script (or `run`, argv for node) that answers it
 *   seconds  what it cost here, 2026-12; a guide, not a promise
 *   when     changed paths that call for it
 *   needs    'browser' (headless Chrome), 'person' (network or judgement)
 *   writes   it changes files, so it is named and never run for you
 *   say      which line of its output is the answer: 'first', 'last' or a RegExp
 *   files    it takes the changed files it matched as arguments
 */

const PAGE = /^(?!public\/|scripts\/|workers\/|design\/catalog\/|\.).*index\.html$|^index\.html$|^_partials\//;
const SCRIPT = /^public\/js\/(?!generated\/|typed\/).*\.js$/;
const SHEET = /^public\/css\/(?!bundles\/).*\.css$/;

export const INSTRUMENTS = Object.freeze([
  { name: 'syntax', asks: 'Does every changed script parse?', run: ['scripts/harness-sense.mjs', 'syntax'], seconds: 1, when: [/\.(mjs|js)$/], files: true, say: 'last' },
  { name: 'tests', asks: 'Do the tests that read the changed files still pass?', run: ['scripts/harness-sense.mjs', 'tests'], seconds: 5, when: [/^(public\/js|scripts|workers)\/.*\.(mjs|js)$/], files: true, say: 'last' },
  { name: 'spw', asks: 'Does every changed .spw file parse without recovery?', run: ['scripts/harness-sense.mjs', 'spw'], seconds: 1, when: [/\.spw$/], files: true, say: 'last' },
  { name: 'nouns', asks: 'Does every module still find an element to attach to?', script: 'audit:module-selectors', seconds: 3, when: [PAGE, /^public\/js\/runtime\/catalog\//], say: 'first' },
  { name: 'copy', asks: 'Can every piece of page copy be addressed, and does it keep its voice?', script: 'audit:copy:accessor', seconds: 2, when: [PAGE], say: /^\d+ copy units/ },
  { name: 'links', asks: 'Do links between pages arrive at a page and an anchor that exist?', script: 'audit:route-links', args: ['--check'], seconds: 1, when: [PAGE], say: 'first' },
  { name: 'operators', asks: 'Does each visible sigil agree with the operator it declares?', script: 'audit:operator-controls', args: ['--check'], seconds: 2, when: [PAGE], say: 'last' },
  { name: 'braces', asks: 'Are brace panels in the pages closed and named?', script: 'audit:braces', seconds: 1, when: [PAGE], say: 'first' },
  { name: 'css', asks: 'Do the style sheets keep their layers, budgets and built bundles?', script: 'check:css', seconds: 12, when: [SHEET, /^public\/css\/bundles\//], say: 'last' },
  { name: 'types', asks: 'Does the TypeScript still type-check?', script: 'typecheck', seconds: 15, when: [/\.(ts|mts)$/, /^tsconfig.*\.json$/], say: 'last' },
  { name: 'workers', asks: 'Do the worker sites keep their contracts?', script: 'check:workers', seconds: 15, when: [/^workers\//], say: 'last' },
  { name: 'pwa', asks: 'Do the service worker and the offline pages agree?', script: 'check:pwa', seconds: 6, when: [/^sw\.js$|manifest\.webmanifest$|^offline\/|pwa/], say: 'last' },
  { name: 'agents', asks: 'Do the agent files fit their budgets, cite files that exist and avoid retired words?', script: 'check:agents', seconds: 1, when: [/^(AGENTS|CLAUDE|GEMINI|GPT|GROK)\.md$|^\.cursorrules$|^\.github\/copilot|^\.agents\/(MEMORY|README)\.md$|^\.spw\/conventions\//], say: 'last' },
  { name: 'plans', asks: 'Do the plan indexes match the plans?', script: 'plans:index:check', seconds: 1, when: [/^\.agents\/plans\//], say: 'last' },
  { name: 'next', asks: 'Does every live plan have one line in the tree, and which can be picked up?', script: 'plans:next', seconds: 1, when: [/^\.agents\/plans\//], say: 'last' },
  { name: 'stills', asks: 'Does every visitor-facing module appear in at least one capture recipe?', script: 'audit:stills', seconds: 1, when: [/^public\/js\/runtime\/catalog\//, /still-recipes/], say: 'last' },
  { name: 'integrity', asks: 'Do .spw citations point at things that exist?', script: 'spw:integrity', seconds: 80, when: [/\.spw$/], say: 'last' },
  { name: 'ink', asks: 'Does the captured page still spend ink and light where attention is?', script: 'visual:checks', seconds: 20, when: [/^public\/css\/(tokens|shell|effects|ornament|handles)\//, /attention|floating-chrome/], needs: 'browser', hint: 'npm run sense -- ink <still>' },
  { name: 'roots', asks: 'Which modules write to the page root as it arrives, and at what cost?', script: 'audit:root-writes', seconds: 40, when: [/^public\/js\/(kernel\/site-settings|runtime\/arrival|runtime\/orchestration)/], needs: 'browser' },
  { name: 'bundles', asks: 'Are the served style bundles rebuilt from these sheets?', script: 'build:css:touched', seconds: 5, when: [SHEET], writes: true },
  { name: 'index', asks: 'Do the search index and expression list match the staged pages?', script: 'manifest:staged', seconds: 15, when: [PAGE], writes: true },
  { name: 'atlas', asks: 'Does the runtime atlas match the module catalog?', script: 'atlas', seconds: 5, when: [/^public\/js\/runtime\/catalog\//], writes: true },
  { name: 'packages', asks: 'Are the installed packages free of known problems?', script: 'audit', seconds: 5, when: [/^package-lock\.json$/], needs: 'person' },
]);

export const commandOf = (instrument) => instrument.hint
  || (instrument.script ? `npm run ${instrument.script}` : `npm run sense -- ${instrument.name}`);

/** Which instruments these changed files call for, each with the files that called it. */
export function instrumentsFor(files, instruments = INSTRUMENTS) {
  return instruments
    .map((instrument) => ({ instrument, files: files.filter((file) => instrument.when.some((pattern) => pattern.test(file))) }))
    .filter((match) => match.files.length);
}

/** Ready: read-only and quick. Slow: read-only over 30s. Yours: writes, a browser or a person. */
export function standingOf(instrument) {
  if (instrument.writes || instrument.needs) return 'yours';
  return instrument.seconds > 30 ? 'slow' : 'ready';
}

/** The one line that answers, from everything an instrument printed. */
export function answerOf(output, say = 'last') {
  const lines = String(output).split('\n').map((line) => line.trim()).filter(Boolean);
  const picked = say instanceof RegExp ? lines.find((line) => say.test(line)) : say === 'first' ? lines.find((line) => !/^>/.test(line)) : lines.at(-1);
  return (picked || lines.at(-1) || 'said nothing').replace(/^\[[\w:./-]+\]\s+/, '');
}

/** Test files that name a changed file: by import path, or by its stem in their own name. */
export function testsFor(files, tests) {
  const changed = files.filter((file) => /\.(mjs|js)$/.test(file));
  return tests
    .filter(({ file, source }) => changed.some((path) => path === file || source.includes(path.replace(/^public\//, '')) || source.includes(`../${path.replace(/^scripts\//, '')}`)))
    .map(({ file }) => file);
}

const WORD = /[a-z0-9]+/g;
const wordsOf = (text) => String(text).toLowerCase().match(WORD) || [];

/** The first sentence of a script's opening comment, which is its description. */
export function describeSource(source) {
  const block = /^(?:#!.*\n)?(?:import[^\n]*\n|\s)*\/\*\*?([\s\S]*?)\*\//.exec(source)?.[1];
  if (!block) return '';
  const text = block.split('\n').map((line) => line.replace(/^\s*\* ?/, '').trim()).join('\n').trim().replace(/^[\w./-]+\.mjs\s*(?:—|-|:)?\s*/, '');
  const paragraph = text.split(/\n\s*\n/)[0].replace(/\s+/g, ' ');
  const sentence = /^.*?[.:](?=\s|$)/.exec(paragraph)?.[0] || paragraph;
  return sentence.replace(/:$/, '.').trim();
}

/** The rows of the "Open first" tables: what a task is, and what to open for it. */
export function openFirstRows(markdown) {
  const start = markdown.search(/^##\s+Open first\s*$/im);
  if (start < 0) return [];
  const section = markdown.slice(start + 3).split(/^##\s/m)[0];
  return section.split('\n')
    .filter((line) => /^\|/.test(line) && !/^\|[\s:|-]+\|$/.test(line))
    .map((line) => line.split('|').slice(1, -1).map((cell) => cell.trim()))
    .filter((cells) => cells.length >= 2 && cells[1].includes('`'))
    .map(([task, open]) => ({ task, open }));
}

/**
 * Rank entries ({ name, text }) by a query. A word in the name counts for
 * more than one in the description; a word half the table uses counts for
 * little. Whole words and word beginnings match.
 */
export function search(entries, query, limit = 12) {
  const asked = [...new Set(wordsOf(query))];
  const prepared = entries.map((entry) => ({ entry, name: wordsOf(entry.name), text: wordsOf(entry.text) }));
  const hits = (words, word) => words.some((candidate) => candidate === word || (word.length > 2 && candidate.startsWith(word)));
  const weight = new Map(asked.map((word) => [word, Math.log(1 + prepared.length / (1 + prepared.filter(({ name, text }) => hits(name, word) || hits(text, word)).length))]));
  return prepared
    .map(({ entry, name, text }) => ({ entry, score: asked.reduce((sum, word) => sum + weight.get(word) * ((hits(name, word) ? 2 : 0) + (hits(text, word) ? 1 : 0)), 0) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || a.entry.name.localeCompare(b.entry.name))
    .slice(0, limit)
    .map(({ entry }) => entry);
}
