#!/usr/bin/env node
/**
 * plans-next — what can be picked up today, read from the plan tree
 * (.agents/plans/index.spw). Changes nothing.
 *
 *   npm run plans:next              every plan with no waits, by branch
 *   npm run plans:next -- waits     what waits on the creator, and for what
 *   npm run plans:next -- look      one branch
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { livePlanFolders, planTreeProblems, readPlanTree } from './lib/plan-tree.mjs';

const PLANS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '.agents', 'plans');
const plans = readPlanTree(fs.readFileSync(path.join(PLANS, 'index.spw'), 'utf8'));
const ask = process.argv[2] || '';
const branches = [...new Set(plans.map((plan) => plan.branch))];
if (ask && ask !== 'waits' && !branches.includes(ask)) {
  console.log(`No branch called ${ask}. There are: ${branches.join(', ')}, and waits.`);
  process.exit(1);
}

const shown = plans.filter((plan) => (ask === 'waits' ? plan.waits : ask ? plan.branch === ask : !plan.waits));
for (const branch of branches) {
  const rows = shown.filter((plan) => plan.branch === branch);
  if (!rows.length) continue;
  console.log(`\n${branch}`);
  for (const plan of rows) {
    console.log(`  ${plan.slug}\n    ${ask === 'waits' ? plan.waits : plan.next}${ask && ask !== 'waits' && plan.waits ? `  (waits: ${plan.waits})` : ''}`);
  }
}

const problems = planTreeProblems(plans, livePlanFolders(PLANS), (file) => fs.existsSync(path.join(PLANS, file)));
for (const problem of problems) console.log(`! ${problem}`);
console.log(`\n${plans.length} plans, ${plans.filter((plan) => !plan.waits).length} ready, ${plans.filter((plan) => plan.waits).length} waiting on the creator`);
process.exitCode = problems.length ? 1 : 0;
