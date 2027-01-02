import assert from 'node:assert/strict';
import test from 'node:test';

import {
  bestExpressionMatch,
  expressionLayers,
  GESTURE_CHARGE,
  matchesActiveProfile,
  parseExpressionQuery,
  parseSubjectPersona,
  readContainers,
  readExpressionSlots,
  readJoinChain,
  readSlotOrder,
  readSpwHydration,
  scoreExpressionShape,
  shapeFromExpression,
  PRECIPITATES,
} from '../../public/js/semantic/expression-query.js';
import { formatWrapJobVariants } from '../../public/js/semantic/spw-compose.js';

test('charge, scene, and a capsule after the scene survive the shape', () => {
  assert.deepEqual(shapeFromExpression('home[hook]{software.art}(atlas)<person>'), {
    subject: 'home',
    mode: 'hook',
    parts: ['software', 'art'],
    projection: 'person',
    scope: 'atlas',
    charge: [],
    join: 'ident',
  });
  assert.deepEqual(shapeFromExpression('cycle[b]{receipt}(progress)<live>'), {
    subject: 'cycle',
    mode: 'b',
    parts: ['receipt'],
    projection: 'live',
    scope: 'progress',
    charge: [],
    join: 'none',
  });
  assert.deepEqual(shapeFromExpression('(look){stage}<learn>'), {
    subject: '',
    mode: '',
    parts: ['stage'],
    projection: 'learn',
    scope: 'look',
    charge: [],
    join: 'none',
  });
  assert.deepEqual(shapeFromExpression('boon.honk home[hook]{orient}'), {
    subject: 'home',
    mode: 'hook',
    parts: ['orient'],
    projection: '',
    scope: '',
    charge: ['boon', 'honk'],
    join: 'none',
  });
  const pair = shapeFromExpression('boon[honk]{invite}');
  assert.deepEqual(pair.charge, ['boon']);
  assert.equal(pair.subject, '');
  assert.equal(pair.mode, 'honk');
  assert.deepEqual(pair.parts, ['invite']);
});

test('each brace pair names its slot wherever it sits', () => {
  const slots = { charge: [], scope: 'kitchen', subject: 'beans', mode: 'mode', body: 'stew', projection: 'food' };
  // The guide's order and the atlas order read the same slots.
  assert.deepEqual(readExpressionSlots('beans<food>(kitchen)[mode]{stew}'), slots);
  assert.deepEqual(readExpressionSlots('beans[mode]{stew}(kitchen)<food>'), slots);
  // A line with no word, three containers, spaces between them.
  assert.deepEqual(readExpressionSlots('{chronicles} <of> (narnia)'), {
    charge: [], scope: 'narnia', subject: '', mode: '', body: 'chronicles', projection: 'of',
  });
  // Each slot once: a second body is not read as the first.
  assert.equal(readExpressionSlots('a{b}{c}').body, 'b');
  // A scene before the word still reads, and a later scene still wins.
  assert.equal(readExpressionSlots('(look){stage}<learn>').scope, 'look');
  assert.equal(readExpressionSlots('(a)x[m](b)').scope, 'b');
});

test('a line keeps the order its author wrote its slots in', () => {
  assert.deepEqual(readSlotOrder('beans<food>(kitchen)[mode]{stew}'), { sceneFirst: false, order: ['projection', 'scope', 'mode', 'body'] });
  assert.deepEqual(readSlotOrder('{chronicles} <of> (narnia)'), { sceneFirst: false, order: ['body', 'projection', 'scope'] });
  assert.deepEqual(readSlotOrder('(look){stage}<learn>'), { sceneFirst: true, order: ['body', 'projection'] });
});

test('folded bodies, leading containers and terminal marks survive search', () => {
  assert.equal(readExpressionSlots('?{?remember{rain}}').body, '?remember{rain}');
  assert.equal(readExpressionSlots('[rain]hear').subject, 'hear');
  assert.equal(readSlotOrder('<rain>listen').subjectLast, true);
  assert.equal(readSlotOrder('listen<rain>').subjectLast, undefined);
  const after = parseExpressionQuery('remember{rain}?');
  assert.equal(after.postfix, '?');
  assert.ok(scoreExpressionShape(shapeFromExpression('remember{rain}?'), after) > 0);
  assert.equal(scoreExpressionShape(shapeFromExpression('?remember{rain}'), after), 0);
});

