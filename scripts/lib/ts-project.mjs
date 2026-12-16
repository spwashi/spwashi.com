/**
 * ts-project.mjs — open a TypeScript project and read its diagnostics.
 *
 * This is the one file that imports TypeScript 7's API. The package labels it
 * `typescript/unstable/sync`: a minor release may change it, so callers get
 * plain diagnostic records from here and never touch the API class. If the
 * API moves (or a stable one ships), this file is the whole port; package.json
 * pins typescript to 7.0.x so that change arrives as its own dependency PR.
 *
 * Each call opens a fresh API instance and closes it before returning: an
 * instance that once failed to open a project stays broken for later calls.
 */
import { API } from 'typescript/unstable/sync';

/**
 * @typedef {object} ProjectDiagnostic
 * @property {string | undefined} fileName
 * @property {number} pos  UTF-16 offset into the file
 * @property {number} end
 * @property {number} code
 * @property {string} text
 * @property {ProjectDiagnostic[]} messageChain
 */

/** @returns {ProjectDiagnostic} */
function plain(item) {
  return {
    fileName: item.fileName,
    pos: item.pos,
    end: item.end,
    code: item.code,
    text: item.text,
    messageChain: (item.messageChain || []).map(plain),
  };
}

/**
 * Open `configPath` and hand `read` a view of it. `read` runs while the
 * compiler is open and its result is returned once the compiler is closed.
 *
 * - `setup()`: config-file and program diagnostics (bad options, missing files)
 * - `global()`, `syntactic(file?)`, `semantic(file?)`: the checker's diagnostics,
 *   for one file or the whole program
 *
 * @template T
 * @param {string} configPath absolute path to a tsconfig.json
 * @param {{ cwd: string }} options
 * @param {(project: {
 *   setup(): ProjectDiagnostic[],
 *   global(): ProjectDiagnostic[],
 *   syntactic(file?: string): ProjectDiagnostic[],
 *   semantic(file?: string): ProjectDiagnostic[],
 * }) => T} read
 * @returns {T}
 */
export function withProject(configPath, { cwd }, read) {
  const api = new API({ cwd });
  try {
    const program = api.updateSnapshot({ openProjects: [configPath] }).getProject(configPath)?.program;
    if (!program) throw new Error(`TypeScript could not open ${configPath}`);
    return read({
      setup: () => [...program.getConfigFileParsingDiagnostics(), ...program.getProgramDiagnostics()].map(plain),
      global: () => program.getGlobalDiagnostics().map(plain),
      syntactic: (file) => program.getSyntacticDiagnostics(file).map(plain),
      semantic: (file) => program.getSemanticDiagnostics(file).map(plain),
    });
  } finally {
    api.close();
  }
}
