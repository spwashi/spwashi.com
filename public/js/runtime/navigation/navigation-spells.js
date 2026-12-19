/**
 * Navigation spells: every link says, in Spw, where it goes.
 *
 * Header, footer, section, card and sigil links each get an expression that
 * names the destination with an operator (#>home, .about, <topics>,
 * @services, ~play, =settings, or a token read from the link and its
 * route) and a postfix for the move: entering a local scope, returning to
 * this surface, or projecting into another page. The expression, its
 * operator geometry and a plain sentence ("projects into another surface as
 * routes · ground to replay") land on the link as data and a title, so CSS
 * and the region menu can read a link's intent without re-deriving it.
 *
 * A ground key (global:nav:<scope>:<path><hash>) lets a grounded link be
 * replayed later. Links added after load are annotated as they arrive, and a
 * settled section re-annotates the page; writes only land when a value
 * changes.
 * Catalog: navigation-spells in runtime/catalog/enhancement.js lists every
 * write.
 */

import {
  applyInteractionSemanticsToLink,
  applyOperatorGeometryToElement,
  parseSpwExpression,
} from '/public/js/semantic/link-copy.js';
import { parseSubjectPersona } from '/public/js/semantic/expression-query.js';
import { writeDatasetValue } from '/public/js/kernel/dom-contracts.js';
import { detectOperator } from '/public/js/kernel/shared.js';
import { normalizePathname } from '/public/js/kernel/route-utils.js';
import { navSlug as normalizeSlug } from '/public/js/kernel/text-normalization.js';

const TOKEN_SELECTOR = [
  '.header-sigil[href]',
  'body > header nav a[href]',
  '.site-header nav a[href]',
  '.site-footer__nav a[href]',
  '.site-footer__brand[href]',
  '.page-index a[href]',
  '.section-atlas a[href]',
  '.card-sub-links a[href]',
  '.frame-operators a[href]',
  '.spw-route-menu-link[href]',
  '.spw-chip[href]',
  '[data-spw-operator][href]',
  '.frame-sigil[href]',
  '.syntax-token[href]',
].join(', ');

const TOP_ROUTE_TOKENS = Object.freeze({
  '/': '#>home',
  '/about/': '.about',
  '/design/': '#>design',
  '/now/': '@now',
  '/topics/': '<topics>',
  '/topics/software/': '<software>',
  '/topics/craft/': '<craft>',
  '/services/': '@services',
  '/tools/': '^tools',
  '/play/': '~play',
  '/blog/': '*blog',
  '/contact/': '@contact',
  '/privacy/': '.privacy',
  '/settings/': '=settings',
});

const GROUP_BY_SCOPE = Object.freeze({
  shell: 'routes',
  footer: 'routes',
  section: 'sections',
  card: 'branches',
  operator: 'operators',
  atlas: 'atlas',
});

const WONDER_BY_SCOPE = Object.freeze({
  shell: 'orientation',
  footer: 'orientation',
  section: 'memory',
  card: 'resonance',
  operator: 'projection',
  atlas: 'comparison',
});

function getVisibleLabel(link) {
  if (!(link instanceof Element)) return '';
  return (
    link.dataset.spwNavLabel
    || link.getAttribute('aria-label')
    || link.querySelector('.spw-route-menu-link-label')?.textContent
    || link.textContent
    || ''
  ).replace(/\s+/g, ' ').trim();
}

function getScope(link) {
  if (link.matches('.header-sigil')) return 'shell';
  if (link.closest('body > header nav, .site-header nav')) return 'shell';
  if (link.closest('.site-footer__nav')) return 'footer';
  if (link.closest('.page-index')) return 'section';
  if (link.closest('.section-atlas')) return 'atlas';
  if (link.closest('.card-sub-links')) return 'card';
  if (link.closest('.frame-operators')) return 'operator';
  if (link.closest('.spw-route-menu-panel')) return 'shell';
  return 'section';
}

function resolveDestination(url) {
  const currentPath = normalizePathname(window.location.pathname);
  const nextPath = normalizePathname(url.pathname);

  if (url.hash && nextPath === currentPath) {
    return 'scope';
  }

  if (nextPath === currentPath && !url.hash) {
    return 'settle';
  }

  if (nextPath !== currentPath || !url.hash) {
    return 'projection';
  }

  return 'settle';
}

function resolvePostfix(destination, baseToken = '') {
  if (baseToken.startsWith('<') && baseToken.endsWith('>')) return '';
  switch (destination) {
    case 'scope':
      return '{';
    case 'projection':
      return '>';
    default:
      return '.';
  }
}

