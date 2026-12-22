import assert from 'node:assert/strict';
import test from 'node:test';

import {
  LENS_MODE_REQUEST_EVENT,
  buildLensModeLocation,
  clearLensModeLocation,
  isReaderLensSource,
  requestLensMode,
  resolveLensRovingIndex,
  resolveLensSeatSubject,
  lensFilterToggleCopy,
  resolveSustainedLensChoice,
  shouldUseLensViewTransition,
  writeLensModeState,
} from '../../public/js/runtime/page/lens-modes.js';
import {
  applyProfileLensField,
  chosenProfile,
  classifyLensReach,
  describeLensReachSummary,
  readActiveProfile,
  syncProfileCopySelections,
} from '../../public/js/runtime/page/lens-reach.js';
import {
  readSustainedLens,
  writeSustainedLens,
} from '../../public/js/kernel/visit-intent.js';

test('lens transitions stay off the initial and query hydration paths', () => {
  const supported = { supportsTransition: true, reduceMotion: false };

  assert.equal(shouldUseLensViewTransition({ ...supported, source: 'initial' }), false);
  assert.equal(shouldUseLensViewTransition({ ...supported, source: 'query' }), false);
  assert.equal(shouldUseLensViewTransition({ ...supported, source: 'mode-switch' }), true);
});

test('lens transitions respect capability and reduced motion', () => {
  assert.equal(shouldUseLensViewTransition({
    source: 'mode-switch',
    supportsTransition: false,
    reduceMotion: false,
  }), false);
  assert.equal(shouldUseLensViewTransition({
    source: 'mode-switch',
    supportsTransition: true,
    reduceMotion: true,
  }), false);
});

test('lens transitions stay off coarse and hoverless pointers', () => {
  const supported = { source: 'mode-switch', supportsTransition: true, reduceMotion: false };

  assert.equal(shouldUseLensViewTransition({ ...supported, coarsePointer: true }), false);
  assert.equal(shouldUseLensViewTransition({ ...supported, hoverNone: true }), false);
  assert.equal(shouldUseLensViewTransition(supported), true);
});

test('roving tabindex wraps within the group and jumps to the edges', () => {
  assert.equal(resolveLensRovingIndex(3, 0, 'ArrowRight'), 1);
  assert.equal(resolveLensRovingIndex(3, 2, 'ArrowRight'), 0);
  assert.equal(resolveLensRovingIndex(3, 0, 'ArrowLeft'), 2);
  assert.equal(resolveLensRovingIndex(3, 1, 'ArrowUp'), 0);
  assert.equal(resolveLensRovingIndex(3, 2, 'Home'), 0);
  assert.equal(resolveLensRovingIndex(3, 0, 'End'), 2);
  assert.equal(resolveLensRovingIndex(3, 1, 'Enter'), -1);
  assert.equal(resolveLensRovingIndex(1, 0, 'ArrowRight'), -1);
  assert.equal(resolveLensRovingIndex(3, -1, 'ArrowRight'), -1);
});

test('the live seat expression keeps the authored subject and falls back to the frame', () => {
  assert.equal(resolveLensSeatSubject('about[reading]{sit[open]}', 'about-frame'), 'about');
  assert.equal(resolveLensSeatSubject('  home[systems]{sit[open]}<display>', 'x'), 'home');
  assert.equal(resolveLensSeatSubject('', 'about-frame'), 'about-frame');
  assert.equal(resolveLensSeatSubject('', ''), 'lens');
  assert.equal(resolveLensSeatSubject('[mode]{sit[open]}', 'frame-id'), 'frame-id');
});

test('a lens request is one bus emit with the group, mode, and source', () => {
  const emitted = [];
  const fakeBus = { emit: (name, detail) => emitted.push({ name, detail }) };
  assert.equal(requestLensMode(fakeBus, { group: 'about-lens', mode: 'kernel', source: 'probe' }), true);
  assert.deepEqual(emitted, [{ name: LENS_MODE_REQUEST_EVENT, detail: { group: 'about-lens', mode: 'kernel', source: 'probe' } }]);
  assert.equal(requestLensMode(fakeBus, { group: '', mode: 'kernel' }), false);
  assert.equal(requestLensMode(null, { group: 'g', mode: 'm' }), false);
  assert.equal(emitted.length, 1);
});

test('only a reader’s own pick counts as a choice', () => {
  assert.equal(isReaderLensSource('mode-switch'), true);
  assert.equal(isReaderLensSource('keyboard'), true);
  for (const source of ['initial', 'query', 'request', 'probe', '', undefined]) {
    assert.equal(isReaderLensSource(source), false, String(source));
  }
});

