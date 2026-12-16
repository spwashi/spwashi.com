// Refreshes factshift.center's snapshot from a committed app revision, in one
// run: the steps PLAN.md lists under "Refreshing the snapshot".
//   node workers/factshift-center/carry-snapshot.mjs [<revision>]   the app's HEAD when none is named
//   --stage        stage the snapshot's paths, then rebuild the staged manifests (npm run manifest:staged)
//   --keep         keep the scratch copy the app was built in, and say where it is
//   --allow-dirty  carry over uncommitted edits in assets/, artwork/, src/ or version.json
//
// The app's tree at <revision> is copied into a scratch folder, so its
// uncommitted edits stay out, with the app's node_modules and its workbench
// submodule linked in; the submodule must be checked out at the revision's pin.
// There the app's own typecheck, test and build scripts run. assets/ then takes
// the build as rsync --delete would, leaving source maps out and .assetsignore
// alone; version.json takes the revision, today's date, the reader the app
// vendors and the query keys the app reads from its address; carry-shell.mjs
// carries the site's layer. The worker's tests and check:workers close the run.
// Committing stays with whoever asked for the refresh.
import { spawnSync } from "node:child_process";
import {
  copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, rmdirSync, symlinkSync, unlinkSync, writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SITE = path.resolve(ROOT, "..", "..");
const ASSETS = path.join(ROOT, "assets");
const VERSION = path.join(ROOT, "version.json");
const WORKBENCH = path.join(".spw", "_workbench");
const RELEASE = path.join("src", "js", "vendor", "spw-reader", "release.json");
const SAY = "[carry-snapshot]";
/** What a run reads into the snapshot or writes, so another session's edits there would ride along. */
const INPUTS = ["assets", "artwork", "src", "version.json"].map((part) => `workers/factshift-center/${part}`);
/** What --stage stages: everything a refresh changes. */
const OUTPUTS = ["assets", "src/snapshot-files.js", "version.json"].map((part) => `workers/factshift-center/${part}`);

/** Files a mirror neither copies nor deletes, as rsync's excludes: source maps and the platform's ignore list. */
export const kept = (file) => file === ".assetsignore" || file.endsWith(".map");

/** Every file under a folder, as sorted posix paths relative to it. */
export function filesUnder(dir, prefix = "") {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    return entry.isDirectory() ? filesUnder(path.join(dir, entry.name), rel) : [rel];
  }).sort();
}

/** What mirroring `from` onto `to` copies and deletes. */
export function mirrorPlan(fromFiles, toFiles) {
  const copies = fromFiles.filter((file) => !kept(file));
  const arriving = new Set(copies);
  return { copies, deletes: toFiles.filter((file) => !arriving.has(file) && !kept(file)) };
}

// A key the canvas reads from its own address: get, has or getAll on its search
// parameters, named by a literal or by a const in the same file. A receiver
// reached through a member (s.params, state.params) is some other URL's, as a
// pasted link's, and a Map's get is not a query at all.
const RECEIVER = String.raw`(?:(?<![\w.])(?:searchParameters|searchParams|params\(\)|params|query)|\.searchParams|URLSearchParams\([^()]*(?:\([^()]*\))?[^()]*\))`;
const QUERY_CALL = new RegExp(`${RECEIVER}\\.(?:get|has|getAll)\\(\\s*(?:(["'])([A-Za-z][\\w-]*)\\1|([A-Z][A-Z0-9_]*))\\s*\\)`, "g");
const CONST_WORD = /const ([A-Z][A-Z0-9_]*)\s*=\s*(["'])([A-Za-z][\w-]*)\2/g;

/** The query keys one source file reads from the canvas's address. */
export function queryKeysIn(text) {
  const words = new Map([...text.matchAll(CONST_WORD)].map((match) => [match[1], match[3]]));
  return [...text.matchAll(QUERY_CALL)].map((match) => match[2] ?? words.get(match[3])).filter(Boolean);
}

/**
 * version.json after a refresh: the revision and the day, the reader the app vendors, and the
 * query keys it reads. The same revision keeps its day, so a run repeated later changes nothing
 * and the shell (sw.js, named for the snapshot) does not ask readers to reload for nothing.
 */
export function refreshedVersion(version, { revision, snapshot, release, query }) {
  return {
    ...version,
    snapshot: revision === version.revision ? version.snapshot : snapshot,
    revision,
    reader: { release: release.release, workbench: String(release.workbench_revision).slice(0, 8) },
    query: [...new Set(query)].sort(),
  };
}

/** Today, where the run happens, as YYYY-MM-DD. */
export const today = (date = new Date()) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, "0")).join("-");

