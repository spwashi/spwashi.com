import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { promisify } from 'node:util';
import { join } from 'node:path';

const run = promisify(execFile);
const commit = 'bf377b269b08035c9c7f428984ac1bcfc01be10f';
const assets = 'workers/factshift-center/assets';
const manifestPath = 'workers/factshift-center/version.json';
const releasePath = 'src/js/vendor/spw-reader/release.json';

export async function carryReport(root) {
  const show = async (cwd, object) => (await run('git', ['show', object], { cwd, encoding: 'buffer' })).stdout;
  const manifest = JSON.parse(await show(root, commit + ':' + manifestPath));
  const app = join(root, 'workers/factshift-center/app');
  const at = manifest.revision + ':';
  const [releaseBytes, reader, pin] = await Promise.all([
    show(app, at + releasePath),
    show(app, at + 'src/js/vendor/spw-reader/reader.min.js'),
    run('git', ['rev-parse', at + '.spw/_workbench'], { cwd: app }),
  ]);
  const release = JSON.parse(releaseBytes);
  const digest = createHash('sha256').update(reader).digest('hex');
  return {
    commit, app: manifest.revision, manifestPath, releasePath,
    declared: manifest.reader, reader: release.release, workbench: release.workbench_revision,
    runtime: pin.stdout.trim(), digest, digestMatches: digest === release.sha256,
    manifestMatches: manifest.reader.release === release.release && release.workbench_revision.startsWith(manifest.reader.workbench),
    reproduce: ['carry_dir=$(mktemp -d)', 'git archive ' + commit + ':' + assets + ' | tar -x -C "$carry_dir"',
      'python3 -m http.server 4181 --bind 127.0.0.1 --directory "$carry_dir"'].join('\n'),
  };
}
