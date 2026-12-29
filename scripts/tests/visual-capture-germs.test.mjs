import assert from 'node:assert/strict';
import test from 'node:test';

import { WANDER_AXES, WANDER_SCRIPT_FREE_AXES } from '../lib/visual-capture-plan.mjs';
import { CAPTURE_PROFILES } from '../lib/capture-profiles.mjs';
import {
  GERM_AXIS_REALITY,
  GERM_OPERATOR_ALIASES,
  GERM_TOKEN_DIALS,
  buildGerms,
  canonicalOperatorType,
  classifyOptics,
  classifyShapeRadius,
  classifyTypeVoice,
  diversitySignatureOf,
  formatGermsSpw,
  freeAxesFor,
  germIdFor,
  germMove,
  germName,
  routeSubjectSelectors,
  summarizeGerms,
  tokenIntrigueMove,
  tokenProfileOf,
} from '../lib/visual-capture-germs.mjs';
import { OPERATOR_TYPE_ALIASES } from '../../public/js/kernel/operator-detection.js';
import { parse } from '../../public/js/semantic/spw-workbench-reader.js';

/** The reader's own verdict: the whole text read as Spw, nothing left to prose, no warnings. */
function readsClean(text) {
  const out = parse(text, { eventPolicy: 'none' });
  return out.completeness?.complete === true
    && out.completeness?.proseFallback === false
    && (out.errors || []).length === 0
    && (out.warnings || []).length === 0;
}

function still(overrides = {}) {
  return {
    id: 'home-hook',
    fixtureId: 'home-hook',
    label: 'Home hook',
    flow: 'region',
    viewport: 'pocket',
    track: 'qa',
    file: 'captures/pocket/01-home-hook.jpg',
    specimenRoute: '/',
    selector: '#home-frame',
    semantics: { kind: 'frame', operator: 'potential' },
    seat: 'hook',
    chapter: 'region',
    liminality: 'entry',
    wonder: 'Does the hook hold as a link preview?',
    layoutScenarios: ['pocket', 'fold', 'broadsheet'],
    ...overrides,
  };
}

test('every wander axis names the reality that re-binds it', () => {
  for (const axis of Object.keys(WANDER_AXES)) {
    assert.ok(GERM_AXIS_REALITY[axis], `${axis} has no reality`);
  }
});

test('the germs profile captures all three scales at pocket, fold, and broadsheet', () => {
  assert.deepEqual([...CAPTURE_PROFILES.germs.viewports], ['pocket', 'fold', 'broadsheet']);
  assert.equal(CAPTURE_PROFILES.germs.stills, true);
});

test('route subjects gather selectors by route path, dropping the hash', () => {
  const map = routeSubjectSelectors([
    [{ selector: '#a', specimenRoute: '/#x' }, { selector: '#b', specimenRoute: '/' }],
    [{ selector: '#a', specimenRoute: '/' }, { selector: '#c', specimenRoute: '/about/' }],
  ]);
  assert.deepEqual(map.get('/'), ['#a', '#b']);
  assert.deepEqual(map.get('/about/'), ['#c']);
});

test('a read context links a still to the captured stills that hold it and that it holds', () => {
  const page = still({
    id: 'home-entrance-open', fixtureId: 'home-hook-page', label: 'Home entrance open', flow: 'page',
    selector: '#choose-your-entrance', seat: null, semantics: { kind: 'frame', feature: 'home-entrance-sorter' },
    germContext: { within: ['#home-frame'], holds: ['.spw-chip-row'], assumes: { written: ['data-spw-role'], pseudo: [] } },
  });
  const hook = still({ germContext: { within: [], holds: ['#choose-your-entrance'], assumes: { written: [], pseudo: ['before'] } } });
  const elsewhere = still({ id: 'other', fixtureId: 'other', viewport: 'broadsheet', selector: '#choose-your-entrance' });
  const germs = buildGerms([page, hook, elsewhere], {
    subjects: [{ id: 'chip-row', label: 'Chip row', selector: '.spw-chip-row', specimenRoute: '/' }],
  });
  const pageGerm = germs.find((g) => g.subjectId === 'home-entrance-open');
  assert.deepEqual(pageGerm.within.map((w) => w.germId), ['region/home-hook@pocket']);
  assert.equal(pageGerm.holds[0].germId, null, 'an uncaptured child is named, not linked');
  assert.equal(pageGerm.holds[0].label, 'Chip row');
  assert.deepEqual(pageGerm.assumes.written, ['data-spw-role']);
  assert.equal(pageGerm.assumes.scripts, 'on');
  const hookGerm = germs.find((g) => g.subjectId === 'home-hook');
  assert.deepEqual(hookGerm.holds.map((h) => h.germId), ['page/home-entrance-open@pocket'], 'other frames do not link');
});