class StepError extends Error {}

/** Run a step; on failure its whole output is shown, on success only what the caller says of it. */
function run(label, command, args, options = {}) {
  const result = spawnSync(command, args, { encoding: "utf8", maxBuffer: 256 * 1024 * 1024, ...options });
  const output = `${result.stdout ?? ""}${result.stderr ?? ""}`;
  if (result.status !== 0) {
    process.stderr.write(output);
    throw new StepError(`${label} failed${result.error ? `: ${result.error.message}` : ""}`);
  }
  return output;
}

const git = (cwd, ...args) => run(`git ${args[0]}`, "git", args, { cwd }).trim();

/** A test run's tally, as the receipt says it. */
const tally = (output) =>
  ["pass", "fail", "skipped"].map((word) => [word, output.match(new RegExp(`^# ${word} (\\d+)`, "m"))?.[1]])
    .filter(([word, count]) => count !== undefined && (word === "pass" || count !== "0"))
    .map(([word, count]) => `${count} ${word}`).join(", ");

function mirror(from, to) {
  const { copies, deletes } = mirrorPlan(filesUnder(from), filesUnder(to));
  for (const file of deletes) unlinkSync(path.join(to, file));
  // A folder the build no longer has goes too, as rsync --delete would; carry-shell restores branding/.
  for (const dir of [...new Set(deletes.map((file) => path.dirname(file)))].sort((a, b) => b.length - a.length)) {
    for (let at = dir; at !== "."; at = path.dirname(at)) {
      try { rmdirSync(path.join(to, at)); } catch { break; }
    }
  }
  for (const file of copies) {
    mkdirSync(path.dirname(path.join(to, file)), { recursive: true });
    copyFileSync(path.join(from, file), path.join(to, file));
  }
  return copies.length;
}

