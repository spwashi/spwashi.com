#!/usr/bin/env node
/**
 * Project a Drift notice into one short file a light model can read.
 * Computation stays in the checks. This only keeps where, reason, and detail.
 *
 *   node scripts/drift-notice.mjs smoke < smoke.json
 *   node scripts/drift-notice.mjs citations < citations.json
 *   node scripts/drift-notice.mjs audit < audit.json
 *   node scripts/drift-notice.mjs subjects < subjects.txt
 *   node scripts/drift-notice.mjs assemble --sha <sha> --out notice.json \
 *     --smoke smoke-receipt.json --plans plan-receipt.json \
 *     --citations citations-receipt.json --audit audit-receipt.json \
 *     --attention attention-receipt.json --built built-receipt.json \
 *     --workers workers-receipt.json --subjects subjects.txt \
 *     --ledger ledger.json --ledger-out ledger.json --summary notice.md \
 *     [--checks smoke=success/0,attention=success/1] [--deploy deploy-receipt.json] \
 *     [--annotate] [--judge]
 *   node scripts/drift-notice.mjs carry --ledger ledger.json --job attention --base a,b
 *   node scripts/drift-notice.mjs slot --ledger ledger.json --fallback <UTC day>
 *   node scripts/drift-notice.mjs deploy --conclusion failure --sha <sha> \
 *     --jobs deploy-jobs.json --served deploy-served.json
 *   node scripts/drift-notice.mjs last      (npm run drift:last: the newest notice, no login)
 *
 * The ledger is what stays between runs (the workflow keeps it in the
 * Actions cache). A failure stays open until the check that found it runs
 * again without it. A still or a route that failed is carried into the next
 * runs (carry), so a rotation cannot turn it green. Each open failure is new
 * (first seen this run) or standing (seen before). Advisories and pending
 * worker deploys are decisions, not drift: they are listed apart and never
 * fail the run.
 *
 * The ledger also keeps the roster's place (rotation.day). Each scheduled run
 * (assemble --advance) records the slot it finished, and the next run takes
 * the slot after it (slot), so a late or skipped run cannot lose a room.
 *
 * The notice sets the run's color (--judge). Red asks for a look today: a
 * deploy that did not succeed, a check that did not finish, or a failure
 * first seen this run. A standing failure reddens only the weekly whole-month
 * run, so a known failure can neither redden every run nor fade. A check that
 * did not finish is the checker's failure, not the site's: its open failures
 * stay as they were. --annotate prints the notice as workflow annotations,
 * which the public API serves without a login.
 */

import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { nightlyDueSlot } from './lib/snapshots/nightly.mjs';

const CAP = { citations: 20, audit: 15, subjects: 30, plans: 20, attention: 8 };

function clip(value) {
  return String(value || '').replace(/\s+/g, ' ').trim().slice(0, 180);
}

export function smokeReceipt(summary = {}) {
  const results = Array.isArray(summary.results) ? summary.results : [];
  const failures = [];
  const routes = [];
  for (const row of results) {
    const where = row.route || '/';
    const reasons = Array.isArray(row.failureReasons) ? row.failureReasons : [];
    const ok = row.hardOk != null ? Boolean(row.hardOk) : Boolean(row.ok);
    routes.push({
      route: where,
      ok,
      wallMs: row.wallMs ?? null,
      settled: row.settled == null ? null : Boolean(row.settled),
      consoleErrorCount: row.consoleErrorCount || 0,
      overflowXFrames: row.overflowXFrames || 0,
    });
    if (ok) continue;
    let detail = '';
    if (reasons.includes('console-error') && row.consoleErrors?.[0]) detail = clip(row.consoleErrors[0]);
    else if (reasons.includes('horizontal-overflow')) detail = `${row.overflowXFrames || 0} frame`;
    else if (row.error) detail = clip(row.error);
    failures.push({
      where,
      reason: reasons[0] || (summary.degraded ? 'http-fallback' : 'navigation'),
      detail,
    });
  }
  return {
    schema: 'smoke-receipt.v0',
    ok: summary.ok != null ? Boolean(summary.ok) : failures.length === 0,
    failures,
    routes,
  };
}

