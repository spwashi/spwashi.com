// Writes spw.quest's static edition, the standalone repository (spwashi/spw.quest),
// out of this worker. Every page is what the worker renders for its address with
// no query, written where a file host answers that address: a slashless room as
// <room>.html (/learn reads learn.html), a slashed page as <dir>/index.html. The
// constant answers, faces, icons and published parser releases are copied from
// assets/, prereleases left out. The editor engine is bundled for the browser
// adapter the edition owns (static/browser.js), and static/shell.js tells the
// edition's own sw.js what to keep for reading offline.
//
// Only generated files are written, and edition.json lists each with its digest.
// A file the edition owns (README.md, AGENTS.md, sw.js, static/browser.js,
// canvas.html, test/, scripts/) is never touched; a file an earlier export
// generated and this one does not is removed.
//
//   node --import ./scripts/tests/register-public-imports.mjs workers/spw-quest/export-edition.mjs --out ../spw.quest
//   … --check   reports each generated file that differs, and exits 1 on drift
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { rolldown } from "rolldown";
import { resolvePublicSpecifier } from "../../scripts/lib/resolve-public-specifier.mjs";
import worker from "./src/index.js";
import { CONSTANT_ANSWERS } from "./src/crawl.js";
import { EXAMPLES } from "./src/examples.js";
import { STEPS } from "./src/steps.js";
import { PINNED_READER, PINNED_READER_BYTES, PINNED_READER_SHA256, PINNED_RELEASE } from "./src/shell-pin.js";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "../..");
const ASSETS = path.join(HERE, "assets");
const ORIGIN = "https://spw.quest";
const LABEL = "export-edition";
const args = process.argv.slice(2);
const check = args.includes("--check");
const outArg = args[args.indexOf("--out") + 1];
if (!args.includes("--out") || !outArg) {
  console.error(`[${LABEL}] name the edition's checkout: --out <dir>`);
  process.exit(2);
}
const OUT = path.resolve(outArg);

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const TYPES = { ".html": "text/html; charset=UTF-8", ".json": "application/json", ".js": "text/javascript", ".map": "application/json" };