function resolveBaseToken(link, url, scope, label) {
  const explicit = link.dataset.spwToken || link.dataset.spwNavToken || '';
  if (explicit) return explicit.trim();

  const visible = getVisibleLabel(link);
  const detected = detectOperator(visible);
  if (detected || parseSubjectPersona(visible).perspective) {
    return visible.trim();
  }

  const normalizedPath = normalizePathname(url.pathname);
  if ((scope === 'shell' || scope === 'footer') && TOP_ROUTE_TOKENS[normalizedPath]) {
    return TOP_ROUTE_TOKENS[normalizedPath];
  }

  const hashSlug = url.hash ? normalizeSlug(url.hash.slice(1)) : '';
  const labelSlug = normalizeSlug(label);
  const targetSlug = hashSlug || labelSlug || normalizeSlug(normalizedPath.split('/').filter(Boolean).pop());

  switch (scope) {
    case 'section':
      return `~${targetSlug}`;
    case 'card':
      return `~${targetSlug}`;
    case 'operator':
      return `?${targetSlug}`;
    case 'atlas':
      return `&${targetSlug}`;
    case 'shell':
      return `~${targetSlug}`;
    default:
      return `~${targetSlug}`;
  }
}

function resolvePrefix(baseToken = '') {
  const detected = detectOperator(baseToken);
  if (detected?.prefix) return detected.prefix;
  const matched = baseToken.match(/^(#>|#:|#!|~#|~\^|\.|\^|~|\?|@|\*|&|=|\$|%|!|>|<)/)?.[0];
  if (matched) return matched;
  return parseSubjectPersona(baseToken).perspective ? '@' : '~';
}

function resolveOperatorType(baseToken = '', scope = 'section') {
  const detected = detectOperator(baseToken);
  if (detected) return detected.type;
  if (parseSubjectPersona(baseToken).perspective) return 'perspective';

  switch (scope) {
    case 'shell':
    case 'footer':
      return 'ref';
    case 'section':
    case 'card':
      return 'ref';
    case 'operator':
      return 'probe';
    case 'atlas':
      return 'merge';
    default:
      return 'ref';
  }
}

function createExpression(baseToken, postfix) {
  if (!postfix) return baseToken;
  if (baseToken.startsWith('<') && baseToken.endsWith('>')) return baseToken;
  return `${baseToken}${postfix}`;
}

function buildGroundKey(url, scope) {
  const pathname = normalizePathname(url.pathname);
  const hash = url.hash || '';
  return `global:nav:${scope}:${pathname}${hash}`;
}

function describeExpression(expression, destination, scope) {
  const direction = destination === 'scope'
    ? 'enters a local scope'
    : destination === 'settle'
      ? 'returns to the current surface'
      : 'projects into another surface';
  return `${expression} · ${direction} as ${scope} · ground to replay`;
}

function buildNavigationSpellRecord(link, url) {
  const scope = getScope(link);
  const label = getVisibleLabel(link);
  const baseToken = resolveBaseToken(link, url, scope, label);
  const prefix = resolvePrefix(baseToken);
  const destination = resolveDestination(url);
  const postfix = resolvePostfix(destination, baseToken);
  const operator = resolveOperatorType(baseToken, scope);
  const expression = createExpression(baseToken, postfix);
  const isGroundable = !link.matches('.header-sigil');

  return {
    scope,
    label,
    baseToken,
    prefix,
    destination,
    postfix,
    operator,
    expression,
    groundKey: buildGroundKey(url, scope),
    isGroundable,
    groundable: isGroundable ? 'true' : 'false',
    title: describeExpression(expression, destination, scope),
  };
}

/* Every settled section re-annotates every same-origin link, so a same-value
   write here lands on every link on the page per section change: a mutation
   record and a style invalidation each, for nothing the reader can see. Write
   only what moved, remove only what is there. */
function setLinkDataset(link, entries = {}) {
  Object.entries(entries).forEach(([key, value]) => {
    if (value == null || value === '') {
      if (key in link.dataset) delete link.dataset[key];
      return;
    }
    const next = String(value);
    if (link.dataset[key] !== next) link.dataset[key] = next;
  });
}

function applyNavigationSpellRecord(link, record, url, { tokenized = 'true', operatorGeometry = true } = {}) {
  const hadAuthoredAriaLabel = Boolean(link.getAttribute('aria-label')?.trim());
  setLinkDataset(link, {
    spwNavTokenized: tokenized,
    spwGroundable: record.groundable,
    spwOperator: link.dataset.spwOperator || record.operator,
    spwWonder: link.dataset.spwWonder || WONDER_BY_SCOPE[record.scope] || 'orientation',
    spwAffordance: link.dataset.spwAffordance || 'navigate ground replay',
    spwNavScope: record.scope,
    spwNavDestination: record.destination,
    spwNavPrefix: record.prefix,
    spwNavPostfix: record.postfix,
    spwNavExpression: record.expression,
    spwNavToken: link.dataset.spwNavToken || record.baseToken,
  });

  applyInteractionSemanticsToLink(link, {
    destination: record.destination,
    operator: record.operator,
    expression: record.expression,
    scope: record.scope,
    label: record.label,
    operatorGeometry,
  });
  if (operatorGeometry) applyOperatorGeometryToElement(link, record.operator);

  if (record.isGroundable) {
    setLinkDataset(link, {
      spwGroundKey: record.groundKey,
      spwGroundLabel: record.label || record.expression,
      spwGroundExpression: record.expression,
      spwGroundPrefix: record.prefix,
      spwGroundPostfix: record.postfix,
      spwGroundSubstrate: record.operator,
      spwGroundGroup: GROUP_BY_SCOPE[record.scope] || record.scope,
    });
  } else {
    setLinkDataset(link, {
      spwGroundKey: '',
      spwGroundLabel: '',
      spwGroundExpression: '',
      spwGroundPrefix: '',
      spwGroundPostfix: '',
      spwGroundSubstrate: '',
      spwGroundGroup: '',
    });
  }

  if (!link.title) {
    link.title = record.title;
  }

  if (link.matches('.spw-route-menu-link') && !link.querySelector('.spw-link-expression')) {
    const copy = link.querySelector('.spw-route-menu-link-copy');
    if (copy instanceof HTMLElement) {
      const parsed = parseSpwExpression(record.expression);
      const expressionRow = document.createElement('span');
      expressionRow.className = 'spw-link-expression spw-route-menu-link-expression';
      if (parsed.prefix) {
        const prefix = document.createElement('span');
        prefix.className = 'spw-link-expression__prefix';
        prefix.setAttribute('aria-hidden', 'true');
        prefix.textContent = parsed.prefix;
        expressionRow.append(prefix);
      }
      const nucleus = document.createElement('span');
      nucleus.className = 'spw-link-expression__nucleus';
      nucleus.textContent = parsed.nucleus || parsed.expression;
      expressionRow.append(nucleus);
      copy.prepend(expressionRow);
    }
  }

  /* ARIA hygiene (gesture-aria-hygiene/FIX.md) — idempotent via data-spw-nav-tokenized guard in caller. */
  const currentPath = normalizePathname(window.location.pathname);
  const linkUrl = url instanceof URL ? url : new URL(link.href, window.location.href);
  const linkPath = normalizePathname(linkUrl.pathname);

  const isCurrentPage = linkPath === currentPath && !linkUrl.hash;
  if (isCurrentPage && !link.hasAttribute('aria-current')) {
    link.setAttribute('aria-current', 'page');
  } else if (!isCurrentPage && link.getAttribute('aria-current') === 'page') {
    link.removeAttribute('aria-current');
  }

  // Operator-prefixed visible text is often opaque to AT. Provide descriptive aria-label when helpful.
  const visibleTrimmed = link.textContent.trim();
  const compoundPrefix = visibleTrimmed.match(/^(#>|#:|#!|~#|~\^)/)?.[1] || '';
  const opPrefix = compoundPrefix || detectOperator(visibleTrimmed)?.prefix || '';
  const hasOperatorPrefix = Boolean(opPrefix) && visibleTrimmed.length > opPrefix.length;
  if (hasOperatorPrefix && record.label && (!hadAuthoredAriaLabel || (link.getAttribute('aria-label') || '').length < 4)) {
    link.setAttribute('aria-label', record.label);
    // Hide the raw operator prefix from AT while keeping it in the visual tree (safe single pass)
    const textFilter = globalThis.NodeFilter?.SHOW_TEXT ?? 4;
    const walker = document.createTreeWalker(link, textFilter);
    const textNode = walker.nextNode();
    if (textNode) {
      const escaped = opPrefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const prefixMatch = textNode.textContent.match(new RegExp(`^(\\s*)(${escaped})`));
      if (prefixMatch) {
        const span = document.createElement('span');
        span.setAttribute('aria-hidden', 'true');
        span.textContent = prefixMatch[2];
        const leading = prefixMatch[1];
        const restText = textNode.textContent.slice(prefixMatch[0].length);
        const frag = document.createDocumentFragment();
        if (leading) frag.appendChild(document.createTextNode(leading));
        frag.appendChild(span);
        if (restText) frag.appendChild(document.createTextNode(restText));
        textNode.replaceWith(frag);
      }
    }
  }

  // Reversibility hint (only when author has not already declared one)
  if (!link.dataset.spwOperatorReversibility) {
    if (record.destination === 'projection') {
      link.dataset.spwOperatorReversibility = 'reversible';
    } else if (record.destination === 'scope') {
      link.dataset.spwOperatorReversibility = 'inspectable';
    } else if (record.destination === 'settle') {
      link.dataset.spwOperatorReversibility = 'replayable';
    }
  }
}

function isShellNavLink(link) {
  return Boolean(link.closest('body > header nav, .site-header nav'));
}

function isReaderDisplayLayer() {
  return (document.body?.dataset?.spwDisplayLayer || 'reader') === 'reader';
}

export function annotateLink(link) {
  if (!(link instanceof HTMLAnchorElement)) return;
  if (link.closest('[data-spw-nav-tokenized="false"]')) return;

  let base;
  let url;
  try {
    base = new URL(document.baseURI || window.location.href);
    url = new URL(link.href, base);
  } catch {
    return;
  }

  if (url.origin !== base.origin) return;

  const record = buildNavigationSpellRecord(link, url);
  const shellReader = isShellNavLink(link) && isReaderDisplayLayer();

  /*
   * Shell nav first-paint is the contracted look. In the reader layer we
   * still write inspect datasets, but we do not paint prefixes or operator
   * geometry — skip writing operator geometry here instead of flip-flopping it.
   */
  if (shellReader) {
    applyNavigationSpellRecord(link, {
      ...record,
      isGroundable: false,
    }, url, { tokenized: 'inspect', operatorGeometry: false });
    if ('spwOperatorGeometry' in link.dataset) delete link.dataset.spwOperatorGeometry;
    return;
  }

  applyNavigationSpellRecord(link, record, url);
}

function markHeaderNavAnnotated() {
  const header = document.querySelector('body > header, .site-header');
  if (!(header instanceof HTMLElement)) return;
  if (!header.dataset.spwNavVisual) header.dataset.spwNavVisual = 'authored';
  const prior = new Set((header.dataset.spwNavAnnotatedBy || '').split(/\s+/).filter(Boolean));
  prior.add('navigation-spells');
  const next = [...prior].join(' ');
  if (header.dataset.spwNavAnnotatedBy !== next) header.dataset.spwNavAnnotatedBy = next;
}

function applyTokens(root = document) {
  if (root instanceof Element && root.matches(TOKEN_SELECTOR)) {
    annotateLink(root);
  }

  root.querySelectorAll?.(TOKEN_SELECTOR).forEach((link) => annotateLink(link));
  markHeaderNavAnnotated();
}

function syncSectionLocomotionExpression(detail = {}) {
  const html = document.documentElement;
  const sectionId = detail.currentId || '';
  if (!sectionId) {
    writeDatasetValue(html, 'spwNavExpression', null);
    return;
  }

  const hashLinks = document.querySelectorAll(
    `a[href="#${CSS.escape(sectionId)}"], a[href$="#${CSS.escape(sectionId)}"]`
  );
  hashLinks.forEach((link) => {
    if (!(link instanceof HTMLAnchorElement)) return;
    writeDatasetValue(link, 'spwNavSectionCurrent', 'true');
    writeDatasetValue(link, 'spwNavExpression', detail.currentToken
      ? `${detail.currentToken} ${detail.currentLabel || sectionId}`
      : (detail.currentLabel || sectionId));
  });

  document.querySelectorAll('[data-spw-nav-section-current="true"]').forEach((link) => {
    if (!(link instanceof HTMLAnchorElement)) return;
    const href = link.getAttribute('href') || '';
    if (!href.endsWith(`#${sectionId}`)) {
      delete link.dataset.spwNavSectionCurrent;
    }
  });

  writeDatasetValue(html, 'spwNavExpression', detail.currentToken
    ? `${detail.currentToken} · ${detail.currentLabel || sectionId}`
    : (detail.currentLabel || sectionId));
}

export function initSpwNavigationSpells() {
  if (document.body?.dataset?.spwNavigationSpellsInit === '1') {
    return { cleanup() {}, refresh() {} };
  }

  document.body.dataset.spwNavigationSpellsInit = '1';
  applyTokens(document);

  const onSectionLocomotion = (event) => {
    syncSectionLocomotionExpression(event?.detail || {});
    if (event?.detail?.phase === 'settled') {
      applyTokens(document);
    }
  };
  const onNavigationRefresh = () => applyTokens(document);

  document.addEventListener('spw:section-locomotion-state', onSectionLocomotion);
  document.addEventListener('spw:navigation-refresh', onNavigationRefresh);

  const observer = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      mutation.addedNodes.forEach((node) => {
        if (!(node instanceof Element)) return;
        applyTokens(node);
      });
    });
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true,
  });

  return {
    cleanup() {
      observer.disconnect();
      document.removeEventListener('spw:section-locomotion-state', onSectionLocomotion);
      document.removeEventListener('spw:navigation-refresh', onNavigationRefresh);
    },
    refresh() {
      applyTokens(document);
    },
  };
}
