// The principles a unit of this ecosystem holds (2026-12-12), as checks over
// what its host answers, through local-edge.js. A finding names a principle,
// an address and what was seen. workers/lib/test/conformance.test.mjs holds
// every unit in workers/cluster.json to these; a unit's departures and the
// gaps it owes are lines of .spw/conventions/unit-stances.spw, each with its
// reason. A product spawned from this kit holds itself to the same principles
// with stances of its own.
import { pngSize } from "./png.js";

export const PRINCIPLES = Object.freeze({
  policy: "every page answers with a content security policy and a rule about framing",
  coherent: "a page carries nothing its own policy blocks",
  scripts_in_files: "scripts arrive as files: no inline script or handler, and a policy that allows none",
  reads_whole: "a page reads with scripts off: a main landmark, a top heading, and words under them",
  marked: "every page names an icon that answers",
  installs: "a manifest the front page links answers, names the app, starts inside its scope, and every icon is the size it says",
  crawl: "robots.txt answers and agrees with the pages: a closed site's pages ask not to be indexed, and a sitemap names only pages that open and may be indexed",
});

const EXECUTED = /^(?:|module|importmap|speculationrules|(?:text|application)\/(?:x-)?(?:java|ecma)script)$/i;
const NONCE_OR_HASH = /'nonce-|'sha(?:256|384|512)-/;
const ELEMENT = { script: ["script-src-elem", "script-src", "default-src"], style: ["style-src-elem", "style-src", "default-src"] };
const ATTRIBUTE = { script: ["script-src-attr", "script-src", "default-src"], style: ["style-src-attr", "style-src", "default-src"] };

/** An attribute's value in a tag's text, or null; the name must stand alone, so data-src is not src. */
function attr(tag, name) {
  const match = ` ${tag}`.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"));
  return match ? (match[1] ?? match[2] ?? match[3]) : null;
}

/** A content-security-policy header as its policies: two rules at one address join theirs with a comma, and a browser enforces each. */
export const policiesOf = (csp) => String(csp ?? "").split(",").map((one) => one.trim()).filter(Boolean);

/** The sources of the first directive one policy sets along a fallback chain, or null when it sets none. */
export function directive(policy, ...chain) {
  const parts = String(policy ?? "").split(";").map((part) => part.trim().split(/\s+/));
  for (const name of chain) {
    const found = parts.find(([head]) => head === name);
    if (found) return found.slice(1).join(" ");
  }
  return null;
}

const sha256 = async (text) => btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)))));

