// newyear.life: a page of its own since it stopped being a held name's door.
// The front page and the scripts are authored in assets/. This prints the other
// pages from year.mjs, the months and doors on the front page, the calendar,
// the sitemap, what the set shares with every host (ecosystem.json,
// registry.json), and the headers each file is sent with.
// --check fails when a written file differs.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import door from "../doors/door.js";
import { render, writeOrCheck } from "../lib/carry.js";
import { securityHeaders } from "../lib/http.js";
import { ADDRESSES, ORIGIN, calendar, doors, llms, monthDoors, pages, questions, sitemap, sky } from "./pages.mjs";
import { MONTHS } from "./year.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PAGE = "default-src 'none'; img-src 'self'; style-src 'self'; script-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; upgrade-insecure-requests";
const block = (address, headers) => `\n${address}\n${Object.entries(headers).map(([name, value]) => `  ${name}: ${value}`).join("\n")}\n`;

// Every host answers the same set, so any door can speak it.
const shared = await render(door, "https://boon.land", [["/ecosystem.json", "ecosystem.json"], ["/registry.json", "registry.json"]]);
const day = { "Cache-Control": "public, max-age=86400" };
const soon = { "Cache-Control": "public, max-age=300" };
const headers = `# Written by workers/newyear-life/carry.mjs.\n/*\n${Object.entries(securityHeaders({ referrer: "strict-origin-when-cross-origin", corp: "same-origin" })).map(([name, value]) => `  ${name}: ${value}`).join("\n")}\n`
  + ADDRESSES.map((address) => block(address, { ...soon, "Content-Security-Policy": PAGE })).join("")
  + ["/fold.css", "/rooms.css", "/fold.js", "/breath.js", "/walk.js", "/day.js", "/card.js", "/note.js", "/hand.js", "/boon.js", "/table.js", "/summary.js", "/today.js", "/year.ics", "/robots.txt", "/sitemap.xml", "/llms.txt", "/ecosystem.json", "/registry.json"].map((address) => block(address, soon)).join("")
  + ["/veins.webp", "/favicon.svg", "/marks.svg", "/marks-down.svg", "/ground/*"].map((address) => block(address, day)).join("")
  // Other sites show the share pictures, so they may load them.
  + ["/share.jpg", "/share/*"].map((address) => block(address, { ...day, "! Cross-Origin-Resource-Policy": "" }).replace("  ! Cross-Origin-Resource-Policy: ", "  ! Cross-Origin-Resource-Policy")).join("");

// The front page is written by hand, apart from the parts that follow year.mjs.
const between = (page, name, body) => {
  const [open, shut] = [`<!-- ${name}: printed by carry.mjs -->`, `<!-- /${name} -->`];
  const [from, to] = [page.indexOf(open), page.indexOf(shut)];
  if (from < 0 || to < from) throw new Error(`[newyear-carry] index.html lost its ${name} marks`);
  return `${page.slice(0, from + open.length)}\n      ${body}\n      ${page.slice(to)}`;
};
const front = [["sky", sky()], ["questions", questions()], ["months", monthDoors()], ["doors", doors("/")]]
  .reduce((page, [name, body]) => between(page, name, body), await readFile(path.join(HERE, "assets/index.html"), "utf8"));

const check = process.argv.includes("--check");
const drift = await writeOrCheck(HERE, [...shared.map(({ file, body }) => [`assets/${file}`, body]), ["assets/_headers", headers],
  ["assets/index.html", front], ...pages().map(([file, body]) => [`assets/${file}`, body]),
  ["assets/year.ics", calendar()], ["assets/sitemap.xml", sitemap()], ["assets/llms.txt", llms()],
  ["assets/robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\n`]], {
  check, label: "newyear-carry", hint: "run node workers/newyear-life/carry.mjs",
});
if (check && drift) process.exit(1);
if (!check) console.log(`[newyear-carry] wrote ${MONTHS.length} months and the pages around them`);
