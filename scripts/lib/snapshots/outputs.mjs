/** Gallery HTML, error artifacts, germ ledgers, and pack directory helpers for component-snapshots. */

import {
  mkdir,
  readFile,
  readdir,
  writeFile,
} from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { COMPONENT_FIXTURES } from '../../../public/js/kernel/component-fixtures.js';
import { REGION_ECOLOGY_FIXTURES } from '../../../public/js/kernel/region-ecology-fixtures.js';
import {
  sha8,
  errorFile,
  REVIEW_CHAPTERS,
  recaptureJobIds,
} from '../visual-capture-plan.mjs';
import { VIEWPORT_STILL_CHECKS, VIEWPORT_STILL_RECIPES, VIEWPORT_STILL_WANDERS } from '../viewport-still-recipes.mjs';
import {
  buildGerms,
  formatGermsSpw,
  germIdFor,
  germName,
  summarizeGerms,
} from '../visual-capture-germs.mjs';
import { recordGermLedger, siteStamp } from '../visual-capture-germ-keeping.mjs';
import { ROOT } from '../chrome-headless-harness.mjs';
import { DEFAULT_PACK_ROOT } from './cli.mjs';

function escapeGalleryText(value) {
  return String(value ?? '').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]);
}

function galleryRecipe(capture) {
  const { specimenRoute, selector, prepare, conditions } = capture;
  if (!specimenRoute && !selector && !prepare && !conditions) return '';
  const recipe = JSON.stringify({ specimenRoute, selector, prepare, conditions }, null, 2);
  return `<details><summary>Capture recipe</summary><pre>${escapeGalleryText(recipe)}</pre></details>`;
}

function stillAnchor(germId) {
  return `still-${germName(germId)}`;
}

function galleryGermLinks(entries = []) {
  return entries.map((entry) => {
    const label = escapeGalleryText(entry.label || entry.germId || entry.name);
    const shared = entry.shared?.length ? ` <span class="meta">(${escapeGalleryText(entry.shared.join(', '))})</span>` : '';
    return entry.germId ? `<a href="#${stillAnchor(entry.germId)}">${label}</a>${shared}` : `${label}${shared}`;
  }).join(', ');
}

function galleryContrastLinks(entries = []) {
  return entries.map((entry) => {
    const label = escapeGalleryText(entry.label || entry.germId);
    const detail = [
      entry.bridge?.length && `same ${entry.bridge.join(', ')}`,
      entry.diverges?.length && `diff ${entry.diverges.slice(0, 3).join(', ')}`,
    ].filter(Boolean).join('; ');
    const meta = detail ? ` <span class="meta">(${escapeGalleryText(detail)})</span>` : '';
    return entry.germId ? `<a href="#${stillAnchor(entry.germId)}">${label}</a>${meta}` : `${label}${meta}`;
  }).join(', ');
}