// The worker's assets, as the assets layer would answer them, with prereleases out of sight:
// the edition publishes releases only, so the parser's pages render without a prerelease list.
const hidden = (pathname) => pathname === "/parser/prereleases.json" || /^\/parser\/[^/]*-pre\./.test(pathname);
const ASSET_BINDING = {
  async fetch(request) {
    const pathname = decodeURIComponent(new URL(request.url).pathname);
    if (hidden(pathname)) return new Response("Not found", { status: 404 });
    const file = path.join(ASSETS, pathname.endsWith("/") ? `${pathname}index.html` : pathname);
    if (!file.startsWith(ASSETS)) return new Response("Not found", { status: 404 });
    try {
      return new Response(await readFile(file), { headers: { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" } });
    } catch {
      return new Response("Not found", { status: 404 });
    }
  },
};

async function rendered(address, { status = 200 } = {}) {
  const response = await worker.fetch(new Request(`${ORIGIN}${address}`, { headers: { Accept: "text/html" } }), { ASSETS: ASSET_BINDING });
  if (response.status !== status) throw new Error(`[${LABEL}] ${address} answered ${response.status}, expected ${status}`);
  return response.text();
}

// One adapter for every page that reads its query in the browser.
const ADAPTER = `<script type="module" src="/static/browser.js"></script>`;
const withAdapter = (html) => {
  const at = html.lastIndexOf("</body>");
  if (at < 0) throw new Error(`[${LABEL}] a page has no </body> for the adapter`);
  return `${html.slice(0, at)}${ADAPTER}\n${html.slice(at)}`;
};
// On a file host a room is a file, so fetching it early costs no compute: a link the
// reader rests on or presses is prefetched (speculation rules, "moderate"), and the
// room opens from that copy. Prefetch only, never prerender: a prerendered page would
// run its scripts, and the walk would record a room the reader never opened.
const SPECULATION = `<script type="speculationrules">${JSON.stringify({
  prefetch: [{
    where: { and: [
      { href_matches: "/*" },
      { not: { href_matches: ["/canvas", "/canvas?*", "/*.txt", "/*.json", "/*.js", "/*.md", "/init", "/manifest.webmanifest", "/parser/*/*"] } },
      { not: { selector_matches: "[download], [target=_blank], [rel~=nofollow]" } },
    ] },
    eagerness: "moderate",
  }],
})}</script>`;
const withSpeculation = (html) => {
  const at = html.indexOf("</head>");
  if (at < 0) throw new Error(`[${LABEL}] a page has no </head> for its speculation rules`);
  return `${html.slice(0, at)}${SPECULATION}\n${html.slice(at)}`;
};
// ?example= picks a file before the note boots, as the worker's render would have.
const EXAMPLE_SCRIPTS = `<script src="/static/examples.js"></script><script src="/static/example.js"></script>`;
const withExamples = (html) => {
  const at = html.indexOf("<script>(function noteBoot");
  if (at < 0) throw new Error(`[${LABEL}] the guide has no note boot to place the examples before`);
  return `${html.slice(0, at)}${EXAMPLE_SCRIPTS}\n${html.slice(at)}`;
};

const releases = JSON.parse(await readFile(path.join(ASSETS, "parser/index.json"), "utf8")).releases.map((entry) => entry.name);
if (!releases.length) throw new Error(`[${LABEL}] parser/index.json lists no release`);
if (!releases.includes(PINNED_RELEASE)) throw new Error(`[${LABEL}] the shell's pinned release ${PINNED_RELEASE} is not published`);

/** [address, file, options]: a room is slashless and reads <room>.html; a slashed page reads <dir>/index.html. */
const PAGES = [
  ["/", "index.html", { adapter: true, examples: true }],
  ["/learn", "learn.html", { adapter: true }],
  ["/build", "build.html", { adapter: true }],
  ["/install", "install.html"],
  ["/offline", "offline.html"],
  // /read with no step names no panel; the adapter sends ?step= on to that panel's own page.
  ["/read", "read.html", { adapter: true, status: 404 }],
  ...STEPS.map((step) => [`/read?step=${step.id}`, `read/steps/${step.id}.html`, { adapter: true }]),
  ["/card", "card.html", { adapter: true }],
  ["/specimens", "specimens.html"],
  ["/constructs", "constructs.html"],
  ["/pivot", "pivot.html"],
  ["/physics", "physics.html"],
  ["/embed", "embed.html"],
  ["/shelf/", "shelf/index.html"],
  ["/shelf/plans/", "shelf/plans/index.html"],
  ["/forms/", "forms/index.html"],
  ["/arcs/", "arcs/index.html"],
  ["/bench/", "bench/index.html"],
  ["/parser/", "parser/index.html"],
  ...releases.map((name) => [`/parser/${name}/`, `parser/${name}/index.html`]),
];

// A file host cannot tell a reader from a program, so the edition's address index says what it leaves out.
const EDITION_NOTE = `# Static edition

The interactive editor and query-driven readings run in a browser. Dynamic plain-text routes such as /card.txt and /script.spw are not provided; use /card?line= and the editor's Download button.

`;

const files = new Map();
const put = (file, body) => {
  if (files.has(file)) throw new Error(`[${LABEL}] ${file} is generated twice`);
  files.set(file, typeof body === "string" ? Buffer.from(body) : body);
};
const copy = async (file) => put(file, await readFile(path.join(ASSETS, file)));
const copyDir = async (dir, keep = () => true) => {
  for (const entry of await readdir(path.join(ASSETS, dir), { withFileTypes: true })) {
    if (entry.isFile() && keep(entry.name)) await copy(`${dir}/${entry.name}`);
  }
};

for (const [address, file, { adapter = false, examples = false, status } = {}] of PAGES) {
  let html = await rendered(address, { status });
  if (examples) html = withExamples(html);
  if (adapter) html = withAdapter(html);
  // The framed card has no rooms to open.
  if (address !== "/embed") html = withSpeculation(html);
  put(file, html);
}

for (const address of CONSTANT_ANSWERS) {
  const file = address.slice(1);
  if (file === "llms.txt" || file === "llms-full.txt") put(file, EDITION_NOTE + (await readFile(path.join(ASSETS, file), "utf8")));
  else await copy(file);
}
for (const file of ["parser.js", "robots.txt", "sitemap.xml", "arcs/index.json", "parser/index.json"]) await copy(file);
put("manifest.webmanifest", await rendered("/manifest.webmanifest"));
await copyDir("fonts");
await copyDir("styles");
await copyDir("files");
await copyDir("peer");
await copyDir("icons");
await copyDir("pictures");
await copyDir("pictures/learn");
for (const name of releases) await copyDir(`parser/${name}`, (entry) => entry !== "index.html");
// latest.js redirects on the worker; a file host has no redirect to give, so it is the newest release's bytes.
put("parser/latest.js", files.get(`parser/${releases[0]}/parser.js`));

// The shell's pin must hold for the bytes the edition ships.
const reader = files.get(PINNED_READER.slice(1));
if (!reader || reader.length !== PINNED_READER_BYTES || sha256(reader) !== PINNED_READER_SHA256) {
  throw new Error(`[${LABEL}] ${PINNED_READER} does not match src/shell-pin.js`);
}

// The editor engine, bundled from the worker's own modules for the adapter.
const SRC = path.join(HERE, "src");
const BANNER = "// Generated by spwashi.com workers/spw-quest/export-edition.mjs from the worker's modules. Do not edit: export again.";
const ENTRIES = {
  "static/engine.js": `export { BUILD_DEFAULTS, buildFrom, buildSurface, focusLines, focusSlots, formatScript, safeName } from ${JSON.stringify(path.join(SRC, "build.js"))};
export { carriedWord, stepSurface, withWord } from ${JSON.stringify(path.join(SRC, "panel.js"))};
export { STEPS } from ${JSON.stringify(path.join(SRC, "steps.js"))};`,
  "static/card-engine.js": `export { cardReading, lineFromPath, renderCard } from ${JSON.stringify(path.join(SRC, "answer.js"))};`,
};
for (const [file, code] of Object.entries(ENTRIES)) {
  const entry = `\0edition:${file}`;
  const bundle = await rolldown({
    input: entry,
    platform: "browser",
    logLevel: "silent",
    plugins: [{
      name: "edition",
      resolveId(source) {
        if (source === entry) return entry;
        const file = resolvePublicSpecifier(source, ROOT);
        return file || null;
      },
      load(id) {
        return id === entry ? code : null;
      },
    }],
  });
  const { output } = await bundle.generate({ format: "esm", minify: true, banner: BANNER });
  await bundle.close();
  if (output.length !== 1) throw new Error(`[${LABEL}] ${file} bundled into ${output.length} files, expected one`);
  put(file, output[0].code);
}
put("static/examples.js", `${BANNER}\nwindow.questExamples=${JSON.stringify(EXAMPLES.map(({ id, file, script }) => ({ id, file, script }))).replace(/</g, "\\u003c")};\n`);

// What sw.js keeps: the shell at install, versioned by its own bytes so a new face,
// icon, manifest or offline page reaches an installed app through a new shell.
const SHELL_FILES = [
  "offline.html",
  ...[...files.keys()].filter((file) => file.startsWith("fonts/") || file.startsWith("styles/") || /^icons\/.*\.png$/.test(file)).sort(),
  "manifest.webmanifest",
];
const shellVersion = sha256(Buffer.concat([...SHELL_FILES, PINNED_READER.slice(1)].map((file) => files.get(file)))).slice(0, 12);
const shell = {
  version: shellVersion,
  offline: "/offline",
  files: SHELL_FILES.filter((file) => file !== "offline.html").map((file) => `/${file}`),
  pinned: { release: PINNED_RELEASE, path: PINNED_READER, sha256: PINNED_READER_SHA256, bytes: PINNED_READER_BYTES },
  // Files whose bytes never change at their address: served from the cache once kept.
  immutable: ["/fonts/", "/styles/", "/peer/", ...releases.map((name) => `/parser/${name}/`)],
};
put("static/shell.js", `${BANNER}\nself.SHELL = ${JSON.stringify(shell, null, 2)};\n`);

// edition.json: every generated file and its digest. The edition's tests hold the files to it.
const revision = (() => {
  try {
    return execFileSync("git", ["rev-parse", "HEAD"], { cwd: ROOT, encoding: "utf8" }).trim();
  } catch {
    return "";
  }
})();
const listing = Object.fromEntries([...files.keys()].sort().map((file) => [file, sha256(files.get(file))]));
const edition = {
  schema: "spw.quest-edition/1",
  note: "Generated by spwashi.com workers/spw-quest/export-edition.mjs. Every file listed here is rewritten by the next export; every file not listed belongs to this repository.",
  source: { repository: "spwashi/spwashi.com", revision },
  shell: shellVersion,
  files: listing,
};

const previous = JSON.parse(await readFile(path.join(OUT, "edition.json"), "utf8").catch(() => "{}"));
if (check) {
  let drift = 0;
  for (const [file, body] of files) {
    const current = await readFile(path.join(OUT, file)).catch(() => null);
    if (!current || !current.equals(body)) {
      drift += 1;
      console.error(`[${LABEL}] ${file} differs from what the worker renders`);
    }
  }
  for (const file of Object.keys(previous.files || {})) {
    if (!files.has(file)) {
      drift += 1;
      console.error(`[${LABEL}] ${file} is no longer generated`);
    }
  }
  if (JSON.stringify(previous.files || {}) !== JSON.stringify(listing)) {
    drift += 1;
    console.error(`[${LABEL}] edition.json lists other files or digests`);
  }
  if (drift) {
    console.error(`[${LABEL}] ${drift} difference(s); export again with --out ${path.relative(process.cwd(), OUT) || "."}`);
    process.exit(1);
  }
  console.log(`[${LABEL}] ${files.size} generated files match the worker (shell ${shellVersion})`);
} else {
  let removed = 0;
  for (const file of Object.keys(previous.files || {})) {
    if (files.has(file)) continue;
    await rm(path.join(OUT, file), { force: true });
    removed += 1;
  }
  let changed = 0;
  for (const [file, body] of files) {
    const target = path.join(OUT, file);
    const current = await readFile(target).catch(() => null);
    if (current && current.equals(body)) continue;
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, body);
    changed += 1;
  }
  await writeFile(path.join(OUT, "edition.json"), `${JSON.stringify(edition, null, 2)}\n`);
  const bytes = [...files.values()].reduce((sum, body) => sum + body.length, 0);
  console.log(`[${LABEL}] ${files.size} generated files (${(bytes / 1048576).toFixed(1)} MiB), ${changed} written, ${removed} removed; shell ${shellVersion}; source ${revision.slice(0, 9) || "unknown"}`);
}
