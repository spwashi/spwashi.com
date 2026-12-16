import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { canvasHref } from '../../public/js/kernel/ecosystem-links.js';
import { parse } from '../../public/js/semantic/spw-workbench-reader.js';
import { investigations } from './investigations.js';

function readSlots(source) {
  const { ast, completeness } = parse(source);
  const expression = ast?.expression?.expressions?.[0];
  if (!completeness?.complete || expression?.type !== 'Expression') return {};
  const slots = [
    ['Subject', expression.terms?.[0]], ['Mode', expression.frame],
    ['Body', expression.body], ['Scene', expression.scope], ['Projection', expression.capsule],
  ];
  return Object.fromEntries(slots.filter(([, node]) => node?.span).map(([label, node]) => [
    label, source.slice(node.span.start.offset, node.span.end.offset),
  ]));
}

export async function investigationData(workspace) {
  const entries = await Promise.all(Object.entries(investigations).map(async ([id, item]) => {
    const plan = await readFile(join(workspace, item.plan), 'utf8').catch(error => {
      if (error.code !== 'ENOENT') throw error;
      return '';
    });
    const lines = plan.split(/\r?\n/);
    const field = item.planField || 'expression';
    const fieldLine = lines.findIndex(line => line.trimStart().startsWith(field + ' = '));
    const raw = fieldLine < 0 ? '' : lines[fieldLine].slice(lines[fieldLine].indexOf('=') + 1).trim();
    const parsed = raw ? parse(raw) : null;
    const usesPlanExpression = field === 'expression' && parsed?.success && parsed.completeness?.complete;
    const planned = usesPlanExpression ? raw : item.planned;
    let commit = '';
    try {
      commit = execFileSync('git', ['log', '-1', '--format=%s', item.change, '--'], {
        cwd: workspace, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
      }).trim().replace(/^\S+\s+/, '');
    } catch {
      // The pinned change may be missing in a shallow checkout.
    }
    return [id, {
      commit,
      review: lines.find(line => line.startsWith('# Review '))?.slice('# Review '.length),
      field: raw ? { name: field, line: fieldLine + 1, raw } : null,
      planned,
      planExpression: Boolean(usesPlanExpression),
      slots: [readSlots(planned), readSlots(item.observed)],
      plannedHref: canvasHref(planned),
      observedHref: canvasHref(item.observed),
    }];
  }));
  return Object.fromEntries(entries);
}

export const reviewPaths = new Set(Object.values(investigations).flatMap(item =>
  [item.plan, ...item.sources.map(([, path]) => path)]));