test('without a read, document clips on the same frame nest by box', () => {
  const outer = still({ id: 'outer', fixtureId: 'outer', clip: { x: 0, y: 0, width: 400, height: 900, coordinateSpace: 'document' } });
  const inner = still({ id: 'inner', fixtureId: 'inner', selector: '#inner', clip: { x: 10, y: 100, width: 300, height: 200, coordinateSpace: 'document' } });
  const germs = buildGerms([outer, inner]);
  assert.deepEqual(germs.find((g) => g.subjectId === 'inner').within.map((w) => w.germId), ['region/outer@pocket']);
  assert.deepEqual(germs.find((g) => g.subjectId === 'outer').holds.map((h) => h.germId), ['region/inner@pocket']);
  assert.equal(germs[0].assumes.read, false);
  assert.match(germs[0].prompts.vary, /^Not read in the page/, 'an unread still claims nothing');
});

test('kin share operator or seat across routes; the same subject in another frame is a twin', () => {
  const a = still();
  const twin = still({ viewport: 'broadsheet', file: 'captures/broadsheet/01-home-hook.jpg' });
  const kin = still({ id: 'about-hook', fixtureId: 'about-hook', label: 'About hook', specimenRoute: '/about/', selector: '#about-frame' });
  const stranger = still({ id: 'x', fixtureId: 'x', label: 'X', seat: 'wide', chapter: 'page', liminality: 'return', semantics: { kind: 'panel', operator: 'action' } });
  const germs = buildGerms([a, twin, kin, stranger]);
  const germ = germs.find((g) => g.germId === 'region/home-hook@pocket');
  assert.deepEqual(germ.twins, ['region/home-hook@broadsheet']);
  assert.deepEqual(germ.kin.map((k) => k.germId), ['region/about-hook@pocket']);
  assert.ok(germ.kin[0].shared.includes('operator:potential'));
  assert.ok(germ.kin[0].shared.includes('seat:hook'));
});

test('free axes skip held conditions, keep only script-free axes with scripts off, and leave the own frame', () => {
  const dark = freeAxesFor(still({ conditions: { colorMode: 'dark' } }));
  assert.ok(!dark.some((f) => f.axis === 'colorMode'));
  assert.deepEqual(dark.find((f) => f.axis === 'viewport').values, ['fold', 'broadsheet']);
  const off = freeAxesFor(still({ conditions: { script: 'off' } }));
  for (const entry of off) {
    if (entry.axis === 'viewport') continue;
    assert.ok(WANDER_SCRIPT_FREE_AXES.includes(entry.axis), `${entry.axis} needs scripts`);
  }
  assert.ok(!off.some((f) => f.axis === 'script'));
});

test('a germ move is deterministic and only reaches for what a still can show', () => {
  const free = freeAxesFor(still());
  for (const id of ['region/home-hook@pocket', 'page/about@fold', 'component/chip@broadsheet', 'x', 'y', 'z']) {
    const move = germMove(id, free);
    assert.deepEqual(germMove(id, free), move);
    assert.ok(['light', 'room', 'reading'].includes(move.reality), `${id} moved by ${move.reality}`);
    assert.ok(move.says.length > 0);
  }
});

test('kin name each subject once, preferring its own frame', () => {
  const a = still();
  const kinPocket = still({ id: 'about-hook', fixtureId: 'about-hook', label: 'About hook', specimenRoute: '/about/', selector: '#about-frame' });
  const kinBroad = still({ id: 'about-hook', fixtureId: 'about-hook', label: 'About hook', specimenRoute: '/about/', selector: '#about-frame', viewport: 'broadsheet' });
  const germ = buildGerms([a, kinBroad, kinPocket]).find((g) => g.germId === 'region/home-hook@pocket');
  assert.deepEqual(germ.kin.map((k) => k.germId), ['region/about-hook@pocket']);
});