/** A still's germ, folded under its caption: line, tokens, relations, foils, visual changes, prompts to copy. */
function galleryGerm(germ, changes = null) {
  if (!germ) return '';
  const own = germ.subject.authoredLine;
  const activeTokens = germ.intrigue?.activeTokens || [];
  const rarity = germ.intrigue?.rarity ? `${germ.intrigue.rarity}${germ.intrigue.clusterSize > 1 ? ` (${germ.intrigue.clusterSize})` : ''}` : null;
  const tokenLine = [rarity, ...activeTokens, germ.visual?.hash && `still:${germ.visual.hash.slice(0, 8)}`].filter(Boolean).join(' · ');
  const rows = [
    own?.text && `<dt>Own line</dt><dd><code>${escapeGalleryText(own.text)}</code> <span class="meta">(${escapeGalleryText(own.from)})</span></dd>`,
    tokenLine && `<dt>Tokens</dt><dd><code>${escapeGalleryText(tokenLine)}</code></dd>`,
    changes?.length && `<dt>Changed</dt><dd><code>${escapeGalleryText(changes.join(' · '))}</code></dd>`,
    germ.within.length && `<dt>Inside</dt><dd>${galleryGermLinks(germ.within)}</dd>`,
    germ.holds.length && `<dt>Holds</dt><dd>${galleryGermLinks(germ.holds)}</dd>`,
    germ.kin.length && `<dt>Kin</dt><dd>${galleryGermLinks(germ.kin)}</dd>`,
    germ.contrast?.length && `<dt>Contrast</dt><dd>${galleryContrastLinks(germ.contrast)}</dd>`,
    `<dt>Free</dt><dd>${escapeGalleryText([...new Set(germ.free.map((f) => f.reality))].join(', ') || 'nothing in this frame')}</dd>`,
  ].filter(Boolean).join('');
  const prompt = (name, text) => `
          <p class="prompt"><span class="meta">${name}</span> ${escapeGalleryText(text)}
            <button type="button" class="copy" data-copy="${escapeGalleryText(text)}">copy</button></p>`;
  const summaryTag = [rarity, changes?.length && 'changed'].filter(Boolean).join(' · ');
  return `
        <details class="germ">
          <summary>Germ${summaryTag ? ` · <span class="meta">${escapeGalleryText(summaryTag)}</span>` : ''}</summary>
          <p><code>${escapeGalleryText(germ.line)}</code>
            <button type="button" class="copy" data-copy="${escapeGalleryText(germ.line)}">copy</button></p>
          <dl>${rows}</dl>
          ${prompt('restage', germ.prompts.restage)}
          ${prompt('connect', germ.prompts.connect)}
          ${germ.prompts.diverge ? prompt('diverge', germ.prompts.diverge) : ''}
          ${prompt('vary', germ.prompts.vary)}
        </details>`;
}

