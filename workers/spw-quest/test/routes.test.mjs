import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import worker from '../src/index.js';
import { STATIC_PATTERNS } from '../src/crawl.js';
import { EXPECTED_FILES, GROW_CHECKS, INIT_PROMPT, QUEST_PROMPTS, QUEST_TEXT, WORKBENCH } from '../src/quest.js';
import { COMPOSITIONS, CONTAINERS, OPERATORS, OPERATOR_BY_NAME } from '../src/guide.js';
import { CHECKS, STEPS, STORYBOARD } from '../src/steps.js';
import { BALLOON_BY_OPERATOR, BALLOON_WORDS, LAYERS, LINE_LIMIT, panelBalloon } from '../src/reader.js';
import { PARSER_JS } from '../src/parser-text.js';
import { EXAMPLES, exampleById, workedExample } from '../src/examples.js';
import { FILE_DATA, fileKit, outlineFile, paintFile, readFile } from '../src/file-reader.js';
import { readLine } from '../src/reader.js';
import { PINNED_READER } from '../src/shell-pin.js';
import { parse as parsePinned, readReactant, keyAffinity } from '../assets/parser/2026.12.17/reader.min.js';
import { PEER_FONTS, PEER_SCRIPTS } from '../../lib/peer-kit.js';
import { BASE_SECURITY, escapeHtml } from '../../lib/shell.js';
import { QUEST_SHEET, QUEST_SHEET_CSS } from '../src/page.js';
import { readConfig } from '../../autonomous-feedback/src/config.js';

const get = (host, path, options) => worker.fetch(new Request(`https://${host}${path}`, options));

test('quest discovery is independent of cache and network APIs', async () => {
  for (const path of ['/install', '/init', '/init.md', '/git.txt', '/git.md', '/quest.json', '/prompts.json', '/ready']) {
    const response = await get('spw.quest', path);
    assert.equal(response.status, 200, path);
    if (!['/ready'].includes(path)) assert.match(await response.text(), /\.spw\/_workbench/);
  }
  const data = await (await get('spw.quest', '/quest.json')).json();
  assert.equal(data.revision, WORKBENCH.revision);
  assert.equal(data.prompts[0].body, INIT_PROMPT);
  assert.equal(data.worker, undefined);
  assert.equal((await get('spw.quest', '/for/example.org')).status, 404);
});

