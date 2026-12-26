/**
 * modules/topics/number-plates.js — three questions about numbers, as drawings.
 *
 *   alarms       /topics/math/probability/#alarms       it rings; is it a fire?
 *   room         /topics/math/forecasting/#room         how much room do you leave?
 *   pair-*       /topics/software/visualization/#pairs  how many times bigger?
 *
 * Each takes a state and returns what goes inside its <svg>, with the sentence
 * that belongs to it. Nothing here touches the page, so the same drawing
 * serves twice: the HTML carries it at rest, and number-labs.js draws it again
 * when someone chooses. After a change: node scripts/math-plates.mjs --write
 *
 * Classes and colours belong to public/css/systems/figure-plates.css.
 */

const n = (value) => String(Number(value.toFixed(1)));
const word = (text, x, y, anchor = 'start') => `<text class="plate-word" x="${n(x)}" y="${n(y)}" text-anchor="${anchor}">${text}</text>`;
const times = (count, one, many = `${one}s`) => `${count.toLocaleString('en-US')} ${count === 1 ? one : many}`;

/* ── an alarm that never misses a fire ──────────────────────────────────── */

const KITCHENS = 1000;

/** Of a thousand kitchens: which ring, and why. `fire` and `toast` are both "one kitchen in". */
export function ringing({ fire, toast }) {
  const fires = KITCHENS / fire;
  const fooled = Math.round((KITCHENS - fires) / toast);
  const alarms = fires + fooled;
  return { fires, fooled, alarms, quiet: KITCHENS - alarms, sure: fires / alarms };
}

export function sayAlarms(state) {
  const { fires, alarms, sure } = ringing(state);
  const share = Math.round(sure * 100);
  return `${times(alarms, 'alarm rings', 'alarms ring')}, and ${fires} ${fires === 1 ? 'is a fire' : 'are fires'}. When it rings, it is a fire about ${times(share, 'time')} in 100.`;
}

/** Places in rows, from one to another, as one outline. */
function rows(from, to, { left, top, across, wide, high }) {
  let outline = '';
  for (let place = from; place < to;) {
    const start = place % across;
    const run = Math.min(across - start, to - place);
    outline += `M${n(left + (start * wide))} ${n(top + (Math.floor(place / across) * high))}h${n(run * wide)}v${high}h${n(-run * wide)}z`;
    place += run;
  }
  return outline;
}

/** The kitchens that ring stand in front, each as what set it off. The quiet ones are behind them. */
function alarms(state) {
  const { fires, alarms: loud, quiet } = ringing(state);
  const shelf = { left: 18, top: 32, across: 25, wide: 13, high: 14 };
  const tile = (id, art) => `<pattern id="alarms-${id}" x="${shelf.left}" y="${shelf.top}" width="${shelf.wide}" height="${shelf.high}" patternUnits="userSpaceOnUse">${art}</pattern>`;
  const behind = shelf.top + (Math.ceil(loud / shelf.across) * shelf.high) + 34;
  const [across, step] = [51, 6.44];
  const field = Array.from({ length: Math.ceil(quiet / across) }, (_, row) => (
    `M19.5 ${n(behind + (row * step))}h${n(((Math.min(across, quiet - (row * across)) - 1) * step) + 0.1)}`
  )).join('');
  return [
    `<defs>${tile('fire', '<path d="M7.4 .3C7.6 3.3 11.4 5 11.4 9A4.8 4.8 0 0 1 1.8 9C1.8 7 2.8 5.7 3.9 4.6C4 5.8 4.4 6.6 5.2 7C5 4.4 5.7 2 7.4 .3Z" fill="var(--plate-warm)"/>')}${tile('toast', '<path d="M2.4 6A2.3 2.3 0 0 1 3.4 1.9H9.6A2.3 2.3 0 0 1 10.6 6V12H2.4Z" fill="none" stroke="var(--plate-hair)" stroke-width="1.3" stroke-linejoin="round"/>')}</defs>`,
    word(times(loud, 'alarm'), 18, 22),
    `<path d="${rows(0, fires, shelf)}" fill="url(#alarms-fire)"/>`,
    `<path d="${rows(fires, loud, shelf)}" fill="url(#alarms-toast)"/>`,
    word(`${quiet} quiet kitchens`, 18, behind - 11),
    `<path class="plate-hair" d="${field}" stroke-dasharray="0 ${step}" opacity=".5" style="--plate-weight:2.7px"/>`,
  ];
}

/* ── how much to bake ───────────────────────────────────────────────────── */

/** Half a year of loaves sold, week by week. The bakery is made up. */
export const SOLD = Object.freeze([99, 107, 125, 135, 128, 115, 127, 120, 122, 124, 114, 115, 111, 106, 117, 119, 111, 111, 117, 117, 126, 134, 130, 123, 140, 124]);
/** How far a week usually moves from the one before it. */
const STEP = Math.sqrt(SOLD.slice(1).reduce((sum, loaves, week) => sum + ((loaves - SOLD[week]) ** 2), 0) / (SOLD.length - 1));
/** How many steps of room keep you from running short more than one week in this many. */
const ROOM = Object.freeze({ 2: 0, 10: 1.2816, 100: 2.3263 });
const FURTHEST = 13;

