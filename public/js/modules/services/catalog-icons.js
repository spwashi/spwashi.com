/** A token keeps its mark on the price dial, in a draft and in a shared PNG. */
import { cartToken } from './cart-store.js';

const marks = {
  caption: 'M3 4h18v13H10l-5 4v-4H3z M7 9h10M7 13h6',
  preview: 'M3 4h18v16H3z M3 17l6-6 5 5 3-3 4 4 M16 8h1',
  clip: 'M3 5h18v14H3z M10 9l6 3-6 3z',
  'cue-sheet': 'M4 5h16v15H4z M8 3v4m8-4v4M8 11h8M8 15h5',
  'page-check': 'M3 4h18v16H3z M3 8h18M8 14l3 3 6-6',
  'single-page': 'M3 4h18v16H3z M3 8h18M12 11v6M9 14h6',
  'extra-page': 'M7 3h14v14H7zM3 7v14h14M11 10h6m-3-3v6',
  trace: 'M3 13h4l3-7 4 13 3-6h4',
  'ai-check': 'M5 7l-3 5 3 5m14-10 3 5-3 5M8 12l3 3 5-6',
  'share-images': 'M7 3h14v14H7zM3 7v14h14M7 15l5-6 4 4 2-2 3 3',
  'half-hour': 'M12 3a9 9 0 1 1 0 18 9 9 0 1 1 0-18M12 6v6l4 2',
  'text-link-kit': 'M10 7H8a5 5 0 0 0 0 10h2m4 0h2a5 5 0 0 0 0-10h-2M8 12h8',
  spend: 'M3 10h5l11-6v16L8 14H3z M8 10v4l2 6H6l-2-6M22 10v4',
  review: 'M10 3a7 7 0 1 1 0 14 7 7 0 1 1 0-14m5 12 6 6',
  site: 'M3 4h18v16H3z M3 8h18M9 8v12',
  improve: 'M3 6h4m4 0h10M7 4h4v4H7z M3 16h10m4 0h4m-8-2h4v4h-4z',
  feature: 'M12 3v18M3 12h18M6 6l12 12M18 6 6 18',
  session: 'M3 4h13v10H8l-4 4v-4H3zM19 9h2v12l-4-4h-6',
  guide: 'M5 3h14v18H5z M9 8h6m-6 4h6m-6 4h4',
  art: 'M4 20l1-6L16 3l5 5-11 11z M13 6l5 5M5 14l5 5',
  book: 'M2 5q5-2 10 1 5-3 10-1v15q-5-2-10 1-5-3-10-1z M12 6v15',
  sprint: 'M4 5l7 7-7 7m9-14 7 7-7 7',
  care: 'M12 21 4 12C-2 5 8 0 12 7 16 0 26 5 20 12z',
  advisory: 'M3 20h18M5 16l5-6 4 3 6-9m-6 1 6-1v6',
  media: 'M3 10v4M8 5v14M13 2v20M18 7v10M22 10v4',
  network: 'M12 3l9 16H3zM12 3v10m-9 6 9-6 9 6',
  bundle: 'M2 8l10-5 10 5-10 5z M2 12l10 5 10-5M2 16l10 5 10-5',
};

export function markPath(id) {
  return marks[id] || marks[cartToken(id).split('[')[0]] || marks.bundle;
}

const svg = (tag, attributes) => {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, value);
  return el;
};

export function tokenIcon(id) {
  const icon = svg('svg', { viewBox: '0 0 24 24', width: 24, height: 24, 'aria-hidden': true, class: 'token-icon' });
  icon.append(svg('path', { d: markPath(id), fill: 'none', stroke: 'currentColor',
    'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
  return icon;
}

export function priceDial(parts) {
  const total = parts.reduce((sum, part) => sum + part.cost, 0);
  const dial = svg('svg', { viewBox: '0 0 100 100', width: 96, height: 96, 'aria-hidden': true, class: 'price-dial' });
  dial.append(svg('circle', { cx: 50, cy: 50, r: 49, fill: '#fff6df' }));
  let offset = 0;
  for (const part of parts) {
    const size = total ? 100 * part.cost / total : 0;
    const gap = parts.length > 1 ? Math.min(1, size / 4) : 0;
    dial.append(svg('circle', { cx: 50, cy: 50, r: 39, fill: 'none', pathLength: 100,
      transform: 'rotate(-90 50 50)', stroke: part.color, 'stroke-width': 14,
      'stroke-dasharray': (size - gap) + ' 100', 'stroke-dashoffset': -offset }));
    offset += size;
  }
  const icon = tokenIcon(parts.length > 1 ? 'bundle' : parts[0].id);
  for (const [key, value] of Object.entries({ x: 31, y: 31, width: 38, height: 38 })) icon.setAttribute(key, value);
  dial.append(icon);
  return dial;
}