function carrySnapshot(argv) {
  const named = argv.filter((arg) => !arg.startsWith("--"));
  const flags = new Set(argv.filter((arg) => arg.startsWith("--")));
  const unknown = [...flags].filter((flag) => !["--stage", "--keep", "--allow-dirty"].includes(flag));
  if (unknown.length || named.length > 1) throw new StepError(`unknown arguments: ${[...unknown, ...named.slice(1)].join(" ")}`);

  const version = JSON.parse(readFileSync(VERSION, "utf8"));
  const app = path.join(SITE, version.checkout);
  const wanted = named[0] ?? "HEAD";
  let revision;
  try {
    revision = git(app, "rev-parse", "--short=7", "--verify", "--quiet", `${wanted}^{commit}`);
  } catch {
    throw new StepError(`the app has no commit ${wanted}`);
  }

  const dirty = git(SITE, "status", "--porcelain", "--", ...INPUTS);
  if (dirty && !flags.has("--allow-dirty")) {
    throw new StepError(`uncommitted edits would ride into the snapshot:\n${dirty}\ncommit or set them aside first, or pass --allow-dirty`);
  }
  if (!existsSync(path.join(app, "node_modules"))) throw new StepError(`the app has no node_modules; install it first (yarn install --frozen-lockfile in ${version.checkout})`);
  const pin = git(app, "ls-tree", revision, WORKBENCH).split(/\s+/)[2];
  if (pin) {
    const at = git(path.join(app, WORKBENCH), "rev-parse", "HEAD");
    if (at !== pin) throw new StepError(`the workbench submodule is at ${at.slice(0, 8)}, and ${revision} pins ${pin.slice(0, 8)}; check it out at the pin (git submodule update in ${version.checkout}) and run again`);
  }
  if (git(app, "status", "--porcelain")) console.log(`${SAY} the app's uncommitted edits stay out; building ${revision} as committed`);
  if (!git(app, "branch", "-r", "--contains", revision)) console.log(`${SAY} ${revision} is on no remote branch yet`);

  const scratch = mkdtempSync(path.join(tmpdir(), "factshift-snapshot-"));
  const archive = `${scratch}.tar`;
  const links = [path.join(scratch, "node_modules"), path.join(scratch, WORKBENCH)];
  try {
    git(app, "archive", "--format=tar", "-o", archive, revision);
    run("tar", "tar", ["-xf", archive, "-C", scratch]);
    symlinkSync(path.join(app, "node_modules"), links[0], "dir");
    if (pin) {
      rmSync(links[1], { recursive: true, force: true });
      symlinkSync(path.join(app, WORKBENCH), links[1], "dir");
    }

    // The app's own scripts, as npm runs them: in a shell, its bins first, then this run's node.
    const scripts = JSON.parse(readFileSync(path.join(scratch, "package.json"), "utf8")).scripts ?? {};
    const env = { ...process.env, PATH: [path.join(scratch, "node_modules", ".bin"), path.dirname(process.execPath), process.env.PATH].join(path.delimiter) };
    const script = (name) => {
      if (!scripts[name]) throw new StepError(`the app at ${revision} has no ${name} script`);
      return run(`the app's ${name}`, "sh", ["-c", scripts[name]], { cwd: scratch, env });
    };
    script("typecheck");
    const tests = tally(script("test"));
    script("build");
    console.log(`${SAY} app ${revision}: typecheck clean, tests ${tests}, built`);

    const dist = path.join(scratch, "dist");
    if (!existsSync(path.join(dist, "index.html"))) throw new StepError("the build wrote no dist/index.html");
    const copied = mirror(dist, ASSETS);

    const query = filesUnder(path.join(scratch, "src"))
      .filter((file) => /\.(ts|js)$/.test(file) && !file.startsWith("js/vendor/"))
      .flatMap((file) => queryKeysIn(readFileSync(path.join(scratch, "src", file), "utf8")));
    const release = JSON.parse(readFileSync(path.join(scratch, RELEASE), "utf8"));
    const next = refreshedVersion(version, { revision, snapshot: today(), release, query });
    writeFileSync(VERSION, `${JSON.stringify(next, null, 2)}\n`);
    const before = version.query ?? [];
    const added = next.query.filter((key) => !before.includes(key));
    const dropped = before.filter((key) => !next.query.includes(key));
    const keys = added.length || dropped.length ? `query keys ${[...added.map((key) => `+${key}`), ...dropped.map((key) => `-${key}`)].join(" ")}` : "no query key new";
    console.log(`${SAY} assets/ took ${copied} built files; version.json names ${revision} on ${next.snapshot}, reader ${next.reader.release}; ${keys}`);
  } finally {
    rmSync(archive, { force: true });
    if (flags.has("--keep")) {
      console.log(`${SAY} the scratch copy is kept at ${scratch}, linked to the app's node_modules and submodule`);
    } else {
      // Only the links go first, so the app's node_modules and submodule stay where they are.
      for (const link of links) if (lstatSync(link, { throwIfNoEntry: false })?.isSymbolicLink()) unlinkSync(link);
      rmSync(scratch, { recursive: true, force: true });
    }
  }

  const node = (label, args, cwd = SITE) => run(label, process.execPath, args, { cwd, env: { ...process.env, PATH: [path.dirname(process.execPath), process.env.PATH].join(path.delimiter) } });
  node("carry-shell", [path.join(ROOT, "carry-shell.mjs")]);
  node("carry-shell --check", [path.join(ROOT, "carry-shell.mjs"), "--check"]);
  const workerTests = filesUnder(path.join(ROOT, "test")).filter((file) => file.endsWith(".test.mjs")).map((file) => path.join(ROOT, "test", file));
  const workers = tally(node("the worker's tests", ["--test", ...workerTests]));
  const checked = node("check:workers", [path.join(SITE, "scripts", "check-workers.mjs")]).trim().split("\n").filter((line) => line.startsWith("[check:workers]")).at(-1) ?? "";
  console.log(`${SAY} carried the site's layer; worker tests ${workers}; ${checked.replace("[check:workers] ", "check:workers: ")}`);

  const changed = git(SITE, "status", "--porcelain", "--", ...OUTPUTS).split("\n").filter(Boolean).length;
  if (!changed) {
    console.log(`${SAY} the committed snapshot already carries ${revision}: nothing to stage`);
    return;
  }
  if (flags.has("--stage")) {
    git(SITE, "add", "--", ...OUTPUTS);
    node("manifest:staged", [path.join(SITE, "scripts", "manifest-staged.mjs")]);
    console.log(`${SAY} staged ${changed} changed paths and the manifests built from them; commit as ^[workers] Refresh the factshift.center snapshot from app ${revision}`);
  } else {
    console.log(`${SAY} ${changed} paths changed; stage them with --stage (or git add ${OUTPUTS.join(" ")}, then npm run manifest:staged) before committing`);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    carrySnapshot(process.argv.slice(2));
  } catch (error) {
    console.error(`${SAY} ${error instanceof StepError ? error.message : error.stack}`);
    process.exit(1);
  }
}