test('quest negotiation, HEAD, methods, and redirects', async () => {
  const plain = await get('spw.quest', '/', { headers: { accept: 'text/plain' } });
  assert.match(plain.headers.get('content-type'), /text\/plain/);
  assert.equal(plain.headers.get('vary'), 'Accept, User-Agent');
  const json = await get('spw.quest', '/', { headers: { accept: 'application/json' } });
  assert.equal((await json.json()).schema, 'quest.v2');
  for (const path of ['/', '/install', '/init', '/quest.json', '/missing']) {
    assert.equal(await (await get('spw.quest', path, { method: 'HEAD' })).text(), '');
  }
  assert.equal((await get('spw.quest', '/init', { method: 'POST' })).status, 405);
  assert.equal((await get('www.spw.quest', '/init')).headers.get('location'), 'https://spw.quest/init');
  const health = await (await get('spw.quest', '/health')).json();
  assert.equal(health.worker, 'spw-quest');
  const page = await (await get('spw.quest', '/install')).text();
  // Instruction sets are tabs, Shell first and selected.
  assert.match(page, /role="tablist" aria-label="Who runs the setup"/);
  assert.match(page, /var __name = /);
  const tabs = [...page.matchAll(/role="tab" id="tab-([a-z]+)"[^>]*aria-selected="(true|false)"/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(tabs[0], ['shell', 'true']);
  assert.equal(tabs.filter(([, selected]) => selected === 'true').length, 1);
  assert.deepEqual(tabs.map(([id]) => id), ['shell', 'claude', 'codex', 'grok', 'paste']);
  // Shell already runs the git guide, so only agent panels offer to add it.
  const shellPanel = page.match(/<section class="tabpanel"[^>]*id="panel-shell"[\s\S]*?<\/section>/)[0];
  assert.doesNotMatch(shellPanel, /data-include-git/);
  assert.match(shellPanel, /git submodule add/);
  assert.match(page, /data-include-git="set-claude"/);
  assert.match(page, /id="git-covered" hidden/);
  assert.doesNotMatch(page, /name="runner"|quest-sets/);
  assert.match(page, /Codex/);
  assert.match(page, /Grok/);
  assert.match(page, /Git, in this order/);
  assert.match(page, /https:\/\/autonomous\.feedback\/spw\.quest\?at=\/install"/);
  // The page says what the choice does, where to run it, and what success looks like.
  assert.match(page, /Choose who runs the setup\. Copy one block\. Run it from the repository root\. It stops before any commit\./);
  assert.match(page, /It needs Git and Node 20\.19\+ or 22\.12\+\./);
  assert.match(page, /What this does/);
  assert.match(page, /You run every step yourself\./);
  assert.match(page, /Nothing is committed\./);
  assert.match(page, /Include the git commands in this copy/);
  assert.match(page, /This copy now ends with the five git commands/);
  assert.match(page, /<h2 id="after-title">When it worked<\/h2>/);
  assert.match(page, /id="first-patch"/);
  const config = await (await get('spw.quest', '/.well-known/autonomous-feedback.json')).json();
  assert.equal(config.host, 'spw.quest');
  assert.equal(config.schema, 'autonomous-feedback.client.v0');
  assert.ok(config.frame.ancestors.includes('https://spwashi.com'));
  const recipe = await (await get('spw.quest', '/init')).text();
  assert.match(recipe, /codex exec/);
  assert.match(recipe, /grok '/);
  assert.match(recipe, /Git, in this order/);
  const git = await get('spw.quest', '/git.txt');
  assert.match(git.headers.get('content-type'), /text\/plain/);
  const gitText = await git.text();
  assert.match(gitText, /^test -d \.git \|\| git init/);
  assert.doesNotMatch(gitText, /^#/m);
  const gitMd = await get('spw.quest', '/git.md');
  assert.match(gitMd.headers.get('content-type'), /text\/markdown/);
});

test('the page and the recipe name the same expected files', () => {
  for (const file of EXPECTED_FILES) assert.ok(INIT_PROMPT.includes(file), `${file} is missing from the recipe`);
});

// The guide's about, in the creator's words of 2026-11-14 ("the about should be
// a bit more direct"). It stays verbatim.
const ORIGIN = [
  'Spw started while I was exploring <a href="https://github.com/spwashi/factshift">factshift</a>, before it became factshift.com and then <a href="https://factshift.center">factshift.center</a>.',
  'It was first meant as a tagging system for pivoting across higher dimensions. Then I learned more about cognition and epistemology. Now Spw is a language for navigating the metamaterial properties of linguistics.',
  'In practice, a mark says what a word is doing and a brace says which slot it fills. Hold two readings on the <a href="/specimens">shelf</a> and name the slot where they part, or change one slot in the <a href="/build">editor</a>. Joins stay distinct, so a comparison can say which relation moved.',
  'The fuller statement is <a href="https://spwashi.com/topics/software/spw/#expressiveness-goals">what Spw should let you say</a>.',
];
const SITE_BUNDLE = new URL('../../../public/js/semantic/spw-workbench-reader.js', import.meta.url);
const SHELL_CSP = BASE_SECURITY['Content-Security-Policy'];
const PAGE_CSP = SHELL_CSP.replace("style-src 'unsafe-inline';", "style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self'; manifest-src 'self'; worker-src 'self';");
const LIVE_CSP = `${PAGE_CSP.replace("script-src 'unsafe-inline'", "script-src 'self' 'unsafe-inline'")}; connect-src 'self'`;

test('the guide opens with a file people keep, read by the worker with scripts off', async () => {
  const response = await get('spw.quest', '/');
  assert.equal(response.status, 200);
  const page = await response.text();
  assert.match(page, /A notation for readings you can compare\./);
  assert.match(page, /<pre class="title-spw"/);
  assert.match(page, /resize: vertical/);
  assert.match(page, /<ul class="join-list" aria-label="Joins">/);
  assert.match(page, /data-t="ground">\.<\/code>/);
  assert.match(page, /data-t="stream">~&gt;<\/code>/);
  // Five places to go, from every page's masthead; the shelf is one of them.
  for (const href of ['/learn', '/build', '/specimens', '/parser/', '/install']) assert.ok(page.includes(`<nav class="top" aria-label="spw.quest">`) && page.includes(`<a href="${href}">`), href);
  assert.ok(page.includes('<a href="/specimens">Shelf</a>'), 'the masthead names the shelf');
  assert.ok(!page.includes('class="shelf-rooms"'), 'the shelf row shows only on the shelf');
  // One tab per file; the first is open, and each opens by its own address.
  const tabs = [...page.matchAll(/<a href="\/\?example=([a-z-]+)#try" data-example="\1"( aria-current="page")?>/g)];
  assert.deepEqual(tabs.map((m) => m[1]), EXAMPLES.map((example) => example.id));
  assert.deepEqual(tabs.map((m) => Boolean(m[2])), EXAMPLES.map((_, index) => index === 0));
  // The file is a field in a form that works with scripts off, with the same file painted behind it.
  assert.match(page, /<form class="file" data-file method="post" action="\/build#build">/);
  assert.ok(page.includes(`>${escapeHtml(EXAMPLES[0].script)}</textarea>`), 'the first file opens whole');
  assert.match(page, /<pre class="paint" aria-hidden="true"><code><span data-t="frame">#&gt;lab_notebook<\/span>/);
  assert.match(page, /formaction="\/script\.spw"/);
  assert.match(page, /data-tool="copy"/);
  // Download: a blob with scripts on (data-tool), the same POST with scripts off (formaction).
  assert.match(page, /<button type="submit" name="tool" value="download" formaction="\/script\.spw" data-tool="download">Download<\/button>/);
  // The worker already read it: the checks and the facts are in the page before any script runs.
  assert.ok(page.includes('<li data-state="pass">Spw read the whole file.</li>'));
  assert.ok(page.includes('<li data-state="pass">Every entry has a date and a kind.</li>'));
  assert.match(page, /<dt>Entries <span class="count">4<\/span><\/dt>/);
  // Below the file: the marks, the ways in, and the origin, in that order.
  const at = (marker) => page.indexOf(marker);
  const order = ['id="try"', 'id="operators"', 'id="ways"', 'id="origin"'].map(at);
  assert.ok(order.every((n) => n > 0), 'every section is present');
  assert.deepEqual(order, [...order].sort((a, b) => a - b), 'sections keep their order');
  assert.equal([...page.matchAll(/<span class="sigil" data-t="[a-z-]+"/g)].length, OPERATORS.length);
  for (const op of OPERATORS) assert.match(page, new RegExp(`<li id="op-${op.name}">[\\s\\S]*?Runtime: `));
  for (const c of CONTAINERS) assert.ok(page.includes(`<strong>${c.name}</strong>`), c.name);
  for (const paragraph of ORIGIN) assert.ok(page.includes(`<p>${paragraph}</p>`), 'origin paragraph verbatim');
  // The panels moved to /learn; a mark's numbers lead there.
  assert.doesNotMatch(page, /<section class="step"/);
  assert.match(page, /<a href="\/learn#act"><span class="n">2<\/span> act<\/a>/);
  // The shape, not labels: no God and no diagnosis on the guide.
  const text = page.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '');
  assert.doesNotMatch(text, /\bGod\b|\bOCD\b|\bADHD\b|\bautis(m|tic)\b|\bbipolar\b|\bdiagnos/i);
  // Scripts on, the guide reads with the reader it pins (shell-pin.js), from this origin, and the site's faces come from this origin too.
  assert.ok(page.includes(`<script type="module">\nimport { parse } from "${PINNED_READER}";`));
  assert.doesNotMatch(page, /src="https?:|url\("https?:/);
  for (const face of PEER_FONTS) {
    assert.ok(page.includes(`<link rel="preload" href="/fonts/${face.file}" as="font" type="font/woff2" crossorigin>`), face.file);
    assert.ok(QUEST_SHEET_CSS.includes(`src: url("/fonts/${face.file}") format("woff2")`), face.file);
  }
  // What every room shares is one stylesheet, linked; the guide keeps only its own rules inline.
  assert.ok(page.includes(`<link rel="stylesheet" href="${QUEST_SHEET}">`));
  assert.ok(!page.includes(QUEST_SHEET_CSS.slice(0, 200)));
  // Old #claude links forward to the install page, and old #act links to /learn.
  assert.match(page, /dataset\.setupSets = "shell claude codex grok paste"/);
  assert.match(page, /dataset\.panels = "write act hold name point ask grow"/);
  assert.doesNotMatch(page, /role="tablist"/);
});

test('each file opens by address, and its check turns when its point is taken out', async () => {
  const revision = await (await get('spw.quest', '/?example=revision')).text();
  assert.ok(revision.includes(`>${escapeHtml(exampleById('revision').script)}</textarea>`));
  assert.ok(revision.includes('<a href="/?example=revision#try" data-example="revision" aria-current="page">'));
  assert.ok(revision.includes('<li data-state="pass">Says what happened, what changed, and how it was checked.</li>'));
  // Only the robots line differs: a page asked with a query is followed but not indexed (src/crawl.js).
  assert.equal((await (await get('spw.quest', '/?example=nope')).text()).replace('content="noindex, nofollow"', 'content="index, follow"'), await (await get('spw.quest', '/')).text(), 'an unknown file opens the first');
  for (const example of EXAMPLES) {
    const reading = readFile(example.script);
    assert.ok(reading.ok && !reading.prose, `${example.id} parses whole`);
    assert.equal(reading.checks.filter((check) => check.state === 'fail').length, 0, `${example.id} passes its checks`);
    assert.ok(example.file.endsWith('.spw') && example.says && example.try, example.id);
  }
  const without = (id, pattern) => readFile(exampleById(id).script.replace(pattern, '')).checks.filter((check) => check.state === 'fail').map((check) => check.says);
  assert.deepEqual(without('revision', /\n {2}\*\[verify\][^\n]*/), ['No [verify] yet: it does not say how the change was checked.']);
  assert.deepEqual(without('question', /\n {2}!probe[^\n]*/), ['A question has no !probe yet: nothing says what would answer it.']);
  assert.deepEqual(without('notebook', /\] try — /), ['1 of 4 entries has no [date] and kind yet.']);
  assert.deepEqual(readFile('door[ {').checks.map((check) => check.state), ['fail']);
  const links = readFile(exampleById('record').script);
  // Two paths lead outside the fourteen files and stay as written; the third is the experiment that tried the chip.
  assert.deepEqual(links.links.map((link) => link.path), ['./control.spw', './sigil.spw', './experiment.spw']);
  const headings = readFile(exampleById('headings').script);
  assert.equal(headings.fields.find((field) => field.key === 'headings').value, 'student, classmate, later @ indexing');
  const moved = readFile(exampleById('headings').script.replace('@indexing', '@aboutness'));
  assert.equal(moved.fields.find((field) => field.key === 'headings').value, 'student, classmate, later @ aboutness');
  const perform = readFile(exampleById('perform').script);
  assert.equal(perform.theme, 'glass');
  assert.ok(perform.checks.some((check) => check.says.includes('theme consequence is glass')));
  const matte = readFile(exampleById('perform').script.replace('theme = glass', 'theme = matte'));
  assert.equal(matte.theme, 'matte');
  assert.ok(matte.checks.some((check) => check.says.includes('The pivot pattern performs one.slot. The theme consequence is matte.')));
  const unknown = readFile(exampleById('perform').script.replace('theme = glass', 'theme = velvet'));
  assert.equal(unknown.theme, '');
  assert.ok(unknown.checks.some((check) => check.state === 'info' && check.says.includes('paper, glass, or matte')));
  assert.equal(unknown.checks.filter((check) => check.state === 'fail').length, 0);
  const stage = await (await get('spw.quest', '/?example=perform')).text();
  assert.match(stage, /<form class="file" data-file data-theme="glass" method="post" action="\/build#build">/);
  assert.ok(stage.includes('The pivot pattern performs one.slot. The theme consequence is glass.'));
  assert.match(stage, /form\.file\[data-theme="matte"\][\s\S]*box-shadow: none/);
  assert.match(stage, /if \(reading\.theme\) form\.dataset\.theme = reading\.theme/);
  // The paint gives every character back, in order.
  for (const example of EXAMPLES) {
    const painted = paintFile(readFile(example.script)).replace(/<[^>]+>/g, '').replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"').replaceAll('&amp;', '&');
    assert.equal(painted, example.script, example.id);
  }
});

test('a field shows its value to the end of its statement, each body inside a body folded', () => {
  const field = (reading, key) => reading.fields.find((f) => f.key === key);
  const loops = readFile(exampleById('loops').script);
  assert.equal(field(loops, 'loops').shape, '{ archivist@scan{…}, designer@scan{…}, editor@scan{…} }');
  assert.equal(field(loops, 'loops').value, '…', 'value stays as the checks read it');
  const outline = outlineFile(loops);
  assert.ok(outline.includes('<span class="key">loops</span><span>{ archivist@scan{…}, designer@scan{…}, editor@scan{…} }</span>'), 'the outline shows the shape');
  // A single word, number or phrase is shown as its value, unquoted.
  assert.ok(outlineFile(readFile(exampleById('record').script)).includes('<span class="key">title</span><span>chip</span>'));
  const tried = readFile(exampleById('syntax').script.replace('regard = student@indexing', 'regard = tutor@indexing'));
  assert.equal(field(tried, 'regard').shape, 'tutor@indexing');
  assert.equal(field(tried, 'nest').shape, 'shelf{chip{…}, card{…}}', 'a nest two bodies deep keeps its heads');
  // A mode on a field's value (x = word[mode]) stays in the field; no frame reads it as =[mode].
  for (const example of EXAMPLES) {
    assert.deepEqual(readFile(example.script).frames.filter((frame) => frame.sigil === '='), [], example.id);
  }
});

test('the pinned reader gives every example the same field shapes, with the kit as the page carries it', () => {
  const travelled = new Function(`return (${fileKit.toString()});`)()(FILE_DATA);
  const shapes = (reading) => reading.fields.map((f) => [f.key, f.shape]);
  for (const example of EXAMPLES) {
    const pinned = travelled.read(parsePinned, example.script);
    assert.ok(pinned.ok && !pinned.prose, `${example.id} parses whole with the pinned reader`);
    assert.deepEqual(shapes(pinned), shapes(readFile(example.script)), example.id);
  }
});

test('/learn walks the seven panels, each a line in a balloon and a GET form', async () => {
  const response = await get('spw.quest', '/learn');
  assert.equal(response.status, 200);
  const page = await response.text();
  assert.match(page, /<a href="\/learn" aria-current="page">Learn<\/a>/);
  const panels = [...page.matchAll(/<section class="step" id="([a-z]+)"/g)].map((m) => m[1]);
  assert.deepEqual(panels, STEPS.map((step) => step.id));
  assert.equal(panels.length, 7);
  for (const [index, step] of STEPS.entries()) {
    const panel = page.match(new RegExp(`<section class="step" id="${step.id}"[\\s\\S]*?</section>`))[0];
    assert.match(panel, new RegExp(`<form class="line" id="form-${step.id}" method="get" action="/read">`), step.id);
    assert.ok(panel.includes(`<input type="hidden" name="step" value="${step.id}">`), step.id);
    assert.ok(panel.includes(`name="line"`) && panel.includes(`>${escapeHtml(step.try)}</textarea>`), `${step.id} carries its try line in an editable field`);
    assert.ok(panel.includes(`<a class="n" href="#${step.id}">${index + 1}</a> ${step.id}`), `${step.id} numbers itself as a link to its own address`);
    // Each panel links to its neighbors, and the path names every panel in order.
    if (index > 0) assert.ok(panel.includes(`<a href="#${STEPS[index - 1].id}" rel="prev">`), `${step.id} links back`);
    if (index < STEPS.length - 1) assert.ok(panel.includes(`<a href="#${STEPS[index + 1].id}" rel="next">`), `${step.id} links on`);
    assert.ok(page.includes(`<a href="#${step.id}"><span class="n">${index + 1}</span><span class="id">${step.id}</span></a>`), `${step.id} on the path`);
    // Scene and speaker are named; the balloon kind is written, not only drawn.
    assert.ok(panel.includes(`</span>${escapeHtml(step.scene)}</p>`), `${step.id} scene`);
    assert.ok(panel.includes(`<span class="who">${escapeHtml(step.speaker)}</span>`), `${step.id} speaker`);
    const kind = panel.match(/<div class="balloon" data-bubble="([a-z]+)">/)[1];
    assert.equal(kind, panelBalloon(step), `${step.id} balloon`);
    assert.ok(panel.includes(`<span class="kind">${BALLOON_WORDS[kind]}</span>`), `${step.id} says its balloon`);
    // The worker already read the try line, so the panel reads with scripts off.
    assert.match(panel, step.check === 'commands_pass' ? /data-state="terminal"/ : /data-state="pass"/, step.id);
    for (const line of step.then || []) assert.ok(panel.includes(`href="/read?step=${step.id}&amp;line=${encodeURIComponent(line)}"`), `${step.id} then ${line}`);
  }
  assert.match(page, /<script type="module">\nimport \{ parse \} from "\/parser\.js";/);
});

test('/parser.js is the site bundle, served from the assets layer, and the worker holds no copy', async () => {
  const bundle = readFileSync(SITE_BUNDLE, 'utf8');
  // The assets layer answers /parser.js (wrangler.jsonc sends it there); this stub serves assets/ as it does.
  const assets = { fetch: async (request) => new Response(readFileSync(new URL(`../assets${new URL(request.url).pathname}`, import.meta.url), 'utf8')) };
  const served = await assets.fetch(new Request('https://spw.quest/parser.js'));
  assert.equal(await served.text(), bundle, 'run carry-answers.mjs after npm run build:spw-parser');
  assert.equal(PARSER_JS, bundle, 'run node workers/spw-quest/carry-parser.mjs');
  assert.ok(STATIC_PATTERNS.includes('/parser.js'), 'the address is the assets layer\'s');
  // The assets layer sends the headers the worker used to: a script, cached an hour, under the shell's policy.
  const rule = readFileSync(new URL('../assets/_headers', import.meta.url), 'utf8').split(/\n(?=\S)/).find((block) => block.startsWith('/parser.js\n'));
  assert.ok(rule, 'assets/_headers has a /parser.js rule');
  assert.match(rule, /Content-Type: text\/javascript/);
  assert.match(rule, /Cache-Control: public, max-age=3600/);
  assert.equal((await get('spw.quest', '/parser.js')).status, 404, 'the worker no longer answers it, so its script carries no second copy');
});

test('pages take the site faces from this origin; pages that read as you type also load /parser.js', async () => {
  for (const path of ['/', '/learn', '/build']) assert.equal((await get('spw.quest', path)).headers.get('content-security-policy'), LIVE_CSP, path);
  for (const path of ['/install', '/read?step=act', '/read?step=nope']) assert.equal((await get('spw.quest', path)).headers.get('content-security-policy'), PAGE_CSP, path);
  for (const path of ['/init', '/parser.js', '/quest.json', '/git.txt', '/missing']) {
    assert.equal((await get('spw.quest', path)).headers.get('content-security-policy'), SHELL_CSP, path);
  }
  // The shared shell, which autonomous.feedback also uses, still allows no script by URL and no fonts.
  assert.match(SHELL_CSP, /script-src 'unsafe-inline';/);
  assert.doesNotMatch(SHELL_CSP, /font-src/);
});

test('the faces are served from assets under their hashed names, for a year', async () => {
  const assets = { fetch: async (request) => {
    const file = new URL(`../assets${new URL(request.url).pathname}`, import.meta.url);
    return existsSync(file) ? new Response(readFileSync(file)) : new Response('nf', { status: 404 });
  } };
  for (const face of PEER_FONTS) {
    const response = await worker.fetch(new Request(`https://spw.quest/fonts/${face.file}`), { ASSETS: assets });
    assert.equal(response.status, 200, face.file);
    assert.equal(response.headers.get('content-type'), 'font/woff2');
    assert.equal(response.headers.get('cache-control'), 'public, max-age=31536000, immutable');
    assert.equal((await response.arrayBuffer()).byteLength, face.bytes, face.file);
  }
  // The site's script modules the peer kit carries are served the same way, as JavaScript.
  for (const script of PEER_SCRIPTS) {
    const response = await worker.fetch(new Request(`https://spw.quest/peer/${script.file}`), { ASSETS: assets });
    assert.equal(response.status, 200, script.file);
    assert.equal(response.headers.get('content-type'), 'text/javascript; charset=UTF-8');
    assert.equal(response.headers.get('cache-control'), 'public, max-age=31536000, immutable');
    assert.equal((await response.arrayBuffer()).byteLength, script.bytes, script.file);
  }
  assert.equal((await worker.fetch(new Request('https://spw.quest/peer/other.js'), { ASSETS: assets })).status, 404);
  assert.equal((await worker.fetch(new Request('https://spw.quest/fonts/other.woff2'), { ASSETS: assets })).status, 404);
  assert.equal((await worker.fetch(new Request('https://spw.quest/fonts/newsreader-latin.woff2'), { ASSETS: assets })).status, 404, 'only hashed names');
});

test('/read reads each try line with the worker parser, and links back to its panel', async () => {
  const read = async (step, line) => {
    const query = line === undefined ? `step=${step}` : `step=${step}&line=${encodeURIComponent(line)}`;
    const response = await get('spw.quest', `/read?${query}`);
    return { status: response.status, page: await response.text() };
  };
  const state = (page) => page.match(/<p class="check" id="check-[a-z]+" data-state="([a-z]+)">/)[1];
  for (const step of STEPS) {
    const expected = step.check === 'commands_pass' ? 'terminal' : 'pass';
    for (const line of [step.try, ...(step.then || [])]) {
      const { status, page } = await read(step.id, line);
      assert.equal(status, 200, step.id);
      assert.equal(state(page), expected, `${step.id}: ${line}`);
      assert.ok(page.includes(`>${escapeHtml(line)}</textarea>`), `${step.id} keeps the line in the form`);
      assert.ok(page.includes(`href="/learn#${step.id}">Back to the panel</a>`), step.id);
      assert.doesNotMatch(page, /<script type="module">/);
    }
    // Without a line, /read reads the try line.
    assert.equal(state((await read(step.id)).page), expected, step.id);
  }
  const wrong = {
    write: ['', 'empty'],
    act: ['door', 'fail'],
    hold: ['door[closed]{hinge.frame.key}', 'fail'],
    name: ['my_notes', 'fail'],
    point: ['yesterday: ~"./yesterday.spw"', 'fail'],
    ask: ['?["why the same door"]{ count }', 'fail'],
    grow: ['anything at all', 'terminal'],
  };
  for (const [id, [line, expected]] of Object.entries(wrong)) {
    assert.equal(state((await read(id, line)).page), expected, `${id}: ${JSON.stringify(line)}`);
  }
  // Tight dots lex as one identifier, so the braces hold one part; commas make three.
  const dots = (await read('hold', 'door[closed]{hinge.frame.key}')).page;
  assert.match(dots, /The braces hold one part\./);
  assert.match((await read('hold', 'door[closed]{hinge, frame, key}')).page, /<span class="held">3 parts<\/span>/);
  // The operator in front of the word picks the balloon; @ before a word also counts as a mark.
  assert.match((await read('act', '!door')).page, /data-bubble="burst"/);
  assert.match((await read('act', '?door')).page, /data-bubble="question"/);
  assert.equal(state((await read('act', '@door')).page), 'pass');
  const { status, page } = await read('nope', 'x');
  assert.equal(status, 404);
  for (const step of STEPS) assert.ok(page.includes(`href="/read?step=${step.id}"`));
  assert.match((await read('act', 'x'.repeat(LINE_LIMIT + 5))).page, new RegExp(`Only the first ${LINE_LIMIT} characters were read\\.`));
  assert.equal(await (await get('spw.quest', '/read?step=act', { method: 'HEAD' })).text(), '');
});

test('the panels draw with the storyboard words quest.spw gives them', () => {
  for (const [sigil, kind] of Object.entries(BALLOON_BY_OPERATOR)) {
    assert.ok(STORYBOARD.bubble.includes(`${sigil} ${BALLOON_WORDS[kind]}`), `${sigil} ${kind}`);
  }
  assert.ok(STORYBOARD.bubble.includes('no operator a caption'));
  for (const [level, words] of Object.entries(LAYERS)) assert.ok(STORYBOARD.layer.includes(`${level} ${words}`), level);
  for (const step of STEPS) {
    assert.ok(BALLOON_WORDS[panelBalloon(step)], `${step.id} draws a known balloon`);
    assert.ok(LAYERS[step.layer], `${step.id} sits on the ladder`);
    assert.ok(CHECKS[step.check], `${step.id} names a known check`);
  }
});

test('the agent recipe and the prompts end with the grow panel, before any commit', () => {
  const numbered = INIT_PROMPT.trimEnd().split('\n');
  const last = numbered.findLast((line) => /^\d+\. /.test(line));
  assert.match(last, /^7\. Play once\. Read \.spw\/quest\/index\.spw/);
  assert.match(INIT_PROMPT, /Grow section of \.spw\/README\.md instead/);
  assert.ok(INIT_PROMPT.endsWith('   Stop before any commit, push, or deploy.\n'));
  assert.ok(INIT_PROMPT.includes(GROW_CHECKS));
  assert.match(GROW_CHECKS, /spw -- lint \.spw\n.*spw -- resolve --from \.spw/);
  const grow = QUEST_PROMPTS.at(-1);
  assert.equal(grow.id, 'grow');
  assert.match(grow.body, /Grow section/);
  assert.match(grow.body, /Stop before any commit, push, or deploy\.$/);
  assert.ok(QUEST_TEXT.includes(INIT_PROMPT));
});

test('the feedback form takes the paper material without a correction', async () => {
  const raw = await (await get('spw.quest', '/.well-known/autonomous-feedback.json')).json();
  assert.equal(raw.theme.mode, 'light');
  const config = readConfig(raw, 'spw.quest');
  assert.deepEqual(config.problems.filter((problem) => /theme/.test(problem)), []);
  assert.equal(config.theme.background, raw.theme.background);
});

// The workbench's single source for the steps. The mounted pin may not carry it yet;
// SPW_QUEST_SPW points this test at another copy.
const QUEST_SPW = process.env.SPW_QUEST_SPW ? pathToFileURL(process.env.SPW_QUEST_SPW) : new URL('../../../.spw/_workbench/docs/learn/quest.spw', import.meta.url);
test('steps.js is a verbatim copy of the workbench quest', { skip: !existsSync(QUEST_SPW) }, () => {
  const source = readFileSync(QUEST_SPW, 'utf8');
  const block = (name) => {
    const start = source.indexOf(`^["${name}"]{`);
    assert.ok(start >= 0, `quest.spw has ^["${name}"]`);
    return source.slice(start, source.indexOf('\n}\n', start));
  };
  const fields = (text) => Object.fromEntries(text.split('\n').slice(1).map((line) => line.trim())
    .filter((line) => line && !line.startsWith('//')).map((line) => [line.slice(0, line.indexOf(' = ')), line.slice(line.indexOf(' = ') + 3)]));
  const phrase = (value) => `\`${value.replaceAll('`', '\\`')}\``;
  const quoted = (value) => `"${value}"`;
  const steps = block('steps');
  assert.deepEqual([...steps.matchAll(/^ ([a-z_]+): \.\{$/gm)].map((m) => m[1]), STEPS.map((step) => step.id), 'same panels, same order');
  for (const step of STEPS) {
    const start = steps.indexOf(` ${step.id}: .{`);
    assert.deepEqual(fields(steps.slice(start, steps.indexOf('}[reg=facet]', start))), {
      scene: phrase(step.scene),
      speaker: phrase(step.speaker),
      bubble: quoted(step.bubble),
      layer: quoted(step.layer),
      try: phrase(step.try),
      ...(step.then ? { then: `#[ ${step.then.map(phrase).join(', ')} ]` } : {}),
      reads: quoted(step.reads),
      notice: quoted(step.notice),
      check: quoted(step.check),
      grow: quoted(step.grow),
    }, step.id);
  }
  assert.deepEqual(fields(block('checks')), Object.fromEntries(Object.entries(CHECKS).map(([name, shape]) => [name, quoted(shape)])));
  assert.deepEqual(fields(block('storyboard')), Object.fromEntries(Object.entries(STORYBOARD).map(([name, words]) => [name, quoted(words)])));
});

const THEORY = new URL('../../../.spw/_workbench/docs/theory/spw/operators.spw', import.meta.url);
test('guide operator names follow the workbench reader vocabulary', { skip: !existsSync(THEORY) }, () => {
  const theory = readFileSync(THEORY, 'utf8');
  for (const op of OPERATORS) {
    assert.ok(theory.includes(`\`${op.sigil}\` = ${op.name}`), `${op.sigil} should read as ${op.name}`);
  }
  for (const c of CONTAINERS) {
    assert.ok(theory.includes(`\`${c.open}${c.open === '<' ? ' ' : ''}${c.close}\` = ${c.name}`), `${c.open}${c.close} should read as ${c.name}`);
  }
});

test('put one together: slots make a line, each pivot holds the rest, and nothing breaks its braces', async () => {
  const page = await (await get('spw.quest', '/build?mark=%3F&word=door&concept=&scene=threshold&mode=ajar&definition=hinge.frame.key')).text();
  assert.match(page, /aria-label="\?door\(threshold\)\[ajar\]\{hinge\.frame\.key\}"/);
  assert.match(page, /1 name\. Dots join the words\./);
  // Changing the mark keeps every other slot.
  assert.ok(page.includes('href="/build?script=!door(threshold)%5Bajar%5D%7Bhinge.frame.key%7D#pivot-mark"'), 'mark pivot holds the rest, and lands on its own row');
  assert.match(page, /<form class="slots" method="get" action="\/build#build">/);
  assert.match(page, /data-tool="copy"/);
  const three = await (await get('spw.quest', '/build?definition=hinge%2C%20frame%2C%20key')).text();
  assert.match(three, /3 parts/);
  const hostile = await (await get('spw.quest', '/build?mark=%3Cscript%3E&word=a%7Bb%7D&mode=x%5Dy')).text();
  assert.match(hostile, /aria-label="ab&lt;chapter&gt;\(study\)\[xy\]\{voice, scene, turn\}"/);
  assert.ok(!hostile.includes('&lt;script'), 'a mark outside the twelve is dropped, not echoed');
  assert.match(page, /<section id="build" aria-labelledby="build-title">/);
  assert.doesNotMatch(page, /data-tool="download"/, "/build's Download stays a POST with scripts on");
  assert.ok((await (await get('spw.quest', '/')).text()).includes('<a href="/build">Take one line apart</a>'), 'the guide links the build page');
  // The line it takes apart can be pivoted, or found on the shelf.
  assert.ok(page.includes('<a href="/pivot?line=%3Fdoor(threshold)%5Bajar%5D%7Bhinge.frame.key%7D">Pivot this line</a>'), 'pivot this line');
  assert.ok(page.includes('<a href="/specimens?q=door#found">Find door on the shelf</a>'), 'find it on the shelf');
  // A script in the atlas order is taken apart too, and a changed slot keeps that order.
  const atlas = await (await get('spw.quest', '/build?script=' + encodeURIComponent('door[ajar]{hinge}(threshold)<room>') + '&mode=open')).text();
  assert.ok(atlas.includes('>door[open]{hinge}(threshold)&lt;room&gt;</textarea>'), 'the atlas order survives a changed slot');
});

test('the shelf is one place to go, and its three rooms name each other', async () => {
  for (const [path, label] of [['/specimens', 'Specimens'], ['/constructs', 'Constructs'], ['/pivot', 'Pivot']]) {
    const page = await (await get('spw.quest', path)).text();
    assert.ok(page.includes('<a href="/specimens" aria-current="page">Shelf</a>'), `${path}: the masthead marks the shelf`);
    assert.ok(page.includes('<nav class="shelf-rooms" aria-label="The shelf">'), `${path}: the shelf row`);
    assert.ok(page.includes(`<a href="${path}" aria-current="page">${label}</a>`), `${path}: the row marks the room`);
  }
  const specimens = await (await get('spw.quest', '/specimens')).text();
  assert.ok(specimens.includes('<nav class="on-shelf" aria-label="On this shelf"><a href="#pressed">Forms</a> · <a href="#pages">From the pages</a> · <a href="#gallery">Files</a> · <a href="#plans">Plans</a></nav>'), 'the drawers are named, not counted');
  // The workshop's instruments come after the visitor's rooms, behind a quiet break.
  assert.ok(specimens.includes('<a href="/constructs">Constructs</a><span class="workshop"><a href="/arcs/">Arcs</a><a href="/bench/">Bench</a></span></nav>'));
});

test('a script can be formatted and downloaded', async () => {
  const spaced = "~ door ( morning ) [ closed ] { hinge , frame , key }";
  const form = new URLSearchParams({ script: spaced, filename: "door.spw", tool: "format" });
  const formatted = await get('spw.quest', '/build', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: form,
  });
  assert.equal(formatted.status, 200);
  const page = await formatted.text();
  assert.match(page, />~ door \(morning\) \[closed\] \{hinge, frame, key\}\n?<\/textarea>/);
  const download = await get('spw.quest', '/script.spw?mark=~&word=door&concept=&scene=morning&mode=closed&definition=hinge%2C%20frame%2C%20key');
  assert.equal(download.status, 200);
  assert.equal(download.headers.get('content-type'), 'text/plain; charset=UTF-8');
  assert.equal(download.headers.get('content-disposition'), 'attachment; filename="door.spw"');
  assert.equal(await download.text(), '~door(morning)[closed]{hinge, frame, key}\n');
  const posted = await get('spw.quest', '/script.spw', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ script: '#>notes\n', filename: '../notes.spw', tool: 'download' }),
  });
  assert.equal(posted.headers.get('content-disposition'), 'attachment; filename="notes.spw"');
  assert.equal(await posted.text(), '#>notes\n');
  const rejected = await get('spw.quest', '/build', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ script: 'door[ {', tool: 'format' }),
  });
  assert.match(await rejected.text(), />door\[ \{\n?<\/textarea>/);
});