test('only separators outside a fold split its parts', () => {
  const inner = 'rain{roof, leaves} ~ remember{"night, day"}';
  assert.deepEqual(shapeFromExpression(`?{${inner}}`).parts, [inner]);
  assert.deepEqual(shapeFromExpression('hear{rain{roof ~> leaves}, "night, day"}').parts,
    ['rain{roof ~> leaves}', '"night, day"']);
});

test('tap, hold, and swipe name existing charge states', () => {
  assert.equal(GESTURE_CHARGE.tap, 'preview');
  assert.equal(GESTURE_CHARGE.hold, 'sustained');
  assert.equal(GESTURE_CHARGE.swipe, 'charging');
});

test('resonance layers skip an empty slot and a one-letter scope', () => {
  assert.deepEqual(
    expressionLayers(shapeFromExpression('home[live]{cycle.progress}(b)<now>')),
    ['subject', 'mode', 'part', 'projection'],
  );
  assert.deepEqual(
    expressionLayers(shapeFromExpression('boon.honk home[hook]{software.art}(atlas)<person>')),
    ['subject', 'mode', 'part', 'scope', 'charge', 'projection'],
  );
});

test('partial wraps name slots without requiring a full expression', () => {
  assert.deepEqual(parseExpressionQuery('[reading]').mode, 'reading');
  assert.equal(parseExpressionQuery('[reading]').hasModeSlot, true);
  assert.equal(parseExpressionQuery('home[').subject, 'home');
  assert.equal(parseExpressionQuery('home[').hasModeSlot, true);
  assert.deepEqual(parseExpressionQuery('{open.sit}').parts, ['open', 'sit']);
  assert.equal(parseExpressionQuery('<display>').projection, 'display');
  assert.deepEqual(parseExpressionQuery('craft').freeTokens, ['craft']);
});

test('slot scores prefer subject and mode over a free token', () => {
  const homeReading = { subject: 'home', mode: 'reading', parts: ['open', 'sit'], projection: 'display' };
  const rooms = { subject: 'rooms', mode: '', parts: ['prev', 'next'], projection: 'navigate' };
  assert.ok(
    scoreExpressionShape(homeReading, parseExpressionQuery('[reading]'))
    > scoreExpressionShape(rooms, parseExpressionQuery('[reading]')),
  );
  assert.ok(scoreExpressionShape(homeReading, parseExpressionQuery('home[')) >= 5);
  assert.ok(scoreExpressionShape(homeReading, parseExpressionQuery('{open}')) >= 3);
  assert.equal(
    scoreExpressionShape(
      { subject: 'reading', mode: '', parts: ['kin'], projection: 'learn' },
      parseExpressionQuery('{kin}'),
    ) >= 3,
    true,
  );
});

test('best match returns the strongest authored expression', () => {
  const expressions = [
    'home[reading]{sit[open]}<display>',
    'rooms{travel}<navigate>',
    'about[reading]{person.narrative.return}',
  ];
  assert.equal(bestExpressionMatch(expressions, '[reading]').expression, 'home[reading]{sit[open]}<display>');
  assert.equal(bestExpressionMatch(expressions, '{travel}').expression, 'rooms{travel}<navigate>');
  assert.equal(bestExpressionMatch(expressions, 'zzz'), null);
});

test('parse() tokens and site join agree on crawl and ident', async () => {
  const { parse } = await import('../../public/js/semantic/spw-workbench-reader.js');
  const { kernelJoinFromTokens } = await import('../../public/js/semantic/expression-query.js');
  const crawlSource = '{mill}.{laminate}.{cure}';
  const crawlOut = parse(crawlSource);
  assert.equal(crawlOut.success, true);
  assert.equal(readJoinChain(crawlSource).kind, 'crawl');
  assert.equal(kernelJoinFromTokens(crawlOut.tokens).kind, 'crawl');
  const identSource = 'board[workshop]{mill.laminate.cure}';
  const identOut = parse(identSource);
  assert.equal(identOut.success, true);
  assert.equal(readJoinChain(identSource).kind, 'ident');
  assert.equal(kernelJoinFromTokens(identOut.tokens).kind, 'ident');
});

