export const SITE_ROOT_FILES = [
  '404.html',
  'CNAME',
  'favicon.ico',
  'index.html',
  'llms.txt',
  'manifest.webmanifest',
  'robots.txt',
  'sw.js',
] as const;

export const SITE_ROOT_DIRS = [
  '.spw',
  '.well-known',
  'about',
  'blog',
  'boonhonk',
  'cards',
  'care',
  'contact',
  'coordination',
  'curriculum',
  'design',
  'holidays',
  'membership',
  'newyear',
  'now',
  'offline',
  'open',
  'play',
  'privacy',
  'projects',
  'public',
  'recipes',
  'research',
  'rpg',
  'services',
  'settings',
  'shop',
  'spw',
  'tiktok',
  'tools',
  'topics',
  'town',
] as const;

export const SITE_ENTRIES = [
  ...SITE_ROOT_FILES,
  ...SITE_ROOT_DIRS,
] as const;

const SITE_ENTRY_SET = new Set<string>(SITE_ENTRIES);

export const BUILD_EXCLUDED_BASENAMES = [
  '.DS_Store',
] as const;

export const BUILD_EXCLUDED_PREFIXES = [
  '.spw/_workbench',
  '.spw/gen',
  'design/components/captures',
  'public/ts',
  'public/images/renders/_raw',
  'public/images/renders/_raw-2x2',
] as const;

export const VITE_IGNORED_PREFIXES = [
  '.spw',
  'design/catalog',
] as const;

export const VALIDATION_IGNORED_SEGMENTS = [
  '.agents',
  '.claude',
  '.git',
  '.idea',
  '.references',
  '.spw',
  '.tmp',
  '00.unsorted',
  'dist',
  'dist-vite',
  'node_modules',
] as const;

export const VALIDATION_IGNORED_PREFIXES = [
  'design/catalog/',
  'design/components/captures/',
  'design/experiments/symphony/',
  // Worker assets and local app checkouts are validated by check:workers, not as site routes.
  'workers/',
  // Local instruments (npm run dev:attribute-cloud) are pages for the workspace, never site routes.
  'scripts/attribute-cloud/',
] as const;

export const IMAGE_EXTENSIONS = [
  '.avif',
  '.gif',
  '.ico',
  '.jpeg',
  '.jpg',
  '.png',
  '.svg',
  '.webp',
] as const;

export function toPosixPath(value: string): string {
  return value.split('\\').join('/');
}

export function isErrnoCode(error: unknown, code: string): boolean {
  return Boolean(
    error
    && typeof error === 'object'
    && 'code' in error
    && (error as NodeJS.ErrnoException).code === code,
  );
}

export function firstPathSegment(repoPath: string): string {
  return toPosixPath(repoPath).replace(/^\/+/, '').split('/')[0] || '';
}

export function hasRepoPathPrefix(repoPath: string, prefix: string): boolean {
  const normalizedPath = toPosixPath(repoPath).replace(/^\/+/, '');
  const normalizedPrefix = toPosixPath(prefix).replace(/^\/+|\/+$/g, '');
  return normalizedPath === normalizedPrefix || normalizedPath.startsWith(`${normalizedPrefix}/`);
}

export function isServedPath(repoPath: string, outputRelativePath = 'dist'): boolean {
  const normalizedPath = toPosixPath(repoPath).replace(/^\/+/, '');
  if (!normalizedPath) return false;

  if (!SITE_ENTRY_SET.has(firstPathSegment(normalizedPath))) return false;
  if (outputRelativePath && hasRepoPathPrefix(normalizedPath, outputRelativePath)) return false;
  if (BUILD_EXCLUDED_PREFIXES.some((prefix) => hasRepoPathPrefix(normalizedPath, prefix))) return false;

  const basename = normalizedPath.split('/').pop() || '';
  return !(BUILD_EXCLUDED_BASENAMES as readonly string[]).includes(basename);
}

export function shouldExcludeBuildPath(repoPath: string, outputRelativePath = 'dist'): boolean {
  return !isServedPath(repoPath, outputRelativePath);
}

export function shouldIgnoreViteEntry(relativePath: string): boolean {
  const normalizedPath = toPosixPath(relativePath).replace(/^\/+/, '');
  if (!isServedPath(normalizedPath)) return true;
  return VITE_IGNORED_PREFIXES.some((prefix) => hasRepoPathPrefix(normalizedPath, prefix));
}

export function shouldIgnoreValidationPath(relativePath: string): boolean {
  const normalizedPath = toPosixPath(relativePath).replace(/^\/+/, '');
  if ((VALIDATION_IGNORED_SEGMENTS as readonly string[]).includes(firstPathSegment(normalizedPath))) return true;
  return VALIDATION_IGNORED_PREFIXES.some((prefix) => hasRepoPathPrefix(normalizedPath, prefix));
}
