import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { extname } from 'node:path';

const git = promisify(execFile);
const mime = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png',
  '.mp3': 'audio/mpeg', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml',
};
const readyScript = `
  if (parent !== window && document.referrer) {
    const target = new URL(document.referrer).origin;
    const params = new URL(location.href).searchParams;
    const ticket = params.get('cloudTicket');
    const surface = document.querySelector('#simulation');
    // What is lit: the node that holds a token, or every node inside a span (an AST node). The cloud
    // moves it by message, so the canvas keeps its camera between picks.
    let lit = [], label = null;
    let litFocus = params.has('cloudOffset') ? [Number(params.get('cloudOffset')), null, false] : null;
    const light = (offset, end, within) => {
      for (const [group, filter] of lit) group.style.filter = filter;
      lit = [];
      litFocus = [offset, end, within];
      if (!label) {
        label = document.getElementById('cloud-occurrence') || document.body.appendChild(document.createElement('output'));
        label.id = 'cloud-occurrence';
        label.style.cssText = 'position:fixed;top:0;left:0;background:#172326;color:white;padding:.4em;z-index:99999;pointer-events:none';
      }
      if (offset === null || !Number.isFinite(offset)) {
        label.textContent = 'No corresponding occurrence';
        return '';
      }
      const groups = [...surface.querySelectorAll('.node-group')].filter(group => group.__data__?.span);
      const span = group => group.__data__.span;
      // A span lights the nodes inside it; one too small to hold a node lights the smallest node around it.
      const inside = within ? groups.filter(group => span(group).start >= offset && span(group).end <= end) : [];
      const chosen = inside.length ? inside : groups
        .filter(group => span(group).start <= offset && (within ? end <= span(group).end : offset < span(group).end))
        .sort((a, b) => (span(a).end - span(a).start) - (span(b).end - span(b).start)).slice(0, 1);
      for (const group of chosen) {
        lit.push([group, group.style.filter]);
        group.style.filter = 'drop-shadow(0 0 5px cyan)';
      }
      const names = chosen.map(group => group.__data__.name).join(', ');
      label.textContent = names
        ? (within ? 'Source span → ' : 'Source occurrence → ') + names
        : within ? 'No canvas node inside this span' : 'No canvas node at this source offset';
      return names;
    };
    let announced = false;
    const announce = () => {
      if (!surface?.querySelector('.node-group')) return false;
      const name = litFocus ? light(...litFocus) : '';
      parent.postMessage({ kind: 'factshift-preview-ready', ticket, name }, target);
      return true;
    };
    if (surface) {
      announced = announce();
      new MutationObserver(() => {
        if (!announced) announced = announce();
        else if (litFocus && lit.some(([group]) => !group.isConnected)) light(...litFocus);
      }).observe(surface, { childList: true, subtree: true });
    }
    window.addEventListener('message', event => {
      if (!surface || event.source !== parent || event.origin !== target || event.data?.ticket !== ticket) return;
      if (event.data.kind === 'factshift-preview-focus') {
        const name = light(event.data.offset, event.data.end, Boolean(event.data.within));
        parent.postMessage({ kind: 'factshift-preview-focused', ticket, name }, target);
        return;
      }
      if (event.data.kind !== 'factshift-preview-observe') return;
      const regions = [...surface.querySelectorAll('.region-title')];
      const unread = regions.map(region => region.textContent.trim()).filter(label => /^unread(?:\\s|$)/i.test(label));
      parent.postMessage({
        kind: 'factshift-preview-observation', ticket,
        nodes: surface.querySelectorAll('.node-group').length,
        unread: unread.length,
        example: unread[0]?.slice(0, 100) || '',
      }, target);
    });
  }
`;

/** Serve the carried app with its root URLs intact, on an origin separate from Vite. */
export function factshiftPreview(snapshot) {
  let listening, tree;
  const server = createServer(async (request, response) => {
    try {
      if (!['GET', 'HEAD'].includes(request.method) || !['127.0.0.1:' + server.address().port, 'localhost:' + server.address().port].includes(request.headers.host)) {
        response.writeHead(403).end();
        return;
      }
      const { pathname } = new URL(request.url, 'http://localhost');
      const path = pathname === '/' ? '/index.html' : decodeURIComponent(pathname);
      const headers = {
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'self' data: blob:; script-src 'self' 'unsafe-inline' blob:; style-src 'self' 'unsafe-inline'; connect-src 'self'; worker-src blob:; frame-ancestors http://127.0.0.1:* http://localhost:*",
      };
      if (path === '/__cloud-ready.js') {
        response.writeHead(200, { ...headers, 'Content-Type': mime['.js'] }).end(readyScript);
        return;
      }
      const type = mime[extname(path)];
      if (!type || /(?:^|\/)(?:sw|service-worker)\.js$/.test(path)) {
        response.writeHead(404).end();
        return;
      }
      if (path.split('/').includes('..')) {
        response.writeHead(404).end();
        return;
      }
      tree ??= git('git', ['rev-parse', 'HEAD:./'], { cwd: snapshot }).then(result => result.stdout.trim());
      const object = (await tree) + ':' + path.slice(1);
      let { stdout: body } = await git('git', ['cat-file', 'blob', object], {
        cwd: snapshot, encoding: 'buffer', maxBuffer: 16 * 1024 * 1024,
      });
      if (path === '/index.html') {
        body = body.toString().replace('</body>', '<script src="/__cloud-ready.js"></script></body>');
      }
      response.writeHead(200, { ...headers, 'Content-Type': type }).end(request.method === 'HEAD' ? undefined : body);
    } catch {
      response.writeHead(404).end();
    }
  });
  return {
    origin() {
      listening ??= new Promise((done, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', () => done('http://127.0.0.1:' + server.address().port));
      });
      return listening;
    },
    close() {
      if (server.listening) server.close();
      else listening?.then(() => server.close(), () => {});
    },
  };
}