test('germ lines and the germs file read cleanly in the site Spw reader', () => {
  const germs = buildGerms([
    still({ germContext: { within: [], holds: ['#choose-your-entrance'], assumes: { written: ['data-spw-role'], pseudo: [] } } }),
    still({ id: '3-odd id', fixtureId: null, label: 'Odd', flow: 'component', semantics: { kind: 'chip', operator: 'frame' }, germContext: { material: 'glass', materialSource: 'own', within: [], holds: [], assumes: {} } }),
  ], { subjects: [{ id: 'choose-your-entrance', selector: '#choose-your-entrance', specimenRoute: '/' }] });
  assert.equal(readsClean('expression = ~a[b]{c\n'), false, 'the check can fail');
  for (const germ of germs) {
    assert.match(germ.line, /^~[a-z][a-z0-9_]*\[[a-z_]+\]\{[^}]*\}<[^>]*>$/);
    assert.ok(readsClean(`expression = ${germ.line}\n`), germ.line);
  }
  assert.ok(readsClean(formatGermsSpw(germs, { at: '2026-11-29', run: 'runs/x' })));
  assert.equal(germName('3-odd id'), 's_3_odd_id');
});

test('prompts name what to keep, where it sits, and what it leans on', () => {
  const [germ] = buildGerms([
    still({ germContext: { within: [], holds: ['#kid'], assumes: { written: ['data-spw-role', 'data-spw-region-state'], pseudo: ['before'], contain: 'layout style' } } }),
    still({ id: 'kid', fixtureId: 'kid', label: 'Kid', selector: '#kid', seat: 'path', semantics: { kind: 'chip' } }),
  ]);
  assert.match(germ.prompts.restage, /Keep its potential operator, its hook seat and what it holds \(Kid\)\./);
  assert.match(germ.prompts.restage, /Restage it /);
  assert.match(germ.prompts.connect, /stands alone on \/\. It holds Kid\./);
  assert.match(germ.prompts.vary, /the runtime writes data-spw-role and data-spw-region-state/);
  assert.match(germ.prompts.vary, /contained \(layout style\)/);
  assert.equal(germ.prompts.recapture, 'npm run visual:capture -- --ids=home-hook --viewports=pocket');
});

test('the summary counts reads, leanings and links', () => {
  const germs = buildGerms([
    still({ germContext: { within: [], holds: [], assumes: { runtimeMade: true, written: [], pseudo: [] } } }),
    still({ id: 'b', fixtureId: 'b', selector: '#b', specimenRoute: '/b/', seat: 'wide', chapter: 'page', liminality: 'x', semantics: { kind: 'panel' }, germContext: { within: [], holds: [], assumes: { written: ['data-spw-role'], pseudo: ['after'], contain: 'layout style' } } }),
  ]);
  const summary = summarizeGerms(germs);
  assert.equal(summary.germs, 2);
  assert.equal(summary.read, 2);
  assert.equal(summary.scripts.runtimeMade, 1);
  assert.equal(summary.writtenBy, 1);
  assert.deepEqual(summary.written, [{ name: 'data-spw-role', n: 1 }]);
  assert.equal(summary.contained, 1);
  assert.equal(summary.connected.alone, 2);
  assert.equal(germIdFor({ id: 'a', flow: 'component', aspect: 'square', viewport: 'pocket' }), 'component/a@square');
  assert.notEqual(germIdFor({ id: 'a', flow: 'region', viewport: 'pocket' }), germIdFor({ id: 'a', flow: 'component', viewport: 'pocket' }));
});

test('the profiler\'s fallback voice is silence: no line word, no prompt, no kin', () => {
  const quiet = { within: [], holds: [], assumes: {}, voice: { harmony: 'ambient', tempo: 'base', canopy: 'clearing' } };
  const a = still({ seat: null, semantics: { kind: 'frame' }, germContext: quiet });
  const b = still({ id: 'b', fixtureId: 'b', label: 'B', selector: '#b', seat: null, chapter: 'page', liminality: 'x', semantics: { kind: 'panel' }, germContext: quiet });
  const [germ] = buildGerms([a, b]);
  assert.equal(germ.subject.canopy, null);
  assert.doesNotMatch(germ.line, /clearing|ambient|base/);
  assert.doesNotMatch(germ.prompts.restage, /It reads with/);
  assert.deepEqual(germ.kin, []);
});

test('a read that found no authored line claims none, even when the live element carries one', () => {
  const [read] = buildGerms([still({ componentExpression: 'nav[section]{scope}', germContext: { within: [], holds: [], assumes: {}, authoredLine: null } })]);
  assert.equal(read.subject.authoredLine, null);
  const [unread] = buildGerms([still({ componentExpression: '#>home_frame{ software }' })]);
  assert.equal(unread.subject.authoredLine.text, '#>home_frame{ software }', 'a pack read before germs keeps the old fallback');
});

