import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { API } from 'typescript/unstable/sync';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

// Node's globals that the browser library does not declare.
const NODE_GLOBALS = new Set([
  'process', 'Buffer', 'global', '__dirname', '__filename', 'require', 'module',
  'setImmediate', 'clearImmediate', 'structuredClone',
]);
// Cannot find name (2304), and the same with a suggestion (2552).
const UNDECLARED = new Set([2304, 2552]);

// A name only fails when the line using it runs. The December module split of
// component-snapshots.mjs left DEFAULT_PACK_ROOT behind in outputs.mjs, and
// every nightly still crashed on it for six days, because nothing here runs
// that path. Imports are not followed, so each file is judged on its own
// declarations. Tests are left out: the suite runs them.
test('every name a script module uses is declared, imported, or a global, so a split cannot leave one behind', () => {
  const files = execFileSync('git', ['ls-files', ':(glob)scripts/**/*.mjs'], { cwd: ROOT, encoding: 'utf8' })
    .trim()
    .split('\n')
    .filter((file) => file && !/^scripts\/(?:typed|tests)\//.test(file));
  assert.ok(files.length > 100, `expected the script modules, found ${files.length}`);
  const scratch = mkdtempSync(path.join(os.tmpdir(), 'spw-script-names-'));
  const config = path.join(scratch, 'tsconfig.json');
  writeFileSync(config, JSON.stringify({
    compilerOptions: {
      allowJs: true,
      checkJs: true,
      noEmit: true,
      noResolve: true,
      skipLibCheck: true,
      target: 'ES2022',
      module: 'ESNext',
      lib: ['ES2022', 'DOM'],
      types: [],
    },
    files: files.map((file) => path.join(ROOT, file)),
  }));
  const undeclared = [];
  const api = new API({ cwd: ROOT });
  try {
    const program = api.updateSnapshot({ openProjects: [config] }).getProject(config).program;
    for (const file of files) {
      const text = readFileSync(path.join(ROOT, file), 'utf8');
      for (const diagnostic of program.getSemanticDiagnostics(path.join(ROOT, file))) {
        if (!UNDECLARED.has(diagnostic.code)) continue;
        const name = text.slice(diagnostic.pos, diagnostic.end);
        if (NODE_GLOBALS.has(name)) continue;
        const line = text.slice(0, diagnostic.pos).split('\n').length;
        undeclared.push(`${file}:${line} ${name}`);
      }
    }
  } finally {
    api.close();
    rmSync(scratch, { recursive: true, force: true });
  }
  assert.deepEqual(undeclared, [], 'names nothing declares or imports: import them where they are defined');
});
