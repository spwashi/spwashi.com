// Run only on a trusted local Workbench cut. This imports its JavaScript.
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { readRelease } from "./carry-parser-release.mjs";
import { PINNED_READER } from "./src/shell-pin.js";
import { selectionKit } from "./src/selection.js";
import { questFocus, editFocus } from "../factshift-center/app/src/js/modes/spw/quest-focus.js";

if (!process.argv[2]) throw Error("Pass a local parser release directory");
const dir = resolve(process.argv[2]);
const quest = import.meta.dirname;
const site = resolve(quest, "../..");
const app = resolve(quest, "../factshift-center/app");
const vendor = "src/js/vendor/spw-reader";
const revision = cwd => execFileSync("git", ["rev-parse", "HEAD"], { cwd, encoding: "utf8" }).trim();
const digest = bytes => createHash("sha256").update(bytes).digest("hex");
const { manifest, contents, problems } = await readRelease(dir);
if (problems.length || !contents.has("reader.min.js")) throw Error(problems.join("\n") || "Missing reader");
const bytes = contents.get("reader.min.js");
const next = await import(pathToFileURL(join(dir, "reader.min.js")));
const files = join(quest, "assets/files");
const names = readdirSync(files).filter(name => name.endsWith(".spw")).sort();
const parse = (reader, source) => reader.parse(source, { eventPolicy: "none" });
const tokens = read => JSON.stringify(read.tokens.map(t => [t.type, t.value, t.span.start.offset, t.span.end.offset]));
const tree = read => JSON.stringify(read.ast, function (key, value) {
  if (key === "span" || (key === "raw" && this.type === "Scope")) return;
  return value;
});
const failures = [];
const check = (ok, label) => { if (!ok) failures.push(label); };
check(next.SPW_PARSER_BUILD?.release === manifest.name &&
  next.SPW_PARSER_BUILD?.commit === manifest.workbench.revision.slice(0, 12), "reader identity");
const corpus = names.map(name => {
  const source = readFileSync(join(files, name), "utf8");
  const read = parse(next, source);
  check(read.success && read.completeness?.complete, name);
  return { name, source, read };
});
check(names.length, "empty shelf");
const consumers = {};
for (const [label, path] of Object.entries({
  guide: join(quest, "assets", PINNED_READER),
  quest: join(quest, "assets/parser.js"),
  factshift: join(app, vendor, "reader.min.js"),
})) {
  const current = await import(pathToFileURL(path));
  const removed = Object.keys(current).filter(key => !(key in next));
  const tokenChanges = [], treeChanges = [];
  for (const { name, source, read } of corpus) {
    const old = parse(current, source);
    if (tokens(read) !== tokens(old)) tokenChanges.push(name);
    if (tree(read) !== tree(old)) treeChanges.push(name);
  }
  consumers[label] = { build: current.SPW_PARSER_BUILD, sha256: digest(readFileSync(path)), removed, tokenChanges, treeChanges };
  check(!removed.length, label + " exports");
  if (label !== "guide") check(!tokenChanges.length, label + " token spans");
}
const line = "remember{remember{rain}}";
const source = '"🫙"\n' + line + "\n" + line;
const start = source.lastIndexOf("remember");
const kit = selectionKit();
const focus = questFocus(source, kit.encode(source, start, start + 8, "backward", "word", manifest.name), [line]);
check(focus?.number === 3 && focus.start === start && focus.direction === "backward", "Quest to Factshift");
const suffix = editFocus(line, { value: line, selectionStart: 9, selectionEnd: 17 }, manifest.name);
check(kit.decode(line, suffix.slice(7))?.start === 9, "Factshift to Quest");
check(next.inspectForm?.('.[body.name]{$[form]{maya@cut[soft]{?remember{rain}}}}').selection?.value === "remember", "form traversal");
check(next.formatSpw?.("remember{rain}?", "remember{rain} ?") === "remember{rain}?", "postfix spacing");

// Keep the app's provenance assertions active against an isolated candidate.
const temp = mkdtempSync(join(tmpdir(), "spw-consumers-"));
const suites = {};
function suite(name, cwd, args) {
  const result = spawnSync(process.execPath, args, { cwd, encoding: "utf8" });
  if (result.status !== 0) console.error(result.error ?? result.stderr, result.stdout?.slice(-2000));
  check(result.status === 0, name);
  suites[name] = result.status === 0;
}
try {
  for (const path of ["src", "test", "package.json"]) cpSync(join(app, path), join(temp, path), { recursive: true });
  writeFileSync(join(temp, vendor, "reader.min.js"), bytes);
  writeFileSync(join(temp, vendor, "release.json"), JSON.stringify({
    release: manifest.name, workbench_revision: manifest.workbench.revision, bytes: bytes.length, sha256: digest(bytes),
  }));
  const cases = ["identity-pins", "operator-mark", "spw-comments", "interaction-tree", "contour-and-particles", "tooling-alignment", "quest-focus"];
  suite("factshift", temp, ["--experimental-strip-types", "--disable-warning=ExperimentalWarning", "--test", ...cases.map(name => "test/" + name + ".test.mjs")]);
  const loader = `export async function resolve(spec, ctx, next) {
    if (spec.endsWith("/semantic/spw-workbench-reader.js")) return { shortCircuit: true, url: ${JSON.stringify(pathToFileURL(join(dir, "reader.min.js")).href)} };
    return next(spec, ctx);
  }`;
  const register = 'import { register } from "node:module"; register("data:text/javascript,' + encodeURIComponent(loader) + '");';
  suite("quest", quest, ["--import", "data:text/javascript," + encodeURIComponent(register), "--test", "test/selection.test.mjs", "test/build.test.mjs", "test/routes.test.mjs"]);
} finally {
  rmSync(temp, { recursive: true, force: true });
}
console.log(JSON.stringify({
  release: manifest.name, dirty: manifest.dirty, revision: manifest.workbench.revision, verifiedFiles: manifest.files.length,
  reader: { bytes: bytes.length, sha256: digest(bytes), exports: Object.keys(next).length },
  site: revision(site), siteMount: revision(join(site, ".spw/_workbench")),
  app: revision(app), appMount: revision(join(app, ".spw/_workbench")),
  shelfFiles: names.length, consumers, suites, failures,
  review: Object.keys(consumers).filter(key => consumers[key].treeChanges.length || consumers[key].tokenChanges.length),
}, null, 2));
if (failures.length) process.exitCode = 1;
