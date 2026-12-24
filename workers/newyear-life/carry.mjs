// newyear.life: a page of its own since it stopped being a held name's door.
// The page is authored in assets/. This writes what the set shares with every
// host (ecosystem.json, registry.json) and the headers each file is sent with.
// --check fails when a written file differs.
import path from "node:path";
import { fileURLToPath } from "node:url";
import door from "../doors/door.js";
import { render, writeOrCheck } from "../lib/carry.js";
import { securityHeaders } from "../lib/http.js";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PAGE = "default-src 'none'; img-src 'self'; style-src 'self'; script-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; upgrade-insecure-requests";
const block = (address, headers) => `\n${address}\n${Object.entries(headers).map(([name, value]) => `  ${name}: ${value}`).join("\n")}\n`;

// Every host answers the same set, so any door can speak it.
const shared = await render(door, "https://boon.land", [["/ecosystem.json", "ecosystem.json"], ["/registry.json", "registry.json"]]);
const day = { "Cache-Control": "public, max-age=86400" };
const soon = { "Cache-Control": "public, max-age=300" };
const headers = `# Written by workers/newyear-life/carry.mjs.\n/*\n${Object.entries(securityHeaders({ referrer: "strict-origin-when-cross-origin", corp: "same-origin" })).map(([name, value]) => `  ${name}: ${value}`).join("\n")}\n`
  + block("/", { ...soon, "Content-Security-Policy": PAGE })
  + ["/fold.css", "/fold.js", "/card.js", "/robots.txt", "/ecosystem.json", "/registry.json"].map((address) => block(address, soon)).join("")
  + ["/veins.webp", "/favicon.svg"].map((address) => block(address, day)).join("")
  // Other sites show the share picture, so they may load it.
  + block("/share.jpg", { ...day, "! Cross-Origin-Resource-Policy": "" }).replace("  ! Cross-Origin-Resource-Policy: ", "  ! Cross-Origin-Resource-Policy");

const check = process.argv.includes("--check");
const drift = await writeOrCheck(HERE, [...shared.map(({ file, body }) => [`assets/${file}`, body]), ["assets/_headers", headers]], {
  check, label: "newyear-carry", hint: "run node workers/newyear-life/carry.mjs",
});
if (check && drift) process.exit(1);
if (!check) console.log("[newyear-carry] wrote the headers and the set");