test('hydration reads one host into motion, cauldron, and material precipitates', () => {
  const host = {
    dataset: {
      spwSemanticExpression: 'bin[feedstock]{cullet,grog,fiber}',
      spwJoin: 'common',
      spwConcept: 'cullet',
      spwCharge: 'charged',
      spwVerticalGravity: 'falls',
      spwEdgeGravity: 'bottom',
      spwGravity: 'open',
    },
    closest(sel) {
      if (String(sel).includes('data-spw-')) return this;
      return null;
    },
  };
  const hydration = readSpwHydration(host);
  assert.equal(hydration.expression, 'bin[feedstock]{cullet,grog,fiber}');
  assert.equal(hydration.join, 'common');
  assert.equal(hydration.gravity.vertical, 'falls');
  assert.equal(hydration.charge, 'charged');
  assert.equal(hydration.precipitates[PRECIPITATES.cauldron], true);
  assert.equal(hydration.precipitates[PRECIPITATES.motion], true);
  assert.equal(hydration.precipitates[PRECIPITATES.material], true);
  assert.equal(hydration.nest, 0);
});

test('join chains tell ident, crawl, common, and project apart', () => {
  assert.deepEqual(readJoinChain('{mill.laminate.cure}'), {
    kind: 'ident',
    parts: ['mill', 'laminate', 'cure'],
    raw: '{mill.laminate.cure}',
  });
  assert.deepEqual(readJoinChain('{mill}.{laminate}.{cure}'), {
    kind: 'crawl',
    parts: ['mill', 'laminate', 'cure'],
    raw: '{mill}.{laminate}.{cure}',
  });
  assert.deepEqual(readJoinChain('{cullet,grog,fiber}'), {
    kind: 'common',
    parts: ['cullet', 'grog', 'fiber'],
    raw: '{cullet,grog,fiber}',
  });
  assert.deepEqual(readJoinChain('scrap ~> mill ~> temper'), {
    kind: 'project',
    parts: ['scrap', 'mill', 'temper'],
    raw: 'scrap ~> mill ~> temper',
  });
  assert.equal(parseExpressionQuery('{open.sit}').join, 'ident');
  assert.deepEqual(parseExpressionQuery('{open.sit}').parts, ['open', 'sit']);
  assert.deepEqual(parseExpressionQuery('{soak,cook,serve}').parts, ['soak', 'cook', 'serve']);
  assert.equal(readJoinChain('{mill . laminate}').kind, 'none');
});

test('definition-shaped expressions still expose subject mode parts', () => {
  const shape = parseExpressionQuery('topics[hook]{atlas}<register>');
  assert.equal(shape.subject, 'topics');
  assert.equal(shape.mode, 'hook');
  assert.deepEqual(shape.parts, ['atlas']);
  assert.equal(shape.projection, 'register');
});

test('wrap-job copy variants stay exclusive by depth', () => {
  const variants = formatWrapJobVariants({ wrap: 'mode', subject: 'home', seat: 'systems' });
  assert.equal(variants.entry, 'change view');
  assert.equal(variants.normal, '[systems] sit lens');
  assert.equal(variants.technical, 'home[systems]{sit[open]}<display>');
});

test('Persona@ postfix perspectives, leading particles, and opt-in balanced containers parse cleanly', () => {
  assert.deepEqual(parseSubjectPersona('maya@'), { persona: 'maya', target: '', perspective: true });
  assert.deepEqual(parseSubjectPersona('viewer@subject'), { persona: 'viewer', target: 'subject', perspective: true });
  assert.deepEqual(parseSubjectPersona('#>frame'), { persona: '', target: 'frame', perspective: false });

  const q = parseExpressionQuery('maya@[picture]{pacing, sound_lock}(friday)<cut>');
  assert.equal(q.subject, 'maya@');
  assert.equal(q.persona, 'maya');
  assert.equal(q.perspective, true);
  assert.equal(q.operator, '@');
  assert.equal(q.mode, 'picture');
  assert.deepEqual(q.parts, ['pacing', 'sound_lock']);
  assert.equal(q.scope, 'friday');
  assert.equal(q.projection, 'cut');

  const lead = parseExpressionQuery('#!deploy[prod]{seed}');
  assert.equal(lead.operator, '#!');
  assert.equal(lead.subject, 'deploy');

  assert.deepEqual(readContainers('{a{b}}[mode]').found, {});
  assert.deepEqual(readContainers('{a{b}}[mode]', { balanced: true }).found, {
    body: 'a{b}',
    mode: 'mode',
  });
});

