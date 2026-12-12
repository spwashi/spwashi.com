// How the edge answers an address (2026-12-12): which file serves it, with
// which _headers, and when a unit's worker runs first. One model, read by the
// drift probe (scripts/worker-drift.mjs), by local-edge.js (a unit's answers
// from its own folder, for tests), and by any product spawned from this kit.
// Pure: no file system, so the probe can feed it files read from git at any
// commit.

export const escapeRe = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** An address pattern, where "*" spans folders, as a test of an address. */
export function addressTest(pattern) {
  const re = new RegExp(`^${pattern.split("*").map(escapeRe).join(".*")}$`);
  return (at) => re.test(at);
}

/** run_worker_first as a test of an address: true for every address, or patterns where "!" excludes. */
export function workerFirstTest(setting) {
  if (setting === true) return () => true;
  if (!Array.isArray(setting)) return () => false;
  const rules = setting.map((pattern) => ({ not: pattern.startsWith("!"), test: addressTest(pattern.replace(/^!/, "")) }));
  return (at) => rules.some((rule) => !rule.not && rule.test(at)) && !rules.some((rule) => rule.not && rule.test(at));
}

/** A glob's regular expression source: "**\/" any folders, "*" within one. */
function globSource(glob) {
  let out = "";
  for (let at = 0; at < glob.length; at += 1) {
    if (glob.startsWith("**/", at)) {
      out += "(?:.*/)?";
      at += 2;
    } else if (glob.startsWith("**", at)) {
      out += ".*";
      at += 1;
    } else if (glob[at] === "*") out += "[^/]*";
    else if (glob[at] === "?") out += "[^/]";
    else out += escapeRe(glob[at]);
  }
  return out;
}

/** .assetsignore lines as a test of a path inside the assets folder. */
export function ignoreTest(lines = []) {
  const rules = lines.map((line) => line.trim()).filter((line) => line && !line.startsWith("#")).map((line) => {
    const glob = line.replace(/^\//, "").replace(/\/$/, "");
    const anchored = line.startsWith("/") || glob.includes("/");
    return new RegExp(`${anchored ? "^" : "(?:^|/)"}${globSource(glob)}(?:$|/)`);
  });
  return (rel) => rules.some((rule) => rule.test(rel));
}

/** The address a file in a unit's assets answers at, by html_handling's default. */
export function urlFor(rel) {
  if (rel === "index.html") return "/";
  if (rel.endsWith("/index.html")) return `/${rel.slice(0, -"index.html".length)}`;
  if (rel.endsWith(".html")) return `/${rel.slice(0, -".html".length)}`;
  return `/${rel}`;
}

/** The files that may answer an address, in the order the edge tries them. */
export function filesFor(at) {
  const rel = decodeURIComponent(at).replace(/^\//, "");
  if (!rel) return ["index.html"];
  if (rel.endsWith("/")) return [`${rel}index.html`];
  return [rel, `${rel}.html`, `${rel}/index.html`];
}

/** wrangler.jsonc as JSON: comments and trailing commas dropped wherever they stand outside a string. */
export function parseJsonc(text) {
  let out = "";
  let at = 0;
  while (at < text.length) {
    if (text[at] === '"') {
      let end = at + 1;
      while (end < text.length && text[end] !== '"') end += text[end] === "\\" ? 2 : 1;
      out += text.slice(at, end + 1);
      at = end + 1;
    } else if (text.startsWith("//", at)) {
      const end = text.indexOf("\n", at);
      at = end === -1 ? text.length : end;
    } else if (text.startsWith("/*", at)) {
      const end = text.indexOf("*/", at + 2);
      at = end === -1 ? text.length : end + 2;
    } else {
      if (text[at] === "}" || text[at] === "]") out = out.replace(/,(\s*)$/, "$1");
      out += text[at];
      at += 1;
    }
  }
  return JSON.parse(out);
}

/** _headers as rules: an address pattern and the lines under it, comments dropped. */
export function headerRules(text = "") {
  const rules = [];
  for (const line of String(text).split("\n")) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    if (!/^\s/.test(line)) rules.push({ pattern: line.trim(), lines: [] });
    else rules.at(-1)?.lines.push(line.trim());
  }
  return rules;
}

/** The headers rules set at one address, by lowercase name. */
export function headersAt(rules, at) {
  const set = {};
  for (const rule of rules) {
    if (!addressTest(rule.pattern)(at)) continue;
    for (const line of rule.lines) {
      if (line.startsWith("!")) {
        delete set[line.slice(1).trim().toLowerCase()];
        continue;
      }
      const colon = line.indexOf(":");
      if (colon < 1) continue;
      const name = line.slice(0, colon).trim().toLowerCase();
      const value = line.slice(colon + 1).trim();
      set[name] = set[name] ? `${set[name]}, ${value}` : value;
    }
  }
  return set;
}