test('the remembered address keeps the path, the reader’s hash, and other params', () => {
  assert.equal(
    buildLensModeLocation('home-lens', 'systems', { pathname: '/', search: '', hash: '' }),
    '/?spw-lens=home-lens%3Asystems',
  );
  assert.equal(
    buildLensModeLocation('home-lens', 'play', { pathname: '/', search: '?spw-lens=home-lens:systems&q=spw', hash: '#entry-loops' }),
    '/?spw-lens=home-lens%3Aplay&q=spw#entry-loops',
  );
  assert.equal(
    buildLensModeLocation('about-lens', 'kernel', { pathname: '/about/', search: '?spw-lens=about-lens:wake&lens=contrast&mode=dark', hash: '' }),
    '/about/?spw-lens=about-lens%3Akernel&lens=contrast&mode=dark',
  );
});

test('a frame leans toward a seat by lift over the page, never by one handle', () => {
  // The seat's mark is 10% of the page; a frame where it is 30% of six handles leans.
  assert.deepEqual(classifyLensReach({ count: 2, total: 6, pageCount: 10, pageTotal: 100 }).tokens, ['parsed']);
  // A single handle is a coincidence, however large its share.
  assert.deepEqual(classifyLensReach({ count: 1, total: 2, pageCount: 10, pageTotal: 100 }).tokens, []);
  // A frame that only matches the page's own share does not lean.
  assert.deepEqual(classifyLensReach({ count: 3, total: 30, pageCount: 10, pageTotal: 100 }).tokens, []);
  // Declared and parsed stay separate tokens.
  assert.deepEqual(classifyLensReach({ declared: true, count: 4, total: 8, pageCount: 10, pageTotal: 100 }).tokens, ['declared', 'parsed']);
  assert.deepEqual(classifyLensReach({ declared: true }).tokens, ['declared']);
});

test('a seat’s reach names its declared and parsed places apart', () => {
  assert.equal(describeLensReachSummary({}), '');
  assert.equal(describeLensReachSummary({ declared: 2, parsed: 4, both: 1 }), '2 declared, 4 lean its way in their Spw, 1 both');
  assert.equal(describeLensReachSummary({ parsed: 1 }), '1 leans its way in its Spw');
});

function makeFakeStorage() {
  const store = new Map();
  return {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, val) => store.set(key, String(val)),
    removeItem: (key) => store.delete(key),
  };
}

function makeFakeEl(tagName = 'div', attrs = {}) {
  const map = new Map(Object.entries(attrs));
  const children = [];
  const dataset = {};
  for (const [key, val] of map.entries()) {
    if (key.startsWith('data-')) {
      const camel = key.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      dataset[camel] = val;
    }
  }
  const el = {
    tagName: tagName.toUpperCase(),
    parentElement: null,
    children,
    dataset,
    attrs: map,
    style: {
      props: new Map(),
      setProperty(k, v) { this.props.set(k, String(v)); },
    },
    getAttribute: (name) => (map.has(name) ? map.get(name) : null),
    setAttribute(name, value) {
      const next = String(value);
      map.set(name, next);
      if (name.startsWith('data-')) {
        const camel = name.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
        dataset[camel] = next;
      }
    },
    removeAttribute(name) {
      map.delete(name);
      if (name.startsWith('data-')) {
        const camel = name.slice(5).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
        delete dataset[camel];
      }
    },
    hasAttribute: (name) => map.has(name),
    append(child) {
      child.parentElement = el;
      children.push(child);
      return child;
    },
    matches(selector) {
      const s = String(selector);
      const cls = map.get('class') || '';
      const parentCls = el.parentElement?.getAttribute?.('class') || '';
      if (s.includes('.spw-card') && cls.includes('spw-card')) return true;
      if (s.includes('.frame-card') && cls.includes('frame-card')) return true;
      if (s.includes('.frame-grid > .spw-panel') && cls.includes('spw-panel') && parentCls.includes('frame-grid')) return true;
      if (s.includes('.spw-panel[data-spw-lens-pass]') && cls.includes('spw-panel') && map.has('data-spw-lens-pass')) return true;
      if (s.includes('section.spw-frame[id]') && el.tagName === 'SECTION' && map.has('id')) return true;
      return false;
    },
    contains(other) {
      if (other === el) return true;
      return children.some((child) => child.contains(other));
    },
    closest: (selector) => (String(selector).includes('data-spw-lens-mode') && map.has('data-spw-lens-mode') ? el : el.parentElement?.closest?.(selector) || null),
    querySelector: () => null,
    querySelectorAll: () => [],
  };
  return el;
}

