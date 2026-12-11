import { lstat, readFile, realpath } from 'node:fs/promises';
import { join, sep } from 'node:path';
import { SPW_PARSER_BUILD } from '../../public/js/semantic/spw-workbench-reader.js';
import { samples } from './workbench-samples.js';

export async function readWorkbenchFile(root, path) {
  const absolute = join(root, path);
  const stat = await lstat(absolute);
  if (!stat.isFile() || stat.size > 200_000 || !(await realpath(absolute)).startsWith(await realpath(root) + sep)) {
    throw new Error('Spw source unavailable.');
  }
  return readFile(absolute, 'utf8');
}

export async function workbenchData(root, paths, origin) {
  const manifest = JSON.parse(await readFile(join(root, 'workers/factshift-center/version.json'), 'utf8'));
  const excerpts = await Promise.all(samples.map(async sample => {
    try {
      const source = await readWorkbenchFile(root, sample.path);
      const lines = source.split(/\r?\n/);
      const start = lines.findIndex(line => line.trim() === sample.start);
      if (start < 0) return null;
      const end = lines.findIndex((line, index) => index > start && /^\}/.test(line));
      if (end < 0) return null;
      return { ...sample, line: start + 1, text: lines.slice(start, end + 1).join('\n') };
    } catch {
      return null;
    }
  }));
  return {
    paths, samples: excerpts.filter(Boolean), build: SPW_PARSER_BUILD,
    canvas: { origin, revision: manifest.revision, version: manifest.version, reader: manifest.reader },
  };
}
