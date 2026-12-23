// factshift.center's installed face, layered over the snapshot's manifest.
//
// The snapshot supplies the app's name and colors. The site carries the artwork
// and the fields that describe how the canvas launches and receives a line.

import { PEER_ALIASES, PEER_DARK, PEER_LIGHT, PEER_SIGILS } from "../../lib/peer-kit.js";
import { socialImage } from "../../lib/http.js";

/**
 * The language's colour for each single mark, as the site's dark material
 * resolves it (the canvas is a dark stage), one custom property per mark type
 * (--spw-op-potential, --spw-op-wonder, …). The app's shine.scss colours a
 * mark's seat from these and keeps its own colour where a host carries none.
 */
export function markPalette() {
  const props = new Map();
  for (const block of [PEER_LIGHT, PEER_ALIASES, PEER_DARK]) {
    for (const [, name, value] of block.matchAll(/(--[\w-]+):\s*([^;]+);/g)) props.set(name, value.trim());
  }
  const resolve = (value, depth = 0) => value.replace(/var\((--[\w-]+)\)/g, (whole, name) => (depth > 8 || !props.has(name) ? whole : resolve(props.get(name), depth + 1)));
  const marks = PEER_SIGILS.filter((mark) => /^[~?!*.^#@&=%$]$/.test(mark.sigil) && props.has(mark.color));
  return `<style id="spw-marks">:root { ${marks.map((mark) => `--spw-op-${mark.type}: ${resolve(props.get(mark.color))};`).join(" ")} }</style>`;
}

/** The app's own sentence, from the snapshot's <meta name="description">. */
export const DESCRIPTION = "Lay out an idea as nodes to move, link, and rewrite.";

const ARTWORK = "/branding";
/** The canvas itself, on the painted stage. */
export const SOCIAL_IMAGE = `${ARTWORK}/share.jpg`;
/** The drawing earlier previews were made with. Served still, since those previews name it. */
export const EARLIER_SOCIAL_IMAGE = `${ARTWORK}/share.png`;

function icon(size, purpose = "any") {
  const name = purpose === "maskable" ? "maskable" : "icon";
  return { src: `${ARTWORK}/${name}-${size}.png`, sizes: `${size}x${size}`, type: "image/png", purpose };
}

export const SITE_MANIFEST = Object.freeze({
  id: "/",
  icons: [32, 96, 192, 512].map((size) => icon(size)).concat(icon(512, "maskable")),
  description: DESCRIPTION,
  // A canvas reads in either direction; the snapshot says portrait-primary.
  orientation: "any",
  display_override: ["window-controls-overlay", "standalone", "minimal-ui", "browser"],
  // spw.quest's Canvas link and a shared ?spw= line reuse the open window.
  launch_handler: { client_mode: ["navigate-existing", "auto"] },
  categories: ["education", "productivity", "utilities"],
  // Text shared from another app lands as a line, by the address the canvas already reads.
  share_target: { action: "/", method: "GET", params: { text: "spw" } },
  file_handlers: [
    {
      action: "/",
      accept: {
        "text/plain": [".spw", ".txt"],
        "application/x-spw": [".spw"],
      },
      launch_type: "single-client",
    },
  ],
  shortcuts: [
    {
      name: "Lay out a line",
      short_name: "A line",
      url: "/?spw=garden%5Bcare%5D%7Bseed%2C%20water%7D",
      description: "garden[care]{seed, water}, as nodes to move and link.",
      icons: [{ src: icon(96).src, sizes: "96x96", type: "image/png" }],
    },
    {
      name: "Spw window",
      short_name: "Spw",
      url: "/?mode=spw",
      description: "Open the prompt and thread on the canvas.",
      icons: [{ src: icon(96).src, sizes: "96x96", type: "image/png" }],
    },
    {
      name: "Help",
      short_name: "Help",
      url: "/help",
      description: "The help topics, open in the Spw window.",
      icons: [{ src: icon(96).src, sizes: "96x96", type: "image/png" }],
    },
  ],
});

/** The snapshot's manifest with the site's fields on top. */
export function siteManifest(snapshot = {}) {
  return { ...snapshot, ...SITE_MANIFEST };
}

export const ORIGIN = "https://factshift.center";

/** The documents a search may index: the canvas. The secondary entry (/_spwashi@/) is followed, not indexed. */
export const INDEXED = Object.freeze(["/"]);

/**
 * Head lines the snapshot lacks: the bar color, the iOS icon, a link
 * preview's words, and the document's canonical address and robots value.
 * A line in the address (?spw=) is the same canvas, so every variant names
 * the bare document as canonical.
 */
export function headLines(manifest = {}, document = "/") {
  return [
    `<meta name="theme-color" content="${manifest.theme_color || "#101917"}">`,
    `<meta name="mobile-web-app-capable" content="yes">`,
    `<meta name="apple-mobile-web-app-capable" content="yes">`,
    `<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">`,
    `<link rel="icon" type="image/png" sizes="32x32" href="${icon(32).src}">`,
    `<link rel="apple-touch-icon" sizes="180x180" href="${icon(180).src}">`,
    `<meta name="apple-mobile-web-app-title" content="${manifest.short_name || "factshift"}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="factshift.center">`,
    `<meta property="og:title" content="factshift.center">`,
    `<meta property="og:description" content="${DESCRIPTION}">`,
    `<meta property="og:url" content="${ORIGIN}${document}">`,
    `<meta property="og:image" content="${socialImage(`${ORIGIN}${SOCIAL_IMAGE}`)}">`,
    `<meta property="og:image:type" content="image/jpeg">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta property="og:image:alt" content="A line on a dark painted stage: the word idea, and inside its braces move, link and rewrite. Curtains, roots and four small lamps frame it.">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<link rel="canonical" href="${ORIGIN}${document}">`,
    `<meta name="robots" content="${INDEXED.includes(document) ? "index, follow" : "noindex, follow"}">`,
    markPalette(),
  ].join("\n    ");
}

/** robots.txt: every address is open; the sitemap names what is indexed. */
export const ROBOTS = `User-agent: *
Allow: /
Sitemap: ${ORIGIN}/sitemap.xml
`;

export function sitemap(documents = INDEXED) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${documents.map((document) => `  <url><loc>${ORIGIN}${document}</loc></url>`).join("\n")}
</urlset>
`;
}
