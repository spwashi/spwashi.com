import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { defineConfig, type Plugin } from 'vite';

import { renderTemplate as renderTemplateRuntime } from './scripts/template.mjs';

const rootDir = fileURLToPath(new URL('.', import.meta.url));
const ignoredSegments = new Set([
  '.agents',
  '.claude',
  '.git',
  '.github',
  '.idea',
  '.references',
  '.spw',
  '.tmp',
  '.wrangler',
  '00.unsorted',
  '_partials',
  'dist',
  'dist-vite',
  'node_modules',
  'scripts',
  'src',
  'types',
  'workers',
]);
const ignoredPrefixes = [
  '.spw/_workbench',
  'design/catalog',
  'design/components/captures',
  'public/images/renders/_raw',
  'public/images/renders/_raw-2x2',
  'public/ts',
];
const templateDependencyPrefixes = [
  '_partials',
];
const templateDependencyFiles = new Set([
  'scripts/template.mjs',
]);
const renderTemplate = renderTemplateRuntime as (
  source: string,
  options?: { sourceLabel?: string },
) => Promise<{ output: string; warnings: string[] }>;

function toPosixPath(value: string): string {
  return value.split(path.sep).join('/');
}

function resolveManualChunk(id: string): string | undefined {
  const normalized = toPosixPath(id);

  if (normalized.includes('/node_modules/')) return 'vendor';
  if (normalized.includes('/public/js/kernel/')) return 'kernel';
  if (normalized.includes('/public/js/runtime/')) return 'runtime';
  if (normalized.includes('/public/js/interface/')) return 'interface';
  if (normalized.includes('/public/js/modules/')) return 'modules';
  if (normalized.includes('/public/js/semantic/')) return 'semantic';
  if (normalized.includes('/public/js/media/')) return 'media';

  return undefined;
}

function shouldIgnoreEntry(relativePath: string): boolean {
  const normalizedPath = toPosixPath(relativePath).replace(/^\/+/, '');
  if (!normalizedPath) return true;

  const segments = normalizedPath.split('/');
  if (segments.some((segment) => ignoredSegments.has(segment))) return true;
  return ignoredPrefixes.some((prefix) => normalizedPath === prefix || normalizedPath.startsWith(`${prefix}/`));
}

function isRouteHtmlFile(relativePath: string): boolean {
  const normalizedPath = toPosixPath(relativePath).replace(/^\/+/, '');
  return normalizedPath.endsWith('.html') && !shouldIgnoreEntry(normalizedPath);
}

function isTemplateDependency(relativePath: string): boolean {
  const normalizedPath = toPosixPath(relativePath).replace(/^\/+/, '');
  if (templateDependencyFiles.has(normalizedPath)) return true;
  return templateDependencyPrefixes.some((prefix) => normalizedPath === prefix || normalizedPath.startsWith(`${prefix}/`));
}

function resolveDirectoryIndex(pathname: string): string | null {
  let decodedPath: string;
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch {
    return null;
  }

  const relativePath = decodedPath.replace(/^\/+/, '');
  const absolutePath = path.resolve(rootDir, relativePath);
  if (absolutePath !== rootDir && !absolutePath.startsWith(`${rootDir}${path.sep}`)) return null;

  const indexPath = path.join(absolutePath, 'index.html');
  return existsSync(indexPath) ? indexPath : null;
}

function toInputKey(relativePath: string): string {
  const normalizedPath = toPosixPath(relativePath).replace(/^\/+/, '');
  if (normalizedPath === 'index.html') return 'home';

  return normalizedPath
    .replace(/\/index\.html$/i, '')
    .replace(/\.html$/i, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    || 'home';
}

function collectHtmlInputs(directoryPath: string, inputs: Record<string, string> = {}): Record<string, string> {
  const entries = readdirSync(directoryPath, { withFileTypes: true });

  for (const entry of entries) {
    const entryPath = path.join(directoryPath, entry.name);
    const relativePath = path.relative(rootDir, entryPath);
    if (shouldIgnoreEntry(relativePath)) continue;

    if (entry.isDirectory()) {
      collectHtmlInputs(entryPath, inputs);
      continue;
    }

    if (entry.isFile() && entry.name.endsWith('.html')) {
      inputs[toInputKey(relativePath)] = entryPath;
    }
  }

  return inputs;
}

function spwHtmlTemplates(): Plugin {
  return {
    name: 'spw-html-templates',
    enforce: 'pre',
    configureServer(server) {
      server.watcher.add(Object.values(htmlInputs));
      server.watcher.add(path.join(rootDir, '_partials'));

      server.middlewares.use((request, response, next) => {
        if (request.method !== 'GET' && request.method !== 'HEAD') {
          next();
          return;
        }

        const requestUrl = new URL(request.url || '/', 'http://spwashi.local');
        if (requestUrl.pathname.endsWith('/') || !resolveDirectoryIndex(requestUrl.pathname)) {
          next();
          return;
        }

        response.statusCode = 302;
        response.setHeader('Location', `${requestUrl.pathname}/${requestUrl.search}`);
        response.end();
      });
    },
    handleHotUpdate({ file, server }) {
      const relativePath = path.relative(rootDir, file);
      if (!isRouteHtmlFile(relativePath) && !isTemplateDependency(relativePath)) return;

      server.ws.send({
        type: 'full-reload',
        path: '*',
      });
      return [];
    },
    transformIndexHtml: {
      order: 'pre',
      async handler(html, context) {
        const sourceLabel = context.path || context.filename || '<vite>';
        const { output, warnings } = await renderTemplate(html, { sourceLabel });

        for (const warning of warnings) {
          this.warn(`[template] ${warning}`);
        }

        return output;
      },
    },
  };
}

const htmlInputs = collectHtmlInputs(rootDir);

export default defineConfig({
  root: rootDir,
  appType: 'mpa',
  publicDir: false,
  plugins: [spwHtmlTemplates()],
  server: {
    host: '127.0.0.1',
    port: 4173,
    strictPort: false,
    fs: {
      // Cloned neighbor repos are reading material, never served bytes. The
      // defaults are restated because `deny` replaces them wholesale.
      deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/.references/**'],
    },
  },
  preview: {
    host: '127.0.0.1',
    port: 4174,
    strictPort: false,
  },
  build: {
    outDir: 'dist-vite',
    emptyOutDir: true,
    rollupOptions: {
      input: htmlInputs,
      output: {
        manualChunks: resolveManualChunk,
      },
    },
  },
});
