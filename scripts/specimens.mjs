#!/usr/bin/env node
/**
 * Which kinds of component the site is made of, one good specimen of each,
 * and the ones that no longer look like their siblings.
 *
 *   npm run audit:specimens             every kind: its usual shape and where to see it
 *   npm run audit:specimens -- <kind>   one kind: every shape, and an address for each
 *   npm run audit:specimens -- --json   the whole catalogue
 *
 * A shape is what a component holds, in order: `span.frame-card-sigil strong
 * span`. A run of the same thing counts once, so a list is a list at any
 * length. Reads route HTML and changes nothing. To photograph a specimen,
 * hand its address to npm run visual:germs.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { indexHtmlElements } from './lib/module-selector-audit.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Kind → the class that makes one. Order is the order a page is read in. */
export const KINDS = Object.freeze({
  frame: 'spw-frame', topline: 'frame-topline', panel: 'spw-panel', card: 'frame-card', 'ref card': 'ref-card',
  'topic card': 'topic-reference-card', 'photo card': 'topic-photo-card', 'picture study': 'image-study',
  plate: 'spw-plate-figure', bridge: 'spw-route-bridge', 'chip row': 'frame-operators', 'pill row': 'spec-strip',
  reasons: 'spw-reason-strip', readout: 'context-readout', 'living term': 'spw-living-term',
  disclosure: 'spw-inline-disclosure', 'mode switch': 'mode-switch', doors: 'spw-card-doors', 'playable hook': 'spw-playable-hook',
});

const classesOf = (element) => [...(element.classes || [])];

/** Its own class if it has one that says a role, else its tag. */
function slotOf(element) {
  const role = classesOf(element).find((name) => /^(frame|spw|spec|image|topic|ref|mode|plate|context|hook)-/.test(name));
  return role ? `${element.tag}.${role}` : element.tag;
}

export function shapeOf(children) {
  return children.map(slotOf).filter((slot, i, all) => slot !== all[i - 1]).join(' ') || '(words only)';
}

/** @param {{route: string, html: string}[]} pages */
export function catalogue(pages) {
  const kinds = new Map(Object.keys(KINDS).map((kind) => [kind, { kind, count: 0, routes: new Set(), shapes: new Map() }]));
  for (const { route, html } of pages) {
    const elements = indexHtmlElements(html);
    const children = new Map();
    for (const element of elements) {
      if (!children.has(element.parentIndex)) children.set(element.parentIndex, []);
      children.get(element.parentIndex).push(element);
    }
    const anchor = (element) => {
      for (let at = element; at; at = elements[at.parentIndex]) if (at.attrs?.get('id')) return `#${at.attrs.get('id')}`;
      return '';
    };
    for (const element of elements) {
      for (const [kind, name] of Object.entries(KINDS)) {
        if (!classesOf(element).includes(name)) continue;
        const entry = kinds.get(kind);
        const shape = shapeOf(children.get(element.index) || []);
        entry.count += 1;
        entry.routes.add(route);
        if (!entry.shapes.has(shape)) entry.shapes.set(shape, []);
        entry.shapes.get(shape).push(`${route}${anchor(element)}`);
      }
    }
  }
  return [...kinds.values()].filter((entry) => entry.count).map((entry) => {
    const shapes = [...entry.shapes].map(([shape, at]) => ({ shape, count: at.length, at: [...new Set(at)] })).sort((a, b) => b.count - a.count || a.shape.localeCompare(b.shape));
    return { kind: entry.kind, name: KINDS[entry.kind], count: entry.count, pages: entry.routes.size, usual: shapes[0], alone: shapes.filter((shape) => shape.count === 1).length, shapes };
  });
}

export function readPages() {
  return execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '*index.html'], { cwd: ROOT, encoding: 'utf8' })
    .split('\n').filter((file) => file && !/^(workers|_partials|public|scripts|dist|docs|src|\.)/.test(file))
    .map((file) => ({ route: `/${file.replace(/index\.html$/, '')}`, html: readFileSync(path.join(ROOT, file), 'utf8') }));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const kinds = catalogue(readPages());
  const asked = args.filter((arg) => !arg.startsWith('-')).join(' ');
  const one = kinds.find(({ kind, name }) => asked && [kind, name].includes(asked));
  if (args.includes('--json')) console.log(JSON.stringify(kinds, null, 1));
  else if (asked && !one) { console.error(`[specimens] no kind called "${asked}". Kinds: ${Object.keys(KINDS).join(', ')}`); process.exitCode = 1; }
  else if (one) for (const { shape, count, at } of one.shapes) console.log(`${String(count).padStart(5)}  ${shape.slice(0, 110)}\n       ${at[0]}`);
  else {
    for (const { kind, count, pages, usual, alone } of kinds) console.log(`${kind.padEnd(14)}${String(count).padStart(5)} on ${String(pages).padStart(3)} pages · ${String(Math.round((usual.count / count) * 100)).padStart(3)}% usual · ${String(alone).padStart(3)} alone · ${usual.at[0]}\n${' '.repeat(14)}${usual.shape.slice(0, 110)}`);
    console.log(`[specimens] ${kinds.length} kinds; npm run audit:specimens -- card shows every shape of one`);
  }
}
