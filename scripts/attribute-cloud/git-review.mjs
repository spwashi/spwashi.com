import { spwImpact } from './spw-impact.mjs';
import { execFile } from 'node:child_process';
import { lstat, readFile, realpath } from 'node:fs/promises';
import { join, sep } from 'node:path';
import { promisify } from 'node:util';
import { findStartTags, parseTagAttributes } from '../typed/sitemap/helpers.mjs';
import ts from '@typescript/typescript6';
import { isServedPath } from '../typed/shared/build-topology.mjs';

const run = promisify(execFile);
const sourceFile = /(?:\.(?:html|css|js|mjs|ts|spw|json|jsonc|md)|(?:^|\/)_headers)$/i;

const git = (root, ...args) => run('git', ['--literal-pathspecs', ...args], {
  cwd: root, encoding: 'utf8', maxBuffer: 2 * 1024 * 1024,
  env: { ...process.env, GIT_OPTIONAL_LOCKS: '0' },
}).then(({ stdout }) => stdout);

export function workingChanges(output) {
  const entries = output.split('\0');
  const files = [];
  for (let i = 0; i < entries.length && entries[i]; i++) {
    const flags = entries[i].slice(0, 2);
    const path = entries[i].slice(3);
    const from = /[RC]/.test(flags) ? entries[++i] : undefined;
    files.push({ path, flags, from });
  }
  return files;
}

export async function gitOverview(root) {
  const [status, log, head, carry, spw] = await Promise.all([
    git(root, 'status', '--porcelain=v1', '-z', '--untracked-files=all'),
    git(root, 'log', '-7', '--format=%H%x09%h%x09%s'),
    git(root, 'rev-parse', '--abbrev-ref', 'HEAD'),
    git(root, 'show', '-s', '--format=%H%x09%h%x09%s', 'bf377b269').catch(() => ''),
    git(root, 'log', '-1', '--format=%H%x09%h%x09%s', '--', '*.spw'),
  ]);
  const commits = [...new Set([log, carry, spw].flatMap(value => value.trimEnd().split('\n')).filter(Boolean))].map(line => {
    const [id, short, ...subject] = line.split('\t');
    return { id, short, subject: subject.join('\t') };
  });
  return { branch: head.trim(), files: workingChanges(status), commits };
}

async function committedChanges(root, revision) {
  if (!/^[a-f0-9]{40}$/.test(revision)) return null;
  const { commits } = await gitOverview(root);
  if (!commits.some(commit => commit.id === revision)) return null;
  const values = (await git(root, 'diff-tree', '--root', '--no-commit-id', '-r', '-M', '--name-status', '-z', revision)).split('\0');
  const files = [];
  for (let i = 0; i < values.length && values[i];) {
    const flags = values[i++];
    const from = /^[RC]/.test(flags) ? values[i++] : undefined;
    files.push({ path: values[i++], flags, from });
  }
  return files;
}

async function readLocal(root, path) {
  try {
    const file = join(root, path);
    const stat = await lstat(file);
    if (!stat.isFile() || stat.size > 200_000 || !(await realpath(file)).startsWith(await realpath(root) + sep)) return '';
    return await readFile(file, 'utf8');
  } catch {
    return '';
  }
}

const routeOf = path => '/' + path.replace(/index\.html$/, '');
const isRoute = path => /(?:^|\/)index\.html$/.test(path) && isServedPath(path) && !path.startsWith('public/');
const site = 'https://spwashi.com';

function authoredLinks(text, path) {
  const found = new Map();
  const route = routeOf(path);
  for (const tag of findStartTags(text.replace(/<!--[\s\S]*?-->/g, ''), 'a')) {
    const href = parseTagAttributes(tag).get('href');
    if (!href || href.startsWith('#') || href.includes('{{')) continue;
    if (href.startsWith('mailto:')) {
      found.set(href, { target: href, local: false });
      continue;
    }
    try {
      const url = new URL(href, site + route);
      if (!/^https?:$/.test(url.protocol)) continue;
      const local = url.origin === site;
      const target = local ? url.pathname + url.search + url.hash : url.href;
      found.set(target, { target, local });
    } catch {
      // Ignore malformed authored addresses.
    }
  }
  return [...found.values()];
}

