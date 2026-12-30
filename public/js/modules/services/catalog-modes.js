/**
 * Cart vocabulary. One mode selects one existing rate. A count repeats the
 * deliverable, including any pieces in a set. Prices and limits live in HTML.
 * Keep stored IDs and compact links stable across changes to display names.
 */
export const families = {
  post: { text: 'caption', preview: 'preview', edit: 'clip', live_guide: 'cue-sheet' },
  spend: { TikTok: 'tiktok-spend', X: 'x-spend' },
  page: { check: 'page-check', build: 'single-page', additional: 'extra-page' },
  review: { issue: 'trace', ai: 'ai-check', release: 'qa-pass', design: 'taste-pass' },
  site: { author: 'author-site', business: 'business-site', refresh: 'visual-refresh', repair: 'repair-pass' },
  improve: { type: 'sunlight-type', phone: 'phone-feel', discovery: 'search-ai-ready', forms: 'debloat-pass' },
  link: { preview: 'text-link-kit', images: 'share-images' },
  feature: { signup: 'signup', search: 'search' },
  session: { question: 'lunch', half_hour: 'half-hour', five_hours: 'hour-block', diagnostic: 'diagnostic' },
  guide: { scope: 'scope-note', handoff: 'handoff', architecture: 'arch-memo' },
  art: { sketch: 'doodle', plate: 'plate', cover: 'cover', logo: 'logo' },
  book: { epub: 'epub', chapter: 'chapter', interactive_cover: 'interactive-cover' },
  sprint: { feature: 'micro-sprint', app: 'app-sprint' },
  care: { upkeep: 'keep-alive', tending: 'tending' },
  advisory: { light: 'light-retainer', core: 'core-retainer', embedded: 'retainer' },
  media: { production: 'video', moderation: 'discord', curation: 'curation', marketing: 'media-marketing' },
  network: { introduction: 'intro-card', routing: 'routing' },
};

const tokens = new Map();
const ids = new Map();
for (const [family, modes] of Object.entries(families)) {
  for (const [mode, id] of Object.entries(modes)) {
    const token = `${family}[${mode}]`;
    const key = id.replaceAll('-', '_');
    tokens.set(key, token);
    ids.set(token.toLowerCase(), key);
  }
}

export const tokenForKey = (key) => tokens.get(key) ?? key;

export function keyForMode(family, mode) {
  const token = `${family}[${mode}]`;
  const key = ids.get(token.toLowerCase());
  if (!key) throw new Error(`Unknown option “${token}”. Choose a catalog token.`);
  return key;
}