test('the lens filter button says whether cards are hidden', () => {
  const open = lensFilterToggleCopy(false);
  const hidden = lensFilterToggleCopy(true);
  assert.equal(open.state, 'all');
  assert.equal(open.label, 'Hide other cards');
  assert.equal(hidden.state, 'matched');
  assert.equal(hidden.label, 'Show every card');
  assert.ok(open.title.includes(open.label));
  assert.ok(hidden.title.includes(hidden.label));
});

test('sustained lens round-trips via sessionStorage and drives resolveSustainedLensChoice', () => {
  const storage = makeFakeStorage();
  writeSustainedLens({ mode: 'systems', group: 'home-lens', operator: '^', filterMode: 'matched' }, storage);
  const restored = readSustainedLens(storage);
  assert.equal(restored.mode, 'systems');
  assert.equal(restored.group, 'home-lens');
  assert.equal(restored.operator, '^');
  assert.equal(restored.filterMode, 'matched');

  const prevSession = globalThis.sessionStorage;
  globalThis.sessionStorage = storage;
  try {
    const grouped = new Map([
      ['about-lens', [
        makeFakeEl('button', { 'data-set-mode': 'reading' }),
        makeFakeEl('button', { 'data-set-mode': 'systems' }),
      ]],
    ]);
    assert.deepEqual(resolveSustainedLensChoice(grouped, { documentElement: { dataset: {} } }), {
      group: 'about-lens',
      mode: 'systems',
      source: 'sustained',
    });
  } finally {
    globalThis.sessionStorage = prevSession;
  }
});

test('syncProfileCopySelections preserves sole default copy and switches theme-responsive copy', () => {
  const servicesGroup = makeFakeEl('div');
  const servicesOnly = servicesGroup.append(makeFakeEl('p', { 'data-spw-copy-lens': 'default' }));

  const themedGroup = makeFakeEl('div');
  const defCopy = themedGroup.append(makeFakeEl('p', { 'data-spw-copy-lens': 'default' }));
  const emberCopy = themedGroup.append(makeFakeEl('p', {
    'data-spw-copy-lens': 'banked-ember dark',
    'data-spw-semantic-expression': 'composition[ember]{contrast}<night>',
  }));
  const consoleCopy = themedGroup.append(makeFakeEl('p', {
    'data-spw-copy-lens': 'glass-console workbench',
    'data-spw-semantic-expression': 'workbench[console]{inspect}<seed>',
  }));

  const copyNodes = [servicesOnly, defCopy, emberCopy, consoleCopy];
  const fakeDoc = {
    documentElement: {
      dataset: {
        spwThemePack: 'banked-ember',
        spwColorMode: 'dark',
        spwActiveLensMode: 'systems',
        spwActiveLensSource: 'sustained',
      },
    },
    querySelectorAll: (sel) => (String(sel).includes('[data-spw-copy-lens]') ? copyNodes : []),
  };

  const profile = readActiveProfile(fakeDoc, { sustained: null, carried: null });
  syncProfileCopySelections(fakeDoc, profile);
  assert.equal(servicesOnly.dataset.spwVariantSelected, 'true', 'sole default stays visible under active lens');
  assert.equal(emberCopy.dataset.spwVariantSelected, 'true', 'theme-responsive copy matches banked-ember dark');
  assert.equal('spwVariantSelected' in defCopy.dataset, false);
  assert.equal('spwVariantSelected' in consoleCopy.dataset, false);
});

test('applyProfileLensField weights matching cards as profile and keeps parent sections visible', () => {
  const section = makeFakeEl('section', { id: 'cards', class: 'spw-frame' });
  const matchCard = section.append(makeFakeEl('article', {
    class: 'spw-card',
    'data-spw-semantic-expression': 'workbench[systems]{seed.parser}<inspect>',
  }));
  const otherCard = section.append(makeFakeEl('article', {
    class: 'spw-card',
    'data-spw-semantic-expression': 'play[table]{dice.lore}<story>',
  }));
  const targets = [section, matchCard, otherCard];

  const fakeDoc = {
    documentElement: {
      dataset: {
        spwActiveLensMode: 'systems',
        spwActiveLensSource: 'sustained',
      },
    },
    querySelectorAll(sel) {
      if (String(sel).includes('[data-spw-lens-pass]')) return [];
      if (String(sel).includes('.spw-card')) return targets;
      return [];
    },
  };

  const res = applyProfileLensField(fakeDoc, { source: 'sustained', profile: readActiveProfile(fakeDoc, { sustained: { mode: 'systems' }, carried: null }) });
  assert.equal(res.profileMatched, 1);
  assert.equal(matchCard.getAttribute('data-spw-lens-reach'), 'profile');
  assert.equal(otherCard.getAttribute('data-spw-lens-reach'), 'recede');
  assert.equal(section.getAttribute('data-spw-lens-reach'), null, 'parent section holding a matched card does not recede');
});

