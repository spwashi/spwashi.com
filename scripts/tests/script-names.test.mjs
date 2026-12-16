import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const ts = createRequire(import.meta.url)('@typescript/typescript6');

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
  const program = ts.createProgram(files.map((file) => path.join(ROOT, file)), {
    allowJs: true,
    checkJs: true,
    noEmit: true,
    noResolve: true,
    skipLibCheck: true,
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    lib: ['lib.es2022.d.ts', 'lib.dom.d.ts'],
    types: [],
  });
  const undeclared = [];
  for (const file of files) {
    const source = program.getSourceFile(path.join(ROOT, file));
    for (const diagnostic of program.getSemanticDiagnostics(source)) {
      if (!UNDECLARED.has(diagnostic.code)) continue;
      const name = source.text.slice(diagnostic.start, diagnostic.start + diagnostic.length);
      if (NODE_GLOBALS.has(name)) continue;
      const { line } = source.getLineAndCharacterOfPosition(diagnostic.start);
      undeclared.push(`${file}:${line + 1} ${name}`);
    }
  }
  assert.deepEqual(undeclared, [], 'names nothing declares or imports: import them where they are defined');
});
