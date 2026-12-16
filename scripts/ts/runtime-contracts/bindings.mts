import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { API, type Diagnostic } from 'typescript/unstable/sync';

/** Binding failures are actionable independently of the legacy JS inference debt. */
const BINDING_CODES = new Set([
  1192, // no default export
  2304, // unknown name
  2305, // missing named export
  2306, // imported file is not a module
  2307, // unresolved module
  2459, // local declaration was not exported
  2460, // local declaration exported under another name
  2552, // unknown name, with a spelling suggestion
  2613, // no default export, with a suggestion
  2614, // missing named export, with a default-import suggestion
  2724, // missing named export, with a spelling suggestion
  2834, // extension required by the module resolver
  2835, // extension required, with a suggestion
  2882, // unresolved side-effect import
]);

/**
 * Catalog families are data typed by types/module-catalog.d.ts (closed effect
 * vocabularies, role-tagged updates, arc stems). Every semantic diagnostic in
 * them is a contract error, so they are held to the full checker rather than
 * the binding subset.
 */
const CONTRACT_TYPED_FILE_RE = /(?:^|\/)public\/js\/runtime\/catalog\/(?:core|feature|region|enhancement)\.js$/;

function isGatedDiagnostic(item: Diagnostic): boolean {
  if (BINDING_CODES.has(item.code)) return true;
  const fileName = item.fileName?.split(path.sep).join('/') || '';
  return CONTRACT_TYPED_FILE_RE.test(fileName);
}

export type BindingFinding = {
  file: string;
  line: number;
  column: number;
  code: number;
  message: string;
};

/** offset → 1-based line and column, in the UTF-16 units the compiler reports. */
function positionIn(text: string, offset: number): { line: number; column: number } {
  let line = 1;
  let lineStart = 0;
  for (let i = text.indexOf('\n'); i !== -1 && i < offset; i = text.indexOf('\n', i + 1)) {
    line += 1;
    lineStart = i + 1;
  }
  return { line, column: offset - lineStart + 1 };
}

function messageOf(item: Diagnostic, depth = 0): string {
  const own = `${'  '.repeat(depth)}${item.text}`;
  return [own, ...(item.messageChain || []).map((next) => messageOf(next, depth + 1))].join('\n');
}

/**
 * Configuration and syntax must succeed before semantic filtering is meaningful.
 *
 * TypeScript 7 checks through its native compiler: the unstable API opens the
 * project and hands back structured diagnostics, so this reads codes and
 * positions rather than the compiler's printed text. The project is opened
 * through a throwaway config that extends it, which adds the two options the
 * gate needs without touching the project file.
 */
export function collectRuntimeBindingFindings(project: string): BindingFinding[] {
  const configPath = path.resolve(project);
  const root = path.dirname(configPath);
  const relative = (fileName: string | undefined) => fileName
    ? path.relative(root, fileName).split(path.sep).join('/')
    : path.basename(configPath);
  if (!existsSync(configPath)) {
    return [{ file: path.basename(configPath), line: 0, column: 0, code: 5083, message: `Cannot read file '${configPath}'.` }];
  }

  const scratch = mkdtempSync(path.join(os.tmpdir(), 'spw-bindings-'));
  const gateConfig = path.join(scratch, 'tsconfig.json');
  writeFileSync(gateConfig, JSON.stringify({
    extends: configPath,
    compilerOptions: { noEmit: true, noUncheckedSideEffectImports: true },
  }));
  const api = new API({ cwd: root });
  let diagnostics: Diagnostic[];
  try {
    const program = api.updateSnapshot({ openProjects: [gateConfig] }).getProject(gateConfig)?.program;
    if (!program) throw new Error(`TypeScript could not open ${configPath}`);
    diagnostics = [...program.getConfigFileParsingDiagnostics(), ...program.getProgramDiagnostics()];
    if (!diagnostics.length) {
      diagnostics = [
        ...program.getGlobalDiagnostics(),
        ...program.getSyntacticDiagnostics(),
        ...program.getSemanticDiagnostics().filter(isGatedDiagnostic),
      ];
    }
  } finally {
    api.close();
    rmSync(scratch, { recursive: true, force: true });
  }

  const texts = new Map<string, string>();
  const textOf = (fileName: string) => {
    if (!texts.has(fileName)) texts.set(fileName, readFileSync(fileName, 'utf8'));
    return texts.get(fileName)!;
  };
  return diagnostics.map((item) => {
    // A diagnostic about the throwaway config belongs to the project file it extends.
    const fileName = item.fileName === gateConfig ? undefined : item.fileName;
    const position = fileName && existsSync(fileName) ? positionIn(textOf(fileName), item.pos) : null;
    return {
      file: relative(fileName),
      line: position ? position.line : 0,
      column: position ? position.column : 0,
      code: item.code,
      message: messageOf(item),
    };
  }).sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line || a.column - b.column || a.code - b.code);
}
