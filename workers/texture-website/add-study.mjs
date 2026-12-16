#!/usr/bin/env node
// Promote one image to the public studio. Requires ImageMagick and cwebp.
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { STUDIES } from "./src/studies.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const [image, ...args] = process.argv.slice(2);
if (!image || image === "--help") {
  console.log('Usage: node workers/texture-website/add-study.mjs <image> --slug <slug> --label "<name>" --sigil "~" --note "<note>"');
  process.exit(image ? 0 : 1);
}
const options = {};
for (let i = 0; i < args.length; i += 2) {
  if (!["--slug", "--label", "--sigil", "--note"].includes(args[i]) || !args[i + 1]) throw new Error("Expected --slug, --label, --sigil and --note values.");
  options[args[i].slice(2)] = args[i + 1];
}
const { slug, label, sigil, note } = options;
if (!slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || !label || !note || !["~", "@", "^", "*", "&", "?", "!"].includes(sigil)) throw new Error("Provide a lowercase slug, label, note, and a supported sigil.");
if (!existsSync(image)) throw new Error("Source image was not found.");
const out = path.join(here, "assets");
const style = path.join(out, `${slug}-style.jpg`);
const preview = path.join(out, `${slug}-preview.webp`);
if (STUDIES.some((item) => item.id === slug) || existsSync(style) || existsSync(preview)) throw new Error("That study or its output files already exist.");
const scratch = mkdtempSync(path.join(os.tmpdir(), "texture-study-"));
try {
  const small = path.join(scratch, "preview.png");
  const stagedStyle = path.join(scratch, "style.jpg");
  const stagedPreview = path.join(scratch, "preview.webp");
  execFileSync("magick", [image, "-auto-orient", "-strip", "-resize", "1280x1280>", "-quality", "84", stagedStyle], { stdio: "inherit" });
  execFileSync("magick", [stagedStyle, "-resize", "320x320>", small], { stdio: "inherit" });
  execFileSync("cwebp", ["-quiet", "-metadata", "none", "-q", "78", small, "-o", stagedPreview], { stdio: "inherit" });
  const samples = execFileSync("magick", [stagedStyle, "-resize", "64x64!", "-colors", "4", "-unique-colors", "-depth", "8", "txt:-"], { encoding: "utf8" });
  const luminance = (hex) => [1, 3, 5].reduce((sum, at, i) => sum + parseInt(hex.slice(at, at + 2), 16) * [0.2126, 0.7152, 0.0722][i], 0);
  const palette = [...samples.matchAll(/#[0-9a-f]{6}\b/gi)].map((match) => match[0].toLowerCase()).sort((a, b) => luminance(a) - luminance(b));
  writeFileSync(style, readFileSync(stagedStyle), { flag: "wx" });
  writeFileSync(preview, readFileSync(stagedPreview), { flag: "wx" });
  const entries = [...STUDIES, { id: slug, label, sigil, preview: `/${slug}-preview.webp`, note, palette }];
  writeFileSync(path.join(here, "src/studies.js"), `// One registry for the public study strip and Midjourney reference dock.\nexport const STUDIES = ${JSON.stringify(entries, null, 2)};\n`);
  execFileSync(process.execPath, [path.join(here, "carry.mjs")], { stdio: "inherit" });
  console.log(`Promoted ${slug}. Review the derivatives and registry before publishing.`);
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
