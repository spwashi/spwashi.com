/**
 * Capture-plan brain for component + region ecology visual testing.
 *
 * Two tracks:
 *   qa      — device-reason viewports (pocket / fold / broadsheet) and their media queries
 *   social  — unique content-fit stills plus named feed crops that turn a combination
 *             into a postable card
 *
 * QA still vs anatomy:
 *   page / --stills  — the device frame a person would screenshot (one subject)
 *   region           — the seat's document box, which may be several viewports tall
 *
 * Pure functions. The Chrome runner consumes jobs; tests consume the same plan.
 */

import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

import { dayWindow, pickForDay } from '../../public/js/kernel/day-seed.js';
import {
  getViewportStillRecipe,
  VIEWPORT_STILL_CHECKS,
  VIEWPORT_STILL_RECIPES,
  VIEWPORT_STILL_WANDERS,
} from './viewport-still-recipes.mjs';

export const FLOWS = Object.freeze(['page', 'region', 'component', 'template']);
export const DEFAULT_QA_FLOWS = Object.freeze(['region', 'component']);
export const DEFAULT_QA_VIEWPORTS = Object.freeze(['pocket', 'fold', 'broadsheet']);
export const DEFAULT_ECOLOGY_VIEWPORTS = Object.freeze(['pocket', 'fold', 'broadsheet']);
export const LAYOUT_STACK = Object.freeze(['posture', 'seat', 'pack', 'gravity', 'resonance', 'still']);
export const DEFAULT_SOCIAL_ASPECTS = Object.freeze(['fit', 'square']);
/** Live capture must not inherit the 60s CDP default. Font/image waits race these caps. */
export const CAPTURE_MEASURE = Object.freeze({
  /** Fonts, images, the box settle and the measurement modules each get their own wait inside this. */
  evaluateTimeoutMs: 10000,
  pageEvaluateTimeoutMs: 16000,
  pagePrepareEvaluateTimeoutMs: 24000,
  screenshotTimeoutMs: 12000,
  pageScreenshotTimeoutMs: 20000,
  fontWaitMs: 1200,
  imageWaitMs: 2000,
  importWaitMs: 2500,
  /** A subject that slides after a jump scroll (lazy frames above it) gets this long to land. */
  settleBoxMs: 1500,
});

/** Page stills of `/` measured 9–12s; click-prepare notes need the longer clip. */
export function evaluateTimeoutMsFor(job = {}) {
  const hasPrepareClick = Boolean(job?.prepare?.click?.length);
  if (hasPrepareClick && (job?.flow === 'page' || job?.still)) {
    return CAPTURE_MEASURE.pagePrepareEvaluateTimeoutMs;
  }
  if (job?.flow === 'page' || job?.still) return CAPTURE_MEASURE.pageEvaluateTimeoutMs;
  return CAPTURE_MEASURE.evaluateTimeoutMs;
}

export function screenshotTimeoutMsFor(job = {}) {
  if (job?.flow === 'page' || job?.still) return CAPTURE_MEASURE.pageScreenshotTimeoutMs;
  return CAPTURE_MEASURE.screenshotTimeoutMs;
}
export const REGION_SEATS = Object.freeze(['hook', 'hub', 'cluster', 'path', 'read', 'wide']);
export const SIZE_REASONS = Object.freeze(['device-reason', 'pretext-fit', 'social-crop']);
export const SIZE_TOKENS = Object.freeze(['measure-compact', 'measure-card', 'measure-reading']);

/**
 * Public names for generated stills. Not Storybook stories.
 *
 * print      — isolated card on the compose.css bed (manufactured part)
 * situation  — component + live copy seated in a room (environmental context)
 * set        — a Midjourney-style grid of situations for review / direction
 * clip       — anatomy without the room
 * page       — the whole factory floor
 */
export const ASSET_KINDS = Object.freeze({
  page: Object.freeze({
    id: 'page',
    flow: 'page',
    name: 'page still',
    wonder: 'The factory floor. Chrome and packing context.',
  }),
  situation: Object.freeze({
    id: 'situation',
    flow: 'region',
    name: 'situation',
    wonder: 'The component at work in a room, with real copy. Not a story.',
  }),
  clip: Object.freeze({
    id: 'clip',
    flow: 'component',
    name: 'clip',
    wonder: 'Anatomy without the room.',
  }),
  print: Object.freeze({
    id: 'print',
    flow: 'template',
    name: 'print',
    wonder: 'The manufactured part on the compose.css bed. You take the part, not the shop.',
  }),
  set: Object.freeze({
    id: 'set',
    flow: null,
    name: 'situation set',
    wonder: 'A grid of situations for review and direction — the Midjourney screenshot of the plate.',
  }),
});

export const COST_BANDS = Object.freeze({
  plan: Object.freeze({ id: 'plan', chrome: false, ms: 10, learn: 'Pure Spw plan. Always cheap.' }),
  check: Object.freeze({ id: 'check', chrome: false, ms: 80, learn: 'Fixture contracts. No render.' }),
  set: Object.freeze({ id: 'set', chrome: true, ms: 2500, learn: 'One specimen nav, then a plate of situation clips. Review like a Midjourney grid.' }),
  print: Object.freeze({ id: 'print', chrome: true, ms: 800, learn: 'Isolated compose.css print. No site-shell nav.' }),
});

export const SEAT_PRIORITY = Object.freeze(['hook', 'path', 'cluster', 'hub', 'read', 'wide']);
export const VIEWPORT_PRIORITY = Object.freeze(['pocket', 'fold', 'phablet', 'broadsheet']);
export const CAPTURE_FAILURE_KINDS = Object.freeze(['miss', 'blank', 'gone', 'collision', 'cdp-timeout', 'failed']);

/**
 * Review progression for stills. Not a new attribute family — jobs inherit
 * chapter from fixture/recipe role so a gallery can walk linguistics →
 * physics → region → personality → page → climate without factorial grids.
 */
export const REVIEW_CHAPTERS = Object.freeze([
  'linguistics',
  'physics',
  'region',
  'personality',
  'page',
  'climate',
]);

const LINGUISTICS_RE = /operator|chip|sigil|brace|expression|join-specimen|boonhonk/;
const PHYSICS_RE = /frame-card|site-frame|tuning-strip|box-model|gravity|occupancy/;
const PERSONALITY_SEATS = new Set(['cluster']);

export function reviewChapterFor(job = {}) {
  if (job.chapter && REVIEW_CHAPTERS.includes(job.chapter)) return job.chapter;
  if (job.conditions || job.attention || job.assertAttention) return 'climate';
  if (job.walk || job.still || job.flow === 'page') return 'page';
  if (job.seat && PERSONALITY_SEATS.has(job.seat)) return 'personality';
  if (job.seat && REGION_SEATS.includes(job.seat)) return 'region';
  const token = `${job.id || ''} ${job.fixtureId || ''} ${job.label || ''}`.toLowerCase();
  if (LINGUISTICS_RE.test(token)) return 'linguistics';
  if (PHYSICS_RE.test(token)) return 'physics';
  if (job.kind === 'ecology') return 'region';
  return 'physics';
}

export function capturePriorityScore(job = {}) {
  const chapter = REVIEW_CHAPTERS.indexOf(reviewChapterFor(job));
  const viewport = VIEWPORT_PRIORITY.indexOf(job.viewportId);
  const seat = SEAT_PRIORITY.indexOf(job.seat);
  const climateOffPocket = reviewChapterFor(job) === 'climate' && job.viewportId && job.viewportId !== 'pocket' ? 80 : 0;
  return (
    (chapter < 0 ? 50 : chapter) * 100
    + (viewport < 0 ? 9 : viewport) * 10
    + (seat < 0 ? 6 : seat)
    + climateOffPocket
  );
}

export function compareCapturePriority(a, b) {
  const score = capturePriorityScore(a) - capturePriorityScore(b);
  if (score) return score;
  return String(a?.id || '').localeCompare(String(b?.id || ''));
}

/**
 * Keep combination growth linear. Theme/env checks stay on one viewport
 * unless a profile explicitly widens them. Nav budget drops the cheapest
 * remaining jobs rather than sampling randomly.
 */
export function prioritizeCaptureJobs(jobs = [], {
  maxJobs = 0,
  maxNavs = 0,
  themeViewport = 'pocket',
} = {}) {
  let next = jobs.map((job) => {
    const chapter = reviewChapterFor(job);
    return { ...job, chapter, priority: capturePriorityScore({ ...job, chapter }) };
  });
  if (themeViewport) {
    next = next.filter((job) => {
      if (job.chapter !== 'climate') return true;
      return job.viewportId === themeViewport;
    });
  }
  next.sort(compareCapturePriority);
  if (maxNavs > 0) {
    const kept = [];
    const navs = new Set();
    for (const job of next) {
      const key = specimenNavigationKey(job);
      if (!navs.has(key) && navs.size >= maxNavs) continue;
      navs.add(key);
      kept.push(job);
    }
    next = kept;
  }
  if (maxJobs > 0 && next.length > maxJobs) next = next.slice(0, maxJobs);
  return next;
}

/** Job ids to recapture. Prefer the still that failed, not its fixture family. */
export function recaptureJobIds(errorArtifacts = []) {
  const kinds = new Set(['miss', 'gone', 'failed', 'blank', 'cdp-timeout']);
  return [...new Set(
    errorArtifacts
      .filter((artifact) => kinds.has(artifact.kind))
      .map((artifact) => artifact.id)
      .filter((id) => id && !String(id).startsWith('page-')),
  )];
}

export function classifyCaptureFailure(error, job = {}) {
  const message = String(error?.message || error || '');
  if (/selector-miss|not found or empty|attention-miss|overflow-x:/i.test(message)) return 'miss';
  // A CDP timeout is its own reason. `gone` used to swallow it and skip
  // every remaining job that shared the nav. The receipt keeps them apart.
  if (/CDP (?:call|event|websocket open) timeout|timeout: Runtime\.evaluate/i.test(message)) return 'cdp-timeout';
  if (/navigated or closed|session closed|websocket|target closed/i.test(message)) return 'gone';
  if (/blank/i.test(message)) return 'blank';
  if (/collision|identical to/i.test(message)) return 'collision';
  return 'failed';
}

export function attentionMissError(job, stillAttention) {
  const error = new Error(
    `attention-miss: ${stillAttention.reason}`
    + ` opacity=${stillAttention.opacity}`
    + ` restFloor=${stillAttention.restFloor}`
    + ` rest=${stillAttention.restOpacity}`
    + ` charge=${stillAttention.charge}`
    + ` resonance=${stillAttention.resonance}`
    + ` light=${stillAttention.light}`
    + ` opRes=${stillAttention.operatorResonance}`
    + ` probe=${stillAttention.probe || ''}`
    + ` focus=${stillAttention.focusWithin === true}`
    + ` step=${stillAttention.step || ''}`,
  );
  error.attention = {
    id: job.id || null,
    fixtureId: job.fixtureId || job.id,
    viewport: job.viewportId,
    verdict: stillAttention.verdict,
    reason: stillAttention.reason,
    step: stillAttention.step || null,
    opacity: stillAttention.opacity ?? null,
    charge: stillAttention.charge ?? null,
    resonance: stillAttention.resonance ?? null,
  };
  return error;
}

/** Closed sentences. A light model repeats these; it does not invent a verdict. */
const STEP_MISS_READINGS = Object.freeze({
  press: 'The press did not sit.',
  keys: 'The key did not land.',
  focus: 'Focus did not stay.',
  hover: 'The hover target was not there.',
  pin: 'The section pin did not mark the room.',
  probe: 'The probe did not pin.',
});

const FAILURE_READINGS = Object.freeze({
  'ink-ignores-attention': 'Ink stayed down.',
  'light-ignores-attention': 'Light stayed down.',
  'focus-not-held': 'Focus did not stay.',
  'rest-floor-ignores-focus': 'The rest floor ignored focus.',
  'pin-not-marked': 'The section pin did not mark the room.',
  'probe-not-pinned': 'The probe did not pin.',
  'resonance-report-rest': 'Resonance reported rest.',
  'attention-unmeasured': 'Attention was not measured.',
  'step-not-landed': 'The prepare step did not land.',
  gone: 'The page left before the still settled.',
  'cdp-timeout': 'Chrome timed out before the still could be read.',
  blank: 'The still came back blank.',
  collision: 'This still matches another still.',
  failed: 'The capture failed.',
  miss: 'The still missed.',
});

/**
 * One advisor sentence for a receipt row.
 * A high opacity outranks "did not ask". A missed prepare outranks the ink.
 */
export function attentionReading(row = {}) {
  const reason = row.reason || row.kind || '';
  if (reason === 'step-not-landed') {
    return STEP_MISS_READINGS[row.step] || FAILURE_READINGS['step-not-landed'];
  }
  if (FAILURE_READINGS[reason]) return FAILURE_READINGS[reason];
  const opacity = typeof row.opacity === 'number' ? row.opacity : null;
  if (opacity != null && opacity > STILL_REST_OPACITY + 0.005) return 'Ink lifted.';
  if (reason === 'no-attention-assert' || row.verdict === 'skip' || reason === 'skip') {
    return 'This still did not ask for attention.';
  }
  if (row.verdict === 'pass' || reason === 'pass' || reason === '') return 'Ink held the rest.';
  return 'The still needs a person to look.';
}

