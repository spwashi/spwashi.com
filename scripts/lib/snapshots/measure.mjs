/** Page conditioning, overlay pinning, and geometry/selector measurement for component-snapshots. */

import { spawnSync } from 'node:child_process';
import {
  captureSearchParams,
  CAPTURE_MEASURE,
  STILL_ATTENTION_READ_EXPRESSION,
  captureScriptOff,
} from '../visual-capture-plan.mjs';
import { GERM_CONTEXT_READ_EXPRESSION } from '../visual-capture-germs.mjs';
import { isChromeSessionError, evaluateProbe, ROOT } from '../chrome-headless-harness.mjs';

export function captureQuery(url, job = null) {
  const u = new URL(url);
  const lens = job?.lens;
  if (lens?.query && lens?.value) u.searchParams.set(lens.query, lens.value);
  // Conditions before house defaults, so a drawn interaction axis beats calm.
  const extra = captureSearchParams(job?.conditions || {}, job?.attention || {});
  extra.forEach((value, key) => {
    if (!u.searchParams.has(key)) u.searchParams.set(key, value);
  });
  if (!u.searchParams.has('interaction')) u.searchParams.set('interaction', 'calm');
  if (!u.searchParams.has('precipitate')) u.searchParams.set('precipitate', 'print');
  if (!u.searchParams.has('capture-mode')) u.searchParams.set('capture-mode', 'screenshot');
  return u.href;
}

/**
 * Scripts off must be set before the page loads, and set back after, so it
 * sits beside applyEmulatedMedia. Tracked per session to skip no-op sends.
 */
const scriptStateBySession = new WeakMap();
const mediaSetBySession = new WeakMap();

export async function applyScriptExecution(session, conditions = {}) {
  const disabled = captureScriptOff(conditions);
  if ((scriptStateBySession.get(session) || false) === disabled) return;
  try {
    await session.send('Emulation.setScriptExecutionDisabled', { value: disabled });
    scriptStateBySession.set(session, disabled);
  } catch {
    // older Chrome: the still then shows the scripted page; the folder name still says js-off
  }
}

/**
 * Media features go on before Page.navigate: boot-time matchMedia readers
 * (display-mode in site-settings-ui and pwa-update-handler) look once.
 */
export async function applyEmulatedMedia(session, conditions = {}) {
  const features = [];
  if (conditions.colorMode === 'dark' || conditions.colorScheme === 'dark') {
    features.push({ name: 'prefers-color-scheme', value: 'dark' });
  } else if (conditions.colorMode === 'light' || conditions.colorScheme === 'light') {
    features.push({ name: 'prefers-color-scheme', value: 'light' });
  }
  if (conditions.reducedMotion === 'reduce' || conditions.reducedMotion === true) {
    features.push({ name: 'prefers-reduced-motion', value: 'reduce' });
  }
  if (conditions.displayMode === 'standalone') {
    features.push({ name: 'display-mode', value: 'standalone' });
  }
  if (conditions.forcedColors === 'active' || conditions.forcedColors === true) {
    features.push({ name: 'forced-colors', value: 'active' });
  }
  // Send an empty list only to clear what the previous still set, so forced
  // colors or standalone do not leak into the next boot. An unconditional empty
  // send before every navigation kept home-cauldron-open's dialog from pinning.
  const hadFeatures = mediaSetBySession.get(session) === true;
  if (!features.length && !hadFeatures) return;
  try {
    await session.send('Emulation.setEmulatedMedia', { features });
    mediaSetBySession.set(session, features.length > 0);
  } catch {
    // optional on older Chrome
  }
}

