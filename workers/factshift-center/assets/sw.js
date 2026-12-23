// factshift.center shell, snapshot e7022b0 (2026-12-23); source: workers/factshift-center/src/shell.js
(function factshiftShell({ version, files, waitMs }) {
  const CACHE = `factshift-center-${version}`;
  const kept = new Set(files);
  const homeOf = (path) => (path.startsWith("/_spwashi@") ? "/_spwashi@/" : "/");
  // A line that arrived by link is still in the address, so the page says so and shows it.
  const offline = (url) => {
    const esc = (text) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const line = url.searchParams.get("spw");
    return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>factshift.center, offline</title><body style="margin:0;min-height:100vh;display:grid;place-content:center;gap:.75rem;padding:1.5rem;box-sizing:border-box;background:#4c1d1d;color:#f5deb3;font:1rem/1.5 system-ui,sans-serif"><h1 style="margin:0;font-size:1.25rem">factshift.center is offline, and the canvas has not been kept on this device yet.</h1>${line ? `<p style="margin:0">Your line is still in this address. It opens here once you are connected:</p><p style="margin:0;font-family:ui-monospace,monospace;overflow-wrap:anywhere">${esc(line)}</p>` : `<p style="margin:0">Open it once with a connection, and it stays on this device.</p>`}</body></html>`, {
      status: 503,
      headers: { "Content-Type": "text/html; charset=UTF-8" },
    });
  };

  self.addEventListener("install", (event) => {
    event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(files)));
  });

  self.addEventListener("activate", (event) => {
    event.waitUntil((async () => {
      for (const name of await caches.keys()) {
        if (name.startsWith("factshift-center-") && name !== CACHE) await caches.delete(name);
      }
      await self.clients.claim();
    })());
  });

  self.addEventListener("message", (event) => {
    if (event.data && event.data.type === "skip-waiting") self.skipWaiting();
  });

  async function canvas(url) {
    const cache = await caches.open(CACHE);
    const home = await cache.match(homeOf(url.pathname));
    // A navigate-mode request cannot take options, so the page is fetched by its address.
    const network = fetch(url.href, { cache: "no-cache", credentials: "same-origin" });
    network.catch(() => {}); // a late failure after the kept canvas opened is not an error
    if (!home) return network.catch(() => offline(url));
    const slow = new Promise((resolve) => setTimeout(() => resolve(null), waitMs));
    try {
      const answer = await Promise.race([network, slow]);
      if (answer && answer.ok) return answer;
      return home || answer;
    } catch {
      return home;
    }
  }

  async function keptFile(request, path, writes) {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(path);
    if (hit) return hit;
    const response = await fetch(request);
    if (response.ok && response.body && !response.redirected) writes.push(cache.put(path, response.clone()).catch(() => {}));
    return response;
  }

  self.addEventListener("fetch", (event) => {
    const request = event.request;
    if (request.method !== "GET") return;
    const url = new URL(request.url);
    if (url.origin !== self.location.origin) return;
    if (request.mode === "navigate") {
      event.respondWith(canvas(url));
      return;
    }
    if (kept.has(url.pathname) && !url.search) {
      const writes = [];
      const answer = keptFile(request, url.pathname, writes);
      event.respondWith(answer);
      event.waitUntil(answer.then(() => Promise.all(writes)).catch(() => {}));
    }
  });
})({"version":"e7022b0-2026-12-23-site14","files":["/","/_spwashi@/","/assets/edges-poT2Grw7.js","/assets/index-FEir8c_a.js","/assets/index-Rh96aS6K.css","/assets/keystrokes-5DEGZXff.js","/assets/main-_qtzgt2L.css","/assets/main-7qmxbRUr.js","/assets/mat-husk-32WpzsEj.webp","/assets/mat-shell-TIB-t648.webp","/assets/mat-stage-CEHbClaA.webp","/assets/mat-threads-HF09Rqfr.webp","/assets/mode-mapfilter-AXJZU0ER.js","/assets/mutex-feed-Pk1DHS8w.js","/assets/nodes-JSLhFcQ8.js","/assets/pipeline-tHWdUpQS.js","/assets/plaster-I-Pvbb4T.webp","/assets/rects-WuNbKOkO.js","/assets/reinit-RMuBhJmi.js","/assets/sounds/bonk.mp3","/assets/spwashi@-g0YoMZaz.css","/assets/spwashi@-hRmn1RdW.js","/assets/table-husk-qkFNoaQz.webp","/assets/table-shell-9OQanR_n.webp","/assets/table-stage-zHc9kI6-.webp","/assets/table-threads-ip7yrM_N.webp","/assets/workbench-adapter-7MKve9He.js","/branding/icon-180.png","/branding/icon-192.png","/branding/icon-32.png","/branding/icon-512.png","/branding/icon-96.png","/branding/maskable-512.png","/manifest.json","/v0.0.1/favicon/16.png","/v0.0.1/favicon/192.png","/v0.0.1/favicon/32.png","/v0.0.1/favicon/512.png","/v0.0.1/favicon/96.png","/v0.0.2-alpha/favicon/16.png","/v0.0.2-alpha/favicon/192.png","/v0.0.2-alpha/favicon/32.png","/v0.0.2-alpha/favicon/512.png","/v0.0.2-alpha/favicon/96.png"],"waitMs":3500});