function joinAdvisorReadings(attentionSentence, componentSentence) {
  if (!componentSentence) return attentionSentence;
  if (!attentionSentence) return componentSentence;
  return `${attentionSentence} ${componentSentence}`;
}

function attentionPassRow(capture) {
  const attention = capture?.attention;
  if (!attention) return null;
  const numbers = ['opacity', 'charge', 'resonance'].filter((key) => typeof attention[key] === 'number');
  if (!numbers.length) return null;
  const row = {
    where: capture.id || capture.fixtureId,
    reason: attention.verdict || 'pass',
    opacity: typeof attention.opacity === 'number' ? attention.opacity : null,
    charge: typeof attention.charge === 'number' ? attention.charge : null,
    resonance: typeof attention.resonance === 'number' ? attention.resonance : null,
  };
  if (attention.step) row.step = attention.step;
  row.reading = joinAdvisorReadings(
    attentionReading({
      reason: attention.reason,
      verdict: attention.verdict,
      step: attention.step,
      opacity: row.opacity,
    }),
    capture.captureOccupancy?.reading || '',
  );
  return row;
}

function attentionFailureDetail(attention) {
  const parts = [];
  if (attention.step && attention.step !== 'rest') parts.push(attention.step);
  if (attention.opacity != null && attention.opacity !== '') parts.push(`opacity ${attention.opacity}`);
  return parts.join(' ');
}

/** Failures first. Passes keep the measured ink so a later palette can be compared. */
export function attentionReceipt({ errorArtifacts = [], captures = [] } = {}) {
  const failures = errorArtifacts.slice(0, 8).map((artifact) => {
    if (artifact.attention) {
      return {
        where: artifact.attention.id || artifact.id || artifact.attention.fixtureId || artifact.fixtureId,
        reason: artifact.attention.reason || 'attention-miss',
        detail: attentionFailureDetail(artifact.attention),
        reading: attentionReading({
          reason: artifact.attention.reason,
          verdict: artifact.attention.verdict,
          step: artifact.attention.step,
          opacity: artifact.attention.opacity,
          kind: artifact.kind,
        }),
      };
    }
    return {
      where: artifact.id || artifact.fixtureId,
      reason: artifact.kind || 'failed',
      detail: String(artifact.message || '').replace(/\s+/g, ' ').trim().slice(0, 180),
      reading: attentionReading({ reason: artifact.kind || 'failed', kind: artifact.kind }),
    };
  });
  const passRows = captures.map(attentionPassRow).filter(Boolean);
  return {
    schema: 'attention-receipt.v0',
    ok: errorArtifacts.length === 0,
    failures,
    passes: passRows.slice(0, 8),
    truncated: errorArtifacts.length > 8 || passRows.length > 8,
  };
}

export function buildCaptureIndex({ captures = [], errorArtifacts = [] } = {}) {
  const chapters = Object.fromEntries(REVIEW_CHAPTERS.map((id) => [id, []]));
  for (const capture of captures) {
    const chapter = capture.chapter || reviewChapterFor(capture);
    (chapters[chapter] ||= []).push({
      id: capture.id,
      file: capture.file,
      viewport: capture.viewport || capture.viewportId,
      flow: capture.flow,
    });
  }
  const errors = Object.fromEntries(CAPTURE_FAILURE_KINDS.map((kind) => [kind, []]));
  for (const artifact of errorArtifacts) {
    const kind = CAPTURE_FAILURE_KINDS.includes(artifact.kind) ? artifact.kind : 'failed';
    errors[kind].push({
      id: artifact.id,
      fixtureId: artifact.fixtureId || null,
      file: artifact.file,
      message: artifact.message || kind,
    });
  }
  const recaptureIds = recaptureJobIds(errorArtifacts);
  return {
    kind: 'visual-capture-index',
    chapters,
    errors,
    counts: {
      stills: captures.length,
      errors: errorArtifacts.length,
      recapture: recaptureIds.length,
    },
    next: recaptureIds.length
      ? { command: 'npm run visual:stabilize', ids: recaptureIds }
      : { command: 'npm run visual:explore', ids: [] },
  };
}

/**
 * Tooling across a range of intelligence. Same still, four readings.
 * Visitors never wait on a model. A capable LLM is an editor-side option.
 */
export const INTELLIGENCE_BANDS = Object.freeze({
  mosey: Object.freeze({
    id: 'mosey',
    asks: 'What can a passerby notice without a glossary?',
  }),
  search: Object.freeze({
    id: 'search',
    asks: 'What words make this component findable in site search and crawls?',
  }),
  agent: Object.freeze({
    id: 'agent',
    asks: 'What contract does a weaker agent need to recapture this without taste?',
  }),
  llm: Object.freeze({
    id: 'llm',
    asks: 'What prompt would a capable model use to restage or describe this still?',
  }),
});

export function intelligencePrompt(band, job = {}, snapshot = {}) {
  const mosey = job.wonder || marketingPrompt(job, snapshot) || job.captureValue || job.label || '';
  if (band === 'mosey') return mosey;
  if (band === 'search') {
    return [job.label, job.seat, job.sizeToken, job.sizeReason, job.captureValue, job.wonder]
      .filter(Boolean)
      .join(' · ');
  }
  if (band === 'agent') {
    return [
      `Recapture ${job.id || job.fixtureId || 'fixture'}`,
      `stack ${LAYOUT_STACK.join('>')}`,
      job.flow,
      job.seat && `seat ${job.seat}`,
      job.viewportId || job.aspect,
      job.sizeReason,
      job.media && `media ${job.media}`,
      job.selector && `selector ${job.selector}`,
      job.sizeToken,
    ].filter(Boolean).join(' · ');
  }
  if (band === 'llm') {
    return [
      `Describe this ${job.kind || 'component'} as one still.`,
      job.sizeReason && `Size reason: ${job.sizeReason}.`,
      job.sizeToken && `Measure: ${job.sizeToken}.`,
      mosey,
      job.lens?.asks || '',
      'Do not invent chrome. Name the Spw relationship (seat, operator, packing) that makes the ratio inevitable.',
    ].filter(Boolean).join(' ');
  }
  return mosey;
}

export function intelligencePrompts(job, snapshot = {}) {
  return {
    mosey: intelligencePrompt('mosey', job, snapshot),
    search: intelligencePrompt('search', job, snapshot),
    agent: intelligencePrompt('agent', job, snapshot),
    llm: intelligencePrompt('llm', job, snapshot),
  };
}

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

/**
 * Design dimensions that make a still more or less visible / tangible.
 * Opt-in lenses — not a default factorial. Each asks a sizing or Spw question.
 */
export const VISIBILITY_LENSES = Object.freeze({
  density: Object.freeze({
    id: 'density',
    query: 'density',
    attr: 'data-spw-density',
    values: Object.freeze(['compact', 'roomy']),
    asks: 'Does the measure token still hold when packing changes?',
    spw: 'Occupancy ↔ measure. Compact is not a crop.',
  }),
  enhancement: Object.freeze({
    id: 'enhancement',
    query: 'enhancement',
    attr: 'data-spw-enhancement-level',
    values: Object.freeze(['quiet', 'rich']),
    asks: 'What is structural vs ornament?',
    spw: 'Quiet isolates the relationship; rich shows the field.',
  }),
  tangibility: Object.freeze({
    id: 'tangibility',
    query: null,
    attr: 'data-spw-tangibility',
    values: Object.freeze(['0.45', '0.95']),
    asks: 'Does the object still occupy space when it recedes?',
    spw: 'Tangibility is presence, not opacity as decoration.',
  }),
  labels: Object.freeze({
    id: 'labels',
    query: 'meaning',
    attr: 'data-spw-label-posture',
    values: Object.freeze(['named', 'silent']),
    asks: 'Does the Spw relationship survive without captions?',
    spw: 'Silent labels test whether the sigil still reads.',
  }),
});

export function applyVisibilityLenses(jobs, lensIds = []) {
  const lenses = (lensIds || []).map((id) => VISIBILITY_LENSES[id]).filter(Boolean);
  if (!lenses.length) return jobs;
  const out = [];
  for (const job of jobs) {
    out.push(job);
    if (job.canvas !== 'card' && job.track !== 'social') continue;
    for (const lens of lenses) {
      for (const value of lens.values) {
        const next = {
          ...job,
          lens: { id: lens.id, value, attr: lens.attr, query: lens.query, asks: lens.asks, spw: lens.spw },
          wonder: job.wonder || lens.asks,
        };
        next.file = String(job.file || '').replace(
          /(\.[a-z]+)$/,
          `--${lens.id}-${String(value).replace('.', 'p')}$1`,
        );
        out.push(next);
      }
    }
  }
  return out;
}

/**
 * Why this still is this size. QA uses device-reason media queries.
 * Unique cards use the pretext/copy measure. Named social stills are crops.
 */
export function sizeReasonFor(job) {
  if (job.track === 'social' && job.aspect && job.aspect !== 'fit') return 'social-crop';
  if (job.track === 'social' || job.aspect === 'fit' || job.flow === 'template') return 'pretext-fit';
  return 'device-reason';
}

export function sizeTokenFor(fixture) {
  if (SIZE_TOKENS.includes(fixture?.sizeToken)) return fixture.sizeToken;
  if (fixture?.seat === 'hook' || fixture?.seat === 'read') return 'measure-reading';
  if (fixture?.seat === 'path') return 'measure-compact';
  return 'measure-card';
}

export function marketingPrompt(job, snapshot = {}) {
  if (job.lens?.asks) return job.lens.asks;
  if (snapshot.wrap === 'volatile') {
    return `This ${job.label || 'region'} will not hold one line. That wrap is the still.`;
  }
  if (snapshot.wrap === 'responsive') {
    return `This ${job.label || 'region'} changes line count with width. Recapture is the teaser.`;
  }
  if (job.seat === 'cluster' && (job.viewportId === 'fold' || job.viewportId === 'tablet')) {
    return 'Leftover frames wrapping inside a desk — not a two-column main.';
  }
  if (job.wonder) return job.wonder;
  if (job.sizeReason === 'pretext-fit') {
    return 'The card is sized to the copy measure. The ratio is a consequence.';
  }
  return null;
}

/** Advisor sentences for occupancy. Reason codes stay the machine contract. */
const OCCUPANCY_READINGS = Object.freeze({
  unknown: 'The box was not measured.',
  empty: 'Nothing rendered in the box.',
  'visual-led': 'The picture carries the card. Few words are the point.',
  light: 'The card is light. That is a review clue, not a repair.',
  balanced: 'Words and controls share the card.',
  dense: 'The card is dense. Read it for packing.',
});

function occupancyReport(occupancy, reason, characterDensity, mediaCount, interactiveCount) {
  return {
    occupancy,
    reason,
    reading: OCCUPANCY_READINGS[occupancy] || OCCUPANCY_READINGS.unknown,
    characterDensity,
    mediaCount,
    interactiveCount,
  };
}

/**
 * Describe what occupies a captured box without treating prose density as
 * layout authority. An image-led card is not vacant merely because it has few
 * characters, and a light composition is a review clue rather than a repair.
 */
export function assessCaptureOccupancy(job = {}, snapshot = {}) {
  const text = snapshot.text ?? '';
  const textLength = snapshot.textLength ?? text.length ?? 0;
  const area = snapshot.area ?? (snapshot.width && snapshot.height ? snapshot.width * snapshot.height : 0);
  const childCount = snapshot.childCount ?? 0;
  const mediaCount = snapshot.mediaCount ?? 0;
  const interactiveCount = snapshot.interactiveCount ?? 0;
  const characterDensity = area > 0 ? (textLength / area) * 1000 : 0;

  if (area <= 0) {
    return occupancyReport('unknown', 'unmeasured-box', characterDensity, mediaCount, interactiveCount);
  }
  if (!textLength && !mediaCount && !childCount) {
    return occupancyReport('empty', 'no-rendered-content', characterDensity, mediaCount, interactiveCount);
  }
  if (mediaCount > 0 && textLength < 24) {
    return occupancyReport('visual-led', 'media-carries-presence', characterDensity, mediaCount, interactiveCount);
  }

  const presenceUnits = textLength + (mediaCount * 180) + (interactiveCount * 24);
  const presenceDensity = presenceUnits / Math.max(1, area / 1000);
  const occupancy = presenceDensity < 0.45
    ? 'light'
    : presenceDensity > 3.2
      ? 'dense'
      : 'balanced';

  return occupancyReport(
    occupancy,
    occupancy === 'light' ? 'low-presence-density' : null,
    characterDensity,
    mediaCount,
    interactiveCount,
  );
}

/** Rest ink floor from tokens/core.css --spw-reading-rest-opacity. */
export const STILL_REST_OPACITY = 0.86;
export const STILL_REST_LIGHT = 0.48;

export function parseCssNumber(value, fallback = 0) {
  const n = Number.parseFloat(String(value ?? '').trim());
  return Number.isFinite(n) ? n : fallback;
}

