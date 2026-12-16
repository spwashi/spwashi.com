/**
 * Component and region fixtures as search entries for the site search index.
 *
 * Its own module so the index's source stamp hashes only what the index reads:
 * it lived in visual-capture-plan.mjs, and every capture-tool edit moved the
 * stamp of a search index it could not change.
 */

export function componentSearchEntries({
  componentFixtures = [],
  ecologyFixtures = [],
} = {}) {
  const fromComponent = componentFixtures.map((fixture) => ({
    route: fixture.specimenRoute,
    title: fixture.label,
    kind: 'component',
    componentId: fixture.id,
    wonder: fixture.wonder || fixture.captureValue || '',
    pageRole: 'component-specimen',
    nestRoot: 'design',
    nestLabel: 'components',
    depth: 2,
    haystack: [
      fixture.label,
      fixture.id,
      'component',
      fixture.captureValue,
      fixture.wonder,
      fixture.sizeToken,
      fixture.selector,
      fixture.specimenRoute,
    ].filter(Boolean).join(' ').toLowerCase(),
  }));
  const fromEcology = ecologyFixtures.map((fixture) => ({
    route: fixture.specimenRoute,
    title: fixture.label,
    kind: 'component',
    componentId: fixture.id,
    seat: fixture.seat,
    wonder: fixture.wonder || fixture.captureValue || '',
    pageRole: 'region-specimen',
    nestRoot: String(fixture.specimenRoute || '/').split('/').filter(Boolean)[0] || 'home',
    nestLabel: fixture.seat,
    depth: 1,
    haystack: [
      fixture.label,
      fixture.id,
      fixture.seat,
      'region',
      'ecology',
      fixture.captureValue,
      fixture.wonder,
      fixture.sizeToken,
      fixture.selector,
    ].filter(Boolean).join(' ').toLowerCase(),
  }));
  return [...fromComponent, ...fromEcology];
}
