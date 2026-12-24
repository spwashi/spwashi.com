#!/usr/bin/env node
/**
 * Who says what on the bus, and who is listening.
 *
 *   npm run audit:bus              the counts, and every name that never meets its other half
 *   npm run audit:bus -- --json    the whole map
 *   npm run audit:bus -- <name>    one event: its senders and its listeners
 *
 * Reads public/js as text and changes nothing. A name passed through a constant
 * is followed to its value; `spw:` is the bus's own prefix and is dropped; an
 * older DOM alias counts as its canonical name.
 */
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const NAME = /^[a-z][a-z0-9-]*(?::[a-z][a-z0-9-]*)*$/;
/* The bus touches the document as it loads, so its alias table is read, not imported. */
const BUS = readFileSync(path.join(ROOT, 'public/js/typed/bus.js'), 'utf8');
const LEGACY = BUS.slice(BUS.indexOf('const LEGACY'), BUS.indexOf('});', BUS.indexOf('const LEGACY')));
const ALIAS = new Map([...LEGACY.matchAll(/'([\w:-]+)':\s*'([\w:-]+)'/g)].map(([, name, alias]) => [alias, name]));

export const canonicalName = (raw) => ALIAS.get(raw) || raw.replace(/^spw:/, '');

const stripComments = (source) => source
  .replace(/\/\*[\s\S]*?\*\//g, (block) => block.replace(/[^\n]/g, ' '))
  .replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');

/** `const X = 'spw:thing'` and `KEY: 'spw:thing'` inside a frozen map. */
function readConstants(source) {
  const found = new Map();
  for (const [, name, value] of source.matchAll(/\bconst\s+([A-Z][A-Z0-9_]*)\s*=\s*['"`]([\w:-]+)['"`]/g)) found.set(name, value);
  for (const [, map, body] of source.matchAll(/\bconst\s+([A-Z][A-Z0-9_]*)\s*=\s*(?:Object\.freeze\()?\{([^{}]*)\}/g)) {
    for (const [, key, value] of body.matchAll(/([A-Za-z][\w]*)\s*:\s*['"`]([\w:-]+)['"`]/g)) found.set(`${map}.${key}`, value);
  }
  return found;
}

const ARG = String.raw`\s*(?:(['"\x60])([\w:-]+)\1|([A-Z][A-Z0-9_]*(?:\.\w+)?))`;
const SEND = [new RegExp(String.raw`\bemit\w*\s*(?:\?\.)?\(` + ARG, 'g'), new RegExp(String.raw`new\s+CustomEvent\(` + ARG, 'g'), new RegExp(String.raw`\bdispatch(?!Event)\w*\(` + ARG, 'g')];
const HEAR_BUS = [new RegExp(String.raw`\b(?:bus|spwBus|\w*Bus)\??\.(?:on|once|hear|onLegacy)\s*(?:\?\.)?\(` + ARG, 'g')];
const HEAR_DOM = [new RegExp(String.raw`\b(?:addEventListener|listen|on)\s*(?:\?\.)?\(` + ARG, 'g'), new RegExp(String.raw`\b(?:listen|on|subscribe)\w*\(\s*[\w.]+\s*,` + ARG, 'g')];

export function readCensus(files) {
  const sources = files.map(({ file, source }) => ({ file, source: stripComments(source) }));
  const shared = new Map();
  for (const { source } of sources) for (const [name, value] of readConstants(source)) shared.set(name, shared.has(name) && shared.get(name) !== value ? null : value);
  const events = new Map();
  const note = (side, raw, file) => {
    const colon = raw.includes(':');
    const name = canonicalName(raw);
    if (!NAME.test(name)) return;
    if (!colon && side === 'heard') return;
    if (!events.has(name)) events.set(name, { sent: new Set(), heard: new Set(), spellings: new Set() });
    events.get(name)[side].add(file);
    events.get(name).spellings.add(raw);
  };
  for (const { file, source } of sources) {
    const local = readConstants(source);
    const read = (patterns, side, bus) => patterns.forEach((pattern) => {
      for (const [, , literal, constant] of source.matchAll(pattern)) {
        const raw = literal || local.get(constant) || shared.get(constant);
        if (raw && (raw.includes(':') || bus)) note(side, bus && !raw.includes(':') ? `spw:${raw}` : raw, file);
      }
    });
    read(SEND, 'sent', false);
    read(HEAR_BUS, 'heard', true);
    read(HEAR_DOM, 'heard', false);
    // A list of names handed to a loop of listeners.
    for (const [, body] of source.matchAll(/\[([^[\]]*)\]\s*(?:\.forEach|\.map)\(\s*\(?\w+\)?\s*=>[^;]*?(?:addEventListener|\.on)\b/g)) {
      for (const [, raw] of body.matchAll(/['"`]([\w-]*:[\w:-]+)['"`]/g)) note('heard', raw, file);
    }
  }
  // A name kept in a table or chosen at run time: someone writes it down outside
  // a listener, so it is said by a road this reader cannot follow.
  for (const [name, row] of events) {
    if (row.sent.size || !row.heard.size) continue;
    // A family said through a template: emit(`charge:${phase}`).
    const family = new RegExp(String.raw`emit\w*\(\s*\x60(?:spw:)?${name.split(':')[0]}:\$\{`);
    for (const { file, source } of sources) {
      if (family.test(source)) (row.indirect ||= new Set()).add(file);
      for (const line of source.split('\n')) {
        if (/\b(on|once|hear|onLegacy|addEventListener|removeEventListener|listen\w*|subscribe\w*)\s*\??\.?\(/.test(line)) continue;
        for (const [, , raw] of line.matchAll(/(['"`])([\w-]*:?[\w:-]+)\1/g)) {
          if (raw.includes(':') && canonicalName(raw) === name && !/typed\/bus\.js|catalog\/|shared\.js/.test(file)) (row.indirect ||= new Set()).add(file);
        }
      }
    }
  }
  return events;
}

function main() {
  const args = process.argv.slice(2);
  const tracked = execFileSync('git', ['ls-files', '-co', '--exclude-standard', 'public/js'], { cwd: ROOT, encoding: 'utf8' }).split('\n')
    .filter((file) => file.endsWith('.js') && !/\/(generated|vendor)\//.test(file) && !/spw-workbench-reader/.test(file));
  const events = readCensus(tracked.map((file) => ({ file, source: readFileSync(path.join(ROOT, file), 'utf8') })));
  const rows = [...events].map(([name, row]) => ({ name, sent: [...row.sent].map((f) => path.basename(f)), heard: [...row.heard].map((f) => path.basename(f)), indirect: [...(row.indirect || [])].map((f) => path.basename(f)), spellings: [...row.spellings] })).sort((a, b) => a.name.localeCompare(b.name));
  if (args.includes('--json')) { console.log(JSON.stringify(rows, null, 1)); return; }
  const one = args.find((arg) => !arg.startsWith('-'));
  if (one) {
    const row = rows.find((entry) => entry.name === canonicalName(one));
    console.log(row ? `${row.name}\n  sent by   ${row.sent.join(', ') || 'nobody'}\n  heard by  ${row.heard.join(', ') || 'nobody'}\n  spelled   ${row.spellings.join(', ')}` : `no ${one} on the bus`);
    return;
  }
  const deaf = rows.filter((row) => row.heard.length && !row.sent.length && !row.indirect.length);
  const unsure = rows.filter((row) => row.heard.length && !row.sent.length && row.indirect.length);
  const mute = rows.filter((row) => row.sent.length && !row.heard.length);
  const spelled = rows.filter((row) => new Set(row.spellings.map((raw) => raw.replace(/^spw:/, ''))).size > 1);
  console.log(`${rows.length} events: ${rows.length - deaf.length - mute.length} said and heard, ${mute.length} said to nobody, ${deaf.length} waited for and never said, ${spelled.length} spelled more than one way`);
  console.log('\nwaited for and never said'); deaf.forEach((row) => console.log(`  ${row.name}  ← ${row.heard.join(', ')}`));
  console.log('\nnamed in a table, sender not followed'); unsure.forEach((row) => console.log(`  ${row.name}  (${row.indirect.join(', ')})  ← ${row.heard.join(', ')}`));
  console.log('\nsaid to nobody'); console.log(`  ${mute.map((row) => row.name).join(', ')}`);
  console.log('\nspelled more than one way'); spelled.forEach((row) => console.log(`  ${row.name}: ${row.spellings.join(', ')}`));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
