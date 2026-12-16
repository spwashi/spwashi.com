// Writes spw.quest's constant answers (src/crawl.js CONSTANT_ANSWERS) out of the
// worker into assets/, so llms.txt, init, quest.json and the rest are files the
// assets layer serves at the edge without running the worker. Each file is
// exactly what the worker answers;
// assets/_headers restates its headers, and test/static.test.mjs holds both.
// --check fails when a file on disk differs from what the worker would send.
// It also copies the site bundle to assets/parser.js, byte for byte: the browser's
// /parser.js, which the worker no longer holds; and writes the rooms' shared
// stylesheet (src/page.js QUEST_SHEET) into assets/styles/, removing any older one;
// and each example file whole into assets/files/<id>.spw (src/examples.js EXAMPLE_FILE).
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import worker from "./src/index.js";
import { CONSTANT_ANSWERS } from "./src/crawl.js";
import { QUEST_SHEET, QUEST_SHEET_CSS } from "./src/page.js";
import { EXAMPLES, exampleFilePath } from "./src/examples.js";

const ASSETS = path.join(path.dirname(fileURLToPath(import.meta.url)), "assets");
const NO_ASSETS = { fetch: async () => new Response("Not found", { status: 404 }) };
const check = process.argv.includes("--check");
let drift = 0;
for (const address of CONSTANT_ANSWERS) {
  const response = await worker.fetch(new Request(`https://spw.quest${address}`), { ASSETS: NO_ASSETS });
  if (response.status !== 200) throw new Error(`[carry-answers] ${address} answered ${response.status}`);
  const body = await response.text();
  const target = path.join(ASSETS, address);
  if (check) {
    const current = await readFile(target, "utf8").catch(() => "");
    if (current !== body) {
      drift += 1;
      console.error(`[carry-answers] assets${address} differs from what the worker answers; run node --import ./scripts/tests/register-public-imports.mjs workers/spw-quest/carry-answers.mjs`);
    }
    continue;
  }
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, body);
  console.log(`[carry-answers] wrote assets${address} (${(body.length / 1024).toFixed(1)} KiB)`);
}
// /parser.js is the site bundle itself, not something the worker answers: the worker no longer
// imports it, and wrangler.jsonc sends the address to the assets layer.
const BUNDLE = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../public/js/semantic/spw-workbench-reader.js");
const bundle = await readFile(BUNDLE, "utf8");
const parserTarget = path.join(ASSETS, "parser.js");
if (check) {
  if ((await readFile(parserTarget, "utf8").catch(() => "")) !== bundle) {
    drift += 1;
    console.error("[carry-answers] assets/parser.js differs from public/js/semantic/spw-workbench-reader.js; run npm run build:spw-parser, then this");
  }
} else {
  await writeFile(parserTarget, bundle);
  console.log(`[carry-answers] wrote assets/parser.js (${(bundle.length / 1024).toFixed(1)} KiB), the site bundle byte for byte`);
}
// The rooms' stylesheet: one file, named by its bytes.
const STYLES = path.join(ASSETS, "styles");
const sheetTarget = path.join(ASSETS, QUEST_SHEET);
const strays = (await readdir(STYLES).catch(() => [])).filter((name) => `/styles/${name}` !== QUEST_SHEET);
if (check) {
  if ((await readFile(sheetTarget, "utf8").catch(() => "")) !== QUEST_SHEET_CSS || strays.length) {
    drift += 1;
    console.error(`[carry-answers] assets/styles/ does not hold exactly ${QUEST_SHEET}; run this without --check`);
  }
} else {
  await mkdir(STYLES, { recursive: true });
  for (const name of strays) await rm(path.join(STYLES, name));
  await writeFile(sheetTarget, QUEST_SHEET_CSS);
  console.log(`[carry-answers] wrote assets${QUEST_SHEET} (${(QUEST_SHEET_CSS.length / 1024).toFixed(1)} KiB)${strays.length ? `, removed ${strays.join(", ")}` : ""}`);
}
// Each example file, whole, at the address the worker answers for it.
const FILES = path.join(ASSETS, "files");
const wanted = new Map(EXAMPLES.map((example) => [exampleFilePath(example).slice("/files/".length), example.script]));
const loose = (await readdir(FILES).catch(() => [])).filter((name) => !wanted.has(name));
if (check) {
  const stale = [];
  for (const [name, script] of wanted) if ((await readFile(path.join(FILES, name), "utf8").catch(() => null)) !== script) stale.push(name);
  if (stale.length || loose.length) {
    drift += 1;
    console.error(`[carry-answers] assets/files/ differs from the examples (${[...stale, ...loose].slice(0, 4).join(", ")}${stale.length + loose.length > 4 ? ", …" : ""}); run this without --check`);
  }
} else {
  await mkdir(FILES, { recursive: true });
  for (const name of loose) await rm(path.join(FILES, name));
  for (const [name, script] of wanted) await writeFile(path.join(FILES, name), script);
  console.log(`[carry-answers] wrote assets/files/ (${wanted.size} examples)${loose.length ? `, removed ${loose.join(", ")}` : ""}`);
}
if (check && drift) process.exit(1);