/** After load: wait for the runtime to write the theme attributes the still asked for. */
export async function awaitCaptureTheme(session, conditions = {}, timeoutMs = CAPTURE_MEASURE.evaluateTimeoutMs) {
  const pack = conditions.themePack || '';
  const mode = conditions.colorMode || '';
  // Scripts off: nothing will write the theme attributes, so there is nothing to wait for.
  if ((!pack && !mode) || captureScriptOff(conditions)) return;
  try {
    await session.send('Runtime.evaluate', {
      expression: `(() => new Promise((resolve) => {
        const deadline = Date.now() + 1800;
        const wantPack = ${JSON.stringify(pack)};
        const wantMode = ${JSON.stringify(mode)};
        const tick = () => {
          const html = document.documentElement;
          const packOk = !wantPack || html.getAttribute('data-spw-theme-pack') === wantPack;
          const modeOk = !wantMode || html.getAttribute('data-spw-color-mode') === wantMode;
          if ((packOk && modeOk) || Date.now() > deadline) resolve({ packOk, modeOk });
          else requestAnimationFrame(tick);
        };
        tick();
      }))()`,
      awaitPromise: true,
      returnByValue: true,
    }, timeoutMs);
  } catch {
    // theme wait is best-effort
  }
}

export function gitChangedFiles() {
  const result = spawnSync('git', ['diff', '--name-only', 'HEAD'], {
    cwd: ROOT,
    encoding: 'utf8',
  });
  if (result.status !== 0) return [];
  return result.stdout.split('\n').map((line) => line.trim()).filter(Boolean);
}

export function visitorOverlayPinJob(job) {
  const prepare = job?.prepare;
  if (!prepare) return false;
  const has = (key) => Array.isArray(prepare[key]) && prepare[key].length;
  return has('charge') || has('hold') || has('contextmenu');
}

export function pinVisitorOverlaysScript({ assert = false } = {}) {
  return `(() => {
    const pinOverlay = (el) => {
      if (!el) return false;
      el.style.removeProperty('inset');
      el.style.setProperty('position', 'fixed', 'important');
      el.style.setProperty('top', '4.75rem', 'important');
      el.style.setProperty('left', '0.75rem', 'important');
      el.style.setProperty('right', 'auto', 'important');
      el.style.setProperty('bottom', 'auto', 'important');
      el.style.setProperty('inset-block-start', '4.75rem', 'important');
      el.style.setProperty('inset-block-end', 'auto', 'important');
      el.style.setProperty('inset-inline-start', '0.75rem', 'important');
      el.style.setProperty('inset-inline-end', 'auto', 'important');
      el.style.setProperty('transform', 'none', 'important');
      el.style.setProperty('translate', 'none', 'important');
      el.style.setProperty('z-index', '4000', 'important');
      el.style.setProperty('opacity', '1', 'important');
      el.style.setProperty('visibility', 'visible', 'important');
      if (getComputedStyle(el).display === 'none') {
        el.style.setProperty('display', 'grid', 'important');
      }
      if (el.classList.contains('spw-region-menu')) {
        el.style.setProperty('max-block-size', 'min(72dvh, calc(100dvh - 6.5rem))', 'important');
        el.style.setProperty('max-inline-size', 'min(22rem, calc(100vw - 1.5rem))', 'important');
      } else {
        el.style.setProperty('overflow', 'visible', 'important');
      }
      return true;
    };
    pinOverlay(document.querySelector('.spw-region-menu[data-spw-state="open"]'));
    pinOverlay(document.querySelector('.spw-topic-popover.is-visible'));
    pinOverlay(document.querySelector('.spw-pronunciation-hint.is-visible'));
    ${assert ? `const miss = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return;
      const r = el.getBoundingClientRect();
      const vw = window.innerWidth || 1;
      const vh = window.innerHeight || 1;
      const visible = r.width > 8 && r.height > 8 && r.bottom > 12 && r.top < vh - 12 && r.right > 12 && r.left < vw - 12;
      if (!visible) {
        throw new Error('overlay-offscreen: ' + sel + ' ' + Math.round(r.top) + ',' + Math.round(r.left) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height) + ' vs ' + vw + 'x' + vh);
      }
    };
    miss('.spw-region-menu[data-spw-state="open"]');
    miss('.spw-topic-popover.is-visible');
    miss('.spw-pronunciation-hint.is-visible');` : ''}
    return true;
  })()`;
}

/**
 * Frames lay out lazily (content-visibility: auto with an estimated size), so
 * a jump scroll slides the subject as the frames it passes take their real
 * heights, and an off-screen subject is not painted: a document clip lands on
 * an empty box. A still shows what a reader sees once there, so each page
 * lays every frame out for real once, at navigation, before any measure.
 */
