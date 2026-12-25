/**
 * plan-tree — reads .agents/plans/index.spw: every live plan once, with its
 * next step and who it waits on. Shared by plans-next.mjs and its test.
 */

import fs from 'node:fs';
import path from 'node:path';

const BRANCH = /^\^"([a-z_]+)"\{/;
const LINE = /^\s+(\w+) = \.\{ at = ~"\.\/([^/"]+)\/([^"]+)", next = `([^`]+)`(?:, waits = `([^`]+)`)? \}/;

export function readPlanTree(text) {
  const plans = [];
  let branch = '';
  for (const line of text.split('\n')) {
    const opened = BRANCH.exec(line);
    if (opened) { [, branch] = opened; continue; }
    const hit = LINE.exec(line);
    if (hit) plans.push({ branch, slug: hit[2], file: hit[3], next: hit[4], waits: hit[5] || '' });
  }
  return plans;
}

export function livePlanFolders(plansDir) {
  return fs.readdirSync(plansDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && entry.name !== 'archive')
    .map((entry) => entry.name);
}

/** What the tree and the folders disagree about; empty when they agree. */
export function planTreeProblems(plans, folders, exists) {
  const slugs = plans.map((plan) => plan.slug);
  return [
    ...folders.filter((slug) => !slugs.includes(slug)).map((slug) => `${slug}/ has no line in the tree`),
    ...slugs.filter((slug, index) => slugs.indexOf(slug) !== index).map((slug) => `${slug} has two lines`),
    ...plans.filter((plan) => !exists(path.join(plan.slug, plan.file))).map((plan) => `${plan.slug}/${plan.file} is not there`),
  ];
}