export function citationReceipt(report = {}, cap = CAP.citations) {
  const findings = Array.isArray(report.findings) ? report.findings : [];
  const failing = findings.filter((row) => row.verdict === 'missing-file' || row.verdict === 'missing-anchor');
  return {
    schema: 'citation-receipt.v0',
    ok: failing.length === 0,
    scanned: report.scanned ?? null,
    pathRefs: report.pathRefs ?? null,
    failures: failing.slice(0, cap).map((row) => ({
      where: `${row.file}:${row.line}`,
      reason: row.verdict,
      detail: row.target,
    })),
    truncated: failing.length > cap,
  };
}

const SEVERITY = { critical: 0, high: 1, moderate: 2, low: 3, info: 4 };

export function auditReceipt(report = {}, { cap = CAP.audit, gate = 'moderate' } = {}) {
  if (report.error && !report.vulnerabilities) {
    const detail = typeof report.error === 'string' ? report.error : report.error.summary || report.error.message;
    return {
      schema: 'audit-receipt.v0',
      ok: false,
      failures: [{ where: 'npm-audit', reason: 'audit-error', detail: clip(detail) }],
      moderate: 0,
      truncated: false,
    };
  }
  const gateRank = SEVERITY[gate] ?? SEVERITY.moderate;
  const rows = [];
  for (const [name, info] of Object.entries(report.vulnerabilities || {})) {
    const severity = info?.severity || 'low';
    if ((SEVERITY[severity] ?? 9) > gateRank) continue;
    const via = Array.isArray(info.via) ? info.via.find((item) => item && typeof item === 'object') : null;
    rows.push({
      where: name,
      reason: severity,
      detail: clip(via?.title || info.range || ''),
    });
  }
  rows.sort((a, b) => (SEVERITY[a.reason] ?? 9) - (SEVERITY[b.reason] ?? 9) || a.where.localeCompare(b.where));
  const listed = rows.filter((row) => row.reason === 'critical' || row.reason === 'high');
  return {
    schema: 'audit-receipt.v0',
    ok: rows.length === 0,
    failures: listed.slice(0, cap),
    moderate: rows.filter((row) => row.reason === 'moderate').length,
    truncated: listed.length > cap,
  };
}

export function subjectsReceipt(text, cap = CAP.subjects) {
  const subjects = String(text || '').split('\n').map((line) => line.trim()).filter(Boolean);
  return {
    schema: 'subjects-receipt.v0',
    ok: true,
    failures: [],
    subjects: subjects.slice(0, cap),
    truncated: subjects.length > cap,
  };
}

/** Checks whose failures are drift: open until the same check runs clean. */
export const DRIFT_JOBS = Object.freeze(['smoke', 'attention', 'plans', 'citations', 'built']);

const JOB_NAMES = Object.freeze({
  smoke: 'Browser smoke',
  attention: 'Pocket attention',
  plans: 'Plan directory indexes',
  citations: '.spw citations',
  built: 'Built site modules',
  audit: 'Registry audit',
  workers: 'Worker deploys',
});

/** How to see a failure again on a laptop. */
export function reproduceCommand(job, where = '') {
  if (job === 'attention') return `node scripts/component-snapshots.mjs --stills --checks --viewports pocket${where ? ` --ids ${where}` : ''} --out <scratch>`;
  if (job === 'smoke') return where ? `npm run smoke:nav:ci -- --routes "${where}"` : 'npm run smoke:nav:ci';
  if (job === 'plans') return 'npm run plans:index:check';
  if (job === 'citations') return 'npm run spw:integrity';
  if (job === 'built') return 'npm run build && npm run check:built';
  if (job === 'audit') return 'npm audit (the creator reviews before any fix)';
  return '';
}

function emptyLedger() {
  return { schema: 'drift-ledger.v0', updated: '', sha: '', open: {}, decide: {}, cleared: [], rotation: null };
}

export function readLedger(value) {
  if (!value || typeof value !== 'object' || value.schema !== 'drift-ledger.v0') return emptyLedger();
  return {
    ...emptyLedger(),
    ...value,
    open: { ...(value.open || {}) },
    decide: { ...(value.decide || {}) },
    cleared: Array.isArray(value.cleared) ? value.cleared : [],
    rotation: value.rotation && typeof value.rotation === 'object' ? { ...value.rotation } : null,
  };
}

/** The roster slot this run takes: the one after the last slot a scheduled run finished. */
export function ledgerSlot(ledger, fallbackDay) {
  return nightlyDueSlot(readLedger(ledger).rotation, fallbackDay);
}