export function attentionAssertKind(job = {}) {
  if (job.assertAttention) return job.assertAttention;
  if (job.prepare?.focus) return 'spend';
  if (job.attention?.probe) return 'probe';
  if (job.attention?.section) return 'pin';
  return null;
}

/** The request readAttentionStep judges. Same priority as the runtime kind. */
export function attentionStepRequest(job = {}) {
  const prepare = job.prepare || {};
  return {
    selector: job.selector || '',
    section: job.attention?.section || '',
    probe: job.attention?.probe || '',
    focus: prepare.focus || '',
    lands: prepare.lands || '',
    keys: Array.isArray(prepare.keys) ? [...prepare.keys] : [],
    hover: Array.isArray(prepare.hover) ? [...prepare.hover] : [],
    click: Array.isArray(prepare.click) ? [...prepare.click] : [],
    check: Array.isArray(prepare.check) ? [...prepare.check] : [],
  };
}

/** Pin and probe outrank a gesture. Keys outrank the focus that only starts them. */
export function attentionStepKind(request = {}) {
  if (request.section) return 'pin';
  if (request.probe) return 'probe';
  if (Array.isArray(request.keys) && request.keys.length) return 'keys';
  if (request.focus) return 'focus';
  if (Array.isArray(request.hover) && request.hover.length) return 'hover';
  if (
    (Array.isArray(request.click) && request.click.length)
    || (Array.isArray(request.check) && request.check.length)
  ) return 'press';
  return 'rest';
}

/** Numbers a still actually measured. Absent fields stay absent, so a skip does not invent the rest floor. */
export function measuredAttention(snapshot = {}) {
  const attention = snapshot.attention;
  if (!attention || typeof attention !== 'object') return null;
  const opacityRaw = attention.attentionOpacity ?? attention.opacity;
  const chargeRaw = attention.attentionCharge ?? attention.charge;
  const resonanceRaw = attention.attentionResonance ?? attention.resonance;
  if (opacityRaw == null || opacityRaw === '') {
    if ((chargeRaw == null || chargeRaw === '') && (resonanceRaw == null || resonanceRaw === '')) return null;
  }
  return {
    opacity: opacityRaw == null || opacityRaw === '' ? null : parseCssNumber(opacityRaw, STILL_REST_OPACITY),
    charge: chargeRaw == null || chargeRaw === '' ? null : parseCssNumber(chargeRaw, 0),
    resonance: resonanceRaw == null || resonanceRaw === '' ? null : parseCssNumber(resonanceRaw, 0),
  };
}

export const NIGHTLY_CLIMATE_IDS = Object.freeze([
  'about-opening-dark',
  'curriculum-hero-focus',
  'software-frame-probe',
  'folio-fold-open-reduced',
]);

/** Four-climate cycle. Index 0 is dark. A month's week 1 passes 0. */
export function nightlyClimateId(dayOfYear) {
  const day = Number(dayOfYear);
  const index = Number.isFinite(day)
    ? ((Math.trunc(day) % NIGHTLY_CLIMATE_IDS.length) + NIGHTLY_CLIMATE_IDS.length) % NIGHTLY_CLIMATE_IDS.length
    : 0;
  return NIGHTLY_CLIMATE_IDS[index];
}

/**
 * Non-home stills for one UTC month, day 1 at index 0.
 * Days 1–26 are the distinct rooms. Days 27–31 re-prove the climates, then the dark topics register.
 */
export const NIGHTLY_MONTH_IDS = Object.freeze([
  'about-opening-dark',
  'curriculum-hero-focus',
  'software-frame-probe',
  'folio-fold-open-reduced',
  'quest-opening',
  'town-opening',
  'research-opening',
  'now-opening',
  'membership-opening',
  'svg-storytelling-opening',
  'curriculum-opening',
  'software-opening',
  'math-opening',
  'topics-opening-dark',
  'folio-fold-rest',
  'folio-fold-open',
  'folio-growth-rest',
  'folio-growth-branch',
  'folio-prices',
  'about-years-dark',
  'about-boonhonk-ember',
  'recipes-hero-dark',
  'rpg-wrap-jobs',
  'rpg-boonhonk-dark',
  'rpg-boonhonk-vellum',
  'curriculum-memory-pin',
  'about-opening-dark',
  'curriculum-hero-focus',
  'software-frame-probe',
  'folio-fold-open-reduced',
  'topics-opening-dark',
]);

function nightlyMonthDay(dayOfMonth) {
  const day = Number(dayOfMonth);
  if (!Number.isFinite(day) || day < 1) return 1;
  return Math.trunc(day);
}

/** The extra still for a UTC day of the month. Day 1 is the first roster id. */
export function nightlyMonthId(dayOfMonth) {
  const day = nightlyMonthDay(dayOfMonth);
  const index = (day - 1) % NIGHTLY_MONTH_IDS.length;
  return NIGHTLY_MONTH_IDS[index];
}

/**
 * about-opening every night, plus that day's still.
 * Days 7, 14, 21, and 28 also keep that week's climate still.
 */
export function nightlyAttentionIds(dayOfMonth) {
  const day = nightlyMonthDay(dayOfMonth);
  const ids = ['about-opening', nightlyMonthId(day)];
  if (day % 7 === 0 && day <= 28) {
    const climate = nightlyClimateId(Math.ceil(day / 7) - 1);
    if (!ids.includes(climate)) ids.push(climate);
  }
  return ids;
}

/** Smoke always walks these five. The day's route is added beside them. */
export const NIGHTLY_SMOKE_ROUTES = Object.freeze([
  '/',
  '/settings/',
  '/topics/software/',
  '/tools/spw-parser/',
  '/about/',
]);

function nightlySpecimenPath(route) {
  const path = String(route || '/').trim().split('#')[0].split('?')[0] || '/';
  return path.startsWith('/') ? path : `/${path}`;
}

/**
 * One state name from the recipe that already exists.
 * Dark and high contrast outrank a theme pack. A gesture on the still is not a second climate.
 */
export function nightlyStillState(recipe = {}) {
  const conditions = recipe.conditions || {};
  if (conditions.colorMode === 'dark') return 'dark';
  if (conditions.highContrast === 'on' || conditions.highContrast === true) return 'high-contrast';
  if (conditions.reducedMotion === 'reduce' || conditions.reducedMotion === true) return 'reduced-motion';
  if (captureScriptOff(conditions)) return 'js-off';
  if (conditions.forcedColors === 'active' || conditions.forcedColors === true) return 'forced-colors';
  if (conditions.displayMode === 'standalone') return 'standalone';
  if (conditions.themePack) return String(conditions.themePack);
  if (recipe.assertAttention === 'spend' || recipe.prepare?.focus) return 'focus';
  if (recipe.attention?.probe) return 'probe';
  if (recipe.attention?.section) return 'pin';
  return 'plain';
}

/** Core routes, plus one visit for the day's room when smoke can actually set that state. */
export function nightlySmokeRoutes({ route = '/', state = 'plain' } = {}) {
  const routes = [...NIGHTLY_SMOKE_ROUTES];
  const path = nightlySpecimenPath(route);
  if (path === '/') return routes;
  const query = state === 'dark'
    ? 'color-mode=dark'
    : state === 'high-contrast'
      ? 'high-contrast=on'
      : '';
  const target = query ? `${path}?${query}` : path;
  const coreHasPath = routes.some((entry) => nightlySpecimenPath(entry) === path);
  if ((!coreHasPath || query) && !routes.includes(target)) routes.push(target);
  return routes;
}

function nightlyMonthReading({ day, week, still, route, state, weekClose, climate }) {
  const sentence = `Day ${day}, week ${week}. The still is ${still} on ${route}, state ${state}.`;
  if (weekClose && climate && climate !== still) {
    return `${sentence} Week close also keeps ${climate}.`;
  }
  return sentence;
}

/** Calendar map for the notice. It names the room and the state. It does not judge ink. */
export function nightlyMonthReceipt(dayOfMonth) {
  const day = nightlyMonthDay(dayOfMonth);
  const still = nightlyMonthId(day);
  const recipe = getViewportStillRecipe(still) || {};
  const state = nightlyStillState(recipe);
  const route = nightlySpecimenPath(recipe.specimenRoute || '/');
  const week = Math.ceil(day / 7);
  const weekClose = day % 7 === 0 && day <= 28;
  const climate = weekClose ? nightlyClimateId(Math.ceil(day / 7) - 1) : '';
  return {
    schema: 'month-receipt.v0',
    ok: true,
    failures: [],
    day,
    week,
    weekClose,
    ids: nightlyAttentionIds(day),
    still,
    state,
    route,
    smoke: { routes: nightlySmokeRoutes({ route, state }) },
    reading: nightlyMonthReading({ day, week, still, route, state, weekClose, climate }),
  };
}

/**
 * Wander: a seeded, opt-in batch of odd stills. Same seed, same batch, so a
 * look taken "here or there" can be replayed. Draws come from the tables
 * above (recipes, device reasons, condition axes) through kernel/day-seed.js
 * salting, the same scheme folio-day uses at runtime. No second PRNG.
 */
export const WANDER_RECEIPT_SCHEMA = 'wander-receipt.v0';
export const WANDER_DEFAULT_COUNT = 6;
export const WANDER_MAX_AXES = 2;

/** Pocket twice: the wander is pocket-first, and the other frames visit. */
export const WANDER_VIEWPORTS = Object.freeze(['pocket', 'pocket', 'phablet', 'fold', 'broadsheet']);

/** Mirrors THEME_PACK_OPTIONS in kernel/site-settings-profiles.js (a test keeps them in step). */
export const WANDER_THEME_PACKS = Object.freeze([
  'neutral-paper',
  'oxide-ledger',
  'electric-studio',
  'ritual-vellum',
  'copper-brace',
  'glass-console',
  'banked-ember',
]);

/**
 * One axis per entry. `values` are real SETTING_OPTIONS values (checked in
 * tests); `env` axes are set through CDP rather than the query; `says` is the
 * phrase a reading uses.
 */
export const WANDER_AXES = Object.freeze({
  colorMode: Object.freeze({ values: Object.freeze(['dark', 'light']), says: (v) => `${v} mode` }),
  themePack: Object.freeze({ values: WANDER_THEME_PACKS, says: (v) => `the ${v} pack` }),
  highContrast: Object.freeze({ values: Object.freeze(['on']), says: () => 'high contrast' }),
  reducedMotion: Object.freeze({ values: Object.freeze(['reduce']), says: () => 'reduced motion' }),
  enhancement: Object.freeze({ values: Object.freeze(['minimal', 'rich']), says: (v) => `${v} enhancement` }),
  paletteResonance: Object.freeze({ values: Object.freeze(['hand', 'lattice', 'inquiry', 'ludic', 'studio']), says: (v) => `the ${v} palette` }),
  componentDensity: Object.freeze({ values: Object.freeze(['dense', 'roomy']), says: (v) => `${v} packing` }),
  semanticDensity: Object.freeze({ values: Object.freeze(['minimal', 'rich']), says: (v) => `${v} semantic density` }),
  layoutTuner: Object.freeze({ values: Object.freeze(['newspaper', 'wide', 'atlas']), says: (v) => `the ${v} layout` }),
  spacingTuner: Object.freeze({ values: Object.freeze(['compact', 'roomy']), says: (v) => `${v} spacing` }),
  interactionTuner: Object.freeze({ values: Object.freeze(['responsive', 'expressive']), says: (v) => `${v} interaction` }),
  explorePosture: Object.freeze({ values: Object.freeze(['field', 'workshop']), says: (v) => `the ${v} posture` }),
  script: Object.freeze({ values: Object.freeze(['off']), env: true, says: () => 'scripts off' }),
  displayMode: Object.freeze({ values: Object.freeze(['standalone']), env: true, says: () => 'opened as the home-screen app' }),
  forcedColors: Object.freeze({ values: Object.freeze(['active']), env: true, says: () => 'forced colors' }),
});

/** Epoch day 0 in local time: dayNumber() reads 0, so the salt alone decides. */
const WANDER_ORIGIN = new Date(1970, 0, 1);
/** With scripts off only `close` survives: it names the page's resting state, not a gesture. */
const SCRIPT_FREE_PREPARE = Object.freeze(['close']);

export function wanderSeedFor(when = new Date()) {
  return when.toISOString().slice(0, 10);
}

function wanderDraw(list, salt) {
  return pickForDay(list, WANDER_ORIGIN, salt);
}

function wanderDistinct(list, count, salt) {
  const take = Math.max(0, Math.min(count, list.length));
  return dayWindow(list, WANDER_ORIGIN, take, salt).map((entry) => entry.item);
}

export function wanderRecipePool() {
  return [...VIEWPORT_STILL_RECIPES, ...VIEWPORT_STILL_CHECKS, ...VIEWPORT_STILL_WANDERS];
}

export function isImageRecipe(recipe = {}) {
  return recipe.image === true;
}

/**
 * Axes the browser applies without the runtime: media features and CDP.
 * Every other axis is a query the runtime reads, so it means nothing with scripts off.
 */
export const WANDER_SCRIPT_FREE_AXES = Object.freeze(['colorMode', 'reducedMotion', 'forcedColors', 'displayMode', 'script']);

