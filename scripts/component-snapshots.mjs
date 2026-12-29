#!/usr/bin/env node
/**
 * Component + region ecology capture (zero new npm deps).
 *
 * QA track: device-reason viewports (pocket / fold / broadsheet) and their media queries.
 * Social track: unique content-fit cards plus named feed crops for posting.
 *
 * Output is a review pack: stills + manifest.json + precipitate.json + index.html.
 * Not a pixel-diff baseline system until a fixture opts into baseline ownership.
 *
 * Usage:
 *   npm run visual:capture -- --base http://127.0.0.1:4173
 *   npm run visual:ecology
 *   npm run visual:social -- --ids frame-card
 *   npm run visual:capture -- --dry-plan
 */


import { mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { COMPONENT_FIXTURES } from '../public/js/kernel/component-fixtures.js';
import { REGION_ECOLOGY_FIXTURES } from '../public/js/kernel/region-ecology-fixtures.js';
import {
  FLOWS,
  DEFAULT_QA_VIEWPORTS,
  SOCIAL_ASPECTS,
  VISIBILITY_LENSES,
  routePath,
  shouldSkipJob,
  fingerprintJob,
  buildCapturePlan,
  formatCapturePlanSpw,
  estimatePlanCost,
  isMissedSpecimen,
  isBlankStill,
  captureRecoverSettleMs,
  evaluateTimeoutMsFor,
  classifyCaptureFailure,
  attentionReceipt,
  reviewChapterFor,
  buildCaptureIndex,
  captureScriptOff,
  wanderBatch,
  loadWanderSpell,
  formatWanderReceipt,
  WANDER_DEFAULT_COUNT,
} from './lib/visual-capture-plan.mjs';
import { VIEWPORT_STILL_RECIPES } from './lib/viewport-still-recipes.mjs';
import {
  CAPTURE_PROFILES,
  DEFAULT_WALK_ROUTES,
  captureRunLayout,
  writeRunPointer,
  writeRunsIndex,
} from './lib/capture-profiles.mjs';
import { routeSubjectSelectors } from './lib/visual-capture-germs.mjs';
import {
  archiveKeptPack,
  writeArchiveIndex,
  pruneArchivePacks,
  sealWipToCommit,
  isArchiveOnly,
} from './lib/visual-capture-archive.mjs';
import {
  CdpSession,
  closePageTarget,
  createChromeProfileDir,
  installShutdown,
  isChromeSessionError,
  killProcessTree,
  navigateAndProbe,
  newPageTarget,
  openChrome,
  pickFreePort,
  pickViewports,
  resolveChrome,
  spawnDevServer,
  waitForHttp,
  sleep,
  ROOT,
} from './lib/chrome-headless-harness.mjs';
import { parseArgs, printHelp } from './lib/snapshots/cli.mjs';
import {
  captureQuery,
  applyScriptExecution,
  applyEmulatedMedia,
  awaitCaptureTheme,
  gitChangedFiles,
  layOutFramesForReal,
} from './lib/snapshots/measure.mjs';
import {
  galleryHtml,
  writeErrorArtifact,
  germSubjectSources,
  writeGermOutputs,
  recordLedger,
  resolvePackDir,
  loadLatestErrorIds,
  readPriorManifest,
  existingCaptureFiles,
  hashSources,
} from './lib/snapshots/outputs.mjs';
import {
  resolveJobViewport,
  capturePageWalk,
  applyCapturePrepare,
  isTargetGoneError,
  captureJob,
} from './lib/snapshots/prepare.mjs';

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    printHelp();
    process.exit(0);
  }

  const wanderBudget = options.budgetExplicit && options.maxNavs > 0 ? options.maxNavs : null;
  const wanderCount = options.count || CAPTURE_PROFILES.wander?.count || WANDER_DEFAULT_COUNT;
  const wander = options.profile === 'wander'
    ? wanderBatch({
      seed: options.seed ?? undefined,
      spell: loadWanderSpell(options.seed),
      // The receipt names only stills the budget will visit, so a replay never claims a dropped one.
      n: wanderBudget ? Math.min(wanderCount, wanderBudget) : wanderCount,
    })
    : null;
  if (wander && !wanderBudget && options.maxNavs > 0) options.maxNavs = Math.max(options.maxNavs, wander.n);
  if (wander) {
    // The receipt picks each still's frame; Chrome needs every one of them.
    options.viewports = wander.viewports;
    process.stderr.write(formatWanderReceipt(wander));
  }

  if (options.stills && options.checks && !options.ids?.length && !options.dryPlan && !wander) {
    process.stderr.write(
      '[visual:checks] full pocket pack is dear. Cheap: npm run sense -- ink about-opening\n',
    );
    process.stderr.write('[visual:checks] list fixtures: npm run sense -- ids\n');
  }

  if (isArchiveOnly(options)) {
    if (options.seal) {
      const sealed = await sealWipToCommit(options.out);
      process.stdout.write(
        `[visual:seal] ${sealed.sealed} file${sealed.sealed === 1 ? '' : 's'} → ${sealed.cluster || 'nothing'}\n`,
      );
    }
    if (options.prune) {
      const dropped = await pruneArchivePacks(options.out, options.retain);
      process.stdout.write(
        `[visual:prune] dropped ${dropped.length} cluster${dropped.length === 1 ? '' : 's'} · retain ${options.retain}\n`,
      );
    }
    await writeArchiveIndex(options.out);
    process.stdout.write(`[visual:archive] skim ${path.join(options.out, 'archive', 'index.html')}\n`);
    return 0;
  }

  if (options.rebuildGerms) {
    const dir = await resolvePackDir(options.out, options.outExplicit);
    const manifest = await readPriorManifest(dir);
    if (!manifest) {
      console.error(`[visual:germs] no manifest.json in ${path.relative(ROOT, dir) || dir}`);
      return 1;
    }
    const { germs, summary } = await writeGermOutputs(dir, manifest);
    const ledger = await recordLedger(options, dir, manifest, germs, { replace: false });
    await writeFile(path.join(dir, 'index.html'), galleryHtml(manifest, germs, { diff: ledger?.diff || null }));
    process.stdout.write(
      `[visual:germs] ${summary.germs} germs from ${path.relative(ROOT, dir)} · ${summary.read} read in the page · gallery ${path.join(dir, 'index.html')}\n`,
    );
    return 0;
  }

  if (typeof WebSocket === 'undefined') {
    console.error('[visual:capture] Node 22+ WebSocket required');
    process.exit(2);
  }

  const invalidFlows = options.flows.filter((f) => !FLOWS.includes(f));
  if (invalidFlows.length) {
    throw new Error(`Unknown flows: ${invalidFlows.join(', ')}. Use ${FLOWS.join(', ')}`);
  }
  const invalidAspects = options.aspects.filter((id) => !SOCIAL_ASPECTS[id]);
  if (invalidAspects.length) {
    throw new Error(`Unknown aspects: ${invalidAspects.join(', ')}. Use ${Object.keys(SOCIAL_ASPECTS).join(', ')}`);
  }
  const invalidLenses = options.lenses.filter((id) => !VISIBILITY_LENSES[id]);
  if (invalidLenses.length) {
    throw new Error(`Unknown lenses: ${invalidLenses.join(', ')}. Use ${Object.keys(VISIBILITY_LENSES).join(', ')}`);
  }
  if (!['jpeg', 'png'].includes(options.format)) {
    throw new Error('format must be jpeg or png');
  }

  const packRoot = options.out;
  let runLayout = null;
  if (!options.outExplicit && (options.stills || options.walk || options.profile)) {
    const profileName = options.profile
      || (options.walk && options.checks ? 'survey'
        : options.walk ? 'walk'
          : options.checks ? 'checks'
            : 'ambient');
    runLayout = captureRunLayout(packRoot, {
      profile: profileName,
      params: {
        viewports: options.viewports,
        stills: options.stills,
        checks: options.checks,
        walk: options.walk,
        routes: options.walkRoutes,
        seed: wander?.seed || null,
      },
    });
    options.out = runLayout.dir;
    process.stderr.write(`[visual:capture] run ${runLayout.rel}\n`);
  }

  if (options.retryErrors) {
    const retryIds = await loadLatestErrorIds(packRoot);
    if (!retryIds.length) {
      process.stderr.write('[visual:capture] no named misses in the latest pack\n');
      return 0;
    }
    options.ids = options.ids?.length
      ? options.ids.filter((id) => retryIds.includes(id))
      : retryIds;
    process.stderr.write(`[visual:capture] retry ${options.ids.join(', ')}\n`);
  }

  const qaViewports = pickViewports(options.viewports, { fallback: [...DEFAULT_QA_VIEWPORTS] });
  const changedFiles = options.changed ? gitChangedFiles() : null;
  const plan = buildCapturePlan({
    componentFixtures: COMPONENT_FIXTURES,
    ecologyFixtures: REGION_ECOLOGY_FIXTURES,
    flows: options.flows,
    viewports: qaViewports,
    aspects: options.aspects,
    ids: options.ids,
    maxNavs: options.maxNavs || 0,
    themeViewport: options.themeViewport || null,
    seats: options.seats,
    includeComponents: !options.noComponents,
    includeEcology: options.ecology,
    includeSocial: options.social || options.precipitate,
    includeQa: !options.socialOnly,
    includeStills: options.stills,
    includeChecks: options.checks,
    includeWalk: options.walk,
    walkRoutes: options.walkRoutes || DEFAULT_WALK_ROUTES,
    maxSlices: options.maxSlices || 8,
    stillRecipes: VIEWPORT_STILL_RECIPES,
    format: options.format,
    changedFiles,
    lenses: options.lenses,
    wander,
  });

  if (!plan.jobs.length) throw new Error('No capture jobs selected');

  // Every known subject on a route, so a still can name what holds it and what it holds.
  const germSources = germSubjectSources();
  const subjectsByRoute = routeSubjectSelectors(germSources);
  for (const job of plan.jobs) {
    if (!job.specimenRoute || job.canvas === 'card') continue;
    job.germSubjects = subjectsByRoute.get(routePath(job.specimenRoute)) || [];
  }

  const cost = estimatePlanCost(plan.jobs);
  process.stderr.write(
    `[visual:capture] ${plan.summary.jobs} jobs · ${cost.learn}\n`,
  );

  if (options.dryPlan) {
    if (options.json) {
      process.stdout.write(`${JSON.stringify({ run: runLayout, wander, summary: plan.summary, cost, jobs: plan.jobs }, null, 2)}\n`);
    } else {
      if (runLayout) process.stdout.write(`run = \`${runLayout.rel}\`\n`);
      if (wander) process.stdout.write(`seed = \`${wander.seed}\`\n`);
      process.stdout.write(formatCapturePlanSpw(plan, { cost }));
    }
    return 0;
  }

  const prior = options.keep ? await readPriorManifest(options.out) : null;
  const priorFingerprints = new Set((prior?.captures || []).map((c) => c.fingerprint).filter(Boolean));
  const existingFiles = options.keep ? await existingCaptureFiles(options.out) : new Set();

  const hashedJobs = [];
  for (const job of plan.jobs) {
    const hashes = await hashSources(job);
    job.fingerprint = fingerprintJob(job, hashes);
    hashedJobs.push(job);
  }
  const runnable = hashedJobs.filter((job) => !shouldSkipJob(job, { priorFingerprints, existingFiles }));
  const skipped = hashedJobs.length - runnable.length;
  if (skipped) process.stderr.write(`[visual:capture] skip ${skipped} unchanged\n`);

  const chromePath = await resolveChrome(options.chrome);
  if (!chromePath) throw new Error('Chrome/Chromium not found; set CHROME_PATH or --chrome');

  let base = options.base ? options.base.replace(/\/$/, '') : null;
  let devChild = null;
  let chromeChild = null;
  let userDataDir = null;
  const debugPort = 9333 + Math.floor(Math.random() * 400);
  const shutdown = installShutdown([
    () => killProcessTree(chromeChild),
    () => killProcessTree(devChild),
  ]);

  const capturesDir = path.join(options.out, 'captures');
  if (!options.keep) await rm(capturesDir, { recursive: true, force: true }).catch(() => {});
  await mkdir(capturesDir, { recursive: true });

  const captures = [];
  const errors = [];
  const errorArtifacts = [];
  const snippetCache = new Map();
  const captureHashes = new Map();

  try {
    if (!base) {
      const port = options.port > 0 ? options.port : await pickFreePort();
      process.stderr.write(`[visual:capture] starting dev-server on ${port}…\n`);
      const spawned = spawnDevServer(port);
      devChild = spawned.child;
      base = await spawned.ready;
    } else {
      await waitForHttp(base);
    }
    process.stderr.write(`[visual:capture] base ${base}\n`);
    process.stderr.write(`[visual:capture] out ${options.out} · ${options.format}\n`);

    userDataDir = await createChromeProfileDir('spw-visual-cap-');
    chromeChild = await openChrome(chromePath, userDataDir, debugPort);
    let target = await newPageTarget(debugPort);
    let session = new CdpSession(target.webSocketDebuggerUrl);
    await session.open();

    async function recoverChrome(reason = 'chrome wedged') {
      process.stderr.write(`  ~ ${reason}, restart chrome\n`);
      try { session.close(); } catch { /* ignore */ }
      try { await closePageTarget(debugPort, target); } catch { /* ignore */ }
      killProcessTree(chromeChild);
      await sleep(400);
      try {
        chromeChild = await openChrome(chromePath, userDataDir, debugPort);
      } catch {
        userDataDir = await createChromeProfileDir('spw-visual-cap-');
        chromeChild = await openChrome(chromePath, userDataDir, debugPort);
      }
      target = await newPageTarget(debugPort);
      session = new CdpSession(target.webSocketDebuggerUrl);
      await session.open();
    }

    async function recoverPage(reason = 'target closed') {
      process.stderr.write(`  ~ ${reason}, new page target\n`);
      try { session.close(); } catch { /* ignore */ }
      try { await closePageTarget(debugPort, target); } catch { /* ignore */ }
      try {
        target = await newPageTarget(debugPort);
        session = new CdpSession(target.webSocketDebuggerUrl);
        await session.open();
      } catch (err) {
        if (!isChromeSessionError(err)) throw err;
        await recoverChrome('page target failed');
      }
    }

    async function failJobs(jobs, err) {
      for (const job of jobs) {
        const kind = classifyCaptureFailure(err, job);
        const artifact = await writeErrorArtifact(options.out, kind, job, {
          message: `${job.id}@${job.viewportId}/${job.aspect || 'qa'} ${job.flow}: ${err.message}`,
          attention: err.attention || null,
        });
        errorArtifacts.push(artifact);
        errors.push(artifact.message);
        process.stderr.write(`  ! ${kind} ${artifact.file}\n`);
      }
    }

    try {
      const runnableSet = new Set(runnable);
      const groups = plan.groups.map((group) => ({
        ...group,
        jobs: group.jobs.filter((job) => runnableSet.has(job)),
      })).filter((group) => group.jobs.length);

      for (const group of groups) {
        try {
        const viewport = resolveJobViewport(group.jobs[0], qaViewports);

        async function navSpecimen(job, jobViewport) {
          const specimenUrl = captureQuery(new URL(routeHref(group.route || job.specimenRoute, base), `${base}/`).href, job);
          const scriptOff = captureScriptOff(job.conditions || {});
          await applyScriptExecution(session, job.conditions || {});
          await applyEmulatedMedia(session, job.conditions || {});
          // Scripts off never reports runtime-ready; settle once, briefly, and read the HTML.
          await navigateAndProbe(session, {
            url: specimenUrl,
            viewport: jobViewport,
            settleMs: scriptOff ? 1500 : captureRecoverSettleMs(options.settleMs),
            timeoutMs: options.timeoutMs,
            retries: 1,
            partialGraceMs: scriptOff ? 0 : 2000,
            observationMs: scriptOff ? 0 : undefined,
          });
          // With execution disabled, timers and rAF never fire, so the measure
          // probes (which await them) hang to their timeout. The parser has
          // already skipped the page's scripts, and they do not run on re-enable
          // (checked: inline, module and defer), so the page stays JS-off.
          if (scriptOff) await applyScriptExecution(session, {});
          await awaitCaptureTheme(session, job.conditions || {}, evaluateTimeoutMsFor(job));
          await layOutFramesForReal(session);
        }

        async function shotWithRecover(job, jobViewport) {
          const run = () => captureJob(session, job, {
            base,
            viewport: jobViewport,
            format: options.format,
            quality: options.quality,
            snippetCache,
          });
          try {
            return await run();
          } catch (firstErr) {
            if (isChromeSessionError(firstErr) && group.canvas === 'specimen') {
              await recoverChrome('chrome wedged');
              await navSpecimen(job, jobViewport);
              return await run();
            }
            if (!isTargetGoneError(firstErr) || group.canvas !== 'specimen') throw firstErr;
            await recoverPage('target closed');
            await navSpecimen(job, jobViewport);
            return await run();
          }
        }

        if (group.canvas === 'specimen') {
          process.stderr.write(`[visual:capture] nav ${group.key}\n`);
          try {
            await navSpecimen(group.jobs[0], viewport);
          } catch (navErr) {
            process.stderr.write(`  ! nav ${group.key}: ${navErr.message}\n`);
            if (isChromeSessionError(navErr)) {
              try { await recoverChrome('chrome wedged'); } catch (restartErr) {
                await failJobs(group.jobs, restartErr);
                continue;
              }
              try {
                await navSpecimen(group.jobs[0], viewport);
              } catch (retryErr) {
                await failJobs(group.jobs, retryErr);
                continue;
              }
            } else {
              await failJobs(group.jobs, navErr);
              continue;
            }
          }
        }

        for (const job of group.jobs) {
          const jobViewport = resolveJobViewport(job, qaViewports);
          try {
            if (job.walk) {
              try {
                await applyCapturePrepare(session, job);
              } catch {
                // walk still proceeds
              }
              const slices = await capturePageWalk(session, job, {
                viewport: jobViewport,
                format: options.format,
                quality: options.quality,
              });
              for (const slice of slices) {
                const abs = path.join(options.out, slice.file);
                if (isBlankStill(slice.buffer, job, null)) {
                  const artifact = await writeErrorArtifact(options.out, 'blank', { ...job, file: slice.file }, {
                    buffer: slice.buffer,
                    message: `Blank: ${slice.file} (${slice.buffer.length}B)`,
                  });
                  errorArtifacts.push(artifact);
                  errors.push(artifact.message);
                  process.stderr.write(`  ! blank ${artifact.file} (${slice.buffer.length}B)\n`);
                  continue;
                }
                await mkdir(path.dirname(abs), { recursive: true });
                await writeFile(abs, slice.buffer);
                captures.push({
                  id: `${job.id}--${String(slice.y).padStart(5, '0')}`,
                  fixtureId: job.fixtureId,
                  label: job.label,
                  kind: job.kind,
                  track: job.track,
                  flow: job.flow,
                  walk: true,
                  viewport: job.viewportId,
                  file: slice.file,
                  scrollY: slice.y,
                });
                process.stderr.write(`  ${job.track} ${job.id} y=${slice.y} ${job.viewportId} -> ${slice.file}\n`);
              }
              continue;
            }
            let shot = await shotWithRecover(job, jobViewport);
            if (isBlankStill(shot.buffer, job, shot.clip) && group.canvas === 'specimen') {
              process.stderr.write(`  ~ blank, recapture ${job.id}\n`);
              await recoverPage('blank still');
              await navSpecimen(job, jobViewport);
              shot = await captureJob(session, job, {
                base,
                viewport: jobViewport,
                format: options.format,
                quality: options.quality,
                snippetCache,
              });
            }
            const abs = path.join(options.out, job.file);
            if (isBlankStill(shot.buffer, job, shot.clip)) {
              const artifact = await writeErrorArtifact(options.out, 'blank', job, {
                buffer: shot.buffer,
                message: `Blank: ${job.file} (${shot.buffer.length}B)`,
              });
              errorArtifacts.push(artifact);
              errors.push(artifact.message);
              process.stderr.write(`  ! blank ${artifact.file} (${shot.buffer.length}B)\n`);
              continue;
            }
            if (isMissedSpecimen(job, shot.box)) {
              const artifact = await writeErrorArtifact(options.out, 'miss', job, {
                buffer: shot.buffer,
                message: `Miss: ${job.file} clipped shell chrome instead of ${job.selector}`,
              });
              errorArtifacts.push(artifact);
              errors.push(artifact.message);
              process.stderr.write(`  ! miss ${artifact.file}\n`);
              continue;
            }
            await mkdir(path.dirname(abs), { recursive: true });
            await writeFile(abs, shot.buffer);
            if (captureHashes.has(shot.sha256)) {
              const twin = captureHashes.get(shot.sha256);
              const artifact = await writeErrorArtifact(options.out, 'collision', job, {
                buffer: shot.buffer,
                message: `Collision: ${job.file} identical to ${twin}`,
                twin,
              });
              errorArtifacts.push(artifact);
              errors.push(artifact.message);
              process.stderr.write(`  ! collision ${artifact.file} twin of ${twin}\n`);
            }
            captureHashes.set(shot.sha256, job.file);
            captures.push({
              id: job.id,
              fixtureId: job.fixtureId,
              label: job.label,
              kind: job.kind,
              track: job.track,
              flow: job.flow,
              viewport: job.viewportId,
              aspect: job.aspect,
              ratioLabel: shot.ratioLabel,
              seat: job.seat,
              media: job.media,
              wonder: job.wonder,
              synergy: job.synergy || null,
              sizeReason: job.sizeReason,
              sizeToken: job.sizeToken,
              lens: job.lens || null,
              pretext: shot.pretext,
              measurementError: shot.measurementError,
              composition: shot.composition,
              captureOccupancy: shot.captureOccupancy,
              attention: shot.stillAttention || null,
              subjectFit: shot.subjectFit || null,
              still: Boolean(job.still),
              chapter: job.chapter || reviewChapterFor(job),
              liminality: job.liminality || null,
              captureExpression: shot.captureExpression,
              componentExpression: shot.componentExpression,
              componentExpressionSource: shot.componentExpressionSource,
              germContext: shot.germContext || null,
              hint: shot.hint,
              prompt: shot.prompt,
              prompts: shot.prompts,
              file: job.file,
              fingerprint: job.fingerprint,
              sha256: shot.sha256,
              clip: shot.clip,
              semantics: shot.semantics,
              textPreview: shot.textPreview,
              selector: job.selector,
              specimenRoute: job.specimenRoute,
              prepare: job.prepare,
              conditions: job.conditions,
              publish: job.publish,
              alt: [
                job.label,
                job.track,
                job.aspect || job.viewportId,
                job.wonder,
              ].filter(Boolean).join(' — '),
              ms: shot.ms,
            });
            process.stderr.write(`  ${job.track} ${job.id} ${job.aspect || job.viewportId} ${job.flow} ${shot.ms}ms -> ${job.file}\n`);
          } catch (err) {
            const kind = classifyCaptureFailure(err, job);
            const artifact = await writeErrorArtifact(options.out, kind, job, {
              message: `${job.id}@${job.viewportId}/${job.aspect || 'qa'} ${job.flow}: ${err.message}`,
              attention: err.attention || null,
            });
            errorArtifacts.push(artifact);
            errors.push(artifact.message);
            process.stderr.write(`  ! ${kind} ${artifact.file}\n`);
            if (group.canvas === 'specimen' && (kind === 'gone' || kind === 'failed')) {
              try {
                if (isChromeSessionError(err)) await recoverChrome('chrome wedged');
                else await recoverPage(kind === 'gone' ? 'target closed' : 'capture failed');
              } catch { /* ignore */ }
            }
          }
        }
        } catch (groupErr) {
          process.stderr.write(`[visual:capture] group ${group.key}: ${groupErr.message}\n`);
          if (isChromeSessionError(groupErr)) {
            try { await recoverChrome('group crashed'); } catch { /* ignore */ }
          }
          const pending = group.jobs.filter((job) => !captures.some((c) => c.id === job.id && c.viewport === job.viewportId));
          await failJobs(pending, groupErr);
        }
      }
    } finally {
      session.close();
      try { await closePageTarget(debugPort, target); } catch { /* ignore */ }
    }

    const manifest = {
      at: new Date().toISOString(),
      kind: 'visual-capture-pack',
      run: runLayout,
      profile: options.profile || runLayout?.profile || null,
      tracks: {
        qa: 'Device-reason viewports and media queries — packing proof',
        social: 'Unique content-fit cards and named feed crops — posting / intrigue',
      },
      base,
      chrome: chromePath,
      format: options.format,
      flows: options.flows,
      viewports: qaViewports.map((v) => ({ id: v.id, width: v.width, height: v.height })),
      aspects: options.aspects,
      wander,
      summary: plan.summary,
      skipped,
      captures,
      errors,
      errorArtifacts,
      counts: {
        captures: captures.length,
        errors: errorArtifacts.length,
        skipped,
        byTrack: {
          qa: captures.filter((c) => c.track === 'qa').length,
          social: captures.filter((c) => c.track === 'social').length,
        },
      },
    };

    const captureIndex = buildCaptureIndex({ captures, errorArtifacts });
    manifest.index = captureIndex;
    await mkdir(options.out, { recursive: true });
    await writeFile(path.join(options.out, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
    await writeFile(
      path.join(options.out, 'attention-receipt.json'),
      `${JSON.stringify(attentionReceipt({ errorArtifacts, captures }), null, 2)}\n`,
    );
    await writeFile(path.join(options.out, 'index.json'), `${JSON.stringify(captureIndex, null, 2)}\n`);
    const { germs, summary: germSummary } = await writeGermOutputs(options.out, manifest);
    // A full profile run replaces its ledger; --ids, --changed and retries update their own germs.
    const ledger = await recordLedger(options, options.out, manifest, germs, {
      replace: !options.ids?.length && !options.changed && !options.retryErrors,
    });
    await writeFile(path.join(options.out, 'index.html'), galleryHtml(manifest, germs, { diff: ledger?.diff || null }));
    if (runLayout) {
      await writeFile(
        path.join(options.out, 'profile.json'),
        `${JSON.stringify({
          profile: runLayout.profile,
          runId: runLayout.runId,
          day: runLayout.day,
          stills: options.stills,
          checks: options.checks,
          walk: options.walk,
          routes: options.walkRoutes || null,
          viewports: options.viewports,
          ...(wander ? { seed: wander.seed, count: wander.n, wander } : {}),
        }, null, 2)}\n`,
      );
      await writeRunPointer(packRoot, runLayout, {
        at: manifest.at,
        stills: captures.length,
        errors: errorArtifacts.length,
      });
      await writeRunsIndex(packRoot);
    } else {
      const archiveStamp = await archiveKeptPack(options.out, manifest, captures, errorArtifacts);
      if (archiveStamp) {
        process.stderr.write(`[visual:capture] archived archive/${archiveStamp}\n`);
      }
    }
    if (options.prune) {
      const dropped = await pruneArchivePacks(options.out, options.retain);
      if (dropped.length) {
        process.stderr.write(`[visual:capture] pruned ${dropped.length} older archive pack${dropped.length === 1 ? '' : 's'}\n`);
      }
    }
    await writeFile(
      path.join(options.out, 'pipeline.json'),
      `${JSON.stringify({
        kind: 'visual-capture-pipeline-pointer',
        at: manifest.at,
        gallery: 'index.html',
        archive: 'archive/',
        manifest: 'manifest.json',
        precipitate: 'precipitate.json',
        review: 'review.json',
        germs: 'germs.json',
        germsSpw: 'germs.spw',
        capturesDir: 'captures/',
        publishHints: {
          qa: 'device-reason packing, layout QA, agent briefs',
          social: 'unique component cards, feed crops, OG stills',
          ecology: 'seat tropes, leftover wrap, years packing',
        },
      }, null, 2)}\n`,
    );

    const stills = (options.precipitate ? captures : captures.filter((c) => c.track === 'social')).map((c) => ({
      id: c.fixtureId || c.id,
      kind: c.kind,
      track: c.track,
      flow: c.flow,
      aspect: c.aspect || 'fit',
      ratioLabel: c.ratioLabel,
      seat: c.seat,
      file: c.file,
      sha256: c.sha256,
      selector: c.selector,
      expression: c.captureExpression,
      componentExpression: c.componentExpression,
      componentExpressionSource: c.componentExpressionSource,
      semantics: c.semantics,
      composition: c.composition,
      pretext: c.pretext,
      measurementError: c.measurementError,
      occupancy: c.captureOccupancy,
      attention: c.attention,
      wonder: c.wonder,
      prompt: c.prompt || c.wonder,
      prompts: c.prompts,
      sizeReason: c.sizeReason,
      sizeToken: c.sizeToken,
      synergy: c.synergy,
      alt: c.alt,
    }));
    await writeFile(
      path.join(options.out, 'precipitate.json'),
      `${JSON.stringify({
        kind: 'visual-precipitate',
        at: manifest.at,
        format: options.format,
        note: 'Named stills + hashes. Binaries stay in the gitignored pack. Do not commit goldens.',
        stills,
      }, null, 2)}\n`,
    );

    const review = captures
      .filter((c) => c.hint)
      .map((c) => ({
        id: c.fixtureId || c.id,
        track: c.track,
        flow: c.flow,
        viewport: c.viewport,
        aspect: c.aspect,
        sizeReason: c.sizeReason,
        sizeToken: c.sizeToken,
        wrap: c.pretext?.wrap || null,
        widthClass: c.pretext?.widthClass || null,
        occupancy: c.captureOccupancy?.occupancy || null,
        occupancyReason: c.captureOccupancy?.reason || null,
        attention: c.attention?.verdict || null,
        attentionReason: c.attention?.reason || null,
        expression: c.captureExpression,
        hint: c.hint,
        prompt: c.prompt || c.wonder,
        next: 'smallest honest patch, then npm run visual:capture -- --changed --keep',
      }));
    await writeFile(
      path.join(options.out, 'review.json'),
      `${JSON.stringify({
        kind: 'visual-review-loop',
        at: manifest.at,
        loop: ['capture', 'review gallery + hints', 'enhance smallest surface', '--changed recapture', 'precipitate lock'],
        open: review.length,
        items: review,
      }, null, 2)}\n`,
    );

    if (options.json) {
      process.stdout.write(`${JSON.stringify(manifest, null, 2)}\n`);
    } else {
      process.stdout.write(
        `[visual:capture] ${captures.length} stills · ${skipped} skipped · ${errors.length} errors · gallery ${path.join(options.out, 'index.html')}\n`,
      );
      if (germSummary.germs) {
        const linked = germSummary.germs - germSummary.connected.alone;
        process.stdout.write(
          `[visual:germs] ${germSummary.germs} germs · ${linked} linked to another still · ${germSummary.writtenBy} lean on runtime-written attributes · ${path.join(options.out, 'germs.json')}\n`,
        );
      }
      if (errors.length) {
        for (const err of errors) process.stderr.write(`  ! ${err}\n`);
      }
    }
    return errors.length ? 1 : 0;
  } catch (error) {
    console.error('[visual:capture] fatal', error);
    try {
      await mkdir(options.out, { recursive: true });
      // crashed: the checker broke, which the Drift notice keeps apart from a still that missed.
      await writeFile(
        path.join(options.out, 'attention-receipt.json'),
        `${JSON.stringify({
          ...attentionReceipt({
            errorArtifacts: [{
              id: 'capture',
              kind: classifyCaptureFailure(error),
              message: error?.message || String(error),
            }],
          }),
          crashed: true,
        }, null, 2)}\n`,
      );
    } catch { /* the log line above is the remaining record */ }
    return 1;
  } finally {
    shutdown();
    killProcessTree(chromeChild);
    killProcessTree(devChild);
    if (userDataDir) await rm(userDataDir, { recursive: true, force: true }).catch(() => {});
  }
}

function routeHref(route, base) {
  if (!route) return `${base}/`;
  return route.startsWith('http') ? route : route;
}

// Exit once stdout drains: a piped --json plan is longer than one pipe buffer.
main().then((code) => {
  process.exitCode = code ?? 0;
  process.stdout.write('', () => process.exit(process.exitCode));
});