test('the script leads: a swap rewrites only its focus line, and any script has an address', async () => {
  const script = '#>notes\n\n  ~door(morning)[closed]{hinge, frame, key}\n@yesterday: ~"./y.spw"';
  const page = await (await get('spw.quest', `/build?script=${encodeURIComponent(script)}`)).text();
  assert.ok(page.includes(`>${escapeHtml(script)}</textarea>`), 'the script opens whole');
  const aloud = decodeURIComponent(page.match(/href="\/build\?script=([^"#]*)#pivot-mode">\[aloud\]/)[1]);
  assert.equal(aloud, '#>notes\n\n  ~door(morning)[aloud]{hinge, frame, key}\n@yesterday: ~"./y.spw"', 'only the focus line changed, indentation kept');
  const slotted = await (await get('spw.quest', `/build?script=${encodeURIComponent(script)}&mark=%3F`)).text();
  assert.ok(slotted.includes(`>${escapeHtml(script.replace('~door', '?door'))}</textarea>`), 'a slot parameter rewrites the focus line of the given script');
  assert.match(page, /<a class="share" href="\/build\?script=/);
  assert.match(page, /<button type="submit" name="tool" value="read" data-tool="read">Read<\/button>/);
  assert.match(page, /<ul class="snippets"/);
  assert.match(page, /href="\/parser\/"/);
  const download = await get('spw.quest', `/script.spw?script=${encodeURIComponent(script)}&filename=notes`);
  assert.equal(await download.text(), `${script}\n`);
  assert.equal(download.headers.get('content-disposition'), 'attachment; filename="notes.spw"');
});

test('a carried word stays through /read navigation and trailing slashes redirect', async () => {
  const act = await (await get('spw.quest', '/read?step=act&word=river')).text();
  assert.match(act, /~river/);
  assert.match(act, /<input type="hidden" name="word" value="river">/);
  assert.match(act, /href="\/read\?step=hold&word=river"/);
  assert.match(act, /href="\/learn\?word=river#act"/);
  const redir = await get('spw.quest', '/learn/?word=river');
  assert.equal(redir.status, 301);
  assert.equal(redir.headers.get('location'), 'https://spw.quest/learn?word=river');
});

test('sigil and container abstractions stay symmetric, positional, and self-teaching across rooms', async () => {
  for (const op of OPERATORS) {
    assert.ok(op.cue && op.strategy && op.reads && op.line && op.does, op.name);
    assert.ok(Array.isArray(op.forms) && op.forms.length >= 2, `${op.name} positional forms`);
    const partner = OPERATOR_BY_NAME.get(op.partner);
    assert.ok(partner && partner.partner === op.name && partner.axis === op.axis, `${op.name} <-> ${op.partner}`);
    assert.ok(readFile(op.line).ok, `${op.name} specimen parses`);
  }
  for (const c of CONTAINERS) {
    assert.ok(c.question && c.cue && c.reads && c.line, c.name);
    assert.ok(readFile(c.line).ok, `${c.name} container specimen parses`);
  }
  assert.ok(COMPOSITIONS.length >= 5);
  for (const comp of COMPOSITIONS) assert.ok(readFile(comp.glyph).ok, `${comp.id} composition parses`);

  const guide = await (await get('spw.quest', '/')).text();
  assert.equal([...guide.matchAll(/<ul class="op-forms"/g)].length, OPERATORS.length);
  for (const c of CONTAINERS) assert.ok(guide.includes(`data-spw-expr="${escapeHtml(c.line)}"`), `${c.name} specimen on /`);
  assert.match(guide, /<h3 id="together-title">Marks together<\/h3>\n  <ul class="compositions" aria-labelledby="together-title">/);
  // The key lists the twelve on their own, each with its plain word; a card still names its partner.
  for (const op of OPERATORS) assert.ok(guide.includes(`<span class="nm">${op.name}</span><span class="plain">${escapeHtml(op.plain)}</span>`), `${op.name} in the key`);
  assert.doesNotMatch(guide, /six (dimensional symmetry )?pairs|sigil-pairs/);
  assert.match(guide, /data-example-filter/);
  assert.match(guide, /data-tool="reset" hidden/);

  const constructs = await (await get('spw.quest', '/constructs')).text();
  for (const op of OPERATORS) {
    const card = constructs.slice(constructs.indexOf(`id="c-${op.name}"`), constructs.indexOf('</article>', constructs.indexOf(`id="c-${op.name}"`)));
    assert.ok(card.includes(`href="#c-${op.partner}"`), `${op.name} card links partner`);
    assert.ok(card.includes('>Pivot it</a>'), `${op.name} card pivots`);
  }

  const build = await (await get('spw.quest', '/build')).text();
  for (const op of OPERATORS) assert.ok(build.includes(`>${escapeHtml(`${op.sigil} ${op.name}`)}</option>`), `${op.name} named in mark select`);
});

test('recovery keeps the source visible and checks open keys and closes before awarding a pass', () => {
  const guide = new Function(`return (${fileKit.toString()});`)()(FILE_DATA);
  for (const read of [readFile, source => guide.read(parsePinned, source)]) {
    for (const text of ['garden[]', 'garden[_]', 'garden[role: grower]']) assert.equal(read(text).ok, true, text);
    const source = 'garden[role:, team:';
    const open = read(source);
    assert.equal(open.ok, false);
    assert.equal(open.checks[0].state, 'fail');
    assert.match(open.checks[0].says, /role:.*column 13.*team:.*column 20.*\]/);
    assert.equal(open.tokens.map(t => t.value).join(''), source);
    assert.match(read('door[ {').checks[0].says, /\}\]/);
    assert.match(read('x["a').checks[0].says, /unterminated string/i);
  }
  assert.equal(readLine('write', 'garden[role:]').state, 'fail');
  assert.equal(readLine('write', 'garden[role: grower]').state, 'pass');
});