test('the same whole-page still asked for by two fixtures is one germ', () => {
  const a = still({ id: 'page-home', fixtureId: 'frame-card', flow: 'page', selector: null, file: 'captures/pocket/41-page-home.jpg' });
  const b = still({ id: 'page-home', fixtureId: 'home-hook', flow: 'page', selector: null, file: 'captures/pocket/42-page-home.jpg' });
  const germs = buildGerms([a, b]);
  assert.deepEqual(germs.map((g) => g.file), ['captures/pocket/41-page-home.jpg']);
});

test('a whole-page still holds every captured subject on its route and frame', () => {
  const page = still({ id: 'page-home', fixtureId: 'page-home', label: 'Home', flow: 'page', selector: null, seat: null });
  const hook = still();
  const away = still({ id: 'about-hook', fixtureId: 'about-hook', specimenRoute: '/about/', selector: '#about-frame' });
  const germs = buildGerms([page, hook, away]);
  const pageGerm = germs.find((g) => g.subjectId === 'page-home');
  assert.deepEqual(pageGerm.holds.map((h) => h.germId), ['region/home-hook@pocket']);
  const hookGerm = germs.find((g) => g.subjectId === 'home-hook');
  assert.deepEqual(hookGerm.within.map((w) => w.germId), ['page/page-home@pocket']);
  assert.match(hookGerm.prompts.connect, /^It sits on the \/ page\./);
});

test('a root material and a shared chapter do not make kin; a shared harmony does', () => {
  const rootGlass = { within: [], holds: [], material: 'glass', materialSource: 'root', assumes: {} };
  const a = still({ seat: null, semantics: { kind: 'frame' }, germContext: { ...rootGlass, voice: { harmony: 'measured' } } });
  const b = still({ id: 'b', fixtureId: 'b', label: 'B', selector: '#b', seat: null, semantics: { kind: 'frame' }, germContext: { ...rootGlass, voice: { harmony: 'editorial' } } });
  const c = still({ id: 'c', fixtureId: 'c', label: 'C', selector: '#c', seat: null, semantics: { kind: 'panel' }, germContext: { ...rootGlass, voice: { harmony: 'measured', canopy: 'clearing' } } });
  const germs = buildGerms([a, b, c]);
  const germ = germs.find((g) => g.subjectId === 'home-hook');
  assert.deepEqual(germ.kin.map((k) => k.germId), ['region/c@pocket']);
  assert.ok(germ.kin[0].shared.includes('harmony:measured'));
  assert.equal(germ.subject.ownMaterial, null, 'a root material is not the subject\'s own');
});

test('the restage prompt carries the region voice and its own line, and vary names a slide before settling', () => {
  const [germ] = buildGerms([still({
    germContext: {
      within: [], holds: [], material: 'paper', materialSource: 'own',
      voice: { harmony: 'editorial', tempo: 'settle', canopy: 'dappled' },
      operators: [{ op: 'wonder', n: 4 }],
      assumes: { written: [], pseudo: [] },
      boxSettle: { ms: 900, moved: 2400, settled: true },
      authoredLine: { text: '#>home[hook]{entry}', from: 'ancestor' },
    },
    semantics: { kind: 'frame' },
  })]);
  assert.equal(germ.subject.operator, 'wonder', 'the operator its chips speak');
  assert.match(germ.prompts.restage, /It reads with editorial harmony, a settle tempo and a dappled canopy\./);
  assert.match(germ.prompts.restage, /Its own Spw line is "#>home\[hook\]\{entry\}"\./);
  assert.match(germ.prompts.restage, /its paper material/);
  assert.equal(germ.subject.authoredLine.from, 'ancestor');
  assert.match(germ.prompts.vary, /it slid 2400px before it settled/);
  assert.match(germ.line, /\{frame, hook, wonder, editorial, dappled, paper\}/);
});