/** The middle guess is last week's number. The range around it widens with the square root of the weeks. */
export function baking({ ahead, short }) {
  const middle = SOLD[SOLD.length - 1];
  const bake = Math.round(middle + (ROOM[short] * STEP * Math.sqrt(ahead)));
  return { middle, bake, room: bake - middle };
}

export function sayRoom(state) {
  const { middle, bake, room } = baking(state);
  const when = { 1: 'For next week', 4: 'For a month from now', 13: 'For a season from now' }[state.ahead];
  if (!room) return `${when}, bake ${bake}. That is the middle guess, with no room around it.`;
  return `${when}, bake ${bake}. The middle guess is ${middle}, and the other ${room} are the room you leave. On a usual week, those go unsold.`;
}

function room({ ahead, short }) {
  const [left, wide, floor, least, tall] = [18, 8.5, 214, 45, 1.15];
  const now = SOLD.length - 1;
  const spot = (week, loaves) => `${n(left + (week * wide))} ${n(floor - ((loaves - least) * tall))}`;
  const { middle, bake } = baking({ ahead, short });
  const weeks = Array.from({ length: (FURTHEST * 2) + 1 }, (_, half) => half / 2);
  const edge = (steps) => weeks.map((week) => spot(now + week, middle + (steps * STEP * Math.sqrt(week))));
  const band = (steps) => `<path d="M${edge(steps).join('L')}L${edge(-steps).reverse().join('L')}Z" fill="var(--plate-hair)" opacity=".17"/>`;
  const [x, y] = spot(now + ahead, bake).split(' ').map(Number);
  const label = `bake ${bake}`;
  // Clear of the weeks already sold, and of the plate's edge.
  const [labelX, labelY] = [Math.min(Math.max(x, left + (now * wide) + 46), 316), y - 15];
  return [
    band(0.6745), band(1.2816), band(2.3263),
    `<path class="plate-line" d="M${SOLD.map((loaves, week) => spot(week, loaves)).join('L')}" style="--plate-weight:1.8px"/>`,
    `<path class="plate-hair" d="M${spot(now, middle)}L${spot(now + FURTHEST, middle)}" stroke-dasharray="1 4"/>`,
    `<path class="plate-edge plate-warm" d="M${edge(ROOM[short]).join('L')}"/>`,
    `<path class="plate-line plate-warm" d="M${spot(now + ahead, middle)}L${x} ${y}"/>`,
    `<circle class="plate-bead" cx="${spot(now, middle).split(' ')[0]}" cy="${spot(now, middle).split(' ')[1]}" r="4"/>`,
    `<circle cx="${x}" cy="${y}" r="5.5" fill="var(--plate-warm)" stroke="var(--plate-ink)" stroke-width="1.6"/>`,
    `<rect x="${n(labelX - 40)}" y="${n(labelY - 13)}" width="80" height="20" rx="2" fill="var(--plate-deep)"/>`,
    word(label, labelX, labelY + 1.6, 'middle'),
    word('loaves a week, made up', left, 22),
    word('now', left + (now * wide), floor + 22, 'middle'),
    word('a season', left + ((now + FURTHEST) * wide) + 2, floor + 22, 'end'),
  ];
}

/* ── the same two numbers, three ways ───────────────────────────────────── */

const pairOfBars = ({ ratio }) => [[34, 92 / ratio], [68, 92]].map(([y, long]) => `<rect x="14" y="${y}" width="${n(long)}" height="18" fill="var(--plate-ink)"/>`);

function pairOfCircles({ ratio }) {
  const [large, small] = [31, 31 / Math.sqrt(ratio)];
  const left = (120 - (2 * large) - (2 * small) - 8) / 2;
  return [[left + small, small], [left + (2 * small) + 8 + large, large]].map(([x, r]) => `<circle cx="${n(x)}" cy="60" r="${n(r)}" fill="var(--plate-ink)"/>`);
}

const pairOfColors = ({ ratio }) => [[13, 1 / ratio], [63, 1]].map(([x, share]) => `<rect x="${x}" y="38" width="44" height="44" fill="var(--plate-ink)" opacity="${(0.94 * share).toFixed(3)}"/>`);

/** What to say once someone has asked. `said` holds the guesses they made, by the way each pair was drawn. */
export function sayPairs(ratio, said = {}) {
  const truth = `The same two numbers every time: the second is ${n(ratio)} times the first.`;
  const off = Object.entries(said).map(([way, guess]) => [way, Math.abs(Math.log(guess / ratio))]).sort((a, b) => a[1] - b[1]);
  if (off.length < 2) return truth;
  const [closest, farthest] = [off[0], off[off.length - 1]];
  if (farthest[1] < 0.01) return `${truth} You had every one.`;
  if (farthest[1] - closest[1] < 0.01) return `${truth} You were as far off on each.`;
  return `${truth} You were closest on ${closest[0]} and farthest on ${farthest[0]}.`;
}

/* ── what each one shows at rest ────────────────────────────────────────── */

export const PLATES = Object.freeze({
  alarms: { draw: alarms, rest: { fire: 100, toast: 10 } },
  room: { draw: room, rest: { ahead: 4, short: 10 } },
  'pair-length': { draw: pairOfBars, rest: { ratio: 4 } },
  'pair-area': { draw: pairOfCircles, rest: { ratio: 4 } },
  'pair-color': { draw: pairOfColors, rest: { ratio: 4 } },
});

export const drawPlate = (name, state = PLATES[name].rest) => PLATES[name].draw(state).join('\n');