/** A still's failures may name a variant (about-opening-keys); carry the still asked for. */
function stillFor(where, ran = []) {
  const match = [...ran]
    .sort((a, b) => b.length - a.length)
    .find((id) => where === id || where.startsWith(`${id}-`));
  return match || where;
}

/** The base list plus whatever this job left open, base order first. */
export function carryList(ledger, job, base = []) {
  const out = [...base];
  for (const item of Object.values(readLedger(ledger).open)) {
    if (item.job !== job) continue;
    const name = item.carry || item.where;
    if (name && !out.includes(name)) out.push(name);
  }
  return out;
}

function failureKey(job, row) {
  return `${job}|${row.where}|${row.reason}`;
}

/**
 * Fold one run's receipts into the ledger. A job that did not run, or did not
 * finish, leaves its open failures alone. A rotating job (smoke, attention)
 * clears only what it ran; the others clear whatever they no longer list.
 * With advance (a scheduled run), a pocket attention check that finished
 * records its roster slot, so the next run takes the slot after it. A check
 * that did not finish leaves the place where it was, and its slot comes again.
 */
export function updateLedger(previous, jobs = {}, { date = '', sha = '', advance = false } = {}) {
  const before = readLedger(previous);
  const ledger = { ...emptyLedger(), updated: date, sha, open: {}, decide: {}, cleared: [...before.cleared], rotation: before.rotation };
  const slot = Number(jobs.month?.day);
  if (advance && jobs.attention && !jobs.attention.skipped && !jobs.attention.broke && Number.isInteger(slot) && slot >= 1) {
    ledger.rotation = { day: slot, date, sha };
  }
  const cleared = [];

  for (const job of DRIFT_JOBS) {
    const receipt = jobs[job];
    const priorForJob = Object.entries(before.open).filter(([, item]) => item.job === job);
    if (!receipt || receipt.skipped || receipt.broke) {
      for (const [key, item] of priorForJob) ledger.open[key] = item;
      continue;
    }
    const ran = job === 'attention'
      ? (jobs.month?.ids || [])
      : job === 'smoke'
        ? (receipt.routes || []).map((row) => row.route)
        : null;
    const failures = Array.isArray(receipt.failures) ? receipt.failures : [];
    const seen = new Set();
    for (const row of failures) {
      const key = failureKey(job, row);
      seen.add(key);
      const prior = before.open[key];
      ledger.open[key] = {
        job,
        where: row.where,
        reason: row.reason,
        detail: row.detail || '',
        reading: row.reading || '',
        carry: job === 'attention' ? stillFor(row.where, ran || []) : job === 'smoke' ? row.where : '',
        firstSeen: prior?.firstSeen || date,
        lastSeen: date,
        runs: (prior?.runs || 0) + 1,
      };
    }
    for (const [key, item] of priorForJob) {
      if (seen.has(key)) continue;
      const didRun = ran === null || ran.includes(item.carry || item.where);
      if (didRun) cleared.push({ key, job, where: item.where, reason: item.reason, firstSeen: item.firstSeen, cleared: date });
      else ledger.open[key] = item;
    }
  }

  for (const job of ['audit', 'workers']) {
    const receipt = jobs[job];
    const priorForJob = Object.entries(before.decide).filter(([, item]) => item.job === job);
    if (!receipt || receipt.skipped) {
      for (const [key, item] of priorForJob) ledger.decide[key] = item;
      continue;
    }
    const rows = job === 'audit' ? (receipt.failures || []) : (receipt.pending || []);
    for (const row of rows) {
      const key = failureKey(job, row);
      const prior = before.decide[key];
      ledger.decide[key] = {
        job,
        where: row.where,
        reason: row.reason,
        detail: row.detail || '',
        firstSeen: prior?.firstSeen || date,
        lastSeen: date,
      };
    }
  }

  ledger.cleared = [...cleared, ...ledger.cleared].slice(0, 12);
  const open = Object.entries(ledger.open).map(([key, item]) => ({ key, ...item, isNew: !before.open[key] }));
  const decide = Object.entries(ledger.decide).map(([key, item]) => ({ key, ...item, isNew: !before.decide[key] }));
  return { ledger, open, decide, cleared };
}

/**
 * How each check job ended, as the workflow passes it: the job's result and
 * its check step's exit code, "smoke=success/0,attention=success/1,built=skipped/".
 */