test('canonical operator aliases match operator-detection.js and heal split kin graphs (G2.1)', () => {
  for (const [alias, canonical] of Object.entries(OPERATOR_TYPE_ALIASES)) {
    assert.equal(GERM_OPERATOR_ALIASES[alias], canonical, `alias ${alias} matches operator-detection.js`);
    assert.equal(canonicalOperatorType(alias), canonical);
  }
  const probeStill = still({
    id: 'a-probe',
    fixtureId: 'a-probe',
    label: 'A probe',
    selector: '#a',
    seat: null,
    semantics: { kind: 'frame', operator: 'probe' },
    germContext: {
      within: [], holds: [],
      operators: [{ op: 'probe', n: 2 }, { op: 'wonder', n: 1 }, { op: 'ref', n: 1 }],
      assumes: { written: [], pseudo: [] },
    },
  });
  const wonderStill = still({
    id: 'b-wonder',
    fixtureId: 'b-wonder',
    label: 'B wonder',
    selector: '#b',
    seat: null,
    semantics: { kind: 'panel', operator: 'wonder' },
  });
  const objectStill = still({
    id: 'c-object',
    fixtureId: 'c-object',
    label: 'C object',
    selector: '#c',
    seat: null,
    semantics: { kind: 'frame', operator: 'object' },
  });
  const integrationStill = still({
    id: 'd-integration',
    fixtureId: 'd-integration',
    label: 'D integration',
    selector: '#d',
    seat: null,
    semantics: { kind: 'panel', operator: 'integration' },
  });
  const germs = buildGerms([probeStill, wonderStill, objectStill, integrationStill]);
  const gProbe = germs.find((g) => g.subjectId === 'a-probe');
  const gObject = germs.find((g) => g.subjectId === 'c-object');
  assert.equal(gProbe.subject.operator, 'wonder');
  assert.deepEqual(gProbe.subject.operators, [{ op: 'wonder', n: 3 }, { op: 'potential', n: 1 }]);
  assert.deepEqual(gProbe.kin.map((k) => k.germId), ['region/b-wonder@pocket']);
  assert.ok(gProbe.kin[0].shared.includes('operator:wonder'));
  assert.equal(gObject.subject.operator, 'integration');
  assert.deepEqual(gObject.kin.map((k) => k.germId), ['region/d-integration@pocket']);
  assert.ok(gObject.kin[0].shared.includes('operator:integration'));
});

test('a germ preserves authored choices in reading order for the next design', () => {
  const destinations = [
    { operator: 'probe', label: 'Try a review', href: '/about/work/#team-memory' },
    { operator: 'action', label: 'Request a quote', href: '/contact/#fastest-routes' },
  ];
  const [germ] = buildGerms([still({ germContext: { destinations } })]);
  assert.deepEqual(germ.subject.destinations, [{ ...destinations[0], operator: 'wonder' }, destinations[1]]);
  assert.match(germ.prompts.connect, /Try a review → .*team-memory.*Request a quote → .*fastest-routes/);
  assert.deepEqual(buildGerms([still()])[0].subject.destinations, []);
});

test('tokenProfileOf classifies shape, typography, optics, and active vs dormant @property dials', () => {
  assert.equal(classifyShapeRadius('0px'), 'sharp');
  assert.equal(classifyShapeRadius('2px'), 'paper');
  assert.equal(classifyShapeRadius('5px'), 'crisp');
  assert.equal(classifyShapeRadius('12px'), 'soft');
  assert.equal(classifyShapeRadius('999px'), 'pill');
  assert.equal(classifyTypeVoice('"JetBrains Mono", monospace'), 'mono');
  assert.equal(classifyTypeVoice('"Newsreader", Georgia, serif'), 'serif');
  assert.equal(classifyTypeVoice('system-ui, sans-serif'), 'sans');
  assert.equal(classifyOptics({ backdropFilter: 'blur(8px)' }), 'frosted');
  assert.equal(classifyOptics({ boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }), 'shadowed');
  assert.equal(classifyOptics({ borderStyle: 'dashed', borderWidth: '1px' }), 'dashed');
  assert.equal(classifyOptics({ borderStyle: 'solid', borderWidth: '1px' }), 'ruled');
  assert.equal(classifyOptics({ borderStyle: 'none', borderWidth: '0px' }), 'flat');

  const profile = tokenProfileOf(still({
    germContext: {
      tokens: {
        opColor: 'hsl(180 72% 30%)',
        shapeSurface: '2px',
        fontFamily: '"Newsreader", Georgia, serif',
        borderStyle: 'solid',
        borderWidth: '1px',
        dials: {
          '--spw-tangibility': '0.85',
          '--spw-coherence': '0.5',
          '--spw-edge-tension': '0.7',
          '--spw-accent-strength': '1',
          '--spw-depth': '0',
        },
      },
    },
  }));
  assert.equal(profile.read, true);
  assert.equal(profile.shape, 'paper');
  assert.equal(profile.typeVoice, 'serif');
  assert.equal(profile.optics, 'ruled');
  assert.deepEqual(profile.activeDials.map((d) => `${d.token}=${d.value}`), [
    '--spw-tangibility=0.85',
    '--spw-edge-tension=0.7',
  ]);
  assert.deepEqual(profile.dormantDials, ['--spw-coherence', '--spw-accent-strength', '--spw-depth']);
  assert.ok(GERM_TOKEN_DIALS.length >= 6);
});

