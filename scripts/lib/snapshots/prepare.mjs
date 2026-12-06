/** Capture preparation (keys, pointer hover, page walk, and job execution) for component-snapshots. */

import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import {
  socialViewport,
  templateDocumentHtml,
  enhancementHint,
  marketingPrompt,
  intelligencePrompts,
  clipForBox,
  clipSpaceForJob,
  assessCaptureOccupancy,
  assessViewportSubject,
  assessStillAttention,
  assessStillOverflow,
  isStarvedClip,
  formatCaptureExpression,
  CAPTURE_MEASURE,
  evaluateTimeoutMsFor,
  screenshotTimeoutMsFor,
  attentionMissError,
  attentionStepKind,
  attentionStepRequest,
  captureScriptOff,
} from '../visual-capture-plan.mjs';
import { walkFileName } from '../capture-profiles.mjs';
import {
  applyViewport,
  screenshotBuffer,
  evaluateProbe,
  sleep,
  ROOT,
} from '../chrome-headless-harness.mjs';
import {
  visitorOverlayPinJob,
  pinVisitorOverlaysScript,
  readGermContextFor,
  measureSelector,
} from './measure.mjs';

async function renderCardDocument(session, base, snippetHtml, aspect, viewport, sizeToken, lens = null) {
  const html = templateDocumentHtml(base, snippetHtml, { aspect, sizeToken, lens });
  await applyViewport(session, viewport);
  let frameId = null;
  try {
    const navigation = await session.send('Page.navigate', { url: `${base}/design/components/` }, 8000);
    frameId = navigation?.frameId || null;
  } catch {
    // Continue with the current frame; setDocumentContent still provides the bed.
  }
  if (!frameId) {
    const { frameTree } = await session.send('Page.getFrameTree');
    frameId = frameTree?.frame?.id || null;
  }
  if (!frameId) throw new Error('No main frame id for card document');
  await session.send('Page.setDocumentContent', { frameId, html });
  await new Promise((r) => setTimeout(r, 500));
}

export function resolveJobViewport(job, qaViewports) {
  if (job.canvas === 'card') return socialViewport(job.aspect || 'fit');
  return qaViewports.find((viewport) => viewport.id === job.viewportId)
    || { id: job.viewportId, width: 1440, height: 900, deviceScaleFactor: 1, mobile: false, hasTouch: false };
}

async function readPageExtent(session) {
  return evaluateProbe(session, `(() => ({
    scrollY: Math.round(window.scrollY),
    innerHeight: window.innerHeight || 1,
    scrollHeight: Math.max(
      document.documentElement.scrollHeight || 0,
      document.body?.scrollHeight || 0,
    ),
  }))()`, CAPTURE_MEASURE.evaluateTimeoutMs);
}

async function scrollPageTo(session, y) {
  return evaluateProbe(session, `(async () => {
    window.scrollTo(0, ${Number(y) || 0});
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return Math.round(window.scrollY);
  })()`, CAPTURE_MEASURE.evaluateTimeoutMs);
}