test('prefix sigils separate into operator slot across readExpressionSlots, shapeFromExpression, and parseExpressionQuery', () => {
  const fixtures = [
    ['?topics{kin}<learn>', { operator: '?', subject: 'topics', mode: '', parts: ['kin'], projection: 'learn', scope: '' }],
    ['#>attention[analytical]{convert; name; decide}<asset>', { operator: '#>', subject: 'attention', mode: 'analytical', parts: ['convert', 'name', 'decide'], projection: 'asset', scope: '' }],
    ['?directions(agent){ extension, reflection, register }<quest>', { operator: '?', subject: 'directions', mode: '', parts: ['extension', 'reflection', 'register'], projection: 'quest', scope: 'agent' }],
    ['~companion(browser){ highlight; fold; pivot }<quest>', { operator: '~', subject: 'companion', mode: '', parts: ['highlight', 'fold', 'pivot'], projection: 'quest', scope: 'browser' }],
    ['@maker{software, art}', { operator: '@', subject: 'maker', mode: '', parts: ['software', 'art'], projection: '', scope: '' }],
    ['^kernel(person){ software, art }<compass>', { operator: '^', subject: 'kernel', mode: '', parts: ['software', 'art'], projection: 'compass', scope: 'person' }],
    ['*playtest[component]{stress{readability}}', { operator: '*', subject: 'playtest', mode: 'component', parts: ['stress{readability}'], projection: '', scope: '' }],
    ['?(live)stream[tiktok]{ fan, subscriber }<door>', { operator: '?', subject: 'stream', mode: 'tiktok', parts: ['fan', 'subscriber'], projection: 'door', scope: 'live' }],
  ];

  for (const [expr, expected] of fixtures) {
    const slots = readExpressionSlots(expr);
    assert.equal(slots.operator, expected.operator, `${expr}: slots.operator`);
    assert.equal(slots.subject, expected.subject, `${expr}: slots.subject`);
    assert.equal(slots.mode, expected.mode, `${expr}: slots.mode`);
    assert.equal(slots.scope, expected.scope, `${expr}: slots.scope`);
    assert.equal(slots.projection, expected.projection, `${expr}: slots.projection`);

    const shape = shapeFromExpression(expr);
    assert.equal(shape.operator, expected.operator, `${expr}: shape.operator`);
    assert.equal(shape.subject, expected.subject, `${expr}: shape.subject`);
    assert.deepEqual(shape.parts, expected.parts, `${expr}: shape.parts`);

    const query = parseExpressionQuery(expr);
    assert.equal(query.operator, expected.operator, `${expr}: query.operator`);
    assert.equal(query.subject, expected.subject, `${expr}: query.subject`);
    assert.ok(scoreExpressionShape(shape, query) >= 6, `${expr}: shape matches its own query`);
  }

  const compound = shapeFromExpression('$cauldron{ hold; relate; carry } ~ ?{remember{rain}}');
  assert.equal(compound.operator, '$');
  assert.equal(compound.subject, 'cauldron');
  assert.equal(compound.compound.right.operator, '?');
  assert.equal(compound.compound.right.subject, '');
  assert.deepEqual(compound.compound.right.parts, ['remember{rain}']);
});

test('matchesActiveProfile scores lens, themePack, colorMode, and expression alignment', () => {
  const glassProfile = {
    lens: 'systems',
    themePack: 'glass-console',
    colorMode: 'light',
    posture: 'workshop',
  };
  const directMatch = matchesActiveProfile({
    expression: 'workbench[console](systems){seed.tokenSpans}<workbench>',
    copyLens: 'glass-console workbench systems',
  }, glassProfile);
  assert.equal(directMatch.matched, true);
  assert.ok(directMatch.score >= 8);

  const unrelated = matchesActiveProfile({
    expression: 'play[table]{dice.campaign}<lore>',
    copyLens: 'play',
  }, glassProfile);
  assert.equal(unrelated.matched, false);
  assert.equal(unrelated.score, 0);

  const emberMatch = matchesActiveProfile({
    copyLens: 'banked-ember dark',
    expression: 'composition[ember]{contrast}<night>',
  }, { themePack: 'banked-ember', colorMode: 'dark' });
  assert.equal(emberMatch.matched, true);
  assert.ok(emberMatch.matchedTerms.includes('banked-ember'));
  assert.ok(emberMatch.matchedTerms.includes('dark'));
});
