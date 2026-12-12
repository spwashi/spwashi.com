// Which units carry a kit piece, and what they serve beside it. The kit's
// tests find a piece's units by the copy in their assets, byte for byte the
// kit's, so a unit that copies a piece in is held from its first copy, with
// no list of units to keep.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
export const KIT = path.join(ROOT, 'workers/lib');
export const cluster = JSON.parse(readFileSync(path.join(ROOT, 'workers/cluster.json'), 'utf8'));

const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((entry) => (entry.isDirectory() ? walk(path.join(dir, entry.name)) : [path.join(dir, entry.name)]));

const served = new Map();
/** A unit's pages, scripts and stylesheets as { rel, text }, read once. */
export function servedBy(unit) {
  if (!served.has(unit.id)) {
    const assets = path.join(ROOT, unit.dir, 'assets');
    const files = existsSync(assets) ? walk(assets).filter((file) => /\.(?:html|m?js|css)$/.test(file)) : [];
    served.set(unit.id, files.map((file) => ({ rel: path.relative(assets, file).split(path.sep).join('/'), text: readFileSync(file, 'utf8') })));
  }
  return served.get(unit.id);
}

/** Units that carry the kit's file, as { unit, rel }: rel is where the copy sits in their assets. */
export function carriers(name) {
  const kit = readFileSync(path.join(KIT, name), 'utf8');
  return cluster.units.flatMap((unit) => {
    const rel = [name, `lib/${name}`].find((one) => servedBy(unit).some((file) => file.rel === one && file.text === kit));
    return rel ? [{ unit, rel }] : [];
  });
}

/** A unit's page documents: HTML with a body. */
export const pagesOf = (unit) => servedBy(unit).filter((file) => file.rel.endsWith('.html') && /<body\b/i.test(file.text));

/** A unit's files with an extension, its service worker and the named files left out. */
export const othersOf = (unit, extension, ...except) => servedBy(unit).filter((file) => file.rel.endsWith(extension) && file.rel !== 'sw.js' && !except.includes(file.rel));