const REAL_GEOMETRY_EXPRESSION = `(async () => {
  if (!document.getElementById('spw-capture-real-geometry')) {
    const style = document.createElement('style');
    style.id = 'spw-capture-real-geometry';
    style.textContent = ':where(.spw-frame, [data-spw-kind="frame"]) { content-visibility: visible !important; }';
    document.head.append(style);
  }
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  return { frames: document.querySelectorAll('.spw-frame, [data-spw-kind="frame"]').length };
})()`;

export async function layOutFramesForReal(session) {
  try {
    await evaluateProbe(session, REAL_GEOMETRY_EXPRESSION, 15000);
  } catch (error) {
    if (isChromeSessionError(error)) throw error;
    // The measure injects the same style if this missed; it only costs that measure more.
  }
}

/**
 * The still's germ: where the subject sits among the route's known subjects
 * and what it leans on. Its own evaluate, after the measure, so a slow served
 * fetch never costs the still; a miss leaves the germ unread.
 */
const GERM_READ_TIMEOUT_MS = 10000;

export async function readGermContextFor(session, selector, germSubjects) {
  if (!selector || !Array.isArray(germSubjects)) return null;
  try {
    const { result, exceptionDetails } = await session.send('Runtime.evaluate', {
      expression: `(async () => {
        ${GERM_CONTEXT_READ_EXPRESSION}
        const el = document.querySelector(${JSON.stringify(selector)});
        if (!el) return null;
        return readGermContext(el, ${JSON.stringify(selector)}, ${JSON.stringify(germSubjects)});
      })()`,
      returnByValue: true,
      awaitPromise: true,
    }, GERM_READ_TIMEOUT_MS);
    if (exceptionDetails) return null;
    return result?.value || null;
  } catch {
    // A wedged session shows itself on the next screenshot; the germ only goes unread.
    return null;
  }
}