export function parseChecks(value = '') {
  const checks = {};
  for (const part of String(value || '').split(',')) {
    const [name = '', state = ''] = part.split('=');
    if (!name.trim()) continue;
    const [result = '', exit = ''] = state.split('/');
    checks[name.trim()] = { result: result.trim(), exit: /^\d+$/.test(exit.trim()) ? Number(exit.trim()) : null };
  }
  return checks;
}

/**
 * A check that did not finish is the checker's failure, not the site's: a
 * receipt its checker marked crashed, a failed or cancelled job, or a
 * completed job without a usable check result and receipt.
 */
export function brokenChecks(jobs = {}, checks = {}) {
  const broke = [];
  for (const job of DRIFT_JOBS) {
    const receipt = jobs[job];
    const { result = '', exit = null } = checks[job] || {};
    const present = Boolean(receipt && !receipt.skipped && Array.isArray(receipt.failures));
    const named = present && receipt.failures.length > 0;
    // Older attention receipts named a fatal error "capture" without a flag.
    const crash = job === 'attention' && present
      ? receipt.failures.find((row) => row.where === 'capture')
      : null;
    let detail = '';
    if (receipt?.crashed || crash) detail = clip((crash || receipt.failures?.[0])?.detail) || 'the checker crashed';
    else if (result === 'failure' || result === 'cancelled') detail = result === 'failure' ? 'the job failed' : 'the job was cancelled';
    else if (result === 'success' && exit === null) detail = 'the check did not report an exit code';
    else if (result === 'success' && !present) detail = `exit ${exit} without a receipt`;
    else if (result === 'success' && exit !== 0 && !named) detail = `exit ${exit} with no failure named`;
    else if (job === 'built' && result === 'success' && exit > 1) detail = clip(receipt.failures[0]?.detail) || `exit ${exit}`;
    if (detail) broke.push({ job, detail });
  }
  return broke;
}

/**
 * The deploy a run follows, from the Actions API: how it ended, the step it
 * stopped at, and the newest successful Pages deploy.
 */
export function deployReceipt({ conclusion = '', sha = '', jobs = {}, served = {} } = {}) {
  const settled = (state) => !state || state === 'success' || state === 'skipped';
  const failed = (rows = []) => rows.find((row) => row.conclusion === 'failure')
    || rows.find((row) => !settled(row.conclusion));
  const job = failed(jobs.jobs);
  const step = failed(job?.steps);
  const last = (Array.isArray(served.workflow_runs) ? served.workflow_runs : []).find((run) => run.conclusion === 'success');
  return {
    schema: 'deploy-receipt.v0',
    conclusion,
    sha,
    failedAt: step ? `${step.name}${step.conclusion === 'failure' ? '' : ` (${step.conclusion})`}` : job?.name || '',
    served: last?.head_sha || '',
  };
}

/** Where a deploy stopped and which commit last deployed successfully. */
export function deployLine(deploy) {
  if (!deploy?.conclusion || deploy.conclusion === 'success') return '';
  const how = deploy.conclusion === 'failure' ? 'Deploy failed' : `Deploy ${deploy.conclusion}`;
  return `${how}${deploy.failedAt ? ` at ${deploy.failedAt}` : ''}${deploy.served ? `; last successful Pages deploy ${deploy.served.slice(0, 8)}` : ''}`;
}

function plural(count, word) {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}

function daysSince(from, to) {
  const start = Date.parse(`${from}T00:00:00Z`);
  const end = Date.parse(`${to}T00:00:00Z`);
  return Number.isFinite(start) && Number.isFinite(end) ? Math.max(0, Math.round((end - start) / 86400000)) : null;
}

/**
 * Whether the run is red, and why. Red asks for a look today: a deploy that
 * did not succeed, a check that did not finish, or a failure first seen this
 * run. A standing failure reddens only the weekly whole-month run. Decisions
 * never redden it.
 */
export function noticeVerdict(folded, { broke = [], deploy = null, whole = false } = {}) {
  const open = folded?.open || [];
  const fresh = open.filter((item) => item.isNew);
  const standing = open.filter((item) => !item.isNew);
  const reasons = [];
  const deployed = deployLine(deploy);
  if (deployed) reasons.push(deployed);
  for (const item of broke) reasons.push(`${JOB_NAMES[item.job] || item.job} did not finish: ${item.detail}`);
  if (fresh.length) reasons.push(plural(fresh.length, 'new failure'));
  if (whole && standing.length) {
    const oldest = standing.map((item) => item.firstSeen).filter(Boolean).sort()[0];
    reasons.push(`${plural(standing.length, 'standing failure')} on the weekly run${oldest ? `, open since ${oldest}` : ''}`);
  }
  return { red: reasons.length > 0, reasons, fresh: fresh.length, standing: standing.length, broke: broke.length };
}

