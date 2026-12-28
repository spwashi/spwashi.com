// factshift.center shell, snapshot d388635 (2026-12-28); source: workers/factshift-center/src/shell.js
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
})({"version":"d388635-2026-12-28-site14","files":["/","/_spwashi@/","/assets/amber-day-QJnM7wI4.webp","/assets/amber-night-TwfbdGdl.webp","/assets/cloths-cvlSdMng.webp","/assets/honeycomb-day-Pw0hjDR5.webp","/assets/honeycomb-night-pFm7TOxK.webp","/assets/index-0sloZNNj.css","/assets/index-Hf_bQWyX.js","/assets/jetbrains-mono-2-FLooWr.woff2","/assets/keystrokes-MExc60Vk.js","/assets/lacquer-day-fHoZKK27.webp","/assets/lacquer-night-0izMBdl2.webp","/assets/leaf-day-80BAR2Z0.webp","/assets/leaf-night-MOWyRzex.webp","/assets/looks-8HtMcSyP.webp","/assets/main-_qtzgt2L.css","/assets/main-d7ukc2NQ.js","/assets/mat-bookcloth-NK5cqHTH.webp","/assets/mat-focus-CAyKF5Eu.webp","/assets/mat-husk-32WpzsEj.webp","/assets/mat-shell-TIB-t648.webp","/assets/mat-stage-CEHbClaA.webp","/assets/mat-threads-HF09Rqfr.webp","/assets/mode-mapfilter-oJjuv_dS.js","/assets/mutex-feed-DiuVlFxK.js","/assets/newsreader-italic-M_FdVJ1U.woff2","/assets/newsreader-text-_vOyPotC.woff2","/assets/newsreader-title-iSUq32Ye.woff2","/assets/node-fiber-l0Iw1lzg.webp","/assets/node-glass-TD9TNF39.webp","/assets/nodes-yfXo94iS.js","/assets/pearl-day-pC_Jsx0I.webp","/assets/pearl-night-6lGFORFw.webp","/assets/pipeline-wZD6aL4R.js","/assets/plaster-I-Pvbb4T.webp","/assets/rects-WuNbKOkO.js","/assets/reinit-O4QsOuTc.js","/assets/rings-day-5qqG-3kq.webp","/assets/rings-night-cByyc79J.webp","/assets/roots-day-3SfQMA9n.webp","/assets/roots-night-79qtUowE.webp","/assets/scales-day-4E4AV4q9.webp","/assets/scales-night-DOvs-ijt.webp","/assets/silk-day-MrjVgbhe.webp","/assets/silk-night-1ITAn4Wh.webp","/assets/sounds/bonk.mp3","/assets/spwashi@-g0YoMZaz.css","/assets/spwashi@-Oll3Ya0_.js","/assets/table-focus-4RdorpEZ.webp","/assets/table-husk-qkFNoaQz.webp","/assets/table-shell-9OQanR_n.webp","/assets/table-stage-zHc9kI6-.webp","/assets/table-threads-ip7yrM_N.webp","/assets/tile-day-i1jZhTKo.webp","/assets/tile-night-DBE8EMTw.webp","/assets/violet-day-i2aBbtNf.webp","/assets/violet-night-7PzAp5rV.webp","/assets/wing-day-sBv2xgUd.webp","/assets/wing-night-7qHc5eWx.webp","/assets/workbench-adapter-z5MoehTy.js","/branding/icon-180.png","/branding/icon-192.png","/branding/icon-32.png","/branding/icon-512.png","/branding/icon-96.png","/branding/maskable-512.png","/manifest.json","/v0.0.1/favicon/16.png","/v0.0.1/favicon/192.png","/v0.0.1/favicon/32.png","/v0.0.1/favicon/512.png","/v0.0.1/favicon/96.png","/v0.0.2-alpha/favicon/16.png","/v0.0.2-alpha/favicon/192.png","/v0.0.2-alpha/favicon/32.png","/v0.0.2-alpha/favicon/512.png","/v0.0.2-alpha/favicon/96.png"],"waitMs":3500});