function wanderQueryOnlyKeys(conditions = {}) {
  return Object.keys(conditions).filter((key) => (
    conditions[key] != null && conditions[key] !== false && !WANDER_SCRIPT_FREE_AXES.includes(key)
  ));
}

/**
 * A recipe whose subject needs a gesture or a pin cannot be read with scripts
 * off, nor one whose own climate (theme pack, high contrast, enhancement) only
 * the runtime paints.
 */
export function wanderScriptEligible(recipe = {}) {
  if (recipe.attention || recipe.assertAttention) return false;
  if (wanderQueryOnlyKeys(recipe.conditions || {}).length) return false;
  if (RECIPE_PAIR_KINDS.some((kind) => recipe[kind])) return false;
  const prepare = recipe.prepare || {};
  return Object.entries(prepare).every(([key, value]) => (
    SCRIPT_FREE_PREPARE.includes(key) || (Array.isArray(value) ? value.length === 0 : !value)
  ));
}

/** A salted walk of the pool that visits a new route before it repeats one. */
function wanderSpread(pool, count, salt, taken = []) {
  const order = wanderDistinct(pool, pool.length, salt);
  const seen = new Set(taken.map((recipe) => nightlySpecimenPath(recipe.specimenRoute)));
  const picked = [];
  for (const recipe of order) {
    if (picked.length >= count) break;
    const path = nightlySpecimenPath(recipe.specimenRoute);
    if (seen.has(path)) continue;
    seen.add(path);
    picked.push(recipe);
  }
  for (const recipe of order) {
    if (picked.length >= count) break;
    if (!picked.includes(recipe)) picked.push(recipe);
  }
  return picked;
}

function wanderAxisOpen(recipe, axis) {
  const own = recipe.conditions || {};
  if (own[axis] != null) return false;
  if (axis === 'script') return wanderScriptEligible(recipe);
  if (axis === 'colorMode' && own.themePack === 'banked-ember') return false;
  if (axis === 'forcedColors' && (own.highContrast === 'on' || own.highContrast === true)) return false;
  return true;
}

function wanderReading(recipe, viewport, drawn) {
  const phrases = Object.entries(drawn).map(([axis, value]) => WANDER_AXES[axis].says(value));
  const firstSentence = (text) => String(text || '').trim().split(/(?<=[.!?])\s+/)[0] || '';
  const wonder = firstSentence(recipe.wonder);
  const first = (wonder.length >= 32 ? wonder : firstSentence(recipe.captureValue) || wonder) || recipe.label || recipe.id;
  const odd = phrases.length ? ` with ${phrases.join(' and ')}` : ', as written';
  return `${recipe.label} at ${viewport}${odd}: ${first.replace(/[.!?]$/, '')}.`;
}

/**
 * Draw `n` distinct stills, each with one or two odd axes on top of its own
 * conditions. Slot 0 comes from the image-bearing recipes, so every batch
 * holds at least one picture. A named spell's still leads, walked as written.
 */
/** The spellcraft bench authors the wander spells; the receipt reads them from there. */
export const WANDER_SPELL_SOURCE = 'design/experiments/spellcraft/index.html';

const plainText = (html) => String(html)
  .replace(/<[^>]*>/g, '')
  .replace(/&amp;/g, '&')
  .replace(/&lt;/g, '<')
  .replace(/&gt;/g, '>')
  .replace(/\s+/g, ' ')
  .trim();

/**
 * One authored spell as a record: its walk, hold, cast and notice lines, the
 * first route it links, and the still its sense line names (a <code> that is a
 * recipe id). Null when the page carries no spell of that name.
 */