test('contrast pairs stills with productive foils while diversity tracks crowded clusters, outliers, and token moves', () => {
  const clusterTokens = {
    shapeSurface: '12px',
    fontFamily: 'system-ui, sans-serif',
    backdropFilter: 'blur(10px)',
    dials: { '--spw-tangibility': '0.5', '--spw-edge-tension': '0', '--spw-coherence': '0.5' },
  };
  const crowded = ['c1', 'c2', 'c3', 'c4', 'c5', 'c6'].map((id) => still({
    id,
    fixtureId: id,
    label: `Crowded ${id}`,
    specimenRoute: `/${id}/`,
    selector: `#${id}`,
    seat: 'cluster',
    semantics: { kind: 'panel', operator: 'potential', form: 'brace' },
    germContext: {
      within: [],
      holds: [],
      material: 'glass',
      materialSource: 'root',
      voice: { harmony: 'anchored' },
      tokens: clusterTokens,
      assumes: { written: [], pseudo: [] },
    },
  }));
  const outlier = still({
    id: 'ledger-card',
    fixtureId: 'ledger-card',
    label: 'Ledger card',
    specimenRoute: '/design/materials/',
    selector: '#material-ledger',
    seat: 'cluster',
    semantics: { kind: 'panel', operator: 'potential', form: 'square' },
    germContext: {
      within: [],
      holds: [],
      material: 'ledger',
      materialSource: 'own',
      voice: { harmony: 'editorial' },
      tokens: {
        shapeSurface: '0px',
        fontFamily: '"JetBrains Mono", monospace',
        borderStyle: 'solid',
        borderWidth: '1px',
        dials: { '--spw-tangibility': '0.9', '--spw-edge-tension': '0.75', '--spw-coherence': '0.5' },
      },
      assumes: { written: [], pseudo: [] },
    },
  });

  const germs = buildGerms([...crowded, outlier]);
  const gCrowded = germs.find((g) => g.subjectId === 'c1');
  const gOutlier = germs.find((g) => g.subjectId === 'ledger-card');

  assert.equal(gCrowded.intrigue.rarity, 'crowded');
  assert.equal(gCrowded.intrigue.clusterSize, 6);
  assert.equal(gOutlier.intrigue.rarity, 'unique');
  assert.equal(gOutlier.intrigue.clusterSize, 1);

  assert.deepEqual(gCrowded.contrast.map((c) => c.germId), ['region/ledger-card@pocket']);
  assert.ok(gCrowded.contrast[0].bridge.includes('seat:cluster'));
  assert.ok(gCrowded.contrast[0].diverges.some((d) => d.startsWith('material:')));
  assert.ok(gCrowded.contrast[0].diverges.includes('shape:soft->sharp'));

  assert.match(gCrowded.prompts.diverge, /6 subjects share this crowded register/);
  assert.match(gCrowded.prompts.diverge, /Contrast against Ledger card/);
  assert.match(gCrowded.prompts.diverge, /Token move:/);
  assert.match(gOutlier.prompts.diverge, /unique in this pack/);
  assert.match(gOutlier.prompts.diverge, /--spw-tangibility: 0\.9/);

  const summary = summarizeGerms(germs);
  assert.equal(summary.diversity.subjects, 7);
  assert.equal(summary.diversity.uniqueSignatures, 2);
  assert.equal(summary.diversity.crowdedClusters.length, 1);
  assert.equal(summary.diversity.crowdedClusters[0].subjects, 6);
  assert.deepEqual(summary.diversity.outliers, ['region/ledger-card@pocket']);
  assert.ok(summary.diversity.underused.materials.includes('paper'));
  assert.ok(summary.diversity.tokens.dormant.includes('--spw-coherence'));
  assert.ok(summary.diversity.tokens.active.some((entry) => entry.token === '--spw-edge-tension' && entry.n === 1));
  assert.deepEqual(tokenIntrigueMove(gCrowded, null), tokenIntrigueMove(gCrowded, null), 'token move is deterministic');
  assert.ok(diversitySignatureOf(gOutlier.subject, gOutlier.tokens).includes('mat:ledger'));
});