test('the Bench examples match the published reader’s pockets, key choice and bracket sides', () => {
  assert.deepEqual(readReactant('garden[]').pockets, []);
  assert.deepEqual(readReactant('garden[_]').pockets.map(p => p.kind), ['hole']);
  const holder = readReactant('garden[role:, team:]');
  assert.equal(keyAffinity(readReactant('sam'), holder), null);
  assert.equal(keyAffinity(readReactant('sam[role]'), holder).hole.key, 'role');
  for (const [line, side] of [['x%[count]', 'after'], ['x[count]%', 'before']]) {
    assert.deepEqual(readReactant(line).atoms.find(a => a.value === '%').slots[side], ['frame']);
  }
});

test('worked edits open the published variation in Build and link back to its original', async () => {
  const samples = EXAMPLES.filter(item => item.edit);
  assert.equal(samples.length, 12);
  for (const item of samples) {
    assert.equal(item.script.split(item.edit[0]).length, 2, item.id);
    const script = workedExample(item);
    assert.notEqual(script, item.script);
    const guide = await (await get('spw.quest', '/?example=' + item.id)).text();
    const href = guide.match(/<a data-variation href="([^"]+)"/)?.[1];
    assert.ok(href, item.id);
    assert.equal(new URL(href, 'https://spw.quest').searchParams.get('script'), script);
    const build = await (await get('spw.quest', href)).text();
    assert.ok(build.includes('href="/?example=' + item.id + '#try"'), item.id);
    assert.ok(build.includes(escapeHtml(script)), item.id);
  }
});

test('Learn passes the edited line through Build even with a carried word', async () => {
  const lesson = await (await get('spw.quest', '/learn')).text();
  assert.ok(lesson.includes('formaction="/build#build"'));
  const script = '?other[held]{role:, subject:}';
  const query = new URLSearchParams({ step: '1', word: 'garden', line: script });
  const build = await (await get('spw.quest', '/build?' + query)).text();
  assert.ok(build.includes(escapeHtml(script)));
  assert.ok(build.includes('href="/#try">Examples</a>'));
  const bench = readFileSync(new URL('../assets/bench/index.html', import.meta.url), 'utf8');
  assert.match(bench, /class="bench-actions">\s*<a href="\/build\?script=[^"]+#build">Build<\/a>/);
});
