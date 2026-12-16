// A unit's answers from its own folder (2026-12-12): the edge model in edge.js
// over a unit's wrangler.jsonc, assets and worker, with no network and no
// deploy. Tests ask it what a host would say at an address; a product spawned
// from this kit gets the same question answered for its own folder. Node only:
// it reads files, so no worker imports it.
//
// It follows the platform's defaults: a file answers its address unless the
// worker runs first there; a worker answers what no file does; with no worker,
// not_found_handling decides. Redirects between /about and /about.html are not
// modelled.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { filesFor, headerRules, headersAt, ignoreTest, parseJsonc, urlFor, workerFirstTest } from "./edge.js";

const TYPES = {
  html: "text/html; charset=utf-8", css: "text/css; charset=utf-8", js: "text/javascript; charset=utf-8",
  mjs: "text/javascript; charset=utf-8", json: "application/json", webmanifest: "application/manifest+json",
  txt: "text/plain; charset=utf-8", spw: "text/plain; charset=utf-8", xml: "application/xml",
  svg: "image/svg+xml", png: "image/png", ico: "image/x-icon", jpg: "image/jpeg", webp: "image/webp",
  woff2: "font/woff2",
};
const CONTROL = new Set(["_headers", "_redirects", ".assetsignore"]);

function walk(dir, base = dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = path.join(dir, name);
    return statSync(full).isDirectory() ? walk(full, base) : [path.relative(base, full).split(path.sep).join("/")];
  });
}

/**
 * The edge for one unit folder. host names the origin a worker sees; env adds
 * bindings beside ASSETS, which reads the unit's own files.
 */
export async function localEdge(unitDir, { host, env = {} } = {}) {
  const config = parseJsonc(readFileSync(path.join(unitDir, "wrangler.jsonc"), "utf8"));
  const assets = config.assets?.directory ? path.join(unitDir, config.assets.directory) : null;
  const own = (rel) => (assets && existsSync(path.join(assets, rel)) ? readFileSync(path.join(assets, rel)) : null);
  const ignored = ignoreTest(String(own(".assetsignore") ?? "").split("\n"));
  const files = assets && existsSync(assets) ? walk(assets).filter((rel) => !CONTROL.has(rel) && !ignored(rel)) : [];
  const known = new Set(files);
  const rules = headerRules(String(own("_headers") ?? ""));
  const workerFirst = workerFirstTest(config.assets?.run_worker_first);
  const worker = config.main ? (await import(pathToFileURL(path.join(unitDir, config.main)).href)).default : null;
  const origin = `https://${host}`;

  const fileAnswer = (at, rel, status = 200) =>
    new Response(own(rel), { status, headers: { "content-type": TYPES[rel.split(".").pop()] ?? "application/octet-stream", ...headersAt(rules, at) } });
  const fromFiles = (at) => {
    const rel = filesFor(at).find((one) => known.has(one));
    return rel ? fileAnswer(at, rel) : null;
  };
  const notFound = (at) => {
    const handling = config.assets?.not_found_handling;
    if (handling === "single-page-application" && known.has("index.html")) return fileAnswer(at, "index.html");
    if (handling === "404-page") {
      const parts = at.split("/").slice(1, -1);
      for (let depth = parts.length; depth >= 0; depth -= 1) {
        const rel = [...parts.slice(0, depth), "404.html"].join("/");
        if (known.has(rel)) return fileAnswer(at, rel, 404);
      }
    }
    return new Response("Not found", { status: 404 });
  };
  const bindings = { ...env, ...(assets ? { ASSETS: { fetch: async (input) => { const at = new URL(input.url ?? input).pathname; return fromFiles(at) ?? notFound(at); } } } : {}) };

  /** What the host answers at address, and who answered: the worker, a file, or the edge's not-found handling. */
  async function ask(address, init) {
    const url = new URL(address, origin);
    const at = url.pathname;
    if (worker && workerFirst(at)) return { by: "worker", response: await worker.fetch(new Request(url, init), bindings) };
    const file = fromFiles(at);
    if (file) return { by: "file", response: file };
    if (worker) return { by: "worker", response: await worker.fetch(new Request(url, init), bindings) };
    return { by: "edge", response: notFound(at) };
  }

  /** What the worker alone says at address, as if no file stood in front of it; null when the unit has no worker. */
  async function askWorker(address, init) {
    return worker ? worker.fetch(new Request(new URL(address, origin), init), bindings) : null;
  }

  /** The addresses a sitemap names on this host. */
  async function sitemapAddresses(address = "/sitemap.xml") {
    const { response } = await ask(address);
    if (response.status !== 200) return [];
    const out = [];
    for (const match of (await response.text()).matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)) {
      try {
        const url = new URL(match[1]);
        if (url.host === host) out.push(url.pathname);
      } catch {
        out.push(match[1]);
      }
    }
    return out;
  }

  /** The pages a unit says it has: its front page, every HTML file it carries, and every address its sitemap names. */
  async function pages() {
    const carried = files.filter((rel) => rel.endsWith(".html")).map(urlFor);
    return [...new Set(["/", ...carried, ...(await sitemapAddresses())])].sort();
  }

  return { origin, host, config, files, worker: Boolean(worker), ask, askWorker, answer: async (address, init) => (await ask(address, init)).response, pages, sitemapAddresses };
}
