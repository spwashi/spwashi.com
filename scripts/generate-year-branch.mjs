#!/usr/bin/env node
/**
 * generate-year-branch.mjs: draw the figure that opens /newyear/.
 *
 * One line of grains. It goes round once for the year that is ending, one
 * cluster for each day something was committed here, then leaves the ring at
 * the top, on January 1, as a branch with a flower for every day until Lunar
 * New Year, when it comes to a second ring: the sun that day, behind the moon.
 *
 * What has happened is a window cut in the page; what has not is a dashed line.
 * The year in the ring and all the flowers are cut where they stand, so the
 * paper behind them is one sheet. Day zero is bare; the page opens the rest.
 *
 * The ring is drawn from the git log, so run it again when the year closes.
 * Everything else comes from a fixed seed and stays where it is.
 *
 *   npm run newyear:branch            # redraw the block between the markers
 *   npm run newyear:branch -- --check # say whether the page holds a drawing
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { LAST_DAY, RING, along, limb, yearWindow } from '../public/js/semantic/year-branch.js';

const PAGE = fileURLToPath(new URL('../newyear/index.html', import.meta.url));
const OPEN = '<!-- year-branch: scripts/generate-year-branch.mjs -->';
const CLOSE = '<!-- /year-branch -->';

export const YEAR = 2026;
export const DAYS = LAST_DAY; // January 1 through February 6, 2027
export const SIZE = { width: 100, height: 40 };
export const LAST = { x: 94.3, y: 9.8, r: 3.4, ring: 4.9 };
// The last window opens on the carp's face, so the paper is hung from there.
const PAPER = { size: 34, x: -4.1, y: 2 };

/** A small seeded generator, so a redraw moves nothing that did not change. */
export function seeded(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const at = (v) => String(Math.round(v * 100) / 100).replace(/^(-?)0\./, '$1.');

/** Where each day flowers: above and below by turns, near and far. */
export function flowers() {
  const random = seeded(206);
  const reach = [-6.4, 3.2, -3.1, 6];
  return Array.from({ length: DAYS }, (_, day) => {
    const last = day === DAYS - 1;
    const from = limb(along(day + 1));
    if (last) return { day, from, x: LAST.x, y: LAST.y, r: LAST.r };
    const lean = 0.3 + random() * 0.7;
    return { day, from, x: from.x + lean, y: from.y + reach[day % 4] + (random() - 0.5) * 0.5, r: day === 0 ? 2.7 : 2.15 + random() * 0.3 };
  });
}

/** Five petals, no two cut alike. */
export function petals({ day, x, y, r }) {
  const random = seeded(900 + day);
  const turn = random() * Math.PI * 2;
  const step = (Math.PI * 2) / 5;
  const point = (angle, reach) => [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach];
  let [px, py] = point(turn - step / 2, r * 0.46);
  let path = `M${at(px)} ${at(py)}`;
  const curve = (...points) => {
    const [bx, by] = [Math.round(px * 100) / 100, Math.round(py * 100) / 100];
    path += `q${points.map(([ax, ay]) => `${at(ax - bx)} ${at(ay - by)}`).join(' ')}`;
    [px, py] = points.at(-1);
  };
  for (let petal = 0; petal < 5; petal += 1) {
    const angle = turn + petal * step + (random() - 0.5) * 0.1;
    const reach = r * (0.93 + random() * 0.13);
    curve(point(angle - 0.6, reach * 1.22), point(angle, reach));
    curve(point(angle + 0.6, reach * 1.22), point(turn + (petal + 0.5) * step, r * 0.46));
  }
  return `${path}z`.replace(/ -/g, '-');
}

/** How many grains a day's work leaves: a quiet day is one, a very full one eight. */
export const weight = (commits) => (commits ? Math.min(8, 1 + Math.round(Math.log2(commits + 1) * 1.5)) : 1);

export function grains(work) {
  const random = seeded(2627);
  const piles = [[], [], []];
  const drop = (x, y, size) => piles[size].push([x, y]);
  const near = (x, y, spread, large = 0.34) => {
    const angle = random() * Math.PI * 2;
    const away = -Math.log(1 - random() * 0.96) * spread;
    drop(x + Math.cos(angle) * away, y + Math.sin(angle) * away, away < spread * 0.6 && random() < large ? 0 : random() < 0.5 ? 1 : 2);
  };
  work.forEach((commits, day) => {
    const angle = -Math.PI / 2 + ((day + 0.5) / work.length) * Math.PI * 2;
    const spot = (off) => [RING.x + Math.cos(angle) * (RING.r + off), RING.y + Math.sin(angle) * (RING.r + off)];
    if (commits === null) return; // a day that has not happened yet leaves the ring open
    if (!commits) { if (day % 2 === 0) drop(...spot((random() - 0.5) * 0.2), 2); return; }
    const count = weight(commits);
    for (let i = 0; i < count; i += 1) near(...spot((random() - 0.4) * count * 0.16), 0.1 + count * 0.035, count > 4 ? 0.42 : 0.2);
  });
  for (let t = 0; t < along(DAYS); t += 0.0026 + t * 0.0044) { const p = limb(t); near(p.x, p.y, 0.42 - t * 0.28, 0.42 - t * 0.2); }
  for (const { from, x, y, r, day } of flowers()) {
    if (day === DAYS - 1) continue;
    const length = Math.hypot(x - from.x, y - from.y) - r * 0.5;
    const steps = Math.round(length / 0.62);
    for (let i = 1; i <= steps; i += 1) {
      const t = (i / steps) * (length / (length + r * 0.5));
      near(from.x + (x - from.x) * t ** 1.4, from.y + (y - from.y) * t, 0.13, 0.12);
    }
  }
  return piles.map((pile) => {
    let [px, py] = [0, 0];
    return pile.map(([x, y], index) => {
      const [nx, ny] = [Math.round(x * 100) / 100, Math.round(y * 100) / 100];
      const move = index ? `m${at(nx - px)} ${at(ny - py)}h0` : `M${at(nx)} ${at(ny)}h0`;
      [px, py] = [nx, ny];
      return move.replace(' -', '-');
    }).join('');
  });
}

/** A circle that starts at the top and goes the way a clock does. */
const circle = (x, y, r) => `M${at(x)} ${at(y - r)}a${at(r)} ${at(r)} 0 1 1 0 ${at(r * 2)}a${at(r)} ${at(r)} 0 1 1 0-${at(r * 2)}`;

/** Commits by day of the year; null for the days still to come. */
export function yearOfWork(dates, year = YEAR, until = new Date()) {
  const first = Date.UTC(year, 0, 1);
  const length = (Date.UTC(year + 1, 0, 1) - first) / 864e5;
  const ends = Math.floor((Date.UTC(until.getFullYear(), until.getMonth(), until.getDate()) - first) / 864e5);
  const work = Array.from({ length }, (_, day) => (day <= ends ? 0 : null));
  for (const date of dates) {
    const [y, m, d] = date.split('-').map(Number);
    if (y !== year) continue;
    const day = (Date.UTC(y, m - 1, d) - first) / 864e5;
    if (work[day] !== null) work[day] += 1;
  }
  return work;
}

export function draw(work, indent = '                    ') {
  const { been, left } = yearWindow(work.filter((day) => day !== null).length);
  const lines = [
    `<svg class="year-branch__drawing" viewBox="0 0 ${SIZE.width} ${SIZE.height}" aria-hidden="true">`,
    '    <defs>',
    `        <pattern id="year-branch-paper" x="${PAPER.x}" y="${PAPER.y}" width="${PAPER.size}" height="${PAPER.size}" patternUnits="userSpaceOnUse"><image href="/public/images/assets/grounds/ground-new-year-paper.webp" width="${PAPER.size}" height="${PAPER.size}"/></pattern>`,
    '    </defs>',
    `    <path class="year-branch__year" d="${been}"/>`,
    `    <path class="year-branch__left" d="${left}"/>`,
    ...grains(work).map((path) => `    <path class="year-branch__grains" d="${path}"/>`),
    `    <path class="year-branch__sun" style="--i: ${DAYS}" pathLength="96" d="${circle(LAST.x, LAST.y, LAST.ring)}"/>`,
    ...flowers().map((flower) => `    <path class="year-branch__day" style="--i: ${flower.day + 1}" d="${petals(flower)}"/>`),
    '</svg>',
  ];
  return lines.map((line) => indent + line).join('\n');
}

function main() {
  const page = readFileSync(PAGE, 'utf8');
  const from = page.indexOf(OPEN);
  const to = page.indexOf(CLOSE);
  if (from < 0 || to < from) throw new Error(`no ${OPEN} block in newyear/index.html`);
  if (process.argv.includes('--check')) {
    const held = (page.slice(from, to).match(/year-branch__day"/g) || []).length;
    if (held !== DAYS) { console.error(`[newyear:branch] the page holds ${held} days, not ${DAYS}; run npm run newyear:branch`); process.exitCode = 1; }
    return;
  }
  const dates = execFileSync('git', ['log', `--since=${YEAR}-01-01T00:00`, `--until=${YEAR + 1}-01-01T00:00`, '--format=%ad', '--date=short'], { encoding: 'utf8', maxBuffer: 1 << 24 }).split('\n').filter(Boolean);
  const work = yearOfWork(dates);
  const redrawn = `${page.slice(0, from + OPEN.length)}\n${draw(work)}\n                    ${page.slice(to)}`;
  writeFileSync(PAGE, redrawn.replace(/(<span id="year-days">)\d+/, `$1${work.filter(Boolean).length}`));
  console.log(`[newyear:branch] ${work.filter(Boolean).length} working days on the ring, ${work.filter((day) => day === null).length} still open`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
