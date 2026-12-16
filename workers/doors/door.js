// What a held name's apex answers: its door, the set as data, its favicon, and a
// robots.txt that keeps it out of search. A door reads nothing from a request but
// its host, so carry.mjs writes these answers as each door unit's files.
import { DOORS, renderDoor } from "./doors.js";
import { FAVICON, ROBOTS, ecosystemJson } from "./ecosystem.js";
import { htmlResponse, iconResponse, jsonResponse, notFound, textResponse } from "./respond.js";

const CACHE = "public, max-age=300";

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (!DOORS[url.hostname]) return notFound();
    if (url.pathname === "/favicon.svg") return iconResponse(FAVICON);
    if (url.pathname === "/robots.txt") return textResponse(ROBOTS, CACHE);
    if (url.pathname === "/ecosystem.json" || url.pathname === "/registry.json") return jsonResponse(ecosystemJson, CACHE);
    if (url.pathname === "/" || url.pathname === "") return htmlResponse(renderDoor(url.hostname), { cache: CACHE, robots: "noindex" });
    return notFound();
  },
};
