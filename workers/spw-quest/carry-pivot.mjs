// Bundles the browser's half of /pivot (src/pivot-live.js, with the renderer and
// the shelf it reads) into assets/pivot.js. /pivot is a file, so a line in its
// address is read here; the file is asked for only when an address has a line.
// --check fails when the file on disk differs from what the sources make.
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "rolldown";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SITE = path.join(HERE, "../..");
const TARGET = path.join(HERE, "assets/pivot.js");

const { output } = await build({
  input: path.join(HERE, "src/pivot-live.js"),
  write: false,
  platform: "browser",
  // The page asks for this very file by its address; that import stays as written.
  external: ["/pivot.js"],
  output: { format: "esm", minify: true },
  // The site's own modules name each other from the site's root.
  plugins: [{ name: "site-root", resolveId: (id) => (id.startsWith("/public/") ? path.join(SITE, id) : null) }],
});
if (output.length !== 1) throw new Error(`[carry-pivot] one file expected, ${output.length} made`);
const code = `${output[0].code.trimEnd()}\n`;
if (process.argv.includes("--check")) {
  if (await readFile(TARGET, "utf8").catch(() => "") !== code) {
    console.error("[carry-pivot] assets/pivot.js differs from its sources; run node workers/spw-quest/carry-pivot.mjs");
    process.exit(1);
  }
  console.log("[carry-pivot] assets/pivot.js matches its sources");
} else {
  await writeFile(TARGET, code);
  console.log(`[carry-pivot] wrote assets/pivot.js (${(code.length / 1024).toFixed(1)} KiB)`);
}
