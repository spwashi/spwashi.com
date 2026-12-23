/**
 * place-inks.test.mjs: every room can carry every ink.
 *
 * tokens/surfaces.css gives each section a material and one sheet of paper;
 * tokens/core.css gives each operator one ink. Any operator can turn up in any
 * room, so each ink has to read on the softest sheet of the darkest room. When a
 * room's paper or an operator's hue changes, this names the pair that stopped
 * reading. It checks the tokens; whether a rule spends them well is a matter for
 * the page.
 */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';

const css = (file) => readFileSync(new URL(`../../public/css/${file}`, import.meta.url), 'utf8');
const TEXT = 4.5;
const CHARCOAL = [14 / 255, 18 / 255, 20 / 255];

const linear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const gamma = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.max(v, 0) ** (1 / 2.4) - 0.055);
const hex = (text) => [1, 3, 5].map((i) => parseInt(text.slice(i, i + 2), 16) / 255);
const hsl = (h, s, l) => {
  const at = (n) => {
    const k = (n + h / 30) % 12;
    return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  };
  return [at(0), at(8), at(4)];
};
const toOklab = (rgb) => {
  const [r, g, b] = rgb.map(linear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
};
const fromOklab = ([L, a, b]) => {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((v) => Math.min(1, Math.max(0, gamma(v))));
};
/** color-mix(in oklab, a share, b) */
const mix = (a, share, b) => {
  const [x, y] = [toOklab(a), toOklab(b)];
  return fromOklab(x.map((v, i) => v * share + y[i] * (1 - share)));
};
const luminance = (rgb) => rgb.map(linear).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const tokens = css('tokens/surfaces.css');
const rooms = [...tokens.matchAll(/(?:\/\* ([^\n]*?) \*\/\n)?html:root(?::where\([^{]*\))? \{([^}]*)\}/g)]
  .map(([, note, body]) => {
    const read = (name) => body.match(new RegExp(`--place-${name}:\\s*(#[0-9a-f]{6})`, 'i'))?.[1];
    if (!read('ground')) return null;
    const [ground, deep, signal, spark, sheet] = ['ground', 'deep', 'signal-day', 'spark-day', 'sheet-day'].map((n) => hex(read(n)));
    return {
      name: note?.split(':')[0] ?? 'every other section',
      signal,
      spark,
      // As mixed on html:root: --place-sheet at night, --surface-soft by day.
      day: { sheet, soft: mix(sheet, 0.88, ground) },
      night: mix(deep, 0.46, hex('#101314')),
      signalNight: mix(signal, 0.34, hex('#f4efe2')),
      sparkNight: mix(spark, 0.44, hex('#f6e7c8')),
    };
  })
  .filter(Boolean);

const inks = [...css('tokens/core.css').matchAll(
  /--op-([a-z-]+)-color: light-dark\(hsl\(([\d.]+) ([\d.]+)% ([\d.]+)%\), hsl\(([\d.]+) ([\d.]+)% ([\d.]+)%\)\)/g,
)].map(([, name, ...n]) => {
  const v = n.map(Number);
  return { name, day: hsl(v[0], v[1] / 100, v[2] / 100), night: hsl(v[3], v[4] / 100, v[5] / 100) };
});

const tooFaint = (pairs) => pairs
  .map(([label, ink, ground]) => [label, contrast(ink, ground)])
  .filter(([, ratio]) => ratio < TEXT)
  .map(([label, ratio]) => `${label} ${ratio.toFixed(2)}`);

test('the token files still say what this test reads', () => {
  assert.ok(rooms.length >= 20, `found ${rooms.length} rooms`);
  assert.ok(inks.length >= 12, `found ${inks.length} operator inks`);
  assert.match(tokens, /--place-sheet: light-dark\(var\(--place-sheet-day\), color-mix\(in oklab, var\(--place-deep\) 46%, #101314\)\)/);
  assert.match(tokens, /--surface-soft: color-mix\(in oklab, var\(--place-sheet\) 88%, var\(--place-ground\)\)/);
});

test('every operator reads in every room, by day and by night', () => {
  assert.deepEqual(tooFaint(rooms.flatMap((room) => inks.flatMap((ink) => [
    [`${ink.name} in ${room.name}, day`, ink.day, room.day.soft],
    [`${ink.name} in ${room.name}, night`, ink.night, room.night],
  ]))), []);
});

test('every room can read its own signal and spark', () => {
  assert.deepEqual(tooFaint(rooms.flatMap((room) => [
    [`${room.name} signal, day`, room.signal, room.day.soft],
    [`${room.name} signal, night`, room.signalNight, room.night],
    [`${room.name} spark, day`, room.spark, room.day.sheet],
    [`${room.name} spark, night`, room.sparkNight, room.night],
  ])), []);
});

test('the quietest running ink still reads on the softest paper', () => {
  const share = Number(css('tokens/core.css').match(/--ink-faint: light-dark\(rgba\(var\(--charcoal-rgb\), ([\d.]+)\)/)?.[1]);
  assert.ok(share > 0, 'found --ink-faint');
  assert.deepEqual(tooFaint(rooms.map((room) => [
    `--ink-faint in ${room.name}`,
    CHARCOAL.map((v, i) => v * share + room.day.soft[i] * (1 - share)),
    room.day.soft,
  ])), []);
});

test('what the runtime guesses never picks an ink', () => {
  for (const file of ['handles/operators/bias-and-phrases.css', 'ornament/ornament.css']) {
    assert.doesNotMatch(css(file), /\[data-spw-role-cluster[=\]]/, `${file} colors a guessed role cluster`);
  }
  // A stance is written by hand on a span; the runtime also writes one on whole
  // sections, where a color reaches every word inside.
  for (const file of ['grammar/syntax.css', 'components/foundation.css']) {
    const rules = [...css(file).matchAll(/([^{}]*\[data-spw-stance[^{}]*)\{([^}]*)\}/g)];
    for (const [, selector, body] of rules) {
      if (/(^|[\s;])(color|opacity):/.test(body)) assert.match(selector, /span\[data-spw-stance/, `${file}: ${selector.trim()}`);
    }
  }
});

test('under a pointer, a sheet keeps its paper', () => {
  // A hover rule written for handles once matched whole sections as well, and
  // swapped 97% paper for a 9% tint: the ground came through behind the words.
  const answers = /:hover|:focus-within|:focus-visible/;
  const paints = /(^|[\s;])background(-color)?:/;
  const anySheet = /\[data-spw-region-role\]|\[data-spw-component-kind\]|\[data-spw-operator\](?!:not\((:is\()?p, li, section)/;
  const handle = /(\.spw-chip|\.frame-sigil|\.spw-operand|\ba|button|summary)(:not\([^)]*\))*\[data-spw-operator\]|:where\(a, button,[^)]*\):where\(/;
  const found = [];
  for (const file of readdirSync(new URL('../../public/css/', import.meta.url), { recursive: true })) {
    if (!file.endsWith('.css') || file.startsWith('bundles/')) continue;
    for (const [, selector, body] of css(file).replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      if (answers.test(selector) && paints.test(body) && anySheet.test(selector) && !handle.test(selector)) found.push(`${file}: ${selector.trim().replace(/\s+/g, ' ').slice(0, 120)}`);
    }
  }
  assert.deepEqual(found, []);
});