test('unmatched section.spw-frame landmarks never take recede, while grid .spw-panel cards do', () => {
  const matchedSection = makeFakeEl('section', { id: 'systems-frame', class: 'spw-frame' });
  const matchGrid = matchedSection.append(makeFakeEl('div', { class: 'frame-grid' }));
  const matchPanel = matchGrid.append(makeFakeEl('article', {
    class: 'spw-panel',
    'data-spw-lens-pass': 'systems',
  }));

  const unmatchedSection = makeFakeEl('section', { id: 'play-frame', class: 'spw-frame' });
  const unmatchedGrid = unmatchedSection.append(makeFakeEl('div', { class: 'frame-grid' }));
  const unmatchedPanel = unmatchedGrid.append(makeFakeEl('article', {
    class: 'spw-panel',
    'data-spw-lens-pass': 'play',
  }));
  const editorialCallout = unmatchedSection.append(makeFakeEl('div', { class: 'spw-panel' }));

  const targets = [matchedSection, matchPanel, unmatchedSection, unmatchedPanel, editorialCallout];
  const fakeDoc = {
    documentElement: {
      dataset: {
        spwActiveLensMode: 'systems',
        spwActiveLensSource: 'mode-switch',
      },
    },
    querySelector: (sel) => (String(sel).includes('[data-spw-lens-pass]') ? matchPanel : null),
    querySelectorAll(sel) {
      if (String(sel).includes('section.spw-frame[id], main .spw-card')) return targets;
      return [];
    },
  };

  const res = applyProfileLensField(fakeDoc, { mode: 'systems', source: 'mode-switch' });
  assert.equal(res.profileMatched, 1);
  assert.equal(matchPanel.getAttribute('data-spw-lens-reach'), 'profile');
  assert.equal(unmatchedPanel.getAttribute('data-spw-lens-reach'), 'recede');
  assert.equal(unmatchedSection.getAttribute('data-spw-lens-reach'), null, 'whole frame never recedes');
  assert.equal(editorialCallout.getAttribute('data-spw-lens-reach'), null, 'standalone callout panel never recedes');
});

test('dark mode or theme pack alone does not dim non-matching cards on initial arrival', () => {
  const darkCard = makeFakeEl('article', {
    class: 'spw-card',
    'data-spw-theme-affinity': 'banked-ember dark',
  });
  const plainCard = makeFakeEl('article', {
    class: 'spw-card',
    'data-spw-semantic-expression': 'recipes[reading]{kitchen}<craft>',
  });
  const fakeDoc = {
    documentElement: {
      dataset: {
        spwColorMode: 'dark',
        spwThemePack: 'banked-ember',
        spwActiveLensMode: 'reading',
        spwActiveLensSource: 'initial',
      },
    },
    querySelector: () => null,
    querySelectorAll: (sel) => (String(sel).includes('section.spw-frame[id], main .spw-card') ? [darkCard, plainCard] : []),
  };

  const prevSession = globalThis.sessionStorage;
  globalThis.sessionStorage = makeFakeStorage();
  try {
    applyProfileLensField(fakeDoc, { mode: 'reading', source: 'initial' });
    assert.equal(darkCard.getAttribute('data-spw-lens-reach'), 'profile');
    assert.equal(plainCard.getAttribute('data-spw-lens-reach'), null, 'plain cards stay full contrast in dark mode');
  } finally {
    globalThis.sessionStorage = prevSession;
  }
});