/** Whether sources let one inline element run: its nonce or hash listed, or 'unsafe-inline' with neither kind listed. */
export async function elementRuns(sources, { body, nonce }) {
  if (sources == null) return true;
  if (nonce && sources.split(/\s+/).includes(`'nonce-${nonce}'`)) return true;
  if (/'sha256-/.test(sources) && sources.split(/\s+/).includes(`'sha256-${await sha256(body)}'`)) return true;
  return /'unsafe-inline'/.test(sources) && !NONCE_OR_HASH.test(sources);
}

/** Whether sources let inline attributes run: handlers and style attributes take no nonce. */
export const attributeRuns = (sources) => sources == null || (/'unsafe-inline'/.test(sources) && !NONCE_OR_HASH.test(sources));

/** Inline elements of one kind (script or style) a browser would act on: no src, a type it runs, and a body. */
export function inlineElements(html, kind = "script") {
  return [...String(html).matchAll(new RegExp(`<${kind}\\b([^>]*)>([\\s\\S]*?)<\\/${kind}>`, "gi"))]
    .filter(([, attrs]) => kind !== "script" || (attr(attrs, "src") == null && EXECUTED.test(attr(attrs, "type") ?? "")))
    .filter(([, , body]) => body.trim())
    .map(([, attrs, body]) => ({ body, nonce: attr(attrs, "nonce") }));
}

/** Inline scripts a browser would run. */
export const inlineScripts = (html) => inlineElements(html, "script");

/** Attributes of one family written into tags: on* handlers, or style. */
export function inlineAttributes(html, family) {
  const name = family === "handlers" ? "on[a-z]+" : "style";
  return (String(html).match(/<[a-z][^>]*>/gi) ?? []).reduce((count, tag) => count + (tag.match(new RegExp(`\\s${name}\\s*=`, "gi")) ?? []).length, 0);
}

/** The words in a page's main landmark, with scripts, styles and templates left out. */
export function mainWords(html) {
  const text = String(html);
  const main = text.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? text.match(/<[a-z]+\b[^>]*\brole=["']main["'][^>]*>([\s\S]*)/i)?.[1] ?? "";
  return main.replace(/<(script|style|template)\b[\s\S]*?<\/\1>/gi, " ").replace(/<[^>]+>/g, " ").replace(/&[#a-z0-9]+;/gi, " ").replace(/\s+/g, " ").trim();
}

/** A meta element's content by name, or null. */
export function metaContent(html, name) {
  for (const tag of String(html).match(/<meta\b[^>]*>/gi) ?? []) if ((attr(tag, "name") ?? "").toLowerCase() === name) return attr(tag, "content") ?? "";
  return null;
}

/** The href of the first link whose rel holds word. */
export function linkHref(html, word) {
  for (const tag of String(html).match(/<link\b[^>]*>/gi) ?? []) if ((attr(tag, "rel") ?? "").toLowerCase().split(/\s+/).includes(word)) return attr(tag, "href");
  return null;
}

/** Whether robots.txt closes the whole site to every agent. */
export function closesAll(robotsText) {
  let agents = [];
  let reading = false;
  let closed = false;
  for (const raw of String(robotsText).split("\n")) {
    const line = raw.replace(/#.*/, "").trim();
    const [key, ...rest] = line.split(":");
    const value = rest.join(":").trim();
    if (!key) continue;
    if (/^user-agent$/i.test(key)) {
      if (reading) agents = [];
      agents.push(value);
      reading = false;
    } else {
      reading = true;
      if (!agents.includes("*")) continue;
      if (/^disallow$/i.test(key) && value === "/") closed = true;
      if (/^allow$/i.test(key) && value === "/") return false;
    }
  }
  return closed;
}

/** Findings for one HTML page and what it says about crawling and installing. */
export async function pageFindings(edge, address, response) {
  const findings = [];
  const add = (principle, detail) => findings.push({ principle, address, detail });
  const html = await response.text();
  const csp = response.headers.get("content-security-policy");
  const policies = policiesOf(csp);
  if (!policies.length) add("policy", "no content-security-policy");
  if (!policies.some((policy) => directive(policy, "frame-ancestors") != null) && !response.headers.get("x-frame-options")) add("policy", "no frame-ancestors or x-frame-options");

  // Coherent: each inline piece runs only if every policy lets it.
  const scripts = inlineScripts(html);
  const styles = inlineElements(html, "style");
  const handlers = inlineAttributes(html, "handlers");
  const styleAttributes = inlineAttributes(html, "style");
  const blocked = async (elements, chain) => {
    let count = 0;
    for (const element of elements) {
      for (const policy of policies) {
        if (!(await elementRuns(directive(policy, ...chain), element))) {
          count += 1;
          break;
        }
      }
    }
    return count;
  };
  const attributesBlocked = (chain) => policies.some((policy) => !attributeRuns(directive(policy, ...chain)));
  const blockedScripts = await blocked(scripts, ELEMENT.script);
  const blockedStyles = await blocked(styles, ELEMENT.style);
  if (blockedScripts) add("coherent", `${blockedScripts} of ${scripts.length} inline scripts are blocked by the page's own policy`);
  if (handlers && attributesBlocked(ATTRIBUTE.script)) add("coherent", `${handlers} inline handlers are blocked by the page's own policy`);
  if (blockedStyles) add("coherent", `${blockedStyles} of ${styles.length} style elements are blocked by the page's own policy`);
  if (styleAttributes && attributesBlocked(ATTRIBUTE.style)) add("coherent", `${styleAttributes} style attributes are blocked by the page's own policy`);

  if (scripts.length) add("scripts_in_files", `${scripts.length} inline scripts`);
  if (handlers) add("scripts_in_files", `${handlers} inline handlers`);
  if (policies.length && policies.every((policy) => attributeRuns(directive(policy, ...ELEMENT.script)))) add("scripts_in_files", "the policy lets any inline script run");

  if (!/<main\b|\brole=["']main["']/i.test(html)) add("reads_whole", "no main landmark");
  if (!/<h1\b/i.test(html)) add("reads_whole", "no h1");
  const words = mainWords(html);
  if (words.length < 40) add("reads_whole", `${words.length} characters of words in the main column`);

  const icon = linkHref(html, "icon");
  if (!icon) add("marked", "no icon link");
  else if (!icon.startsWith("data:")) {
    const url = new URL(icon, `${edge.origin}${address}`);
    if (url.host === edge.host) {
      const status = (await edge.answer(url.pathname)).status;
      if (status !== 200) add("marked", `${icon} answers ${status}`);
    }
  }
  const robots = [metaContent(html, "robots"), response.headers.get("x-robots-tag")].filter(Boolean).join(", ");
  return { findings, robots, manifest: linkHref(html, "manifest") };
}

async function manifestFindings(edge, href) {
  const findings = [];
  const url = new URL(href, `${edge.origin}/`);
  const add = (detail) => findings.push({ principle: "installs", address: url.pathname, detail });
  if (url.host !== edge.host) return findings;
  const response = await edge.answer(url.pathname);
  if (response.status !== 200) return add(`answers ${response.status}`), findings;
  let manifest;
  try {
    manifest = JSON.parse(await response.text());
  } catch (error) {
    return add(`does not parse: ${error.message}`), findings;
  }
  if (!manifest.name && !manifest.short_name) add("names no app");
  const scope = new URL(manifest.scope ?? ".", url).href;
  const start = new URL(manifest.start_url ?? ".", url).href;
  if (!start.startsWith(scope)) add(`starts at ${start}, outside its scope ${scope}`);
  for (const icon of manifest.icons ?? []) {
    const src = new URL(icon.src, url);
    if (src.host !== edge.host) continue;
    const answer = await edge.answer(src.pathname);
    if (answer.status !== 200) {
      add(`icon ${icon.src} answers ${answer.status}`);
      continue;
    }
    const size = /png/.test(icon.type ?? src.pathname) ? pngSize(Buffer.from(await answer.arrayBuffer())) : null;
    const said = String(icon.sizes ?? "").split(/\s+/).filter((one) => /^\d+x\d+$/.test(one));
    if (size && said.length && !said.includes(`${size.width}x${size.height}`)) add(`icon ${icon.src} is ${size.width}x${size.height}, and says ${icon.sizes}`);
  }
  return findings;
}

/**
 * Hold one unit's edge to the principles: every page it says it has, its
 * robots.txt and sitemaps, and the manifest its front page links.
 */
export async function holdUnit(edge) {
  const findings = [];
  const seen = [];
  const sitemap = new Set(await edge.sitemapAddresses());
  let manifest = null;
  for (const address of await edge.pages()) {
    const { response } = await edge.ask(address);
    if (response.status !== 200) {
      if (sitemap.has(address)) findings.push({ principle: "crawl", address, detail: `the sitemap names it, and it answers ${response.status}` });
      continue;
    }
    if (!/text\/html/.test(response.headers.get("content-type") ?? "")) continue;
    const page = await pageFindings(edge, address, response);
    findings.push(...page.findings);
    seen.push({ address, robots: page.robots });
    if (address === "/") manifest = page.manifest;
    if (sitemap.has(address) && /noindex/i.test(page.robots)) findings.push({ principle: "crawl", address, detail: "the sitemap names a page that asks not to be indexed" });
  }
  const robots = await edge.answer("/robots.txt");
  const robotsText = robots.status === 200 ? await robots.text() : "";
  if (robots.status !== 200) findings.push({ principle: "crawl", address: "/robots.txt", detail: `answers ${robots.status}` });
  const closed = closesAll(robotsText);
  if (closed) for (const page of seen) if (!/noindex/i.test(page.robots)) findings.push({ principle: "crawl", address: page.address, detail: "robots.txt closes the site, and the page does not ask not to be indexed" });
  for (const match of robotsText.matchAll(/^\s*sitemap:\s*(\S+)/gim)) {
    const url = new URL(match[1], `${edge.origin}/`);
    if (url.host !== edge.host) continue;
    const status = (await edge.answer(url.pathname)).status;
    if (status !== 200) findings.push({ principle: "crawl", address: url.pathname, detail: `robots.txt names this sitemap, and it answers ${status}` });
  }
  if (manifest) findings.push(...(await manifestFindings(edge, manifest)));
  return { pages: seen.map((page) => page.address), findings, installs: Boolean(manifest), crawl: closed ? "closed" : "open" };
}

/**
 * A unit's stance as one Spw line: & the unit, [its serving tier], and each
 * principle = held, @ departed from on purpose, ? owed, . not taken up.
 */
export function stanceLine(id, tier, { departs = new Set(), owes = new Set(), installs = true, crawl = "open" } = {}) {
  const mark = (principle) => (owes.has(principle) ? "?" : departs.has(principle) ? "@" : "=");
  const parts = Object.keys(PRINCIPLES).map((principle) => {
    if (principle === "installs") return installs ? `${mark(principle)}installs` : ".installs";
    if (principle === "crawl") return `${mark(principle)}crawl_${crawl}`;
    return `${mark(principle)}${principle}`;
  });
  return `&${id.replace(/-/g, "_")}[${tier}]{${parts.join(", ")}}`;
}