export function readWanderSpell(html, slug) {
  const name = String(slug || '').trim();
  if (!name || !/^[a-z0-9-]+$/.test(name)) return null;
  const start = String(html).search(new RegExp(`<li\\b[^>]*data-spw-spell="${name}"`));
  if (start < 0) return null;
  const end = html.indexOf('</li>', start);
  const block = html.slice(start, end < 0 ? undefined : end);
  const lines = {};
  for (const [, dt, dd] of block.matchAll(/<dt>([\s\S]*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>/g)) {
    lines[plainText(dt)] = dd;
  }
  const still = [...String(lines.sense || '').matchAll(/<code>([a-z0-9-]+)<\/code>/g)]
    .map((match) => match[1])
    .find((id) => getViewportStillRecipe(id)) || null;
  return {
    slug: name,
    walk: plainText(lines.walk || ''),
    route: (String(lines.walk || '').match(/href="([^"]+)"/) || [])[1] || null,
    hold: plainText(lines.hold || ''),
    cast: plainText(lines.cast || ''),
    notice: plainText(lines.notice || ''),
    still,
  };
}

/** The spell a seed names, read from the bench; null for any other seed. */
export function loadWanderSpell(seed, root = new URL('../../', import.meta.url)) {
  try {
    return readWanderSpell(readFileSync(new URL(WANDER_SPELL_SOURCE, root), 'utf8'), seed);
  } catch {
    return null;
  }
}

export function wanderBatch({ seed = wanderSeedFor(), n = WANDER_DEFAULT_COUNT, pool = wanderRecipePool(), spell = null } = {}) {
  const key = String(seed ?? '').trim() || wanderSeedFor();
  const count = Math.max(1, Math.min(Math.trunc(Number(n)) || WANDER_DEFAULT_COUNT, pool.length));
  // A named spell leads with its own still, walked as written; the seed wanders the rest.
  const lead = spell?.still ? pool.find((recipe) => recipe.id === spell.still) || getViewportStillRecipe(spell.still) : null;
  const images = pool.filter((recipe) => isImageRecipe(recipe) && recipe !== lead);
  const first = lead && isImageRecipe(lead) ? null : (images.length ? wanderDraw(images, `wander:${key}:image`) : null);
  const head = [lead, first].filter(Boolean).slice(0, count);
  const rest = wanderSpread(
    pool.filter((recipe) => !head.includes(recipe)),
    count - head.length,
    `wander:${key}:recipes`,
    head,
  );
  const recipes = [...head, ...rest];
  const axisIds = Object.keys(WANDER_AXES);

  const jobs = recipes.map((recipe, index) => {
    const salt = `wander:${key}:${index}`;
    const fits = WANDER_VIEWPORTS.filter((id) => viewportMatchesScenario(id, recipe.layoutScenarios));
    const viewport = wanderDraw(fits.length ? fits : ['pocket'], `${salt}:viewport`);
    const open = axisIds.filter((axis) => wanderAxisOpen(recipe, axis));
    const want = wanderDraw([1, 2], `${salt}:width`);
    const width = recipe === lead ? 0 : Math.min(want, WANDER_MAX_AXES);
    let picked = wanderDistinct(open, width, `${salt}:axes`);
    if (picked.includes('script')) {
      // Scripts off keeps company only with what the browser itself applies.
      const quiet = open.filter((axis) => axis !== 'script' && WANDER_SCRIPT_FREE_AXES.includes(axis));
      picked = ['script', ...wanderDistinct(quiet, width - 1, `${salt}:axes:js-off`)];
    }
    const drawn = {};
    for (const axis of picked) {
      drawn[axis] = wanderDraw(WANDER_AXES[axis].values, `${salt}:${axis}`);
    }
    return {
      id: recipe.id,
      viewport,
      axes: Object.keys(drawn),
      conditions: { ...(recipe.conditions || {}), ...drawn },
      image: isImageRecipe(recipe),
      route: recipe.specimenRoute,
      reading: wanderReading(recipe, viewport, drawn),
    };
  });

  const pictures = jobs.filter((job) => job.image).length;
  const env = jobs.filter((job) => job.axes.some((axis) => WANDER_AXES[axis].env)).length;
  const walked = spell
    ? (lead ? ` The first is the ${spell.slug} spell's own still, as written.` : ` No still pictures the ${spell.slug} spell's walk yet; walk it by hand.`)
    : '';
  return {
    schema: WANDER_RECEIPT_SCHEMA,
    seed: key,
    n: jobs.length,
    ids: jobs.map((job) => job.id),
    viewports: [...new Set(jobs.map((job) => job.viewport))],
    spell: spell ? { ...spell, pictured: Boolean(lead) } : null,
    jobs,
    reading: `Seed ${key}: ${jobs.length} odd stills, ${pictures} with a picture, ${env} with the browser itself changed.${walked}`,
  };
}

/** Receipt rows → still jobs. Scripts off drops every gesture and pin. */
export function buildWanderJobs(receipt, { format = 'jpeg' } = {}) {
  const jobs = [];
  (receipt?.jobs || []).forEach((entry, index) => {
    const recipe = getViewportStillRecipe(entry.id);
    if (!recipe) return;
    const job = stillJobFromRecipe(recipe, { id: entry.viewport }, format);
    const scriptOff = captureScriptOff(entry.conditions);
    jobs.push({
      ...job,
      conditions: Object.freeze({ ...entry.conditions }),
      prepare: scriptOff ? null : job.prepare,
      attention: scriptOff ? null : job.attention,
      assertAttention: scriptOff ? null : job.assertAttention,
      chapter: 'climate',
      wander: Object.freeze({ seed: receipt.seed, index, axes: [...entry.axes], reading: entry.reading }),
    });
  });
  return assignBrowsePaths(jobs, format);
}

export function formatWanderReceipt(receipt) {
  const lines = [`#>wander seed=${receipt.seed} n=${receipt.n}`, receipt.reading];
  const spell = receipt.spell;
  if (spell) {
    for (const [label, value] of [['walk', spell.walk], ['hold', spell.hold], ['cast', spell.cast], ['notice', spell.notice]]) {
      if (value) lines.push(`    ${label.padEnd(6)} ${value}`);
    }
  }
  receipt.jobs.forEach((job, index) => {
    const mark = job.image ? ' *' : '';
    lines.push(`${String(index + 1).padStart(2, ' ')}. ${job.id}<${job.viewport}>{${job.axes.join('.')}}${mark}`);
    lines.push(`    ${job.reading}`);
  });
  return `${lines.join('\n')}\n`;
}

function shellWord(value) {
  const text = String(value);
  return /^[A-Za-z0-9._:@/-]+$/.test(text) ? text : `'${text.replaceAll("'", "'\\''")}'`;
}

export function wanderCaptureCommand(receipt) {
  const count = receipt.n !== WANDER_DEFAULT_COUNT ? ` --count ${receipt.n}` : '';
  return `npm run visual:capture -- --profile wander --seed ${shellWord(receipt.seed)}${count}`;
}

/**
 * Judge a still's attention receipt. Pixel goldens stay out of git; this is
 * the test stills can fail. Skip when the job did not ask.
 */
function withAttentionStep(snapshot, judged) {
  const step = snapshot.attention?.step;
  if (!step) return judged;
  judged.step = step;
  judged.landed = snapshot.attention.landed === true;
  return judged;
}

export function assessStillAttention(job = {}, snapshot = {}) {
  return withAttentionStep(snapshot, judgeStillAttention(job, snapshot));
}

function judgeStillAttention(job = {}, snapshot = {}) {
  const step = snapshot.attention?.step;
  if (step && step !== 'rest' && snapshot.attention?.landed === false) {
    const measured = measuredAttention(snapshot);
    return {
      ok: false,
      verdict: 'miss',
      reason: 'step-not-landed',
      step,
      landed: false,
      ...(measured || {}),
    };
  }

  const expect = attentionAssertKind(job);
  if (!expect) {
    const measured = measuredAttention(snapshot);
    return measured
      ? { ok: true, verdict: 'skip', reason: 'no-attention-assert', ...measured }
      : { ok: true, verdict: 'skip', reason: 'no-attention-assert' };
  }

  const attention = snapshot.attention;
  if (!attention || typeof attention !== 'object') {
    return { ok: false, verdict: 'miss', reason: 'attention-unmeasured' };
  }

  const charge = parseCssNumber(attention.attentionCharge ?? attention.charge, 0);
  const resonance = parseCssNumber(attention.attentionResonance, 0);
  const opacity = parseCssNumber(attention.attentionOpacity, STILL_REST_OPACITY);
  const restRaw = attention.restOpacity;
  const hasRestBeat = restRaw !== '' && restRaw != null;
  const restOpacity = hasRestBeat ? parseCssNumber(restRaw, STILL_REST_OPACITY) : null;
  const light = parseCssNumber(attention.attentionLight, STILL_REST_LIGHT);
  const occupancy = parseCssNumber(attention.occupancyWeight, 0.5);
  const restFloor = parseCssNumber(attention.restFloor, STILL_REST_OPACITY);
  const operatorResonance = parseCssNumber(attention.operatorResonance, 0);
  const probe = String(attention.resonanceProbe || job.attention?.probe || '').trim();
  const regionMark = String(attention.regionMark || '').trim();
  const receipt = { charge, resonance, opacity, restOpacity, restFloor, light, occupancy, operatorResonance };

  if ((expect === 'pin' || job.attention?.section) && job.attention?.section && regionMark !== 'capture') {
    return { ok: false, verdict: 'miss', reason: 'pin-not-marked', ...receipt };
  }

  if (expect === 'probe' || job.attention?.probe) {
    if (!probe) return { ok: false, verdict: 'miss', reason: 'probe-not-pinned', ...receipt };
    if (operatorResonance <= 0 && resonance <= 0) {
      return { ok: false, verdict: 'miss', reason: 'resonance-report-rest', ...receipt };
    }
  }

  if (expect === 'spend' || expect === 'focus') {
    if (job.prepare?.focus && attention.focusWithin !== true) {
      return { ok: false, verdict: 'miss', reason: 'focus-not-held', ...receipt };
    }
    if (
      attention.focusWithin === true
      && attention.restFloor !== ''
      && attention.restFloor != null
      && restFloor <= STILL_REST_OPACITY + 0.005
    ) {
      return { ok: false, verdict: 'failed', reason: 'rest-floor-ignores-focus', ...receipt };
    }
    const attended = charge > 0.15
      || resonance > 0.15
      || attention.focusWithin === true
      || attention.restLifted === true;
    const inkLifted = opacity > STILL_REST_OPACITY + 0.005
      || restFloor > STILL_REST_OPACITY + 0.005
      || (restOpacity != null && restOpacity > STILL_REST_OPACITY + 0.005);
    if (attended && !inkLifted) {
      return { ok: false, verdict: 'failed', reason: 'ink-ignores-attention', ...receipt };
    }
    if (charge > 0.15 && light <= STILL_REST_LIGHT + 0.005) {
      return { ok: false, verdict: 'failed', reason: 'light-ignores-attention', ...receipt };
    }
  }

  return { ok: true, verdict: 'pass', reason: null, ...receipt };
}

/**
 * Viewport stills fail when a handle is clipped or the host overflows X.
 * Occupancy remains a story; clip is a gate.
 */
export function assessStillOverflow(job = {}, snapshot = {}) {
  if (!job.still && job.flow !== 'page') {
    return { ok: true, verdict: 'skip', reason: 'not-a-viewport-still' };
  }
  if (snapshot.clipOverflow === true) {
    return { ok: false, verdict: 'failed', reason: 'handle-clipped' };
  }
  if (snapshot.composition?.box?.overflowX === true) {
    return { ok: false, verdict: 'failed', reason: 'overflow-x' };
  }
  if (snapshot.bodyOverflowX === true) {
    return { ok: false, verdict: 'failed', reason: 'body-overflow-x' };
  }
  return { ok: true, verdict: 'pass', reason: null };
}

/** Injected into the capture evaluate. Reads inheriting reports, not --charge on descendants. */
export const STILL_ATTENTION_READ_EXPRESSION = `function readStillAttention(el) {
  const token = (node, name) => node ? getComputedStyle(node).getPropertyValue(name).trim() : '';
  const frame = el.closest('.spw-frame, [data-spw-kind="frame"]') || el;
  const rest = el.querySelector('[data-spw-reading-beat="rest"]');
  const lead = el.querySelector('[data-spw-reading-beat="lead"]');
  const html = document.documentElement;
  const probeName = html.getAttribute('data-spw-resonance-probe') || '';
  const operators = [...el.querySelectorAll('[data-spw-operator]')];
  const probed = probeName
    ? operators.filter((node) => node.getAttribute('data-spw-operator') === probeName
      || (probeName === 'frame' && node.getAttribute('data-spw-operator') === 'address'))
    : operators;
  const sample = probed[0] || operators[0] || null;
  const maxResonance = (probed.length ? probed : operators).reduce((max, node) => {
    const a = Number.parseFloat(token(node, '--spw-resonance')) || 0;
    const b = Number.parseFloat(token(node, '--spw-attention-resonance')) || 0;
    return Math.max(max, a, b);
  }, 0);
  const focused = el.contains(document.activeElement) || el === document.activeElement;
  const restOpacity = rest ? getComputedStyle(rest).opacity : '';
  return {
    charge: token(frame, '--charge'),
    attentionCharge: token(frame, '--spw-attention-charge'),
    attentionResonance: token(frame, '--spw-attention-resonance'),
    attentionOpacity: token(frame, '--spw-attention-opacity'),
    attentionLight: token(frame, '--spw-attention-light'),
    occupancyWeight: token(frame, '--spw-pack-occupancy-weight'),
    restFloor: token(frame, '--spw-reading-rest-opacity'),
    restOpacity,
    leadOpacity: lead ? getComputedStyle(lead).opacity : '',
    operatorResonance: maxResonance ? String(maxResonance) : (sample ? token(sample, '--spw-resonance') : ''),
    resonanceProbe: html.getAttribute('data-spw-resonance-probe') || '',
    readingGroove: html.getAttribute('data-spw-reading-groove') || '',
    regionMark: el.getAttribute('data-spw-region-mark') || frame.getAttribute('data-spw-region-mark') || '',
    focusWithin: focused,
    restLifted: rest ? Number.parseFloat(restOpacity) > 0.90 : false,
  };
}`;

function expressionToken(value = '', fallback = 'unknown') {
  const token = String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_.-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return token || fallback;
}

/** A capture annotation, kept separate from the component's authored expression. */
export function formatCaptureExpression(job = {}, snapshot = {}) {
  const mode = expressionToken(job.aspect || job.viewportId || 'fit', 'fit');
  const flow = expressionToken(job.flow || 'component', 'component');
  const sizeReason = expressionToken(job.sizeReason || sizeReasonFor(job), 'device-reason');
  const occupancy = expressionToken(snapshot.occupancy || 'unknown', 'unknown');
  const subject = expressionToken(
    snapshot.semantics?.feature
      || snapshot.semantics?.kind
      || job.fixtureId
      || job.id
      || job.kind,
    'component',
  );
  return `still[${mode}]{${flow}.${sizeReason}.${occupancy}}<${subject}>`;
}

export function enhancementHint(job, snapshot = {}) {
  const occupancy = assessCaptureOccupancy(job, snapshot);
  if (occupancy.occupancy === 'empty') {
    return 'Capture box is empty — check fixture hydration or selector ownership before reviewing composition.';
  }
  if (snapshot.wrap === 'volatile') {
    return 'Wrap is volatile — tighten copy or the measure token before locking a social still.';
  }
  if (snapshot.wrap === 'responsive' && job.track === 'social') {
    return 'Wrap responds across widths — recapture pocket and fold before posting.';
  }
  if (job.seat === 'cluster' && (job.viewportId === 'fold' || job.viewportId === 'tablet')) {
    return 'Fold cluster: leftover frames should wrap inside the desk, not split main.';
  }
  if (job.sizeReason === 'pretext-fit' && snapshot.widthClass === 'xs') {
    return 'Pretext width-class is xs — the unique ratio may be starving the copy.';
  }
  const subject = assessViewportSubject(job, snapshot);
  if (subject.fit === 'overflows-viewport') {
    return subject.hint;
  }
  return null;
}

/**
 * A region clip may be several device-frames tall. Subject judgment belongs
 * on a viewport still; the tall clip is anatomy.
 */
export function assessViewportSubject(job = {}, snapshot = {}, viewport = null) {
  const vh = viewport?.height
    || DEVICE_REASONS[job.viewportId]?.height
    || Object.values(DEVICE_REASONS).find((entry) => entry.viewport === job.viewportId)?.height
    || 0;
  const boxH = snapshot.height || 0;
  if (!vh || !boxH) {
    return { fit: 'unknown', viewportsTall: null, hint: null };
  }
  const viewportsTall = Number((boxH / vh).toFixed(2));
  if ((job.flow === 'region' || job.kind === 'ecology') && !job.still && viewportsTall > 1.25) {
    return {
      fit: 'overflows-viewport',
      viewportsTall,
      hint: 'Region is taller than one device frame. Use a viewport still (--stills) for subject judgment; keep the region clip for anatomy.',
    };
  }
  if (job.still || job.flow === 'page') {
    return {
      fit: viewportsTall <= 1.15 ? 'fills-frame' : 'in-frame',
      viewportsTall,
      hint: null,
    };
  }
  return { fit: 'in-frame', viewportsTall, hint: null };
}

/** A clip too thin or vacant to be a specimen. Page stills stay device frames. */
export function isStarvedClip(job = {}, box = null, occupancy = null) {
  if (job?.flow === 'page' || job?.still || job?.canvas === 'card') return false;
  const width = Number(box?.width || 0);
  const height = Number(box?.height || 0);
  if (width < 96 || height < 40) return true;
  if (occupancy?.occupancy === 'empty') return true;
  const textLength = Number(box?.textLength || 0);
  if (occupancy?.occupancy === 'light' && !(occupancy.mediaCount > 0) && textLength < 24) return true;
  return false;
}

/** Compositor blanks compress hard. A small real clip can be well under 40KB. */
export function isBlankStill(buffer, job, clip = null) {
  const bytes = buffer?.length || 0;
  const pixels = Math.max(0, (clip?.width || 0) * (clip?.height || 0));
  if (bytes < 800) return true;
  if (job?.flow === 'page' && bytes < 48000) return true;
  if (pixels > 10000 && bytes / pixels < 0.025 && bytes < 25000) return true;
  if ((job?.flow === 'component' || job?.flow === 'template') && bytes < 500) return true;
  return false;
}

/** Device reasons used for QA. Aliases map onto harness viewport ids. */
export const DEVICE_REASONS = Object.freeze({
  pocket: Object.freeze({
    id: 'pocket',
    viewport: 'phone',
    width: 390,
    height: 844,
    media: '(max-width: 45rem) and (max-aspect-ratio: 3/4)',
    wonder: 'One hand. Tall. The region has to stand without leftover tracks.',
  }),
  phablet: Object.freeze({
    id: 'phablet',
    viewport: 'phablet',
    width: 430,
    height: 932,
    media: '(max-width: 45rem) and (min-width: 26.25rem) and (max-aspect-ratio: 3/4)',
    wonder: 'Tall one-hand. Chip rows and wrap before leftover tracks; not a second pocket alias.',
  }),
  fold: Object.freeze({
    id: 'fold',
    viewport: 'tablet',
    width: 768,
    height: 1024,
    media: '(min-width: 45rem) and (max-width: 61.24rem) and (min-aspect-ratio: 3/4) and (max-aspect-ratio: 4/3)',
    wonder: 'Square-ish desk. Leftover frames wrap inside cluster seats; main is not two equal columns.',
  }),
  broadsheet: Object.freeze({
    id: 'broadsheet',
    viewport: 'desktop',
    width: 1440,
    height: 900,
    media: '(min-width: 61.25rem)',
    wonder: 'Room to spare. Cluster leftover tracks and years 3-up should actually spend it.',
  }),
});

/**
 * Named social canvases. `fit` is the unique precipitate: the still is the
 * component's own box, not a feed crop. Named ratios are the postable versions.
 */
export const SOCIAL_ASPECTS = Object.freeze({
  fit: Object.freeze({
    id: 'fit',
    ratio: null,
    ratioLabel: 'content-fit',
    width: null,
    height: null,
    wonder: 'The card is the component physics. Ratio is a consequence, not a crop.',
  }),
  square: Object.freeze({
    id: 'square',
    ratio: 1,
    ratioLabel: '1/1',
    width: 1080,
    height: 1080,
    wonder: 'Equal pressure — chip, card, and region compete on one plane.',
  }),
  portrait: Object.freeze({
    id: 'portrait',
    ratio: 4 / 5,
    ratioLabel: '4/5',
    width: 1080,
    height: 1350,
    wonder: 'Feed portrait. Leftover packing and years 3-up become the intrigue.',
  }),
  story: Object.freeze({
    id: 'story',
    ratio: 9 / 16,
    ratioLabel: '9/16',
    width: 1080,
    height: 1920,
    wonder: 'Pocket height — one region, one breath.',
  }),
  landscape: Object.freeze({
    id: 'landscape',
    ratio: 16 / 9,
    ratioLabel: '16/9',
    width: 1920,
    height: 1080,
    wonder: 'Broadsheet still. Cluster leftover tracks read as a desk.',
  }),
  og: Object.freeze({
    id: 'og',
    ratio: 1.91,
    ratioLabel: '1.91/1',
    width: 1200,
    height: 630,
    wonder: 'Link preview. Hook copy has to survive a short crop.',
  }),
});

export const VIEWPORT_ALIASES = Object.freeze({
  pocket: 'phone',
  fold: 'tablet',
  broadsheet: 'desktop',
  phone: 'phone',
  phablet: 'phablet',
  tablet: 'tablet',
  laptop: 'laptop',
  desktop: 'desktop',
  wide: 'wide',
});

export function sha8(text) {
  return createHash('sha256').update(String(text || '')).digest('hex').slice(0, 8);
}

export function extFor(format) {
  return format === 'jpeg' ? 'jpg' : format;
}

export function routePath(route) {
  return String(route || '/').split('#')[0] || '/';
}

export function routeFileId(route) {
  return routePath(route).replace(/^\/|\/$/g, '').replaceAll('/', '--') || 'home';
}

export function navigationKey(route, viewportId) {
  return `${routePath(route)}|${viewportId}`;
}

export function ratioLabel(width, height) {
  if (!width || !height) return null;
  const r = width / height;
  for (const aspect of Object.values(SOCIAL_ASPECTS)) {
    if (aspect.ratio && Math.abs(aspect.ratio - r) < 0.025) return aspect.ratioLabel;
  }
  return `${Math.round(r * 100) / 100}`;
}

export function cropToAspect(box, aspect, padding = 0) {
  if (!box) return null;
  const spec = typeof aspect === 'string' ? SOCIAL_ASPECTS[aspect] : aspect;
  const padded = {
    x: box.x - padding,
    y: box.y - padding,
    width: box.width + padding * 2,
    height: box.height + padding * 2,
    viewportX: (box.viewportX ?? 0) - padding,
    viewportY: (box.viewportY ?? 0) - padding,
  };
  if (!spec || spec.id === 'fit' || !spec.ratio) {
    return {
      ...padded,
      aspect: 'fit',
      ratioLabel: ratioLabel(padded.width, padded.height),
    };
  }

  const target = spec.ratio;
  const current = padded.width / Math.max(1, padded.height);
  let { x, y, width, height, viewportX, viewportY } = padded;
  if (current > target) {
    width = padded.height * target;
    x = padded.x + (padded.width - width) / 2;
    viewportX = padded.viewportX + (padded.width - width) / 2;
  } else {
    height = padded.width / target;
    y = padded.y + (padded.height - height) / 2;
    viewportY = padded.viewportY + (padded.height - height) / 2;
  }
  return {
    x,
    y,
    width,
    height,
    viewportX,
    viewportY,
    aspect: spec.id,
    ratioLabel: spec.ratioLabel,
  };
}

export const CLIP_MAX_HEIGHT = 8000;

/** Header-only text from a region/component still — the clip missed the specimen. */
export function looksLikeShellChrome(text) {
  const t = String(text || '').replace(/\s+/g, ' ').trim();
  if (!t) return false;
  return /^(#>\s*)?SPWASHI\b/i.test(t) && /\bROUTES\b/i.test(t) && t.length < 480;
}

/**
 * Clip in CSS pixels.
 * `document` space is the element's page box (captureBeyondViewport).
 * `viewport` space is the visible slice after scroll.
 */
export function clipForBox(box, viewport, padding, aspect, {
  space = 'document',
  maxHeight = CLIP_MAX_HEIGHT,
} = {}) {
  const cropped = cropToAspect(box, aspect || 'fit', padding);
  if (!cropped) return null;
  if (space === 'viewport') {
    const vpW = viewport?.width || 1440;
    const vpH = viewport?.height || 900;
    const rawX = cropped.viewportX ?? 0;
    const rawY = cropped.viewportY ?? 0;
    const viewportX = Math.max(0, Math.floor(rawX));
    const viewportY = Math.max(0, Math.floor(rawY));
    const adjustedWidth = cropped.width + Math.min(0, rawX);
    const adjustedHeight = cropped.height + Math.min(0, rawY);
    return {
      x: viewportX,
      y: viewportY,
      width: Math.max(2, Math.min(vpW - viewportX, Math.ceil(adjustedWidth))),
      height: Math.max(2, Math.min(vpH - viewportY, Math.ceil(adjustedHeight))),
      scale: 1,
      aspect: cropped.aspect,
      ratioLabel: cropped.ratioLabel,
      coordinateSpace: 'viewport',
      captureBeyondViewport: false,
    };
  }
  const rawDocX = cropped.x ?? 0;
  const rawDocY = cropped.y ?? 0;
  const docX = Math.max(0, Math.floor(rawDocX));
  const docY = Math.max(0, Math.floor(rawDocY));
  const adjustedDocWidth = cropped.width + Math.min(0, rawDocX);
  const adjustedDocHeight = cropped.height + Math.min(0, rawDocY);
  return {
    x: docX,
    y: docY,
    width: Math.max(2, Math.ceil(adjustedDocWidth)),
    height: Math.max(2, Math.min(maxHeight, Math.ceil(adjustedDocHeight))),
    scale: 1,
    aspect: cropped.aspect,
    ratioLabel: cropped.ratioLabel,
    coordinateSpace: 'document',
    captureBeyondViewport: true,
  };
}

export function clipSpaceForJob(job) {
  if (job?.clipSpace === 'viewport' || job?.clipSpace === 'document') return job.clipSpace;
  // Page and named viewport stills are the device frame, including chrome.
  if (!job || job.flow === 'page' || job.still) return null;
  if (job.canvas === 'card' || job.flow === 'template' || job.flow === 'region' || job.flow === 'component') {
    return 'document';
  }
  return 'document';
}

export function isMissedSpecimen(job, box) {
  if (!job || job.flow === 'page' || job.canvas === 'card') return false;
  return looksLikeShellChrome(box?.text);
}

function viewportFamily(id) {
  const alias = VIEWPORT_ALIASES[id] || id;
  const reason = DEVICE_REASONS[id]
    || Object.values(DEVICE_REASONS).find((entry) => entry.id === id || entry.viewport === id);
  return new Set([id, alias, reason?.id, reason?.viewport].filter(Boolean));
}

export function viewportMatchesScenario(viewportId, layoutScenarios) {
  if (!layoutScenarios?.length) return true;
  const wanted = viewportFamily(viewportId);
  return layoutScenarios.some((scenario) => {
    for (const token of viewportFamily(scenario)) {
      if (wanted.has(token)) return true;
    }
    return false;
  });
}

export function deviceReasonFor(viewportId) {
  return DEVICE_REASONS[viewportId]
    || Object.values(DEVICE_REASONS).find((entry) => entry.viewport === viewportId)
    || null;
}

export function browseStem(job) {
  return String(job?.id || 'still')
    .replace(/[^a-z0-9._-]+/gi, '-')
    .replace(/^-+|-+$/g, '')
    || 'still';
}

function climateClusterKey(conditions = {}, attention = {}) {
  const pack = conditions?.themePack ? String(conditions.themePack) : '';
  const dark = conditions?.colorMode === 'dark';
  const hc = conditions?.highContrast === 'on' || conditions?.highContrast === true;
  if (pack && dark && hc) return `${pack}-dark-high-contrast`;
  if (pack && dark) return `${pack}-dark`;
  if (pack && hc) return `${pack}-high-contrast`;
  if (pack) return pack;
  if (hc && dark) return 'dark-high-contrast';
  if (hc) return 'high-contrast';
  if (dark) return 'dark-mode';
  if (conditions?.reducedMotion === 'reduce' || conditions?.reducedMotion === true) return 'reduced-motion';
  if (attention?.probe && !attention?.section) return 'operator-probe';
  if (attention?.section || attention?.probe) return 'section-pin';
  return '';
}

/**
 * Settings the capture can pass as a query. Keys are setting names, values
 * the canonical query key (first alias in settings-query-parity.js
 * SETTINGS_TO_QUERY; a test keeps them in step).
 */
export const CAPTURE_SETTING_QUERY = Object.freeze({
  paletteResonance: 'palette',
  componentDensity: 'component-density',
  semanticDensity: 'semantic-density',
  layoutTuner: 'layout',
  spacingTuner: 'spacing',
  interactionTuner: 'interaction',
  explorePosture: 'explore-posture',
});

/** Environment axes CDP sets, not the page: scripts, display mode, forced colors. */
export function captureScriptOff(conditions = {}) {
  return conditions?.script === 'off' || conditions?.script === false;
}

function environmentClusterTokens(conditions = {}) {
  const tokens = [];
  for (const [setting, key] of Object.entries(CAPTURE_SETTING_QUERY)) {
    if (conditions?.[setting]) tokens.push(`${key}-${conditions[setting]}`);
  }
  if (conditions?.displayMode === 'standalone') tokens.push('standalone');
  if (conditions?.forcedColors === 'active' || conditions?.forcedColors === true) tokens.push('forced-colors');
  if (captureScriptOff(conditions)) tokens.push('js-off');
  return tokens;
}

/** Folder suffix: the climate name, then any settings or environment axes. */
export function conditionClusterKey(conditions = {}, attention = {}) {
  const base = climateClusterKey(conditions, attention);
  const extra = environmentClusterTokens(conditions || {});
  return [base, ...extra].filter(Boolean).join('-');
}

export function captureSearchParams(conditions = {}, attention = {}) {
  const params = new URLSearchParams();
  if (conditions.colorMode) params.set('color-mode', conditions.colorMode);
  if (conditions.themePack) params.set('theme', conditions.themePack);
  if (conditions.highContrast === 'on' || conditions.highContrast === true) {
    params.set('high-contrast', 'on');
  }
  if (conditions.enhancement) params.set('enhancement', conditions.enhancement);
  for (const [setting, key] of Object.entries(CAPTURE_SETTING_QUERY)) {
    if (conditions[setting]) params.set(key, String(conditions[setting]));
  }
  if (attention.section) params.set('pin', attention.section);
  if (attention.probe) params.set('probe', attention.probe);
  return params;
}

/** Recovery must wait as long as the first specimen nav — flourish CSS is idle. */
export function captureRecoverSettleMs(settleMs, { floorMs = 2500 } = {}) {
  const requested = Number(settleMs);
  if (!Number.isFinite(requested) || requested <= 0) return floorMs;
  return Math.max(requested, floorMs);
}

export function mergeAttentionIntoSearch(search = '', attention = {}) {
  const params = new URLSearchParams(String(search || '').replace(/^\?/, ''));
  captureSearchParams({}, attention).forEach((value, key) => {
    params.set(key, value);
  });
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

export function captureSearchNeedsAttention(search = '', attention = {}) {
  const params = new URLSearchParams(String(search || '').replace(/^\?/, ''));
  if (attention.probe && params.get('probe') !== String(attention.probe)) return true;
  if (attention.section && params.get('pin') !== String(attention.section)) return true;
  return false;
}

export function specimenNavigationKey(job) {
  const lens = job?.lens ? `${job.lens.id}:${job.lens.value}` : 'plain';
  const env = conditionClusterKey(job?.conditions, job?.attention);
  const pin = job?.attention?.section || job?.attention?.probe || '';
  return `${job?.specimenRoute || '/'}|${job?.viewportId || ''}|${env}|${pin}|${lens}`;
}

/** Folder a person arrows through in the file tree. JSON and errors stay out. */
export function browseCluster(job) {
  if (job?.track === 'social' || job?.canvas === 'card' || job?.flow === 'template') return 'social';
  const viewport = job?.viewportId || 'desktop';
  const env = conditionClusterKey(job?.conditions, job?.attention);
  return env ? `${viewport}--${env}` : viewport;
}

function browseRank(job) {
  const recipe = VIEWPORT_STILL_RECIPES.findIndex((recipe) => recipe.id === job?.id);
  if (recipe >= 0) return recipe;
  if (job?.still) return 50;
  if (job?.flow === 'page') return 80;
  const seat = SEAT_PRIORITY.indexOf(job?.seat);
  if (seat >= 0) return 100 + seat;
  return 200;
}

export function compareBrowseOrder(a, b) {
  const rank = browseRank(a) - browseRank(b);
  if (rank) return rank;
  return String(a?.id || '').localeCompare(String(b?.id || ''));
}

export function jobFile(job, format = 'jpeg') {
  const ext = extFor(format);
  const stem = browseStem(job);
  if (job?.track === 'social' || job?.canvas === 'card' || job?.flow === 'template') {
    return `captures/social/${stem}--${job.aspect || 'fit'}.${ext}`;
  }
  const cluster = browseCluster(job);
  if (job?.walk) {
    const slug = routeFileId(job.specimenRoute);
    return `captures/${cluster}/${slug}--00000.${ext}`;
  }
  const seq = String(job?.browseIndex || 1).padStart(2, '0');
  return `captures/${cluster}/${seq}-${stem}.${ext}`;
}

export function errorFile(kind, job, format = 'jpeg') {
  const ext = extFor(format);
  const cluster = job?.viewportId || browseCluster(job) || 'qa';
  return `captures/errors/${cluster}--${kind}--${browseStem(job)}.${ext}`;
}

/** Number stills inside each viewport folder so arrow-key preview follows review order. */
export function assignBrowsePaths(jobs, format = 'jpeg') {
  const clusters = new Map();
  for (const job of jobs || []) {
    const cluster = browseCluster(job);
    if (!clusters.has(cluster)) clusters.set(cluster, []);
    clusters.get(cluster).push(job);
  }
  for (const group of clusters.values()) {
    group.sort(compareBrowseOrder);
    group.forEach((job, index) => {
      job.browseIndex = index + 1;
      job.file = jobFile(job, format);
    });
  }
  return jobs || [];
}

function sourceFilesForComponent(fixture) {
  return [fixture.snippet, fixture.cssOwner].filter(Boolean);
}

function sourceFilesForEcology(fixture) {
  const routeFile = `${routePath(fixture.specimenRoute).replace(/^\//, '')}index.html`.replace(/^index.html$/, 'index.html');
  return [routeFile, fixture.cssOwner, 'public/css/systems/region-seats.css', 'public/css/shell/layout.css'].filter(Boolean);
}

export function fingerprintJob(job, hashes = {}) {
  return sha8([
    job.kind,
    job.id,
    job.track,
    job.flow,
    job.viewportId,
    job.aspect || '',
    job.lens ? `${job.lens.id}:${job.lens.value}` : '',
    job.selector || '',
    hashes.snippet || '',
    hashes.css || '',
  ].join('|'));
}

export function jobTouchesChanged(job, changedFiles) {
  if (!changedFiles?.length) return true;
  return job.sourceFiles.some((file) => changedFiles.some((changed) => (
    changed === file
    || changed.endsWith(`/${file}`)
    || file.endsWith(changed)
  )));
}

export function shouldSkipJob(job, { priorFingerprints, existingFiles } = {}) {
  if (!job.fingerprint || !job.file) return false;
  const known = priorFingerprints instanceof Set
    ? priorFingerprints.has(job.fingerprint)
    : Boolean(priorFingerprints?.[job.fingerprint]);
  const exists = existingFiles instanceof Set
    ? existingFiles.has(job.file)
    : Boolean(existingFiles?.[job.file]);
  return known && exists;
}

export function groupJobsByNavigation(jobs) {
  const groups = [];
  const index = new Map();
  for (const job of jobs) {
    if (job.flow === 'template' || job.canvas === 'card') {
      groups.push({
        key: `card|${job.id}|${job.viewportId}|${job.aspect || 'qa'}`,
        route: null,
        viewportId: job.viewportId,
        canvas: 'card',
        jobs: [job],
      });
      continue;
    }
    // Full-page stills do not share a tab. Home + theme packs killed the
    // shared target and the old `gone` path skipped the rest of the group.
    if (job.flow === 'page') {
      groups.push({
        key: `page|${job.id}|${specimenNavigationKey(job)}`,
        route: job.specimenRoute,
        viewportId: job.viewportId,
        canvas: 'specimen',
        jobs: [job],
      });
      continue;
    }
    const key = specimenNavigationKey(job);
    if (!index.has(key)) {
      const group = { key, route: job.specimenRoute, viewportId: job.viewportId, canvas: 'specimen', jobs: [] };
      index.set(key, group);
      groups.push(group);
    }
    index.get(key).jobs.push(job);
  }
  return groups;
}

function pushPageJob(jobs, seen, fixture, viewport, format) {
  const key = navigationKey(fixture.specimenRoute, viewport.id);
  if (seen.has(key)) return;
  seen.add(key);
  const reason = deviceReasonFor(viewport.id);
  const job = {
    kind: 'component',
    id: `page-${routeFileId(fixture.specimenRoute)}`,
    fixtureId: fixture.id,
    label: `${fixture.specimenRoute} page`,
    track: 'qa',
    flow: 'page',
    viewportId: viewport.id,
    specimenRoute: fixture.specimenRoute,
    selector: null,
    regionSelector: null,
    seat: null,
    aspect: null,
    canvas: 'specimen',
    snippet: fixture.snippet,
    cssOwner: fixture.cssOwner,
    sourceFiles: sourceFilesForComponent(fixture),
    captureValue: 'Full specimen route — chrome and packing context.',
    wonder: reason?.wonder || 'Does the component still belong on a page?',
    sizeReason: 'device-reason',
    sizeToken: sizeTokenFor(fixture),
    media: reason?.media || null,
    publish: ['design-review', 'agent-brief', 'page-pipeline'],
    chapter: 'page',
    liminality: fixture.liminality || null,
  };
  job.file = jobFile(job, format);
  jobs.push(job);
}

export function buildComponentJobs(fixtures, {
  flows = DEFAULT_QA_FLOWS,
  viewports = [],
  format = 'jpeg',
} = {}) {
  const jobs = [];
  const pageSeen = new Set();
  for (const fixture of fixtures) {
    const fixtureFlows = Array.isArray(fixture.captureFlows) && fixture.captureFlows.length
      ? fixture.captureFlows
      : FLOWS;
    const activeFlows = flows.filter((flow) => fixtureFlows.includes(flow));
    if (!activeFlows.length) continue;

    for (const viewport of viewports) {
      if (!viewportMatchesScenario(viewport.id, fixture.layoutScenarios)) continue;
      if (activeFlows.includes('page')) {
        pushPageJob(jobs, pageSeen, fixture, viewport, format);
      }
      for (const flow of activeFlows) {
        if (flow === 'page') continue;
        const selector = flow === 'region' ? (fixture.regionSelector || fixture.selector) : fixture.selector;
        if (flow === 'region' && !fixture.regionSelector) continue;
        const job = {
          kind: 'component',
          id: fixture.id,
          fixtureId: fixture.id,
          label: fixture.label,
          track: 'qa',
          flow,
          viewportId: viewport.id,
          specimenRoute: flow === 'template' ? null : fixture.specimenRoute,
          selector,
          regionSelector: fixture.regionSelector || null,
          seat: null,
          aspect: null,
          canvas: flow === 'template' ? 'card' : 'specimen',
          snippet: fixture.snippet,
          cssOwner: fixture.cssOwner,
          sourceFiles: sourceFilesForComponent(fixture),
          captureValue: fixture.captureValue || '',
          wonder: fixture.wonder || fixture.captureValue || '',
          sizeReason: flow === 'template' ? 'pretext-fit' : 'device-reason',
          sizeToken: sizeTokenFor(fixture),
          media: deviceReasonFor(viewport.id)?.media || null,
          publish: fixture.publishTargets || ['design-review', 'agent-brief'],
          chapter: fixture.chapter || null,
          liminality: fixture.liminality || null,
        };
        job.file = jobFile(job, format);
        jobs.push(job);
      }
    }
  }
  return jobs;
}

export function buildEcologyJobs(fixtures, {
  viewports = [],
  seats = null,
  format = 'jpeg',
  flows = ['region'],
} = {}) {
  const seatFilter = seats?.length ? new Set(seats) : null;
  const wantRegion = !flows?.length || flows.includes('region');
  const wantPage = Boolean(flows?.includes('page'));
  const jobs = [];
  const pageSeen = new Set();
  for (const fixture of fixtures) {
    if (seatFilter && !seatFilter.has(fixture.seat)) continue;
    for (const viewport of viewports) {
      if (!viewportMatchesScenario(viewport.id, fixture.layoutScenarios)) continue;
      const reason = deviceReasonFor(viewport.id);
      if (wantPage) {
        pushPageJob(jobs, pageSeen, fixture, viewport, format);
      }
      if (!wantRegion) continue;
      const job = {
        kind: 'ecology',
        id: fixture.id,
        fixtureId: fixture.id,
        label: fixture.label,
        track: 'qa',
        flow: 'region',
        viewportId: viewport.id,
        specimenRoute: fixture.specimenRoute,
        selector: fixture.selector,
        regionSelector: fixture.selector,
        seat: fixture.seat,
        aspect: null,
        canvas: 'specimen',
        snippet: null,
        cssOwner: fixture.cssOwner,
        sourceFiles: sourceFilesForEcology(fixture),
        captureValue: fixture.captureValue || '',
        wonder: fixture.wonder || reason?.wonder || fixture.captureValue || '',
        sizeReason: 'device-reason',
        sizeToken: sizeTokenFor(fixture),
        media: reason?.media || null,
        publish: ['layout-qa', 'design-review', 'agent-brief'],
        chapter: fixture.chapter || (fixture.seat === 'cluster' ? 'personality' : 'region'),
        liminality: fixture.liminality || null,
      };
      job.file = jobFile(job, format);
      jobs.push(job);
    }
  }
  return jobs;
}

function stillJobFromRecipe(recipe, viewport, format) {
  const reason = deviceReasonFor(viewport.id);
  return {
    kind: 'ecology',
    id: recipe.id,
    fixtureId: recipe.fixtureId || recipe.id,
    label: recipe.label,
    track: 'qa',
    flow: 'page',
    still: true,
    viewportId: viewport.id,
    specimenRoute: recipe.specimenRoute,
    selector: recipe.selector,
    regionSelector: recipe.selector,
    seat: recipe.seat || null,
    aspect: null,
    canvas: 'specimen',
    snippet: null,
    cssOwner: recipe.cssOwner || null,
    sourceFiles: [...(recipe.sourceFiles || [])],
    captureValue: recipe.captureValue || '',
    wonder: recipe.wonder || reason?.wonder || recipe.captureValue || '',
    sizeReason: 'device-reason',
    sizeToken: 'measure-reading',
    media: reason?.media || null,
    prepare: recipe.prepare || null,
    conditions: recipe.conditions || null,
    attention: recipe.attention || null,
    assertAttention: recipe.assertAttention || null,
    clipSpace: recipe.clipSpace || null,
    publish: ['layout-qa', 'design-review', 'agent-brief'],
    chapter: recipe.conditions || recipe.attention || recipe.assertAttention ? 'climate' : 'page',
  };
}

export const RECIPE_PAIR_KINDS = Object.freeze(['press', 'hover', 'keys']);

function pairSelectors(pair, field) {
  if (!pair) return [];
  if (Array.isArray(pair)) return [...pair];
  if (typeof pair === 'string') return [pair];
  if (Array.isArray(pair[field])) return [...pair[field]];
  if (typeof pair[field] === 'string') return [pair[field]];
  if (typeof pair.selector === 'string') return [pair.selector];
  return [];
}

function stillJobFromPair(recipe, viewport, format, kind) {
  const pair = recipe[kind];
  const job = stillJobFromRecipe(recipe, viewport, format);
  const prepare = { ...(recipe.prepare || {}) };
  if (kind === 'press') {
    prepare.click = Object.freeze([...(prepare.click || []), ...pairSelectors(pair, 'click')]);
  } else if (kind === 'hover') {
    const hover = pairSelectors(pair, 'hover');
    prepare.hover = Object.freeze(hover.length ? hover : pairSelectors(pair, 'selector'));
  } else if (kind === 'keys') {
    if (pair.focus) prepare.focus = pair.focus;
    if (pair.lands) prepare.lands = pair.lands;
    const keys = Array.isArray(pair.keys) ? pair.keys : (pair.keys ? [pair.keys] : []);
    prepare.keys = Object.freeze([...keys]);
  }
  return {
    ...job,
    id: `${recipe.id}-${kind}`,
    label: `${recipe.label} ${kind}`,
    prepare: Object.freeze(prepare),
    wonder: pair?.wonder || recipe.wonder,
    captureValue: pair?.captureValue || recipe.captureValue,
    chapter: 'climate',
  };
}

function catalogHasRecipeId(catalog, id) {
  return catalog.some((recipe) => recipe.id === id);
}

function recipePairKinds(recipe) {
  return RECIPE_PAIR_KINDS.filter((kind) => recipe[kind]);
}

function recipeIdHits(recipe, idFilter, catalog) {
  const pairs = recipePairKinds(recipe);
  if (!idFilter) {
    return { rest: true, pairs };
  }
  const wantRestId = idFilter.has(recipe.id);
  const wantedPairs = pairs.filter((kind) => wantRestId || idFilter.has(`${recipe.id}-${kind}`));
  if (wantRestId || wantedPairs.length) {
    return { rest: wantRestId, pairs: wantedPairs };
  }
  if (
    recipe.fixtureId
    && idFilter.has(recipe.fixtureId)
    && !catalogHasRecipeId(catalog, recipe.fixtureId)
  ) {
    return { rest: true, pairs };
  }
  return { rest: false, pairs: [] };
}

export function buildViewportStillJobs(recipes = VIEWPORT_STILL_RECIPES, {
  viewports = [],
  format = 'jpeg',
  ids = null,
  seats = null,
  includeChecks = false,
  checkRecipes = VIEWPORT_STILL_CHECKS,
} = {}) {
  const idFilter = ids instanceof Set ? ids : (ids?.length ? new Set(ids) : null);
  const catalog = includeChecks ? [...recipes, ...checkRecipes] : [...recipes];
  // Wander stills answer to a named id, never to a bare pack.
  if (idFilter) catalog.push(...VIEWPORT_STILL_WANDERS.filter((recipe) => idFilter.has(recipe.id)));
  const jobs = [];
  for (const recipe of catalog) {
    const hits = recipeIdHits(recipe, idFilter, catalog);
    if (!hits.rest && !hits.pairs.length) continue;
    if (seats?.length && recipe.seat && !seats.includes(recipe.seat)) continue;
    for (const viewport of viewports) {
      if (!viewportMatchesScenario(viewport.id, recipe.layoutScenarios)) continue;
      if (hits.rest) jobs.push(stillJobFromRecipe(recipe, viewport, format));
      for (const kind of hits.pairs) {
        jobs.push(stillJobFromPair(recipe, viewport, format, kind));
      }
    }
  }
  return assignBrowsePaths(jobs, format);
}

export function buildWalkJobs({
  routes = ['/'],
  viewports = [],
  format = 'jpeg',
  maxSlices = 8,
  conditions = null,
} = {}) {
  const jobs = [];
  for (const route of routes) {
    for (const viewport of viewports) {
      jobs.push({
        kind: 'ecology',
        id: `walk-${routeFileId(route)}`,
        fixtureId: routeFileId(route),
        label: `Walk ${route}`,
        track: 'qa',
        flow: 'page',
        still: true,
        walk: true,
        maxSlices,
        viewportId: viewport.id,
        specimenRoute: route,
        selector: null,
        regionSelector: null,
        seat: null,
        aspect: null,
        canvas: 'specimen',
        snippet: null,
        cssOwner: null,
        sourceFiles: [],
        captureValue: 'Viewport-tall slices from the top of the route to the bottom.',
        wonder: 'A walk should reach the last screen, not stop after the opening.',
        sizeReason: 'device-reason',
        sizeToken: 'measure-reading',
        media: deviceReasonFor(viewport.id)?.media || null,
        prepare: null,
        conditions,
        attention: null,
        publish: ['layout-qa', 'design-review', 'agent-brief'],
      });
    }
  }
  return assignBrowsePaths(jobs, format);
}

export function buildSocialJobs(fixtures, {
  aspects = DEFAULT_SOCIAL_ASPECTS,
  format = 'jpeg',
  ecology = false,
} = {}) {
  const jobs = [];
  for (const fixture of fixtures) {
    const declared = Array.isArray(fixture.socialAspects) && fixture.socialAspects.length
      ? fixture.socialAspects
      : ['fit'];
    const active = aspects.filter((id) => declared.includes(id) && SOCIAL_ASPECTS[id]);
    for (const aspectId of active) {
      const spec = SOCIAL_ASPECTS[aspectId];
      const isEcology = ecology || fixture.kind === 'ecology' || Boolean(fixture.seat);
      const job = {
        kind: isEcology ? 'ecology' : 'component',
        id: fixture.id,
        fixtureId: fixture.id,
        label: fixture.label,
        track: 'social',
        flow: isEcology ? 'region' : 'template',
        viewportId: isEcology ? 'desktop' : (spec.id === 'fit' ? 'desktop' : spec.id),
        specimenRoute: isEcology ? fixture.specimenRoute : null,
        selector: isEcology ? fixture.selector : (fixture.selector || null),
        regionSelector: fixture.regionSelector || fixture.selector || null,
        seat: fixture.seat || null,
        aspect: spec.id,
        canvas: isEcology ? 'specimen' : 'card',
        snippet: fixture.snippet || null,
        cssOwner: fixture.cssOwner,
        sourceFiles: isEcology ? sourceFilesForEcology(fixture) : sourceFilesForComponent(fixture),
        captureValue: fixture.captureValue || '',
        wonder: fixture.wonder || spec.wonder,
        synergy: fixture.synergy || null,
        sizeReason: spec.id === 'fit' ? 'pretext-fit' : 'social-crop',
        sizeToken: sizeTokenFor(fixture),
        media: null,
        publish: ['social-still', 'marketing-teaser', 'design-review', 'agent-brief', 'external-art'],
      };
      job.file = jobFile(job, format);
      jobs.push(job);
    }
  }
  return jobs;
}

export function socialViewport(aspectId) {
  const spec = SOCIAL_ASPECTS[aspectId];
  if (!spec || spec.id === 'fit') {
    return { id: 'desktop', width: 1440, height: 900, deviceScaleFactor: 1, mobile: false, hasTouch: false };
  }
  return {
    id: spec.id,
    width: spec.width,
    height: spec.height,
    deviceScaleFactor: 1,
    mobile: spec.id === 'story',
    hasTouch: spec.id === 'story',
  };
}

export function templateDocumentHtml(base, snippetHtml, { aspect = 'fit', sizeToken = 'measure-card', lens = null } = {}) {
  const spec = SOCIAL_ASPECTS[aspect] || SOCIAL_ASPECTS.fit;
  const token = SIZE_TOKENS.includes(sizeToken) ? sizeToken : 'measure-card';
  const measureWidth = `min(100%, var(--${token}, 42ch))`;
  const lensAttr = lens?.attr && lens?.value ? `${lens.attr}="${lens.value}"` : '';
  const hostStyle = spec.id === 'fit'
    ? `width:${measureWidth};container-type:inline-size;`
    : `aspect-ratio:${spec.ratioLabel.replace('/', ' / ')};width:${measureWidth};max-height:100%;overflow:hidden;display:grid;place-items:center;`;
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1"/>
  <base href="${base}/"/>
  <title>Spw component card</title>
  <link rel="stylesheet" href="${base}/public/css/compose.css"/>
  <style>
    html, body { margin: 0; padding: 0; }
    body { min-height: 100vh; display: grid; place-items: center; padding: 1.5rem; box-sizing: border-box; background: #f4efe6; }
    .spw-template-capture-host { ${hostStyle} }
  </style>
</head>
<body
  data-spw-surface="software"
  data-spw-capture-flow="template"
  data-spw-capture-aspect="${spec.id}"
  data-spw-size-reason="${spec.id === 'fit' ? 'pretext-fit' : 'social-crop'}"
  data-spw-size-token="${token}"
  ${lensAttr}
  data-spw-theme-pack="glass-console">
  <div class="spw-template-capture-host" data-spw-capture-host="template" data-spw-aspect="${spec.id}" data-spw-size-token="${token}">
    ${snippetHtml}
  </div>
</body>
</html>`;
}

export function summarizePlan(jobs) {
  const groups = groupJobsByNavigation(jobs);
  const specimenNavs = groups.filter((group) => group.canvas === 'specimen').length;
  const cardNavs = groups.filter((group) => group.canvas === 'card').length;
  const byChapter = Object.fromEntries(REVIEW_CHAPTERS.map((id) => [id, jobs.filter((job) => reviewChapterFor(job) === id).length]));
  return {
    jobs: jobs.length,
    groups: groups.length,
    specimenNavs,
    cardNavs,
    byTrack: {
      qa: jobs.filter((job) => job.track === 'qa').length,
      social: jobs.filter((job) => job.track === 'social').length,
    },
    byKind: {
      component: jobs.filter((job) => job.kind === 'component').length,
      ecology: jobs.filter((job) => job.kind === 'ecology').length,
    },
    byFlow: Object.fromEntries(FLOWS.map((flow) => [flow, jobs.filter((job) => job.flow === flow).length])),
    byChapter,
  };
}

export function buildCapturePlan({
  componentFixtures = [],
  ecologyFixtures = [],
  flows = DEFAULT_QA_FLOWS,
  viewports = [],
  aspects = [],
  ids = null,
  seats = null,
  includeComponents = true,
  includeEcology = false,
  includeSocial = false,
  includeQa = true,
  includeStills = false,
  includeChecks = false,
  includeWalk = false,
  walkRoutes = ['/'],
  maxSlices = 8,
  stillRecipes = VIEWPORT_STILL_RECIPES,
  format = 'jpeg',
  changedFiles = null,
  lenses = [],
  maxJobs = 0,
  maxNavs = 0,
  themeViewport = null,
  wander = null,
} = {}) {
  const idFilter = ids?.length ? new Set(ids) : null;
  const components = includeComponents
    ? componentFixtures.filter((fixture) => !idFilter || idFilter.has(fixture.id))
    : [];
  const ecology = includeEcology
    ? ecologyFixtures.filter((fixture) => !idFilter || idFilter.has(fixture.id))
    : [];

  let jobs = [];
  if (includeQa) {
    if (components.length) jobs = jobs.concat(buildComponentJobs(components, { flows, viewports, format }));
    if (ecology.length) jobs = jobs.concat(buildEcologyJobs(ecology, { viewports, seats, format, flows }));
  }
  if (wander) {
    // A seeded batch stands in for the named stills: its own triples, no cross product.
    jobs = jobs.concat(buildWanderJobs(wander, { format }));
  } else if (includeStills) {
    jobs = jobs.concat(buildViewportStillJobs(stillRecipes, {
      viewports,
      format,
      ids: idFilter,
      seats,
      includeChecks,
    }));
  }
  if (includeWalk) {
    jobs = jobs.concat(buildWalkJobs({
      routes: walkRoutes,
      viewports,
      format,
      maxSlices,
    }));
  }
  if (includeSocial) {
    if (components.length) {
      jobs = jobs.concat(buildSocialJobs(components, { aspects, format, ecology: false }));
    }
    if (ecology.length) {
      jobs = jobs.concat(buildSocialJobs(ecology, { aspects, format, ecology: true }));
    }
  }
  if (lenses.length) jobs = applyVisibilityLenses(jobs, lenses);
  if (changedFiles?.length) jobs = jobs.filter((job) => jobTouchesChanged(job, changedFiles));
  jobs = prioritizeCaptureJobs(jobs, { maxJobs, maxNavs, themeViewport });
  assignBrowsePaths(jobs, format);
  const groups = groupJobsByNavigation(jobs);
  return { jobs, groups, summary: summarizePlan(jobs) };
}

export function assetKindFor(job) {
  if (job?.track === 'social' && job?.canvas === 'card') return ASSET_KINDS.print;
  if (job?.still || job?.flow === 'page') return ASSET_KINDS.page;
  if (job?.flow === 'region' || job?.kind === 'ecology') return ASSET_KINDS.situation;
  if (job?.flow === 'component') return ASSET_KINDS.clip;
  if (job?.flow === 'template') return ASSET_KINDS.print;
  return ASSET_KINDS.situation;
}

export function jobCost(job) {
  if (!job) return COST_BANDS.plan;
  if (job.canvas === 'card' || job.flow === 'template') return COST_BANDS.print;
  return COST_BANDS.set;
}

export function estimatePlanCost(jobs = []) {
  const groups = groupJobsByNavigation(jobs);
  const setNavs = groups.filter((group) => group.canvas === 'specimen').length;
  const prints = groups.filter((group) => group.canvas === 'card').length;
  const estMs = setNavs * COST_BANDS.set.ms + prints * COST_BANDS.print.ms;
  return {
    chrome: setNavs + prints > 0,
    setNavs,
    prints,
    estMs,
    learn: setNavs
      ? `${setNavs} situation-set navs (~${COST_BANDS.set.ms}ms each, clips share a nav) · ${prints} prints (~${COST_BANDS.print.ms}ms, no shell)`
      : prints
        ? `${prints} prints on the compose.css bed. No site shell.`
        : 'Plan only. No Chrome.',
  };
}

export function parseSpwCaptureTokens(tokens = [], knownIds = []) {
  const seats = [];
  const aspects = [];
  const viewports = [];
  const lenses = [];
  const ids = [];
  const expressions = [];
  let wantSet = false;
  let wantPrint = false;
  let wantSituation = false;
  let wantStills = false;
  let wantChecks = false;
  let wantWalk = false;
  let wantWander = false;
  for (const raw of tokens) {
    const token = String(raw || '').trim();
    if (!token || token.startsWith('-')) continue;
    if (token === 'set' || token === 'plate') wantSet = true;
    else if (token === 'print' || token === 'prints') wantPrint = true;
    else if (token === 'situation' || token === 'situations') wantSituation = true;
    else if (token === 'still' || token === 'stills' || token === 'page') wantStills = true;
    else if (token === 'check' || token === 'checks') wantChecks = true;
    else if (token === 'walk') wantWalk = true;
    else if (token === 'wander') {
      wantWander = true;
      wantStills = true;
    }
    else if (token === 'survey') {
      wantStills = true;
      wantChecks = true;
      wantWalk = true;
    }
    else if (token === 'explore' || token === 'iterate') {
      wantStills = true;
      wantChecks = true;
    }
    else if (token === 'stabilize') {
      wantStills = true;
      wantChecks = true;
    }
    else if (token === 'ambient') wantStills = true;
    else if (REGION_SEATS.includes(token)) seats.push(token);
    else if (SOCIAL_ASPECTS[token]) aspects.push(token);
    else if (DEVICE_REASONS[token] || VIEWPORT_ALIASES[token]) viewports.push(token);
    else if (VISIBILITY_LENSES[token]) lenses.push(token);
    else if (knownIds.includes(token)) ids.push(token);
    else if (/[\[{<]/.test(token)) expressions.push(token);
    else ids.push(token);
  }
  return {
    seats,
    aspects,
    viewports,
    lenses,
    ids,
    expressions,
    ecology: wantSituation || seats.length > 0,
    social: wantPrint || aspects.length > 0,
    set: wantSet,
    stills: wantStills,
    checks: wantChecks,
    walk: wantWalk,
    wander: wantWander,
  };
}

export function formatCapturePlanSpw(plan, { cost = null } = {}) {
  const jobs = plan?.jobs || [];
  const estimate = cost || estimatePlanCost(jobs);
  const lines = [
    '#>visual_capture',
    '#:plan #!situation #!print',
    `cost = \`${estimate.learn}\``,
    `priority = ${SEAT_PRIORITY.join(' > ')}`,
    `chapters = ${REVIEW_CHAPTERS.join(' > ')}`,
    `stack = \`${LAYOUT_STACK.join(' > ')}\``,
    'learn = `Walk chapters, not factorials. Theme checks stay pocket unless a profile widens them. Prints skip the shell.`',
    '',
  ];
  let currentChapter = '';
  for (const job of jobs) {
    const chapter = reviewChapterFor(job);
    if (chapter !== currentChapter) {
      currentChapter = chapter;
      lines.push(`^"${chapter}"`);
    }
    const kind = assetKindFor(job);
    const seat = job.seat || job.aspect || 'seat';
    const where = job.viewportId || job.aspect || '';
    const projection = where ? `<${where}>` : '';
    lines.push(`${job.id}[${seat}]{${kind.id}}${projection} = \`${jobCost(job).id} ~${jobCost(job).ms}ms\``);
  }
  return `${lines.join('\n')}\n`;
}