test('writeLensModeState updates active lens before scoring reach and supports releasing back to initial', () => {
  const prevSession = globalThis.sessionStorage;
  const storage = makeFakeStorage();
  globalThis.sessionStorage = storage;
  try {
    const btnReading = makeFakeEl('button', {
      'data-mode-group': 'now-lens',
      'data-set-mode': 'reading',
      'data-spw-operator': 'ground',
      'aria-pressed': 'true',
    });
    const btnStudio = makeFakeEl('button', {
      'data-mode-group': 'now-lens',
      'data-set-mode': 'studio',
      'data-spw-operator': 'perspective',
      'aria-pressed': 'false',
    });
    const studioCard = makeFakeEl('article', {
      class: 'spw-card',
      'data-spw-semantic-expression': 'support[studio]{folios.commission}<now>',
    });
    const systemsCard = makeFakeEl('article', {
      class: 'spw-card',
      'data-spw-semantic-expression': 'gate[systems]{parser.sense}<runtime>',
    });
    const fakeDoc = {
      nodeType: 9,
      documentElement: {
        dataset: {
          spwActiveLensGroup: 'now-lens',
          spwActiveLensMode: 'reading',
          spwActiveLensSource: 'initial',
        },
      },
      defaultView: {
        location: { pathname: '/now/', search: '?spw-lens=now-lens%3Astudio', hash: '' },
      },
      querySelector: () => null,
      querySelectorAll(sel) {
        if (sel === '[data-spw-lens-reach]') {
          return [studioCard, systemsCard].filter((el) => el.hasAttribute('data-spw-lens-reach'));
        }
        if (String(sel).includes('section.spw-frame[id], main .spw-card')) return [studioCard, systemsCard];
        return [];
      },
    };

    writeLensModeState({
      group: 'now-lens',
      mode: 'studio',
      buttons: [btnReading, btnStudio],
      panels: [],
      root: fakeDoc,
      source: 'mode-switch',
    });

    assert.equal(fakeDoc.documentElement.dataset.spwActiveLensMode, 'studio');
    assert.equal(studioCard.getAttribute('data-spw-lens-reach'), 'profile', 'scores against newly clicked mode immediately');
    assert.equal(systemsCard.getAttribute('data-spw-lens-reach'), 'recede');
    assert.equal(readSustainedLens(storage)?.mode, 'studio');

    // Releasing the active seat clears reach and sustained storage while keeping the seat active
    writeLensModeState({
      group: 'now-lens',
      mode: 'studio',
      buttons: [btnReading, btnStudio],
      panels: [],
      root: fakeDoc,
      source: 'initial',
      release: true,
    });

    assert.equal(fakeDoc.documentElement.dataset.spwActiveLensSource, 'initial');
    assert.equal(readSustainedLens(storage), null);
    assert.equal(studioCard.getAttribute('data-spw-lens-reach'), null);
    assert.equal(systemsCard.getAttribute('data-spw-lens-reach'), null);
    assert.equal(
      clearLensModeLocation({ pathname: '/now/', search: '?spw-lens=now-lens%3Astudio&q=1', hash: '#studies' }),
      '/now/?q=1#studies',
    );
  } finally {
    globalThis.sessionStorage = prevSession;
  }
});

test('resolveSustainedLensChoice translates cross-route lenses via affinity and unique seat operators', () => {
  const prevSession = globalThis.sessionStorage;
  const storage = makeFakeStorage();
  globalThis.sessionStorage = storage;
  try {
    // Build (^systems) carried onto /about/ (.reading, ^kernel, ~lattice, @hospitality) -> ^kernel
    writeSustainedLens({ mode: 'systems', group: 'home-lens', operator: 'integration' }, storage);
    const aboutGroups = new Map([
      ['about-lens', [
        makeFakeEl('button', { 'data-set-mode': 'reading', 'data-spw-operator': 'ground' }),
        makeFakeEl('button', { 'data-set-mode': 'kernel', 'data-spw-operator': 'integration' }),
        makeFakeEl('button', { 'data-set-mode': 'lattice', 'data-spw-operator': 'potential' }),
        makeFakeEl('button', { 'data-set-mode': 'hospitality', 'data-spw-operator': 'perspective' }),
      ]],
    ]);
    assert.deepEqual(resolveSustainedLensChoice(aboutGroups, { documentElement: { dataset: {} } }), {
      group: 'about-lens',
      mode: 'kernel',
      source: 'sustained',
    });

    // Studio (@studio) carried onto /topics/ ([systems], [learning], [making], [current] all mode operator) -> [making]
    writeSustainedLens({ mode: 'studio', group: 'home-lens', operator: 'perspective' }, storage);
    const topicsGroups = new Map([
      ['topic-route-lanes', [
        makeFakeEl('button', { 'data-set-mode': 'systems', 'data-spw-operator': 'mode' }),
        makeFakeEl('button', { 'data-set-mode': 'learning', 'data-spw-operator': 'mode' }),
        makeFakeEl('button', { 'data-set-mode': 'making', 'data-spw-operator': 'mode' }),
        makeFakeEl('button', { 'data-set-mode': 'current', 'data-spw-operator': 'mode' }),
      ]],
    ]);
    assert.deepEqual(resolveSustainedLensChoice(topicsGroups, { documentElement: { dataset: {} } }), {
      group: 'topic-route-lanes',
      mode: 'making',
      source: 'sustained',
    });

    // Studio (@studio) carried onto /about/ -> @hospitality
    assert.deepEqual(resolveSustainedLensChoice(aboutGroups, { documentElement: { dataset: {} } }), {
      group: 'about-lens',
      mode: 'hospitality',
      source: 'sustained',
    });
  } finally {
    globalThis.sessionStorage = prevSession;
  }
});

