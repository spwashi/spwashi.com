import { execFile, execFileSync } from 'node:child_process';
import { lstat, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { defineConfig } from 'vite';
import { sourceEvidence } from './source-evidence.mjs';
import { probeRecords } from '../wonder.mjs';
import { carryReport } from './carry-report.mjs';
import { spwImpact } from './spw-impact.mjs';
import { gitOverview, reviewGit } from './git-review.mjs';
import { factshiftPreview } from './factshift-preview.mjs';
import { readWorkbenchFile, workbenchData } from './workbench-data.mjs';
import { investigationData, reviewPaths } from './investigation-data.mjs';

const run = promisify(execFile);

const root = fileURLToPath(new URL('.', import.meta.url));
const workspace = fileURLToPath(new URL('../..', import.meta.url));

function sourcePaths() {
  return [...new Set(execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], {
    cwd: workspace, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024,
  }).split('\0'))].filter(path =>
    /\.(html|css|js|mjs|ts|spw)$/i.test(path)
    && !/(^|\/)(_workbench|bundles|node_modules)(\/|$)/.test(path)
    && !path.startsWith('scripts/attribute-cloud/'));
}

export default defineConfig({
  root,
  publicDir: false,
  server: { host: '127.0.0.1', port: 4180, cors: false, fs: { allow: [
    root, join(workspace, 'public/js/semantic/spw-workbench-reader.js'),
    join(workspace, 'public/js/semantic/expression-query.js'),
    join(workspace, 'public/js/kernel/ecosystem-links.js'),
    join(workspace, 'public/js/kernel/operator-detection.js'),
    join(workspace, 'public/js/kernel/text-normalization.js'),
    join(workspace, 'public/css/components/spw-source.css'),
  ] } },
  // Site modules import each other from the site root (`/public/js/kernel/…`); the cloud's root is its own folder.
  resolve: { alias: [{ find: /^\/public\//, replacement: join(workspace, 'public') + '/' }] },
  plugins: [{
    name: 'attribute-cloud-workspace',
    configureServer(server) {
      server.middlewares.use('/quest-occurrence.json', async (_req, res) => {
        const commit = '55c0ad981aca88fe2f8bc7780b87f5f59a0dbef4';
        const path = 'workers/spw-quest/src/examples.js';
        try {
          const versions = await Promise.all([commit + '^', commit].map(async rev => {
            const { stdout } = await run('git', ['show', rev + ':' + path], { cwd: workspace });
            const lines = stdout.split('\n');
            const row = lines.findIndex(line => /^peer = (classmate|peer)@/.test(line));
            if (row < 0) throw Error('Quest peer example unavailable');
            return { source: lines[row], line: row + 1 };
          }));
          const { sides } = spwImpact(...versions.map(v => v.source));
          const indices = sides.map(side => side.tokens.findIndex(token => token.start === side.source.indexOf('= ') + 2));
          if (indices.includes(-1)) throw Error('Missing peer occurrence');
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ commit, path, lines: versions.map(v => v.line), sides, indices }));
        } catch { res.writeHead(503).end('The Quest example requires its local Git history.'); }
      });
      server.middlewares.use('/factshift-carry.json', async (_request, response) => {
        try {
          const report = await carryReport(workspace);
          response.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }).end(JSON.stringify(report));
        } catch {
          response.writeHead(503).end('The carry and app Git objects must be available locally.');
        }
      });
      server.middlewares.use('/changes.json', async (request, response) => {
        try {
          const params = new URL(request.url, 'http://localhost').searchParams;
          const revision = params.get('revision');
          const path = params.get('path');
          const data = revision || path ? await reviewGit(workspace, revision, path) : await gitOverview(workspace);
          if (!data) {
            response.writeHead(404).end('Change unavailable.');
            return;
          }
          response.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }).end(JSON.stringify(data));
        } catch (error) {
          server.config.logger.warn(String(error));
          response.writeHead(500).end('Git review unavailable.');
        }
      });
      const preview = factshiftPreview(join(workspace, 'workers/factshift-center/assets'));
      server.middlewares.use('/occurrence-canvas.json', async (_req, res) => {
        try { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ origin: await preview.origin() })); }
        catch { res.writeHead(503).end(); }
      });
      server.httpServer?.once('close', preview.close);
      let spwPaths = new Set();
      server.middlewares.use('/workbench.json', async (_request, response) => {
        try {
          spwPaths = new Set(sourcePaths().filter(path => path.endsWith('.spw')));
          const data = await workbenchData(workspace, [...spwPaths].sort(), await preview.origin());
          response.setHeader('Content-Type', 'application/json');
          response.setHeader('Cache-Control', 'no-store');
          response.end(JSON.stringify(data));
        } catch (error) {
          server.config.logger.warn(String(error));
          response.writeHead(500).end('Workbench unavailable.');
        }
      });
      server.middlewares.use('/workbench-source', async (request, response) => {
        const path = new URL(request.url, 'http://localhost').searchParams.get('path');
        if (!spwPaths.has(path)) {
          response.writeHead(404).end('Choose a workspace Spw file.');
          return;
        }
        try {
          const source = await readWorkbenchFile(workspace, path);
          response.writeHead(200, {
            'Content-Type': 'text/plain; charset=utf-8', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store',
          }).end(source);
        } catch {
          response.writeHead(404).end('Spw source unavailable.');
        }
      });
      // A Spw source to compare: a workspace file as it stands, or as any revision holds it. Git only reads
      // its own objects here, so a revision can name a file the working tree no longer has.
      server.middlewares.use('/spw-at', async (request, response) => {
        const params = new URL(request.url, 'http://localhost').searchParams;
        const path = params.get('path') || '';
        const revision = (params.get('rev') || '').trim();
        const named = /^(?![-/])[\w./@+-]+\.spw$/.test(path) && !path.split('/').includes('..');
        const send = (status, body, extra = {}) => response.writeHead(status, {
          'Content-Type': 'text/plain; charset=utf-8', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store', ...extra,
        }).end(body);
        try {
          if (!revision) {
            if (!spwPaths.has(path)) return send(404, 'Choose a workspace Spw file.');
            return send(200, await readWorkbenchFile(workspace, path), { 'X-Spw-Revision': 'working tree' });
          }
          if (!named || !/^(?!-)[\w./~^-]{1,80}$/.test(revision) || revision.includes('..')) return send(400, 'Name a .spw path and a revision such as HEAD, HEAD~2 or a commit.');
          const { stdout: commit } = await run('git', ['rev-parse', '--verify', '--quiet', '--end-of-options', revision + '^{commit}'], { cwd: workspace });
          const { stdout: source } = await run('git', ['show', commit.trim() + ':' + path], { cwd: workspace, maxBuffer: 400_000 });
          if (source.length > 200_000) return send(413, 'That revision of the file is over 200,000 characters.');
          send(200, source, { 'X-Spw-Revision': commit.trim().slice(0, 9) });
        } catch {
          send(404, revision ? 'That revision does not hold this file.' : 'Spw source unavailable.');
        }
      });
      // Many sources at once: a folder of the workspace's .spw files (a corpus), or one file through its history.
      const CORPUS_FILES = 600, CORPUS_CHARS = 6_000_000, HISTORY_MAX = 60;
      const sendJson = (response, status, data) => response.writeHead(status, {
        'Content-Type': 'application/json', 'Cache-Control': 'no-store',
      }).end(JSON.stringify(data));
      server.middlewares.use('/spw-corpus', async (request, response) => {
        const prefix = new URL(request.url, 'http://localhost').searchParams.get('prefix') || '';
        if (!/^(?![-/])[\w./@+-]*$/.test(prefix) || prefix.split('/').includes('..')) return sendJson(response, 400, { error: 'Name a folder of the workspace.' });
        try {
          const paths = sourcePaths().filter(path => path.endsWith('.spw') && path.startsWith(prefix)).sort();
          const files = [];
          let chars = 0;
          for (const path of paths.slice(0, CORPUS_FILES)) {
            try {
              const source = await readWorkbenchFile(workspace, path);
              if (chars + source.length > CORPUS_CHARS) break;
              chars += source.length;
              files.push({ path, source });
            } catch { /* a file that went missing or grew past the limit is left out */ }
          }
          sendJson(response, 200, { files, total: paths.length });
        } catch {
          sendJson(response, 500, { error: 'Could not read the workspace.' });
        }
      });
      server.middlewares.use('/spw-history', async (request, response) => {
        const params = new URL(request.url, 'http://localhost').searchParams;
        const path = params.get('path') || '';
        const limit = Math.min(HISTORY_MAX, Math.max(2, Number(params.get('limit')) || 20));
        if (!/^(?![-/])[\w./@+-]+\.spw$/.test(path) || path.split('/').includes('..')) return sendJson(response, 400, { error: 'Name a .spw file.' });
        try {
          const { stdout } = await run('git', ['log', '-n', String(limit), '--format=%H%x09%cs%x09%s', '--', path], { cwd: workspace, maxBuffer: 1024 * 1024 });
          const versions = [];
          for (const row of stdout.trim().split('\n').filter(Boolean)) {
            const [commit, date, ...subject] = row.split('\t');
            try {
              const { stdout: source } = await run('git', ['show', commit + ':' + path], { cwd: workspace, maxBuffer: 400_000 });
              versions.push({ revision: commit.slice(0, 9), date, subject: subject.join('\t'), source });
            } catch { /* the commit removed the file */ }
          }
          versions.reverse();
          try {
            const source = await readWorkbenchFile(workspace, path);
            if (source !== versions.at(-1)?.source) versions.push({ revision: 'working tree', date: 'now', subject: 'uncommitted', source });
          } catch { /* not in the working tree */ }
          sendJson(response, 200, { path, versions });
        } catch {
          sendJson(response, 404, { error: 'No history for that file.' });
        }
      });
      const clusterPath = join(workspace, 'workers/cluster.json');
      let watched = new Set();
      const cache = new Map();
      let wonderPaths = new Set();
      let wonderWatch = new Set();
      let wonderHarvest;
      server.middlewares.use('/wonders.json', async (_request, response) => {
        try {
          wonderHarvest ??= run(process.execPath, ['scripts/wonder.mjs', '--json'], {
            cwd: workspace, maxBuffer: 8 * 1024 * 1024,
          }).then(({ stdout }) => {
            const { wonders } = JSON.parse(stdout);
            const rows = wonders.map(wonder => ({ ...wonder, probes: probeRecords(wonder) }));
            wonderPaths = new Set(rows.map(wonder => wonder.file));
            wonderWatch = new Set([...wonderPaths].map(path => join(workspace, path)));
            server.watcher.add([...wonderWatch]);
            return JSON.stringify(rows);
          });
          const data = await wonderHarvest;
          response.setHeader('Content-Type', 'application/json');
          response.setHeader('Cache-Control', 'no-store');
          response.end(data);
        } catch (error) {
          wonderHarvest = undefined;
          server.config.logger.warn(String(error));
          response.statusCode = 500;
          response.end('Could not read Wonders.');
        }
      });
      const reviewFiles = new Set([...reviewPaths].map(path => join(workspace, path)));
      server.watcher.add([...reviewFiles]);
      server.middlewares.use('/investigations.json', async (_request, response) => {
        try {
          const data = await investigationData(workspace);
          response.setHeader('Content-Type', 'application/json');
          response.setHeader('Cache-Control', 'no-store');
          response.end(JSON.stringify(data));
        } catch (error) {
          server.config.logger.warn(String(error));
          response.statusCode = 500;
          response.end('Could not read investigation references.');
        }
      });
      server.middlewares.use('/review-source', async (request, response) => {
        const path = new URL(request.url, 'http://localhost').searchParams.get('path');
        if (!reviewPaths.has(path) && !wonderPaths.has(path)) {
          response.statusCode = 404;
          response.end('Source is outside the investigation.');
          return;
        }
        try {
          const absolute = join(workspace, path);
          const stat = await lstat(absolute);
          if (!stat.isFile() || stat.size > 200_000) throw new Error('Source unavailable.');
          const source = await readFile(absolute, 'utf8');
          response.setHeader('Content-Type', 'text/plain; charset=utf-8');
          response.setHeader('X-Content-Type-Options', 'nosniff');
          response.setHeader('Cache-Control', 'no-store');
          response.end(source);
        } catch {
          response.statusCode = 404;
          response.end('Source unavailable.');
        }
      });
      server.middlewares.use('/workspace.json', async (_request, response) => {
        try {
          const paths = sourcePaths();
          watched = new Set(paths.map(path => join(workspace, path)));
          watched.add(clusterPath);
          server.watcher.add([...watched]);
          const files = [];
          for (const path of paths) {
            const absolute = join(workspace, path);
            try {
              const stat = await lstat(absolute);
              if (!stat.isFile() || stat.size > 2_000_000) continue;
              const source = await readFile(absolute, 'utf8');
              let entry = cache.get(path);
              if (entry?.source !== source) {
                try {
                  entry = { source, evidence: sourceEvidence(path, source) };
                } catch (error) {
                  entry = { source, evidence: null };
                  server.config.logger.warn(`Attribute cloud: ${path}: ${error.message}`);
                }
                cache.set(path, entry);
              }
              files.push([path, entry.evidence ?? source]);
            } catch (error) {
              if (error.code !== 'ENOENT') throw error;
            }
          }
          response.setHeader('Content-Type', 'application/json');
          response.setHeader('Cache-Control', 'no-store');
          const cluster = JSON.parse(await readFile(clusterPath, 'utf8'));
          const units = cluster.units.map(({ id, dir, hosts }) => {
            const tier = cluster.serving.tiers[id];
            return { id, dir, hosts, tier: tier?.now, next: tier?.next, script: tier?.script };
          });
          response.end(JSON.stringify({ files, units }));
        } catch (error) {
          server.config.logger.error(String(error));
          response.statusCode = 500;
          response.end('Could not read workspace sources.');
        }
      });
      server.watcher.on('all', (_event, path) => {
        if (path.endsWith('.spw') && (wonderWatch.has(path) || reviewFiles.has(path) || watched.has(path))) {
          wonderHarvest = undefined;
          server.ws.send({ type: 'custom', event: 'cloud:wonders-change' });
        }
        if (reviewFiles.has(path)) server.ws.send({ type: 'custom', event: 'cloud:review-change' });
        if (watched.has(path)) server.ws.send({ type: 'custom', event: 'cloud:workspace-change' });
      });
    },
  }],
});