export async function measureSelector(session, selector, timeoutMs = CAPTURE_MEASURE.evaluateTimeoutMs, { skipScroll = false } = {}) {
  const { result, exceptionDetails } = await session.send('Runtime.evaluate', {
    expression: `(async () => {
      const race = (promise, ms) => Promise.race([
        promise,
        new Promise((resolve) => setTimeout(resolve, ms)),
      ]);
      ${STILL_ATTENTION_READ_EXPRESSION}
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return null;
      const html = document.documentElement;
      const body = document.body;
      if (html) html.setAttribute('data-spw-capture-mode', 'screenshot');
      if (body) body.setAttribute('data-spw-capture-mode', 'screenshot');
      // Frames lay out lazily (content-visibility: auto with an estimated size).
      // A jump scroll then slides the subject as the frames it passes take their
      // real heights, and an off-screen subject is not painted, so a document
      // clip lands on an empty box. A still shows what a reader sees once
      // there, so the capture lays every frame out for real first.
      const lazyFrames = document.querySelectorAll('.spw-frame, [data-spw-kind="frame"]').length;
      if (!document.getElementById('spw-capture-real-geometry')) {
        const realGeometry = document.createElement('style');
        realGeometry.id = 'spw-capture-real-geometry';
        realGeometry.textContent = ':where(.spw-frame, [data-spw-kind="frame"]) { content-visibility: visible !important; }';
        document.head.append(realGeometry);
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      }
      if (!${JSON.stringify(Boolean(skipScroll))}) {
        try { el.scrollIntoView({ behavior: 'auto', block: 'start', inline: 'nearest' }); }
        catch { el.scrollIntoView(true); }
      }
      if (document.fonts && document.fonts.ready) {
        try { await race(document.fonts.ready, ${CAPTURE_MEASURE.fontWaitMs}); } catch { /* ignore font errors */ }
      }
      const pendingImages = Array.from(el.querySelectorAll('img')).filter((img) => !img.complete);
      if (pendingImages.length) {
        await race(Promise.allSettled(pendingImages.map((img) => img.decode ? img.decode() : new Promise((res) => { img.onload = img.onerror = res; }))), ${CAPTURE_MEASURE.imageWaitMs});
      }
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      // Off-screen frames lay out lazily (content-visibility: auto with an
      // estimated size), so a jump scroll can slide the subject for a beat.
      // Measure once two reads of its document box agree; a clip taken from a
      // moving box lands on empty ground.
      const settleStart = performance.now();
      const docBox = () => {
        const b = el.getBoundingClientRect();
        return { top: b.top + window.scrollY, height: b.height };
      };
      let prevBox = docBox();
      let moved = 0;
      let agreed = 0;
      while (agreed < 2 && performance.now() - settleStart < ${CAPTURE_MEASURE.settleBoxMs}) {
        await new Promise((resolve) => setTimeout(resolve, 100));
        const nextBox = docBox();
        const delta = Math.abs(nextBox.top - prevBox.top) + Math.abs(nextBox.height - prevBox.height);
        if (delta < 1) agreed += 1;
        else {
          agreed = 0;
          moved = Math.max(moved, delta);
        }
        prevBox = nextBox;
      }
      if (moved >= 1 && !${JSON.stringify(Boolean(skipScroll))}) {
        // It slid out of the frame it was scrolled to; bring it back before the shutter.
        try { el.scrollIntoView({ behavior: 'auto', block: 'start', inline: 'nearest' }); }
        catch { el.scrollIntoView(true); }
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      }
      // Timers stretch on a busy main thread, so the last agreeing pair is the verdict.
      const boxSettle = {
        ms: Math.round(performance.now() - settleStart),
        moved: Math.round(moved),
        settled: agreed >= 1,
        lazyFrames,
      };
      const r = el.getBoundingClientRect();
      const ds = el.dataset || {};
      const text = (el.innerText || '').trim();
      let composition = null;
      let pretext = null;
      let measurementError = null;

      try {
        const compositionUrl = new URL('/public/js/runtime/regions/composition-box-model.js', document.baseURI).href;
        const pretextUrl = new URL('/public/js/semantic/pretext-measurement-bus.js', document.baseURI).href;
        const [boxModule, pretextModule] = await race(Promise.all([
          import(compositionUrl),
          import(pretextUrl),
        ]), ${CAPTURE_MEASURE.importWaitMs});
        if (!boxModule || !pretextModule) {
          throw new Error('measurement modules timed out');
        }
        const boxSnapshot = boxModule.snapshotCompositionBox(el, { root: document });
        if (boxSnapshot) {
          composition = {
            role: boxSnapshot.role,
            presence: boxSnapshot.presence,
            measure: boxSnapshot.measure,
            sizeContext: boxSnapshot.sizeContext,
            contentTone: boxSnapshot.contentTone,
            settlePhase: boxSnapshot.settlePhase,
            flow: boxSnapshot.flow,
            box: boxSnapshot.box,
            packLocal: boxSnapshot.packLocal,
            packLayout: boxSnapshot.packLayout,
            packFill: boxSnapshot.packFill,
            story: boxSnapshot.story,
            semantics: boxSnapshot.semantics,
          };
        }

        const signals = pretextModule.readPretextSignals(el);
        if (signals?.host) {
          pretext = {
            kind: signals.kind || null,
            density: signals.density || null,
            measure: signals.measure || null,
            projection: signals.projection || null,
            ornament: signals.ornament || null,
            wrap: signals.wrap || null,
            widthClass: signals.widthClass || null,
            mode: signals.mode || null,
            preset: signals.preset || null,
            canonicalWidth: signals.canonicalWidth || null,
            projectedWidth: signals.projectedWidth || null,
            lineCount: signals.lineCount || null,
            projectedLineCount: signals.projectedLineCount || null,
            heightPx: signals.heightPx || null,
            measureKind: signals.measureKind,
            source: signals.source,
          };

          if (!signals.lineCount) {
            const hostRect = signals.host.getBoundingClientRect();
            const hostStyle = getComputedStyle(signals.host);
            const padding = (Number.parseFloat(hostStyle.paddingLeft) || 0)
              + (Number.parseFloat(hostStyle.paddingRight) || 0);
            const width = Math.max(40, hostRect.width - padding);
            const measured = await pretextModule.measureTextLayout({
              text: (signals.host.innerText || '').trim(),
              width,
            });
            pretext = {
              ...pretext,
              lineCount: measured.lineCount,
              projectedLineCount: measured.compareLineCount,
              heightPx: measured.height,
              widthPx: measured.width,
              compareWidthPx: measured.compareWidth,
              wrap: measured.wrap,
              measureKind: measured.measureKind,
              source: 'visual-capture-pretext',
            };
          }
        }
      } catch (error) {
        // Capture still proceeds; module-derived evidence is an enhancement.
        measurementError = String(error?.message || error || 'measurement module unavailable');
      }

      const ownExpression = String(ds.spwSemanticExpression || el.getAttribute('data-spw-semantic-expression') || '').trim();
      const pageLineHost = ownExpression ? null : (() => {
        const main = document.querySelector('main') || document.body;
        const probe = document.elementFromPoint?.(window.innerWidth / 2, window.innerHeight / 2);
        const near = probe instanceof Element ? probe.closest('[data-spw-semantic-expression]') : null;
        return (near && main?.contains(near)) ? near : (main?.querySelector('[data-spw-semantic-expression]') || null);
      })();
      const pageExpression = String(pageLineHost?.getAttribute('data-spw-semantic-expression') || '').trim();

      const res = {
        found: true,
        boxSettle,
        x: r.left + window.scrollX,
        y: r.top + window.scrollY,
        viewportX: r.left,
        viewportY: r.top,
        width: r.width,
        height: r.height,
        scrollX: window.scrollX,
        scrollY: window.scrollY,
        inView: r.bottom > 0 && r.top < (window.innerHeight || 1),
        semantics: {
          kind: ds.spwKind || el.getAttribute('data-spw-kind') || composition?.semantics?.kind || null,
          role: ds.spwRole || el.getAttribute('data-spw-role') || composition?.semantics?.role || composition?.role || null,
          region: ds.spwRegion || el.getAttribute('data-spw-region') || null,
          cluster: ds.spwCluster || el.getAttribute('data-spw-cluster') || null,
          feature: ds.spwFeature || el.getAttribute('data-spw-feature') || null,
          operator: ds.spwOperator || el.getAttribute('data-spw-operator') || null,
        },
        componentExpression: ownExpression || pageExpression || null,
        componentExpressionSource: ownExpression ? 'target' : (pageExpression ? 'page-line' : null),
        attention: readStillAttention(el),
        composition,
        pretext,
        measurementError,
        area: Math.round(r.width * r.height),
        childCount: el.childElementCount,
        mediaCount: el.querySelectorAll('img, picture, video, canvas, svg').length,
        interactiveCount: el.querySelectorAll('a[href], button, input, select, textarea, [role="button"]').length,
        textLength: text.length,
        text: text.slice(0, 240),
        clipOverflow: false,
        clipCulprit: (() => {
          // A miss names what crosses the edge, not only that something does:
          // where the node sits, its words, and the child, text run, or
          // pseudo-element past its padding box. Pseudo-elements are weighed by
          // switching their content off through an adopted sheet, so the DOM
          // and its observers never see the probe.
          const nameOf = (n) => {
            if (!n || !n.tagName) return '';
            const tag = n.tagName.toLowerCase();
            if (n.id) return tag + '#' + n.id;
            const cls = String(typeof n.className === 'string' ? n.className : '').trim().split(/\\s+/).filter(Boolean)[0];
            return tag + (cls ? '.' + cls : '');
          };
          const placeOf = (n) => {
            const parts = [];
            for (let p = n; p && p.tagName && parts.length < 4; p = p.parentElement) {
              parts.unshift(nameOf(p));
              if (p.id) break;
            }
            return parts.join(' > ');
          };
          const pathTo = (n) => {
            const parts = [];
            for (let p = n; p && p.parentElement; p = p.parentElement) {
              parts.unshift(p.tagName.toLowerCase() + ':nth-child(' + (Array.prototype.indexOf.call(p.parentElement.children, p) + 1) + ')');
            }
            return ':root > ' + parts.join(' > ');
          };
          const crossingOf = (n) => {
            const nr = n.getBoundingClientRect();
            const left = nr.left + n.clientLeft;
            const right = left + n.clientWidth;
            const past = (box) => Math.round(Math.max(box.right - right, left - box.left));
            const found = [];
            for (const d of n.querySelectorAll('*')) {
              const dr = d.getBoundingClientRect();
              if (dr.width < 1 || dr.height < 1) continue;
              const by = past(dr);
              if (by >= 2) found.push({ what: nameOf(d), by });
            }
            const walker = document.createTreeWalker(n, NodeFilter.SHOW_TEXT);
            for (let t = walker.nextNode(); t; t = walker.nextNode()) {
              const words = t.textContent.trim();
              if (!words) continue;
              const range = document.createRange();
              range.selectNodeContents(t);
              const by = past(range.getBoundingClientRect());
              if (by >= 2) found.push({ what: 'text "' + words.slice(0, 24) + '"', by });
            }
            if (typeof CSSStyleSheet === 'function' && 'adoptedStyleSheets' in document) {
              const asked = n.scrollWidth;
              for (const pseudo of ['::before', '::after']) {
                const content = getComputedStyle(n, pseudo).content;
                if (!content || content === 'none' || content === 'normal') continue;
                const sheet = new CSSStyleSheet();
                sheet.replaceSync(pathTo(n) + pseudo + '{content:none !important}');
                const prior = Array.from(document.adoptedStyleSheets);
                document.adoptedStyleSheets = prior.concat([sheet]);
                const without = n.scrollWidth;
                document.adoptedStyleSheets = prior;
                if (asked - without >= 2) found.push({ what: pseudo + ' (' + getComputedStyle(n, pseudo).position + ')', by: asked - without });
              }
            }
            found.sort((a, b) => b.by - a.by);
            return found.slice(0, 3).map((f) => f.what + ' +' + f.by + 'px').join(', ') || 'nothing measurable (a transform or subpixel sum)';
          };
          const handles = el.querySelectorAll(':scope > .frame-topline > .frame-sigil, :scope > .frame-heading > .frame-sigil');
          for (const node of handles) {
            const hr = node.getBoundingClientRect();
            if (hr.width < 2 || hr.height < 2) continue;
            if (hr.right > r.right + 2 || hr.left < r.left - 2) return 'handle-sigil:' + node.textContent;
          }
          for (const node of el.querySelectorAll('*')) {
            // A picture cropped by its figure is the crop working, and SVG
            // boxes have no scroll width worth reading; neither is a clipped handle.
            if (node instanceof SVGElement || node.matches('picture, img, video, canvas, iframe')) continue;
            const cs = getComputedStyle(node);
            if (cs.display === 'inline' || cs.display === 'none' || cs.visibility === 'hidden') continue;
            if (node.clientWidth < 2) continue;
            const scrollsX = cs.overflowX === 'auto' || cs.overflowX === 'scroll';
            if (scrollsX) continue;
            // Two pixels is subpixel rounding; three is a word losing a letter.
            if (node.scrollWidth >= node.clientWidth + 3) {
              let p = node;
              while (p && p !== el.parentElement) {
                const ps = getComputedStyle(p);
                if (ps.overflowX === 'auto' || ps.overflowX === 'scroll') break;
                if (ps.overflowX === 'clip' || ps.overflowX === 'hidden') {
                  const nodeName = node.tagName.toLowerCase() + (node.className ? '.' + String(node.className).trim().replace(/\\s+/g, '.') : '');
                  const pName = p.tagName.toLowerCase() + (p.className ? '.' + String(p.className).trim().replace(/\\s+/g, '.') : '');
                  const words = (node.textContent || '').trim().replace(/\\s+/g, ' ').slice(0, 32);
                  return nodeName + '[sw=' + node.scrollWidth + ',cw=' + node.clientWidth + ']_in_' + pName
                    + ' · at ' + placeOf(node)
                    + (words ? ' · "' + words + '"' : '')
                    + ' · crossing ' + crossingOf(node);
                }
                if (p === el) break;
                p = p.parentElement;
              }
            }
          }
          return null;
        })(),
      };
      res.clipOverflow = Boolean(res.clipCulprit);
      return res;
    })()`,
    returnByValue: true,
    awaitPromise: true,
  }, timeoutMs);
  if (exceptionDetails) throw new Error(exceptionDetails.text || 'measureSelector failed');
  return result?.value || null;
}