function declaredReferences(text, path) {
  const references = new Set();
  if (/\.spw$/.test(path)) {
    for (const match of text.matchAll(/^\s*@[\w.-]+\s*:\s*~["`]([^"`]+)["`]/gm)) references.add(match[1]);
  }
  if (/\.(?:js|mjs|ts)$/.test(path)) {
    for (const item of ts.preProcessFile(text, true, true).importedFiles) references.add(item.fileName);
  }
  return [...references].map(target => ({ target }));
}

async function linkFlow(root, path, current, before) {
  const find = isRoute(path) ? authoredLinks : declaredReferences;
  const afterLinks = find(current, path);
  const beforeLinks = find(before, path);
  const added = afterLinks.filter(link => !beforeLinks.some(old => old.target === link.target));
  const removed = beforeLinks.filter(link => !afterLinks.some(next => next.target === link.target));
  const inbound = [];
  if (isRoute(path)) {
    const sourcePaths = (await git(root, 'ls-files', '-z')).split('\0').filter(file => file !== path && isRoute(file));
    const target = routeOf(path);
    for (let start = 0; start < sourcePaths.length; start += 24) {
      await Promise.all(sourcePaths.slice(start, start + 24).map(async file => {
        const links = authoredLinks(await readLocal(root, file), file);
        if (links.some(link => link.local && link.target.split(/[?#]/)[0].replace(/index\.html$/, '').replace(/\/?$/, '/') === target)) inbound.push(routeOf(file));
      }));
    }
  }
  return { route: isRoute(path) ? routeOf(path) : null, added, removed, outbound: afterLinks, inbound: inbound.sort() };
}

export async function reviewGit(root, revision, path) {
  const files = revision ? await committedChanges(root, revision) : (await gitOverview(root)).files;
  if (!files) return null;
  if (!path) return { files };
  const file = files.find(entry => entry.path === path);
  if (!file || !sourceFile.test(path)) return null;
  const diffArgs = ['--no-ext-diff', '--no-textconv', '--no-color', '--unified=2'];
  const specs = file.from ? [file.from, path] : [path];
  const at = (ref, name) => git(root, 'show', `${ref}:${name}`).catch(() => '');
  let patches, before, current;
  if (revision) {
    [before, current, patches] = await Promise.all([
      at(revision + '^', file.from || path), at(revision, path),
      git(root, 'show', '--format=', ...diffArgs, revision, '--', ...specs).then(text => [{ label: 'Commit patch', text }]),
    ]);
  } else if (file.flags === '??') {
    before = '';
    current = await readLocal(root, path);
    const lines = current.trimEnd().split('\n');
    patches = current ? [{ label: 'New file', text: '@@ New source @@\n' + lines.slice(0, 100).map(line => '+' + line).join('\n'), clipped: lines.length > 100 }] : [];
  } else {
    [before, current, patches] = await Promise.all([
      at('HEAD', file.from || path), readLocal(root, path),
      Promise.all([
        git(root, 'diff', '--cached', ...diffArgs, '--', ...specs).then(text => ({ label: 'Staged', text })),
        git(root, 'diff', ...diffArgs, '--', ...specs).then(text => ({ label: 'Unstaged', text })),
      ]),
    ]);
  }
  const flow = await linkFlow(root, path, current, before);
  return {
    file,
    patches: patches.filter(patch => patch.text.trim()).map(patch => ({
      label: patch.label,
      clipped: patch.clipped || patch.text.length > 48_000,
      text: patch.text.slice(0, 48_000),
    })),
    impact: path.endsWith('.spw') ? spwImpact(before, current) : undefined,
    flow,
  };
}