export function galleryHtml(manifest, germs = [], { diff = null } = {}) {
  const germById = new Map(germs.map((germ) => [germ.germId, germ]));
  const changesById = new Map([
    ...(diff?.moved || []).map((entry) => [entry.germId, entry.changes]),
    ...(diff?.added || []).map((germId) => [germId, ['new-in-ledger']]),
  ]);
  const summary = germs.length ? summarizeGerms(germs) : null;
  const linked = germs.filter((s) => s.within.length || s.holds.length || s.kin.length).length;
  const cards = (manifest.captures || []).map((c) => {
    const germ = germById.get(germIdFor(c));
    const changes = changesById.get(germIdFor(c)) || null;
    const rarity = germ?.intrigue?.rarity || '';
    const tokenActive = (germ?.tokens?.activeDials?.length || 0) > 0 || Boolean(germ?.subject?.ownMaterial) ? 'token-active' : '';
    return `
    <figure class="card" id="${stillAnchor(germIdFor(c))}" data-flow="${c.flow}" data-track="${c.track || 'qa'}" data-aspect="${c.aspect || 'qa'}" data-chapter="${c.chapter || ''}" data-fixture="${c.fixtureId || c.id || ''}" data-rarity="${rarity === 'unique' ? 'outlier' : rarity}" data-token-active="${tokenActive}" data-changed="${changes ? 'changed' : ''}">
      <a href="${escapeGalleryText(c.file)}"><img src="${escapeGalleryText(c.file)}" alt="${escapeGalleryText(c.alt || c.id)}" loading="lazy" width="${c.clip?.width || ''}" height="${c.clip?.height || ''}"/></a>
      <figcaption>
        <strong>${escapeGalleryText(c.id || c.fixtureId)}</strong> · ${c.chapter || 'page'} · ${c.track || 'qa'} · ${c.flow} · ${c.aspect || c.viewport || ''}
        <br/><span class="meta">${c.wonder || c.label || ''}</span>
        ${c.ratioLabel ? `<br/><code>${c.ratioLabel}</code>` : ''}
        ${c.clip?.coordinateSpace ? `<br/><code>${c.clip.coordinateSpace} ${Math.round(c.clip.x)},${Math.round(c.clip.y)} ${Math.round(c.clip.width)}×${Math.round(c.clip.height)}</code>` : ''}
        ${c.media ? `<br/><code>${c.media}</code>` : ''}
        ${c.captureExpression ? `<br/><code>${c.captureExpression}</code>` : ''}
        ${c.captureOccupancy?.occupancy ? `<br/><span class="meta">occupancy: ${c.captureOccupancy.occupancy}${c.captureOccupancy.reason ? ` · ${c.captureOccupancy.reason}` : ''}</span>` : ''}
        ${c.attention?.verdict && c.attention.verdict !== 'skip' ? `<br/><span class="meta">attention: ${c.attention.verdict}${c.attention.reason ? ` · ${c.attention.reason}` : ''}${c.attention.opacity != null ? ` · opacity ${c.attention.opacity}` : ''}</span>` : ''}
        ${c.textPreview ? `<br/><span class="meta">${String(c.textPreview).replace(/</g, '&lt;').slice(0, 160)}</span>` : ''}
        ${c.hint ? `<p>${escapeGalleryText(c.hint)}</p>` : ''}
        ${galleryGerm(germ, changes)}
        ${galleryRecipe(c)}
      </figcaption>
    </figure>`;
  }).join('\n');

  const errorCards = (manifest.errorArtifacts || []).map((e) => {
    const isImage = /\.(png|jpe?g|webp)$/i.test(e.file || '');
    const media = isImage
      ? `<a href="${escapeGalleryText(e.file)}"><img src="${escapeGalleryText(e.file)}" alt="${escapeGalleryText(`${e.kind} ${e.id || ''}`)}" loading="lazy"/></a>`
      : '';
    return `
    <figure class="card card--error">
      ${media}
      <figcaption>
        <strong>${e.kind}</strong> · ${e.id || ''} · ${e.viewport || ''} · ${e.flow || ''}
        <p>${escapeGalleryText(e.message || e.kind)}</p>
        <a href="${escapeGalleryText(e.file)}">Open artifact</a>
        ${e.twin ? `<br/><span class="meta">twin of ${e.twin}</span>` : ''}
        ${galleryRecipe(e)}
      </figcaption>
    </figure>`;
  }).join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8"/>
  <meta name="viewport" content="width=device-width, initial-scale=1"/>
  <title>Visual capture pack · ${manifest.at || ''}</title>
  <style>
    :root { font-family: ui-sans-serif, system-ui, sans-serif; color: #1a1a1a; background: #f7f4ee; }
    body { margin: 0; padding: 1.5rem; }
    header { margin-bottom: 1.5rem; max-width: 64rem; }
    h1 { font-size: 1.25rem; margin: 0 0 0.5rem; }
    .meta { color: #555; font-size: 0.9rem; }
    .grid { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr)); }
    .card { margin: 0; background: #fff; border: 1px solid #ddd4c4; border-radius: 0.5rem; overflow: hidden; }
    .card img { display: block; width: 100%; max-height: 14rem; height: auto; object-fit: contain; background: #eee; }
    .card--error { border-color: #c47a3a; }
    .card pre { margin: 0; padding: 0.75rem; font-size: 0.75rem; white-space: pre-wrap; overflow-wrap: anywhere; background: #f3ece3; }
    figcaption { padding: 0.65rem 0.75rem 0.85rem; font-size: 0.82rem; line-height: 1.35; }
    code { font-size: 0.75rem; color: #444; }
    .errors { margin-top: 2rem; }
    .filters { display: flex; flex-wrap: wrap; gap: 0.5rem; margin: 0.75rem 0 1rem; }
    .filters button { border: 1px solid #ccc; background: #fff; border-radius: 999px; padding: 0.25rem 0.7rem; cursor: pointer; }
    .filters button[aria-pressed="true"] { background: #1a9999; color: #fff; border-color: #1a9999; }
    .card:target { outline: 3px solid #1a9999; outline-offset: 2px; }
    .germ { margin-top: 0.5rem; }
    .germ summary { cursor: pointer; font-weight: 600; }
    .germ dl { display: grid; grid-template-columns: auto 1fr; gap: 0.15rem 0.5rem; margin: 0.4rem 0; }
    .germ dt { font-weight: 600; }
    .germ dd { margin: 0; }
    .germ code { overflow-wrap: anywhere; }
    .prompt { margin: 0.35rem 0; }
    .copy { font: inherit; font-size: 0.72rem; border: 1px solid #ccc; background: #fff; border-radius: 0.3rem; padding: 0 0.35rem; cursor: pointer; }
  </style>
</head>
<body>
  <header>
    <h1>Visual capture pack</h1>
    <p class="meta">Generated ${manifest.at || ''} · ${manifest.captures?.length || 0} stills · ${manifest.errors?.length || 0} named misses · chapters ${REVIEW_CHAPTERS.join(' → ')}</p>
    ${germs.length ? `<p class="meta">${germs.length} germs · ${linked} linked · ${summary.diversity.contrasted} contrasted · ${summary.diversity.uniqueSignatures} visual signatures across ${summary.diversity.subjects} subjects · <a href="germs.json">germs.json</a> · <a href="germs.spw">germs.spw</a></p>` : ''}
    ${summary ? `<p class="meta">Underused materials: <code>${escapeGalleryText(summary.diversity.underused.materials.join(', '))}</code>${summary.diversity.tokens.dormant.length ? ` · Dormant tokens: <code>${escapeGalleryText(summary.diversity.tokens.dormant.slice(0, 4).join(', '))}</code>` : ''}${summary.diversity.crowdedClusters.length ? ` · Crowded: <code>${escapeGalleryText(summary.diversity.crowdedClusters.slice(0, 2).map((c) => `${c.signature} (${c.subjects})`).join(' · '))}</code>` : ''}</p>` : ''}
    ${diff && (diff.moved.length || diff.added.length) ? `<p class="meta">Visual changes since previous ledger: <strong>${diff.moved.length} moved</strong> (pixels:${diff.counts.pixels}, tokens:${diff.counts.tokens}, signature:${diff.counts.signature})${diff.added.length ? ` · <strong>${diff.added.length} added</strong>` : ''}</p>` : ''}
    ${errorCards ? '<p><a href="#findings">Review capture findings</a></p>' : ''}
    <p class="meta"><a href="${manifest.archiveIndex || 'archive/index.html'}">Archive skim</a> · <a href="index.json">index.json</a> — stills cluster as <code>captures/&lt;viewport&gt;/NN-id.jpg</code>. Blanks, misses, and gone tabs live in <code>captures/errors/</code>.</p>
  </header>
  ${errorCards ? `<section class="errors" id="findings"><h2>Capture findings</h2><div class="grid">${errorCards}</div></section>` : ''}
  <section aria-labelledby="stills-title">
    <h2 id="stills-title">Captured stills</h2>
    <div class="filters" role="group" aria-label="Filter stills">
      <button type="button" data-filter="all" aria-pressed="true">all</button>
      ${REVIEW_CHAPTERS.map((chapter) => `<button type="button" data-filter="${chapter}">${chapter}</button>`).join('\n      ')}
      <button type="button" data-filter="qa">qa</button>
      <button type="button" data-filter="page">page</button>
      <button type="button" data-filter="region">region</button>
      <button type="button" data-filter="component">component</button>
      <button type="button" data-filter="outlier">outlier</button>
      <button type="button" data-filter="crowded">crowded</button>
      <button type="button" data-filter="token-active">token-active</button>
      ${diff && (diff.moved.length || diff.added.length) ? '<button type="button" data-filter="changed">changed</button>' : ''}
    </div>
    <div class="grid" id="grid">${cards || '<p class="meta">No stills in this pack.</p>'}</div>
  </section>
  <script>
    document.querySelectorAll('.filters button').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.filters button').forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
        const f = btn.dataset.filter;
        document.querySelectorAll('#grid .card').forEach((card) => {
          card.hidden = f !== 'all'
            && card.dataset.chapter !== f
            && card.dataset.track !== f
            && card.dataset.flow !== f
            && card.dataset.aspect !== f
            && card.dataset.rarity !== f
            && card.dataset.tokenActive !== f
            && card.dataset.changed !== f;
        });
      });
    });
    document.addEventListener('click', (event) => {
      const button = event.target.closest('button.copy');
      if (!button || !navigator.clipboard) return;
      navigator.clipboard.writeText(button.dataset.copy || '').then(() => {
        button.textContent = 'copied';
        setTimeout(() => { button.textContent = 'copy'; }, 1200);
      });
    });
  </script>
</body>
</html>`;
}

function errorArtifactRel(kind, job, ext = null) {
  const rel = errorFile(kind, job);
  if (!ext) return rel;
  const suffix = ext.startsWith('.') ? ext : `.${ext}`;
  return rel.replace(/\.[^.]+$/, suffix);
}

export async function writeErrorArtifact(outDir, kind, job, { buffer, message, twin, attention = null } = {}) {
  const rel = buffer ? errorArtifactRel(kind, job) : errorArtifactRel(kind, job, '.txt');
  const abs = path.join(outDir, rel);
  await mkdir(path.dirname(abs), { recursive: true });
  if (buffer) await writeFile(abs, buffer);
  else {
    await writeFile(
      abs,
      [`${kind}`, `${job.id} ${job.viewportId} ${job.flow}`, message || '', twin ? `twin ${twin}` : '']
        .filter(Boolean)
        .join('\n') + '\n',
      'utf8',
    );
  }
  return {
    kind,
    file: rel,
    message: message || kind,
    twin: twin || null,
    id: job.id,
    fixtureId: job.fixtureId,
    viewport: job.viewportId,
    flow: job.flow,
    specimenRoute: job.specimenRoute,
    selector: job.selector,
    prepare: job.prepare,
    conditions: job.conditions,
    attention: attention || null,
  };
}

/** Fixtures and recipes a germ may name: parents, children, rooms. */
export function germSubjectSources() {
  return [
    COMPONENT_FIXTURES,
    REGION_ECOLOGY_FIXTURES,
    VIEWPORT_STILL_RECIPES,
    VIEWPORT_STILL_CHECKS,
    VIEWPORT_STILL_WANDERS,
  ];
}

/** The rooms a subject declares, by id, for germs read from a manifest. */
function germRoomsById() {
  const rooms = new Map();
  for (const list of germSubjectSources()) {
    for (const entry of list) {
      if (entry?.id && entry.layoutScenarios && !rooms.has(entry.id)) rooms.set(entry.id, [...entry.layoutScenarios]);
    }
  }
  return rooms;
}

/** germs.json, germs.spw, and the gallery that shows them, for one pack. */
export async function writeGermOutputs(outDir, manifest) {
  const rooms = germRoomsById();
  const subjects = germSubjectSources().flat();
  const captures = (manifest.captures || []).map((capture) => ({
    ...capture,
    layoutScenarios: capture.layoutScenarios
      || rooms.get(capture.id)
      || (capture.fixtureId ? rooms.get(capture.fixtureId) : null)
      || null,
  }));
  const germs = buildGerms(captures, {
    subjects,
    viewports: (manifest.viewports || []).map((v) => v.id),
  });
  const summary = summarizeGerms(germs);
  await writeFile(
    path.join(outDir, 'germs.json'),
    `${JSON.stringify({
      kind: 'visual-capture-germs',
      schema: germs[0]?.schema || null,
      at: manifest.at,
      run: manifest.run?.rel || null,
      note: 'Each still as a prompt: where it sits (within, holds, kin), what it leans on (assumes), and what may re-stage it (free). Pixels stay in the gitignored pack.',
      summary,
      germs,
    }, null, 2)}\n`,
  );
  await writeFile(
    path.join(outDir, 'germs.spw'),
    formatGermsSpw(germs, { at: manifest.at, run: manifest.run?.rel || '' }),
  );
  return { germs, summary };
}

/**
 * Commit a pack's stable germs to the capture root's own local repository.
 * Any pack under the default capture root is recorded (a run, or a rebuild of
 * one); a pack written elsewhere (--out to a scratch folder) is not. A
 * failure is reported and never fails the run, so the whole body sits inside
 * the try (a name a module split left behind once crashed every nightly
 * still here). `root` is the capture root; a test passes its own.
 */
export async function recordLedger(options, packDir, manifest, germs, { replace, root: given } = {}) {
  try {
    const root = given || DEFAULT_PACK_ROOT;
    const at = path.resolve(packDir);
    const inside = at === root || at.startsWith(`${root}${path.sep}`);
    if (!inside || options.noLedger || !germs.length) return;
    const result = await recordGermLedger(root, {
      profile: manifest.profile || manifest.run?.profile || 'capture',
      run: manifest.run?.rel || path.relative(root, packDir) || null,
      germs,
      replace,
      stamp: siteStamp(ROOT),
    });
    const drift = result.diff
      ? [
        result.diff.moved.length && `${result.diff.moved.length} moved (pixels:${result.diff.counts.pixels}, tokens:${result.diff.counts.tokens})`,
        result.diff.added.length && `${result.diff.added.length} added`,
      ].filter(Boolean).join(', ')
      : '';
    process.stdout.write(result.committed
      ? `[visual:germs] ledger ${result.sha} · ${result.entries.length} germs${drift ? ` · ${drift}` : ''} · git -C ${path.relative(ROOT, root)} log -p germs/\n`
      : '[visual:germs] ledger unchanged\n');
    return result;
  } catch (error) {
    process.stderr.write(`[visual:germs] ledger skipped: ${error.message}\n`);
    return null;
  }
}

/** The pack a no-Chrome step reads: an explicit --out, else the latest run. */
export async function resolvePackDir(packRoot, outExplicit) {
  if (outExplicit) return packRoot;
  try {
    const latest = JSON.parse(await readFile(path.join(packRoot, 'runs', 'latest.json'), 'utf8'));
    return path.join(packRoot, latest.path);
  } catch {
    return packRoot;
  }
}

export async function loadLatestErrorIds(packRoot) {
  try {
    const latest = JSON.parse(await readFile(path.join(packRoot, 'runs', 'latest.json'), 'utf8'));
    const manifestPath = path.join(packRoot, latest.path, 'manifest.json');
    const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
    return recaptureJobIds(manifest.errorArtifacts || []);
  } catch {
    return [];
  }
}

export async function readPriorManifest(outDir) {
  try {
    return JSON.parse(await readFile(path.join(outDir, 'manifest.json'), 'utf8'));
  } catch {
    return null;
  }
}

export async function existingCaptureFiles(outDir) {
  const files = new Set();
  async function walk(dir, prefix) {
    let entries = [];
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        await walk(path.join(dir, entry.name), rel);
        continue;
      }
      files.add(`captures/${rel}`);
    }
  }
  await walk(path.join(outDir, 'captures'), '');
  return files;
}

export async function hashSources(job) {
  const hashes = { snippet: '', css: '' };
  if (job.snippet) {
    try { hashes.snippet = sha8(await readFile(path.join(ROOT, job.snippet), 'utf8')); } catch { /* missing snippet recorded by contracts */ }
  }
  if (job.cssOwner) {
    try { hashes.css = sha8(await readFile(path.join(ROOT, job.cssOwner), 'utf8')); } catch { /* same */ }
  }
  return hashes;
}