test('secondary initial switches on multi-switch routes do not clobber an engaged root lens', () => {
  const prevSession = globalThis.sessionStorage;
  globalThis.sessionStorage = makeFakeStorage();
  try {
    const primaryBtn = makeFakeEl('button', {
      'data-mode-group': 'syntax-lens',
      'data-set-mode': 'syntax',
      'data-spw-operator': 'integration',
    });
    const secondaryBtn = makeFakeEl('button', {
      'data-mode-group': 'grammar-lens',
      'data-set-mode': 'operators',
      'data-spw-operator': 'ground',
    });
    const fakeDoc = {
      nodeType: 9,
      documentElement: { dataset: {} },
      querySelector: () => null,
      querySelectorAll: () => [],
    };

    writeLensModeState({
      group: 'syntax-lens',
      mode: 'syntax',
      buttons: [primaryBtn],
      panels: [],
      root: fakeDoc,
      source: 'sustained',
    });
    assert.equal(fakeDoc.documentElement.dataset.spwActiveLensGroup, 'syntax-lens');
    assert.equal(fakeDoc.documentElement.dataset.spwActiveLensMode, 'syntax');
    assert.equal(fakeDoc.documentElement.dataset.spwActiveLensSource, 'sustained');

    // Second switch on same page opens passively on its default seat
    writeLensModeState({
      group: 'grammar-lens',
      mode: 'operators',
      buttons: [secondaryBtn],
      panels: [],
      root: fakeDoc,
      source: 'initial',
    });
    assert.equal(secondaryBtn.getAttribute('aria-pressed'), 'true');
    assert.equal(fakeDoc.documentElement.dataset.spwActiveLensGroup, 'syntax-lens', 'keeps engaged primary group');
    assert.equal(fakeDoc.documentElement.dataset.spwActiveLensMode, 'syntax', 'keeps engaged primary mode');
    assert.equal(fakeDoc.documentElement.dataset.spwActiveLensSource, 'sustained', 'keeps sustained source');
  } finally {
    globalThis.sessionStorage = prevSession;
  }
});

test('an untouched setting is not a choice: only the picked lens lights a card', () => {
  assert.equal(chosenProfile({ posture: 'reading', lens: 'studio' }).posture, '');
  assert.equal(chosenProfile({ posture: 'making' }).posture, 'making');

  const cards = {
    studio: makeFakeEl('article', { class: 'spw-card', 'data-spw-lens-pass': 'studio' }),
    reading: makeFakeEl('article', { class: 'spw-card', 'data-spw-lens-pass': 'reading' }),
    // The declared pass answers, whatever the expression's subject is called.
    named: makeFakeEl('article', {
      class: 'spw-card',
      'data-spw-lens-pass': 'play',
      'data-spw-semantic-expression': 'studio[story]{character, folio}<explore>',
    }),
  };
  const fakeDoc = {
    documentElement: {
      dataset: { spwExplorePosture: 'reading', spwActiveLensMode: 'studio', spwActiveLensSource: 'mode-switch' },
    },
    querySelector: () => null,
    querySelectorAll: (sel) => (String(sel).includes('main .spw-card') ? Object.values(cards) : []),
  };
  const prevSession = globalThis.sessionStorage;
  globalThis.sessionStorage = makeFakeStorage();
  try {
    applyProfileLensField(fakeDoc, { mode: 'studio', operator: 'perspective', source: 'mode-switch' });
    assert.deepEqual(
      Object.values(cards).map((card) => card.getAttribute('data-spw-lens-reach')),
      ['profile', 'recede', 'recede'],
    );
  } finally {
    globalThis.sessionStorage = prevSession;
  }
});