function verdictLine(verdict) {
  return verdict.red
    ? `Red: ${verdict.reasons.join('; ')}`
    : `Green: nothing new${verdict.standing ? `; ${plural(verdict.standing, 'standing failure')}` : ''}`;
}

function cell(value) {
  return String(value ?? '').replace(/\|/g, '\\|').replace(/\s+/g, ' ').trim();
}

/**
 * The notice as a page: what is open (new or standing, with how to see it
 * again), what waits on a decision, what cleared, and the day. The workflow
 * writes it to the run's summary, which reads without a login.
 */
export function noticeSummary(notice, folded, { month = null, subjects = null, workers = null } = {}) {
  const lines = [];
  const open = folded?.open || [];
  const decide = folded?.decide || [];
  const cleared = folded?.cleared || [];
  const sha = String(notice?.sha || '').slice(0, 8);
  const fresh = open.filter((item) => item.isNew).length;
  lines.push(`## Drift notice ${sha}`);
  lines.push('');
  const verdict = notice?.verdict;
  if (verdict) {
    lines.push(verdict.red
      ? `**Red:** ${verdict.reasons.join('; ')}.`
      : `**Green:** nothing new${verdict.standing ? `; ${plural(verdict.standing, 'standing failure')} below` : ''}.`);
    lines.push('');
  }
  const broke = notice?.broke || [];
  if (broke.length) {
    lines.push('### Checks that did not finish');
    lines.push('');
    for (const item of broke) {
      const command = reproduceCommand(item.job, item.job === 'attention' ? (month?.ids || []).join(',') : '');
      lines.push(`- ${JOB_NAMES[item.job] || item.job}: ${cell(item.detail)}${command ? ` · rerun \`${command}\`` : ''}`);
    }
    lines.push('');
  }
  lines.push(open.length
    ? `**${open.length} open** (${fresh} new, ${open.length - fresh} standing). A standing failure stays in tonight's run until it passes.`
    : '**Nothing open.**');
  lines.push('');
  if (open.length) {
    lines.push('| | check | where | reason | first seen | runs |');
    lines.push('| --- | --- | --- | --- | --- | --- |');
    const today = folded?.ledger?.updated || '';
    for (const item of open) {
      const reason = item.reading ? `${item.reason} (${item.reading})` : item.reason;
      const days = item.isNew ? null : daysSince(item.firstSeen, today);
      const age = item.isNew ? 'new' : days === null ? 'standing' : `standing ${plural(days, 'day')}`;
      lines.push(`| ${age} | ${JOB_NAMES[item.job] || item.job} | ${cell(item.where)} | ${cell(reason)} | ${item.firstSeen} | ${item.runs} |`);
    }
    lines.push('');
    lines.push('To see one again:');
    lines.push('');
    const commands = [...new Set(open.map((item) => reproduceCommand(item.job, item.carry || item.where)).filter(Boolean))];
    for (const command of commands) lines.push(`- \`${command}\``);
    lines.push('');
  }
  lines.push('### Waiting on a decision');
  lines.push('');
  if (decide.length) {
    for (const item of decide) {
      lines.push(`- ${item.isNew ? '**new** ' : ''}${JOB_NAMES[item.job] || item.job}: ${cell(item.where)} (${cell(item.reason)})${item.detail ? ` · ${cell(item.detail)}` : ''} · since ${item.firstSeen}`);
    }
  } else {
    lines.push('- Nothing.');
  }
  if (workers?.unprobed?.length) lines.push(`- Not fingerprinted yet: ${workers.unprobed.join(', ')}.`);
  if (workers?.unseen?.length) lines.push(`- Commits a fetch cannot see, which may be live: ${workers.unseen.map((row) => `${cell(row.where)} (${cell(row.detail)})`).join(', ')}.`);
  lines.push('');
  if (cleared.length) {
    lines.push('### Cleared this run');
    lines.push('');
    for (const item of cleared) lines.push(`- ${JOB_NAMES[item.job] || item.job}: ${cell(item.where)} (${cell(item.reason)}), open since ${item.firstSeen}`);
    lines.push('');
  }
  if (month) {
    lines.push('### The day');
    lines.push('');
    const carried = Array.isArray(month.carried) && month.carried.length ? ` · carried: ${month.carried.join(', ')}` : '';
    const scope = month.whole ? 'the whole month (weekly)' : `day ${month.day}`;
    lines.push(`Stills for ${scope}: ${(month.ids || []).join(', ')}${carried}`);
    if (subjects?.subjects?.length) {
      lines.push('');
      lines.push(`Since yesterday: ${subjects.subjects.length} commit(s).`);
    }
    lines.push('');
  }
  return `${lines.join('\n')}\n`;
}

const annotationData = (value) => String(value ?? '').replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
const annotationProperty = (value) => annotationData(value).replace(/:/g, '%3A').replace(/,/g, '%2C');
// GitHub keeps ten annotations of each kind a step.
const ANNOTATIONS_A_KIND = 10;
const NOTICE_TITLES = /^(?:Drift notice|Deploy|Check did not finish|New failure|Standing|Waiting on a decision|More)\b/;

function failureText(item) {
  const reason = item.reading ? `${item.reason} (${item.reading})` : item.reason;
  return `${JOB_NAMES[item.job] || item.job} · ${item.where} · ${reason}`;
}

/**
 * The notice as workflow annotations, which the public API serves without a
 * login: the headline first, then what made the run red as errors, standing
 * failures as warnings with their age, and decisions as notices. A kind past
 * ten ends with a count of the rest.
 */
export function noticeAnnotations(notice, folded, { date = '' } = {}) {
  const verdict = notice?.verdict || noticeVerdict(folded);
  const open = folded?.open || [];
  const kinds = { error: [], warning: [], notice: [] };
  const deployed = deployLine(notice?.deploy);
  if (deployed) kinds.error.push(['Deploy', deployed]);
  for (const item of notice?.broke || []) kinds.error.push(['Check did not finish', `${JOB_NAMES[item.job] || item.job}: ${item.detail}`]);
  for (const item of open.filter((row) => row.isNew)) kinds.error.push(['New failure', failureText(item)]);
  for (const item of open.filter((row) => !row.isNew)) {
    const days = daysSince(item.firstSeen, date);
    kinds.warning.push([days === null ? 'Standing' : `Standing ${plural(days, 'day')}`, `${failureText(item)} · open since ${item.firstSeen}`]);
  }
  for (const item of folded?.decide || []) {
    kinds.notice.push(['Waiting on a decision', `${JOB_NAMES[item.job] || item.job}: ${item.where} (${item.reason})${item.detail ? ` · ${item.detail}` : ''}`]);
  }
  const headlineKind = verdict.red ? 'error' : 'notice';
  const lines = [`::${headlineKind} title=${annotationProperty(`Drift notice ${String(notice?.sha || '').slice(0, 8)}`)}::${annotationData(verdictLine(verdict))}`];
  for (const [kind, rows] of Object.entries(kinds)) {
    const room = ANNOTATIONS_A_KIND - (kind === headlineKind ? 1 : 0);
    const kept = rows.length > room ? [...rows.slice(0, room - 1), ['More', `${rows.length - room + 1} more in the run's summary`]] : rows;
    for (const [title, message] of kept) lines.push(`::${kind} title=${annotationProperty(title)}::${annotationData(message)}`);
  }
  return lines;
}

/** owner/name from a GitHub remote address, or '' for any other host. */
export function repoOf(url = '') {
  const match = String(url).trim().match(/github\.com[:/]([^/\s]+)\/([^/\s]+?)(?:\.git)?\/?$/);
  return match ? `${match[1]}/${match[2]}` : '';
}

/**
 * The newest finished Drift notice, read as anyone can read it: the run, its
 * jobs, and the annotations on the Notice job's check run.
 */
export async function lastNotice(repo, fetchJson) {
  const runs = await fetchJson(`/repos/${repo}/actions/workflows/nightly.yml/runs?status=completed&per_page=1`);
  const run = runs?.workflow_runs?.[0];
  if (!run) return null;
  const jobs = (await fetchJson(`/repos/${repo}/actions/runs/${run.id}/jobs?per_page=30`))?.jobs || [];
  const notice = jobs.find((job) => job.name === 'Notice');
  const checkRun = notice?.check_run_url ? new URL(notice.check_run_url).pathname : notice ? `/repos/${repo}/check-runs/${notice.id}` : '';
  const annotations = checkRun ? await fetchJson(`${checkRun}/annotations?per_page=50`) : [];
  return { run, jobs, annotations: Array.isArray(annotations) ? annotations : [] };
}

const MARKS = { failure: '✖', warning: '⚠', notice: '·' };
// The API keeps its own order; the reader puts what made the run red first.
const WEIGHT = { failure: 0, warning: 1, notice: 2 };

/** A notice read from the API as a few lines: its headline, then its lines by weight, or the failed jobs of a run that wrote none. */
export function lastNoticeLines(read) {
  if (!read) return ['[drift:last] no finished Drift notice yet'];
  const { run, jobs = [], annotations = [] } = read;
  const color = run.conclusion === 'success' ? 'green' : run.conclusion === 'failure' ? 'red' : run.conclusion;
  const event = run.event === 'workflow_run' ? 'after a deploy' : run.event === 'schedule' ? 'scheduled' : run.event;
  const when = String(run.created_at || '').replace('T', ' ').slice(0, 16);
  const lines = [`[drift:last] Drift notice ${String(run.head_sha || '').slice(0, 8)} · ${event} · ${color} · ${when} UTC`];
  const ours = annotations.filter((row) => NOTICE_TITLES.test(row.title || ''));
  if (ours.length) {
    const headline = ours.filter((row) => row.title.startsWith('Drift notice'));
    const rest = ours.filter((item) => !headline.includes(item))
      .sort((a, b) => (WEIGHT[a.annotation_level] ?? 3) - (WEIGHT[b.annotation_level] ?? 3));
    for (const row of [...headline, ...rest]) {
      lines.push(`  ${MARKS[row.annotation_level] || '·'} ${row.title}: ${row.message}`);
    }
  } else {
    const failed = jobs.filter((job) => job.conclusion === 'failure');
    for (const job of failed) {
      const steps = (job.steps || []).filter((step) => step.conclusion === 'failure').map((step) => step.name);
      lines.push(`  ✖ ${job.name}${steps.length ? ` · ${steps.join('; ')}` : ''}`);
    }
    lines.push(failed.length ? '  (this run wrote no notice lines; read its summary)' : '  (this run wrote no notice lines)');
  }
  if (run.html_url) lines.push(`  ${run.html_url}`);
  return lines;
}

function gitOrigin() {
  try {
    return execFileSync('git', ['remote', 'get-url', 'origin'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch {
    return '';
  }
}

export function assembleNotice({ sha, jobs }) {
  const normalized = {};
  for (const [name, job] of Object.entries(jobs)) {
    normalized[name] = job || { ok: true, skipped: true, failures: [] };
  }
  // ok is drift only: an advisory or a pending worker deploy waits on a
  // decision and does not make the notice fail.
  const ok = Object.entries(normalized)
    .filter(([name]) => name !== 'audit' && name !== 'workers')
    .every(([, job]) => job.skipped || job.ok !== false);
  return { schema: 'drift-notice.v0', sha, ok, jobs: normalized };
}

function readStdin() {
  return readFileSync(0, 'utf8');
}

function flag(args, name) {
  const inline = args.find((arg) => arg.startsWith(`${name}=`));
  if (inline) return inline.slice(name.length + 1);
  const index = args.indexOf(name);
  return index === -1 ? null : args[index + 1] || '';
}

function readJsonFile(file) {
  if (!file) return null;
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

function main() {
  const [command, ...args] = process.argv.slice(2);
  let receipt;
  if (command === 'smoke') receipt = smokeReceipt(JSON.parse(readStdin() || '{}'));
  else if (command === 'citations') receipt = citationReceipt(JSON.parse(readStdin() || '{}'));
  else if (command === 'audit') receipt = auditReceipt(JSON.parse(readStdin() || '{}'));
  else if (command === 'subjects') receipt = subjectsReceipt(readStdin());
  else if (command === 'carry') {
    const base = String(flag(args, '--base') || '').split(',').map((item) => item.trim()).filter(Boolean);
    const list = carryList(readJsonFile(flag(args, '--ledger')), flag(args, '--job') || '', base);
    process.stdout.write(list.join(','));
    return;
  }
  else if (command === 'slot') {
    const fallback = Number(flag(args, '--fallback')) || new Date().getUTCDate();
    process.stdout.write(String(ledgerSlot(readJsonFile(flag(args, '--ledger')), fallback)));
    return;
  }
  else if (command === 'deploy') {
    receipt = deployReceipt({
      conclusion: flag(args, '--conclusion') || '',
      sha: flag(args, '--sha') || '',
      jobs: readJsonFile(flag(args, '--jobs')) || {},
      served: readJsonFile(flag(args, '--served')) || {},
    });
  }
  else if (command === 'last') {
    const repo = flag(args, '--repo') || repoOf(gitOrigin()) || 'spwashi/spwashi.com';
    const fetchJson = async (route) => {
      const response = await fetch(`https://api.github.com${route}`, {
        headers: { accept: 'application/vnd.github+json', 'user-agent': 'drift-notice-reader' },
      });
      if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
      return response.json();
    };
    return lastNotice(repo, fetchJson).then(
      (read) => process.stdout.write(`${lastNoticeLines(read).join('\n')}\n`),
      (error) => {
        process.stderr.write(`[drift:last] could not read the notice: ${error.message}\n`);
        process.exitCode = 1;
      },
    );
  }
  else if (command === 'assemble') {
    const subjectsFile = flag(args, '--subjects');
    let subjects = null;
    if (subjectsFile) {
      try {
        subjects = subjectsReceipt(readFileSync(subjectsFile, 'utf8'));
      } catch {
        subjects = null;
      }
    }
    receipt = assembleNotice({
      sha: flag(args, '--sha') || '',
      jobs: {
        smoke: readJsonFile(flag(args, '--smoke')),
        plans: readJsonFile(flag(args, '--plans')),
        citations: readJsonFile(flag(args, '--citations')),
        audit: readJsonFile(flag(args, '--audit')),
        attention: readJsonFile(flag(args, '--attention')),
        month: readJsonFile(flag(args, '--month')),
        built: readJsonFile(flag(args, '--built')),
        workers: readJsonFile(flag(args, '--workers')),
        subjects,
      },
    });
    const date = flag(args, '--date') || new Date().toISOString().slice(0, 10);
    // A check that did not finish keeps its open failures as they were.
    const broke = brokenChecks(receipt.jobs, parseChecks(flag(args, '--checks') || ''));
    for (const { job } of broke) receipt.jobs[job] = { ...receipt.jobs[job], broke: true };
    const folded = updateLedger(readJsonFile(flag(args, '--ledger')), receipt.jobs, { date, sha: receipt.sha, advance: args.includes('--advance') });
    receipt.open = folded.open;
    receipt.decide = folded.decide;
    receipt.cleared = folded.cleared;
    receipt.broke = broke;
    receipt.deploy = readJsonFile(flag(args, '--deploy'));
    receipt.verdict = noticeVerdict(folded, { broke, deploy: receipt.deploy, whole: Boolean(receipt.jobs.month?.whole) });
    const ledgerOut = flag(args, '--ledger-out');
    if (ledgerOut) {
      mkdirSync(path.dirname(path.resolve(ledgerOut)), { recursive: true });
      writeFileSync(ledgerOut, `${JSON.stringify(folded.ledger, null, 2)}\n`);
    }
    const summaryOut = flag(args, '--summary');
    if (summaryOut) {
      mkdirSync(path.dirname(path.resolve(summaryOut)), { recursive: true });
      writeFileSync(summaryOut, noticeSummary(receipt, folded, {
        month: receipt.jobs.month,
        subjects: receipt.jobs.subjects,
        workers: receipt.jobs.workers,
      }));
    }
    const out = flag(args, '--out');
    if (out) {
      mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
      writeFileSync(out, `${JSON.stringify(receipt, null, 2)}\n`);
    }
    if (args.includes('--annotate')) process.stdout.write(`${noticeAnnotations(receipt, folded, { date }).join('\n')}\n`);
    const failed = Object.entries(receipt.jobs)
      .filter(([, job]) => job && job.ok === false)
      .map(([name]) => name);
    process.stdout.write(`[drift-notice] ${verdictLine(receipt.verdict)} · ok=${receipt.ok}${failed.length ? ` failed=${failed.join(',')}` : ''}\n`);
    // --judge: the notice sets the run's color.
    if (args.includes('--judge') && receipt.verdict.red) process.exitCode = 1;
    return;
  } else {
    process.stderr.write('usage: drift-notice.mjs smoke|citations|audit|subjects|carry|slot|deploy|last|assemble\n');
    process.exitCode = 2;
    return;
  }
  process.stdout.write(`${JSON.stringify(receipt, null, 2)}\n`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main();
}