export async function capturePageWalk(session, job, { viewport, format, quality }) {
  const ext = format === 'jpeg' ? 'jpg' : format;
  const cluster = String(job.file || '').replace(/^captures\//, '').split('/').slice(0, -1).join('/') || (job.viewportId || 'pocket');
  const maxSlices = Math.max(1, Number(job.maxSlices) || 8);
  const slices = [];
  const pinCaptureMode = `(() => {
    document.documentElement.setAttribute('data-spw-capture-mode', 'screenshot');
    document.body?.setAttribute('data-spw-capture-mode', 'screenshot');
  })()`;
  await evaluateProbe(session, pinCaptureMode);
  let extent = await readPageExtent(session);
  const lastY = Math.max(0, extent.scrollHeight - extent.innerHeight);
  let y = 0;
  for (let index = 0; index < maxSlices; index += 1) {
    await evaluateProbe(session, pinCaptureMode);
    await scrollPageTo(session, y);
    const buffer = await screenshotBuffer(session, { format, quality });
    const file = `captures/${cluster}/${walkFileName(job.specimenRoute, y, ext)}`;
    slices.push({
      buffer,
      file,
      y,
      scrollHeight: extent.scrollHeight,
      innerHeight: extent.innerHeight,
    });
    if (y >= lastY - 24) break;
    y = Math.min(lastY, y + extent.innerHeight);
    extent = await readPageExtent(session);
  }
  return slices;
}

export async function applyCapturePrepare(session, job) {
  const prepare = job?.prepare;
  const attention = job?.attention || {};
  const close = Array.isArray(prepare?.close) ? prepare.close : (prepare?.close ? [prepare.close] : []);
  const open = Array.isArray(prepare?.open) ? prepare.open : (prepare?.open ? [prepare.open] : []);
  const check = Array.isArray(prepare?.check) ? prepare.check : (prepare?.check ? [prepare.check] : []);
  const click = Array.isArray(prepare?.click) ? prepare.click : (prepare?.click ? [prepare.click] : []);
  const charge = Array.isArray(prepare?.charge) ? prepare.charge : (prepare?.charge ? [prepare.charge] : []);
  const hold = Array.isArray(prepare?.hold) ? prepare.hold : (prepare?.hold ? [prepare.hold] : []);
  const contextmenu = Array.isArray(prepare?.contextmenu) ? prepare.contextmenu : (prepare?.contextmenu ? [prepare.contextmenu] : []);
  const hover = Array.isArray(prepare?.hover) ? prepare.hover : (prepare?.hover ? [prepare.hover] : []);
  const keys = Array.isArray(prepare?.keys) ? prepare.keys : (prepare?.keys ? [prepare.keys] : []);
  const focus = prepare?.focus;
  const needsPrepare = close.length || open.length || check.length || click.length || charge.length || hold.length || contextmenu.length || hover.length || keys.length || attention.section || attention.probe || Boolean(focus);
  await evaluateProbe(session, `(async () => {
    const html = document.documentElement;
    if (html) html.setAttribute('data-spw-capture-mode', 'screenshot');
    document.body?.setAttribute('data-spw-capture-mode', 'screenshot');
    if (!${needsPrepare ? 'true' : 'false'}) return true;
    for (const sel of ${JSON.stringify(close)}) {
      document.querySelectorAll(sel).forEach((el) => { if ('open' in el) el.open = false; });
    }
    for (const sel of ${JSON.stringify(open)}) {
      document.querySelectorAll(sel).forEach((el) => { if ('open' in el) el.open = true; });
    }
    for (const sel of ${JSON.stringify(check)}) {
      document.querySelectorAll(sel).forEach((el) => {
        if (el instanceof HTMLInputElement) {
          el.checked = true;
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        }
      });
    }
    const clickSels = ${JSON.stringify(click)};
    const chargeSels = ${JSON.stringify(charge)};
    const holdSels = ${JSON.stringify(hold)};
    const menuSels = ${JSON.stringify(contextmenu)};
    const wantsSearch = clickSels.some((sel) => sel.includes('site-search'));
    const wantsCauldron = clickSels.some((sel) => sel.includes('memory-garden-cauldron'));
    const wantsNote = clickSels.some((sel) => sel.includes('living-term') || sel.includes('spw-living-term') || sel.includes('spw-concept'));
    const wantsLens = clickSels.some((sel) => sel.includes('data-set-mode') || sel.includes('mode-switch'));
    const wantsHint = chargeSels.length > 0;
    const wantsRegionMenu = menuSels.length > 0;
    const wantsTopic = holdSels.some((sel) => sel.includes('spw-topic') || sel.includes('data-spw-topic'));
    if (clickSels.length || chargeSels.length || holdSels.length || menuSels.length) {
      const readyDeadline = Date.now() + 4000;
      while (Date.now() < readyDeadline) {
        const searchReady = !wantsSearch || typeof window.spwSearch?.open === 'function';
        const cauldronReady = !wantsCauldron || Boolean(document.querySelector('#spw-cauldron-dialog'));
        const noteReady = !wantsNote || Boolean(document.querySelector('.spw-living-term[role="button"], [data-spw-living-term][role="button"]'));
        const lensReady = !wantsLens || Boolean(document.querySelector('.mode-switch [data-set-mode][data-spw-variant-bound="true"]'));
        if (searchReady && cauldronReady && noteReady && lensReady) break;
        await new Promise((r) => requestAnimationFrame(r));
      }
      if (wantsSearch && typeof window.spwSearch?.open !== 'function') {
        try {
          const mod = await import('/public/js/runtime/navigation/site-search.js');
          mod.initSiteSearch?.(null, document);
        } catch { /* catalog may still win */ }
      }
      if (wantsCauldron && !document.querySelector('#spw-cauldron-dialog')) {
        const mod = await import('/public/js/interface/composition.js');
        mod.initCauldron();
      }
      if (wantsNote && !document.querySelector('.spw-living-term[role="button"], [data-spw-living-term][role="button"]')) {
        try {
          const mod = await import('/public/js/interface/haptics.js');
          mod.initSpwHaptics?.();
        } catch { /* catalog may still win */ }
      }
      if (wantsHint) {
        try {
          const mod = await import('/public/js/interface/pronunciation.js');
          mod.initPronunciationHints?.();
        } catch { /* catalog may still win */ }
      }
      if (wantsRegionMenu) {
        try {
          const mod = await import('/public/js/runtime/regions/region-menu.js');
          mod.initSpwRegionMenu?.(null, document);
        } catch { /* catalog may still win */ }
      }
      if (wantsTopic) {
        try {
          const mod = await import('/public/js/interface/topic-discovery.js');
          mod.initTopicDiscovery?.();
        } catch { /* catalog may still win */ }
      }
      if (wantsLens && !document.querySelector('.mode-switch [data-set-mode][data-spw-variant-bound="true"]')) {
        try {
          const mod = await import('/public/js/runtime/regions/variant-selection.js');
          mod.initVariantSelection?.(document);
        } catch { /* catalog may still win */ }
      }
    }
    const activate = (el) => {
      if (!el) return;
      try { el.scrollIntoView({ block: 'center', inline: 'nearest' }); } catch { /* detached */ }
    };
    for (const sel of clickSels) {
      const el = document.querySelector(sel);
      if (!el) continue;
      activate(el);
      if (typeof el.click === 'function') el.click();
      else el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
      const mode = el.getAttribute?.('data-set-mode');
      if (mode) {
        const pressedDeadline = Date.now() + 1500;
        while (Date.now() < pressedDeadline) {
          if (el.getAttribute('aria-pressed') === 'true') break;
          await new Promise((r) => requestAnimationFrame(r));
        }
      }
    }
    const point = (el) => {
      const rect = el.getBoundingClientRect();
      return {
        clientX: rect.left + Math.min(8, Math.max(1, rect.width / 2)),
        clientY: rect.top + Math.min(8, Math.max(1, rect.height / 2)),
      };
    };
    for (const sel of menuSels) {
      const el = document.querySelector(sel);
      if (!el) continue;
      activate(el);
      try {
        const mod = await import('/public/js/runtime/regions/region-menu.js');
        mod.openRegionMenuForElement?.(el, { source: 'capture', graceMs: 8000 });
      } catch { /* fall through to pointer gestures */ }
      if (!document.querySelector('.spw-region-menu[data-spw-state="open"]')) {
        const { clientX, clientY } = point(el);
        el.dispatchEvent(new MouseEvent('click', {
          bubbles: true, cancelable: true, composed: true, view: window, altKey: true, clientX, clientY,
        }));
        if (!document.querySelector('.spw-region-menu[data-spw-state="open"]')) {
          el.dispatchEvent(new MouseEvent('contextmenu', {
            bubbles: true, cancelable: true, composed: true, view: window, button: 2, buttons: 2, clientX, clientY,
          }));
        }
        if (!document.querySelector('.spw-region-menu[data-spw-state="open"]')) {
          el.dispatchEvent(new PointerEvent('pointerdown', {
            bubbles: true, cancelable: true, composed: true, pointerId: 1, isPrimary: true, button: 0, clientX, clientY,
          }));
          await new Promise((r) => setTimeout(r, 640));
        }
      }
    }
    for (const sel of chargeSels) {
      const el = document.querySelector(sel);
      if (!el) continue;
      activate(el);
      try {
        const { bus } = await import('/public/js/kernel/bus.js');
        bus.emit?.('brace:charged', {
          element: el,
          operator: el.dataset.spwOperator || 'frame',
          targetKind: 'sigil',
        });
      } catch { /* bus optional */ }
    }
    for (const sel of holdSels) {
      const el = document.querySelector(sel);
      if (!el) continue;
      activate(el);
      const { clientX, clientY } = point(el);
      el.dispatchEvent(new PointerEvent('pointerdown', {
        bubbles: true, cancelable: true, composed: true, pointerId: 1, isPrimary: true, button: 0, clientX, clientY,
      }));
      await new Promise((r) => setTimeout(r, 640));
    }
    if (clickSels.length || chargeSels.length || holdSels.length || menuSels.length) {
      const deadline = Date.now() + 2500;
      while (Date.now() < deadline) {
        if (document.querySelector('[data-spw-menu="open"]')
          || document.querySelector('.spw-concept-popover.is-visible, .spw-topic-popover.is-visible, .spw-semantic-popover.is-visible')
          || document.querySelector('.spw-region-menu[data-spw-state="open"]')
          || document.querySelector('.spw-pronunciation-hint.is-visible')
          || document.querySelector('[data-spw-site-search="open"]')) break;
        await new Promise((r) => requestAnimationFrame(r));
      }
      const overlayMiss = [];
      if (menuSels.length && !document.querySelector('.spw-region-menu[data-spw-state="open"]')) overlayMiss.push('region-menu');
      if (holdSels.length && !document.querySelector('.spw-topic-popover.is-visible')) overlayMiss.push('topic-popover');
      if (chargeSels.length && !document.querySelector('.spw-pronunciation-hint.is-visible')) overlayMiss.push('pronunciation-hint');
      if (overlayMiss.length) throw new Error('overlay-miss: ' + overlayMiss.join(','));
      ${pinVisitorOverlaysScript({ assert: false }).replace(/^/gm, '      ').trimStart()}
    }
    const focusWant = ${JSON.stringify(focus === true ? '' : String(focus || ''))};
    const focusHostSel = ${JSON.stringify(job.selector || '')};
    if (${JSON.stringify(Boolean(focus))}) {
      const host = focusHostSel ? document.querySelector(focusHostSel) : null;
      let target = focusWant && host ? host.querySelector(focusWant) : host;
      if (!target && focusWant) target = document.querySelector(focusWant);
      if (target) {
        if (target.tabIndex < 0) target.tabIndex = 0;
        try { target.focus({ preventScroll: true }); } catch { target.focus(); }
      }
    }
    const pins = {
      section: ${JSON.stringify(attention.section || '')},
      probe: ${JSON.stringify(attention.probe || '')},
    };
    if (pins.section || pins.probe) {
      const params = new URLSearchParams(location.search.replace(/^\\?/, ''));
      if (pins.section) params.set('pin', pins.section);
      if (pins.probe) params.set('probe', pins.probe);
      const next = '?' + params.toString();
      if (next !== location.search) {
        history.replaceState(null, '', location.pathname + next + location.hash);
      }
    }
    try {
      const mod = await import('/public/js/runtime/attention/capture-pins.js');
      mod.applyAttentionCapturePins(document, pins);
    } catch {
      if (pins.section) {
        const node = document.getElementById(pins.section);
        if (node) {
          node.setAttribute('data-spw-region-mark', 'capture');
          html.setAttribute('data-spw-page-section-current', pins.section);
        }
      }
      if (pins.probe) html.setAttribute('data-spw-resonance-probe', pins.probe);
    }
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    if (pins.probe) {
      const deadline = Date.now() + 2500;
      while (Date.now() < deadline) {
        if (html.getAttribute('data-spw-flourish') === 'ready'
          && html.getAttribute('data-spw-resonance-probe') === pins.probe) break;
        await new Promise((r) => requestAnimationFrame(r));
      }
    }
    if (${JSON.stringify(Boolean((job.assertAttention === 'spend' || job.prepare?.focus) && keys.length === 0))}) {
      const deadline = Date.now() + 1800;
      while (Date.now() < deadline) {
        const groove = html.getAttribute('data-spw-reading-groove');
        if (groove === 'on' || groove === 'off') break;
        await new Promise((r) => requestAnimationFrame(r));
      }
    }
    return true;
  })()`, evaluateTimeoutMsFor(job));
  if (keys.length) await applyKeyPrepare(session, keys, job);
  const hoverMissed = hover.length ? await applyPointerHover(session, hover, job) : [];
  return readPrepareStep(session, job, {
    hoverMissed: hoverMissed.length > 0,
    waitGroove: keys.length > 0 && Boolean(job.assertAttention === 'spend' || job.prepare?.focus),
  });
}

function attentionStepExpression(request, { hoverMissed = false, waitGroove = false } = {}) {
  const body = { ...request, hoverMissed };
  return `(async () => {
    const html = document.documentElement;
    if (${waitGroove ? 'true' : 'false'}) {
      const deadline = Date.now() + 1800;
      while (Date.now() < deadline) {
        const groove = html?.getAttribute('data-spw-reading-groove');
        if (groove === 'on' || groove === 'off') break;
        await new Promise((r) => requestAnimationFrame(r));
      }
    }
    try {
      const mod = await import('/public/js/runtime/attention/capture-pins.js');
      return mod.readAttentionStep(document, ${JSON.stringify(body)});
    } catch {
      return null;
    }
  })()`;
}

async function readPrepareStep(session, job, { hoverMissed = false, waitGroove = false } = {}) {
  const request = attentionStepRequest(job);
  if (attentionStepKind(request) === 'rest') {
    return { step: 'rest', landed: true, section: '', probe: '', focusWithin: false, groove: '' };
  }
  const report = await evaluateProbe(
    session,
    attentionStepExpression(request, { hoverMissed, waitGroove }),
    evaluateTimeoutMsFor(job),
  );
  return report && typeof report === 'object' ? report : null;
}

const KEY_CODES = Object.freeze({
  Tab: { key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 },
  Enter: { key: 'Enter', code: 'Enter', text: '\r', unmodifiedText: '\r', windowsVirtualKeyCode: 13 },
  Escape: { key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 },
  ArrowRight: { key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 },
  ArrowLeft: { key: 'ArrowLeft', code: 'ArrowLeft', windowsVirtualKeyCode: 37 },
  ArrowUp: { key: 'ArrowUp', code: 'ArrowUp', windowsVirtualKeyCode: 38 },
  ArrowDown: { key: 'ArrowDown', code: 'ArrowDown', windowsVirtualKeyCode: 40 },
  ' ': { key: ' ', code: 'Space', text: ' ', unmodifiedText: ' ', windowsVirtualKeyCode: 32 },
});

async function applyKeyPrepare(session, keys, job) {
  for (const name of keys) {
    const spec = KEY_CODES[name] || { key: String(name), code: String(name) };
    await session.send('Input.dispatchKeyEvent', { type: 'keyDown', ...spec });
    await session.send('Input.dispatchKeyEvent', { type: 'keyUp', key: spec.key, code: spec.code, windowsVirtualKeyCode: spec.windowsVirtualKeyCode });
  }
  await evaluateProbe(session, `(async () => {
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return true;
  })()`, evaluateTimeoutMsFor(job));
}

async function applyPointerHover(session, selectors, job) {
  const missed = [];
  await session.send('Emulation.setEmulatedMedia', {
    features: [
      { name: 'hover', value: 'hover' },
      { name: 'any-hover', value: 'hover' },
      { name: 'pointer', value: 'fine' },
      { name: 'any-pointer', value: 'fine' },
    ],
  }).catch(() => {});
  for (const sel of selectors) {
    const point = await evaluateProbe(session, `(() => {
      const el = document.querySelector(${JSON.stringify(sel)});
      if (!el) return { found: false };
      try { el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch { /* detached */ }
      const r = el.getBoundingClientRect();
      return {
        found: true,
        x: r.left + r.width / 2,
        y: r.top + r.height / 2,
      };
    })()`, evaluateTimeoutMsFor(job));
    if (!point?.found) {
      missed.push(sel);
      continue;
    }
    await session.send('Input.dispatchMouseEvent', {
      type: 'mouseMoved',
      x: point.x,
      y: point.y,
      button: 'none',
      pointerType: 'mouse',
    });
  }
  await sleep(180);
  return missed;
}

export function isTargetGoneError(error) {
  const message = String(error?.message || error || '');
  return /navigated or closed|session closed|websocket|timeout: Runtime\.evaluate/i.test(message);
}

/**
 * Reset scroll to top and wait two paint frames before a document-space
 * captureBeyondViewport clip on a reused scrolled target (gr_003 / gr_007).
 * Document-space clip coordinates remain valid regardless of scrollY.
 */
async function settleBeyondViewportCompositor(session, job) {
  await evaluateProbe(session, `(async () => {
    if (window.scrollX !== 0 || window.scrollY !== 0) {
      window.scrollTo({ left: 0, top: 0, behavior: 'instant' });
    }
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return { x: window.scrollX, y: window.scrollY };
  })()`, evaluateTimeoutMsFor(job)).catch(() => {});
}

export async function captureJob(session, job, {
  base,
  viewport,
  format,
  quality,
  snippetCache,
}) {
  const started = performance.now();
  let box = null;
  let prepareReport = null;
  if (job.canvas === 'card') {
    const snippet = job.snippet
      ? snippetCache.get(job.snippet) ?? await readFile(path.join(ROOT, job.snippet), 'utf8')
      : '';
    snippetCache.set(job.snippet, snippet);
    await renderCardDocument(session, base, snippet, job.aspect || 'fit', viewport, job.sizeToken, job.lens);
    box = await measureSelector(session, job.selector, evaluateTimeoutMsFor(job))
      || await measureSelector(session, '[data-spw-capture-host="template"]', evaluateTimeoutMsFor(job));
  } else {
    // Scripts off: no gestures, pins, or attention reads; measure the HTML as served.
    const scriptOff = captureScriptOff(job.conditions || {});
    prepareReport = scriptOff ? null : await applyCapturePrepare(session, job);
    const pinOverlay = Boolean(!scriptOff && job.still && visitorOverlayPinJob(job));
    if (job.selector) {
      box = await measureSelector(session, job.selector, evaluateTimeoutMsFor(job), {
        skipScroll: pinOverlay,
      });
      if (!box || box.width < 2 || box.height < 2) {
        throw new Error(`selector-miss: ${job.selector} not found or empty`);
      }
      const occupancy = assessCaptureOccupancy(job, box);
      if (isStarvedClip(job, box, occupancy)) {
        throw new Error(`selector-miss: ${job.selector} starved clip ${Math.round(box.width)}×${Math.round(box.height)}`);
      }
    }
    if (pinOverlay) {
      await evaluateProbe(session, pinVisitorOverlaysScript({ assert: true }), evaluateTimeoutMsFor(job));
    }
  }

  const padding = job.flow === 'region' ? 20 : job.canvas === 'card' ? 16 : 12;
  let clip = null;
  let buffer;
  const authoredClip = job.clipSpace === 'viewport' || job.clipSpace === 'document';
  const deviceFrame = (!authoredClip && (job.still || job.flow === 'page')) || !box;
  const shotTimeoutMs = screenshotTimeoutMsFor(job);
  if (deviceFrame) {
    buffer = await screenshotBuffer(session, { format, quality, timeoutMs: shotTimeoutMs });
  } else {
    const space = clipSpaceForJob(job) || 'document';
    clip = clipForBox(box, viewport, padding, job.aspect || 'fit', { space });
    if (clip?.captureBeyondViewport && job.canvas !== 'card') {
      await settleBeyondViewportCompositor(session, job);
    }
    buffer = await screenshotBuffer(session, { format, quality, clip, timeoutMs: shotTimeoutMs });
  }
  const sha256 = createHash('sha256').update(buffer).digest('hex');
  // After the shutter, so the read can never touch what the still shows.
  const germContext = job.canvas === 'card' || !box
    ? null
    : await readGermContextFor(session, job.selector, job.germSubjects);
  const snapshot = { ...(box?.pretext || {}), ...(box || {}) };
  if (prepareReport?.step) {
    snapshot.attention = {
      ...(snapshot.attention || {}),
      step: prepareReport.step,
      landed: prepareReport.landed === true,
    };
    if (prepareReport.focusWithin === true) snapshot.attention.focusWithin = true;
  }
  const captureOccupancy = assessCaptureOccupancy(job, snapshot);
  const subjectFit = assessViewportSubject(job, snapshot, viewport);
  const stillAttention = assessStillAttention(job, snapshot);
  if (prepareReport?.step && stillAttention.step == null) {
    stillAttention.step = prepareReport.step;
    stillAttention.landed = prepareReport.landed === true;
  }
  const stillOverflow = assessStillOverflow(job, snapshot);
  if (!stillOverflow.ok) {
    throw new Error(`overflow-x: ${stillOverflow.reason}${snapshot.clipCulprit ? ' (' + snapshot.clipCulprit + ')' : ''} ${job.selector || ''}`.trim());
  }
  if (!stillAttention.ok) {
    throw attentionMissError(job, {
      ...stillAttention,
      probe: snapshot.attention?.resonanceProbe || '',
      focusWithin: snapshot.attention?.focusWithin === true,
    });
  }
  return {
    buffer,
    clip,
    box,
    sha256,
    ms: Math.round(performance.now() - started),
    ratioLabel: clip?.ratioLabel || (box ? `${Math.round((box.width / box.height) * 100) / 100}` : null),
    semantics: box?.semantics || null,
    componentExpression: box?.componentExpression || null,
    componentExpressionSource: box?.componentExpressionSource || null,
    germContext: germContext ? { ...germContext, boxSettle: box?.boxSettle || null } : null,
    composition: box?.composition || null,
    pretext: box?.pretext || null,
    measurementError: box?.measurementError || null,
    captureOccupancy,
    stillAttention,
    subjectFit,
    captureExpression: formatCaptureExpression(job, {
      ...snapshot,
      occupancy: captureOccupancy.occupancy,
      semantics: box?.semantics || null,
    }),
    hint: enhancementHint(job, snapshot) || subjectFit.hint,
    prompt: marketingPrompt(job, snapshot),
    prompts: intelligencePrompts(job, snapshot),
    textPreview: box?.text || null,
  };
}
